import json
from collections import deque
from functools import lru_cache
from typing import Any

from app.models.tutor_models import RetrievedKnowledge, TutorContext
from app.runtime_paths import data_dir
from app.services.tutor.text_utils import normalize_text, tokenize


DATA_DIR = data_dir()

NODE_MODULES: dict[str, set[str]] = {
    "signals": {"signals"}, "digital_signal": {"signals", "gpio", "pwm"},
    "analog_signal": {"signals", "adc"}, "physical_signal": {"signals", "adc"},
    "digital_representation": {"signals", "adc"}, "gpio": {"gpio"},
    "input_pullup": {"gpio"}, "gpio_direction": {"gpio"}, "physical_effect": {"gpio"},
    "floating_input": {"gpio"}, "input_only_pin": {"gpio", "pwm"},
    "boot_sensitive_pin": {"gpio", "adc", "pwm"}, "adc": {"adc"},
    "adc_resolution": {"adc"}, "adc_conversion": {"adc"}, "adc_raw": {"adc", "pwm"},
    "adc_digital_levels": {"adc"}, "digital_range": {"adc"}, "adc1_channel": {"adc", "pwm"},
    "adc2_wifi": {"adc", "pwm"}, "pwm": {"pwm"}, "duty_cycle": {"pwm"},
    "frequency": {"pwm"}, "pwm_resolution": {"pwm"}, "pwm_high_proportion": {"pwm"},
    "pwm_levels": {"pwm"}, "range_mapping": {"pwm"}, "adc_pwm_chain": {"pwm"},
    "code_trace": {"gpio", "adc", "pwm"},
}

NODE_ALIASES: dict[str, list[str]] = {
    "digital_signal": ["señal digital", "high low", "digital"],
    "analog_signal": ["señal analógica", "analogico", "analógica"],
    "physical_signal": ["señal física", "voltaje", "entrada física"],
    "digital_representation": ["representación digital", "número digital"],
    "duty_cycle": ["duty", "ciclo de trabajo", "brillo"],
    "frequency": ["frecuencia", "hz", "ciclos por segundo"],
    "pwm_resolution": ["resolución pwm", "bits pwm"],
    "adc_resolution": ["resolución adc", "bits adc", "1023", "4095"],
    "adc_conversion": ["conversión adc", "convertidor"],
    "adc_raw": ["lectura raw", "valor raw"],
    "adc_digital_levels": ["niveles digitales", "rango digital", "máximo"],
    "digital_range": ["rango digital", "valor mínimo máximo", "0 1023", "0 4095"],
    "adc1_channel": ["canal adc", "adc1", "gpio adc"],
    "input_pullup": ["input_pullup", "pullup", "pull up"],
    "gpio_direction": ["entrada salida", "dirección gpio"],
    "physical_effect": ["activo alto", "activo bajo", "enciende"],
    "floating_input": ["entrada flotante", "flotante"],
    "input_only_pin": ["solo entrada", "input only"],
    "boot_sensitive_pin": ["arranque", "boot", "strapping"],
    "adc2_wifi": ["adc2 wifi", "wifi"],
    "code_trace": ["código", "trazabilidad", "dónde aparece", "donde configura"],
    "range_mapping": ["adaptación de escala", "mapear", "escala"],
    "adc_pwm_chain": ["adc pwm", "potenciómetro led", "cadena"],
}


@lru_cache
def _graph() -> dict[str, Any]:
    with (DATA_DIR / "tutor_knowledge_graph.json").open(encoding="utf-8") as file:
        return json.load(file)


def _allowed_modules(context: TutorContext, intent: str) -> set[str]:
    if context.active_module is None:
        return {"signals", "gpio", "adc", "pwm"}
    if intent == "comparison" or (context.active_module == "pwm" and context.active_level == "P3"):
        return {context.active_module, "adc"} if context.active_module == "pwm" else {context.active_module}
    return {context.active_module}


def _node_allowed(node_id: str, allowed_modules: set[str]) -> bool:
    modules = NODE_MODULES.get(node_id, set())
    return not modules or bool(modules & allowed_modules)


def _seed_ids(question: str, context: TutorContext, allowed_modules: set[str]) -> list[str]:
    text = normalize_text(question)
    query_tokens = set(tokenize(question, remove_stopwords=True))
    scored: list[tuple[int, str]] = []
    for node in _graph().get("nodes", []):
        node_id = node["id"]
        if not _node_allowed(node_id, allowed_modules):
            continue
        aliases = [node.get("label", ""), node_id.replace("_", " "), *NODE_ALIASES.get(node_id, [])]
        score = 0
        for alias in aliases:
            normalized_alias = normalize_text(alias)
            alias_tokens = set(tokenize(alias, remove_stopwords=True))
            if normalized_alias and normalized_alias in text:
                score = max(score, 10 + len(alias_tokens))
            elif alias_tokens and alias_tokens <= query_tokens:
                score = max(score, 4 + len(alias_tokens))
        if score:
            scored.append((score, node_id))
    scored.sort(key=lambda item: (-item[0], item[1]))
    seeds = [node_id for _, node_id in scored[:3]]
    if not seeds and context.active_module:
        seeds.append(context.active_module)
    return seeds


def traverse_graph(seed_ids: list[str], context: TutorContext, intent: str, *, max_depth: int = 2) -> list[dict[str, Any]]:
    """Traverse one or two hops, guarding scope and cycles, with explicit provenance."""
    graph = _graph()
    nodes = {node["id"]: node for node in graph.get("nodes", [])}
    adjacency: dict[str, list[tuple[str, str]]] = {}
    for edge in graph.get("edges", []):
        adjacency.setdefault(edge["from"], []).append((edge["to"], edge["type"]))
        adjacency.setdefault(edge["to"], []).append((edge["from"], f"inverse:{edge['type']}"))

    allowed_modules = _allowed_modules(context, intent)
    valid_seeds = [seed for seed in seed_ids if seed in nodes and _node_allowed(seed, allowed_modules)]
    queue = deque((seed, 0, [seed]) for seed in valid_seeds)
    best_depth: dict[str, int] = {seed: 0 for seed in valid_seeds}
    results: list[dict[str, Any]] = []
    seen_paths: set[tuple[str, ...]] = set()
    while queue:
        current, depth, path = queue.popleft()
        if depth >= max_depth:
            continue
        for neighbor, relation in adjacency.get(current, []):
            if neighbor in path or not _node_allowed(neighbor, allowed_modules):
                continue
            next_path = [*path, neighbor]
            path_key = tuple(next_path)
            if path_key in seen_paths:
                continue
            seen_paths.add(path_key)
            next_depth = depth + 1
            results.append({
                "id": neighbor, "label": nodes[neighbor]["label"], "depth": next_depth,
                "relation": relation, "path": next_path,
                "provenance": "knowledge_graph:" + " -> ".join(next_path),
            })
            if next_depth < best_depth.get(neighbor, max_depth + 1):
                best_depth[neighbor] = next_depth
                queue.append((neighbor, next_depth, next_path))
    results.sort(key=lambda item: (item["depth"], item["id"], item["provenance"]))
    return results


def retrieve_graph(question: str, context: TutorContext, intent: str, *, max_depth: int = 2, limit: int = 6) -> list[RetrievedKnowledge]:
    allowed_modules = _allowed_modules(context, intent)
    seeds = _seed_ids(question, context, allowed_modules)
    nodes = {node["id"]: node for node in _graph().get("nodes", [])}
    hits: list[RetrievedKnowledge] = []
    for seed in seeds:
        node = nodes[seed]
        hits.append(RetrievedKnowledge(
            id=f"graph:{seed}", source="knowledge_graph", text=node["label"], score=8.0,
            topic=seed, module=context.active_module, level=context.active_level,
            provenance=f"knowledge_graph:{seed}",
        ))
    for item in traverse_graph(seeds, context, intent, max_depth=max_depth):
        hits.append(RetrievedKnowledge(
            id=f"graph:{item['id']}", source="knowledge_graph",
            text=f"{nodes[item['path'][-2]]['label']} —{item['relation']}→ {item['label']}",
            score=6.0 - item["depth"], topic=item["id"], module=context.active_module,
            level=context.active_level, provenance=item["provenance"],
        ))
    unique: dict[str, RetrievedKnowledge] = {}
    for hit in hits:
        if hit.id not in unique or hit.score > unique[hit.id].score:
            unique[hit.id] = hit
    return sorted(unique.values(), key=lambda hit: (-hit.score, hit.id))[:limit]


def related_concepts_for(context: TutorContext, intent: str, issue_codes: list[str] | None = None) -> list[str]:
    question = " ".join([context.current_concept or "", *(issue_codes or [])])
    hits = retrieve_graph(question, context, intent, limit=5)
    return [hit.text.split("→")[-1].strip() for hit in hits]
