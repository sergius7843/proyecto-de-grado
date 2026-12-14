import json
from functools import lru_cache
from typing import Any

from app.models.tutor_models import RetrievedKnowledge, TutorContext, TutorHistoryTurn
from app.runtime_paths import data_dir
from app.services import pin_catalog_service, practice_service
from app.services.tutor.code_trace_matcher import match_code_trace
from app.services.tutor.knowledge_graph_service import retrieve_graph
from app.services.tutor.rule_engine import list_rules, rule_scope
from app.services.tutor.scope_service import is_follow_up
from app.services.tutor.text_utils import normalize_text, tokenize


DATA_DIR = data_dir()


@lru_cache
def _controlled_corpus() -> list[dict[str, Any]]:
    with (DATA_DIR / "tutor_knowledge.json").open(encoding="utf-8") as file:
        return json.load(file)


@lru_cache
def _decision_corpus() -> list[dict[str, Any]]:
    with (DATA_DIR / "tutor_decision_trees.json").open(encoding="utf-8") as file:
        data = json.load(file)
    items: list[dict[str, Any]] = []
    for item_id, item in data.items():
        conditions = " ".join(item.get("conditions", []))
        module = next((module for module in ("signals", "gpio", "adc", "pwm") if f"{module}" in conditions), None)
        level = next((level for level in ("S1", "S2", "G1", "G2", "G3", "A1", "A2", "A3", "P1", "P2", "P3") if level in conditions), None)
        practice_id = conditions.split("active_practice_id == ", 1)[1].split()[0] if "active_practice_id == " in conditions else None
        items.append({
            "id": f"decision:{item_id}", "source": "decision_knowledge", "topic": item_id,
            "module": module, "level": level, "practice_id": practice_id,
            "aliases": conditions.replace("message mentions", " ").replace("or", " ").split(),
            "text": item["response"],
        })
    return items


def _scope_allows(item: dict[str, Any], context: TutorContext, intent: str) -> bool:
    module = item.get("module")
    level = item.get("level")
    practice_id = item.get("practice_id")
    cross_adc_pwm = intent == "comparison" or (context.active_module == "pwm" and context.active_level == "P3")
    if module and context.active_module and module != context.active_module:
        if not (cross_adc_pwm and {module, context.active_module} <= {"adc", "pwm"}):
            return False
    if level and context.active_level and level != context.active_level:
        return False
    if practice_id and practice_id != context.active_practice_id:
        return False
    return True


def _lexical_score(question: str, aliases: list[str], text: str) -> float:
    normalized_question = normalize_text(question)
    query_tokens = set(tokenize(question, remove_stopwords=True))
    score = 0.0
    for alias in aliases:
        normalized_alias = normalize_text(str(alias))
        alias_tokens = set(tokenize(str(alias), remove_stopwords=True))
        if normalized_alias and normalized_alias in normalized_question:
            score += 12.0 + min(len(alias_tokens), 3)
        elif alias_tokens and alias_tokens <= query_tokens:
            score += 7.0 + min(len(alias_tokens), 3)
        else:
            score += len(query_tokens & alias_tokens) * 1.5
    text_tokens = set(tokenize(text, remove_stopwords=True))
    score += min(len(query_tokens & text_tokens), 5) * 0.8
    return score


def _corpus_candidates(question: str, context: TutorContext, intent: str) -> list[RetrievedKnowledge]:
    candidates: list[RetrievedKnowledge] = []
    source_items = [*_controlled_corpus(), *_decision_corpus()]
    for item in source_items:
        if not _scope_allows(item, context, intent):
            continue
        lexical = _lexical_score(question, [*item.get("aliases", []), *item.get("keywords", [])], item["text"])
        if lexical <= 0:
            continue
        score = lexical
        score += min(float(item.get("priority", 0)), 10) * 0.2
        if item.get("module") == context.active_module:
            score += 5
        if item.get("level") == context.active_level:
            score += 5
        if item.get("practice_id") == context.active_practice_id and item.get("practice_id"):
            score += 5
        candidates.append(RetrievedKnowledge(
            id=item["id"], source=item["source"], text=item["text"], score=score,
            topic=item["topic"], module=item.get("module"), level=item.get("level"),
            practice_id=item.get("practice_id"), provenance=f"{item['source']}:{item['id']}",
        ))

    for rule in list_rules():
        scope = rule_scope(rule)
        rule_item = {
            "module": scope["modules"][0] if len(scope["modules"]) == 1 else None,
            "level": scope["levels"][0] if scope["levels"] else None,
            "practice_id": None,
        }
        if not _scope_allows(rule_item, context, intent):
            continue
        lexical = _lexical_score(question, rule.get("trigger_phrases", []), rule["base_response"])
        if lexical < 3:
            continue
        candidates.append(RetrievedKnowledge(
            id=f"rule:{rule['id']}", source="tutor_rule", text=rule["base_response"],
            score=lexical + 3, topic=rule["id"], module=rule_item["module"],
            level=rule_item["level"], provenance=f"tutor_rules:{rule['id']}",
        ))
    return candidates


def _context_candidates(question: str, context: TutorContext) -> list[RetrievedKnowledge]:
    candidates: list[RetrievedKnowledge] = []
    if context.active_practice_id:
        practice = practice_service.get_practice(context.active_practice_id)
        if practice:
            text = " ".join([practice.objective, practice.expected_result, *practice.tutor_hints])
            candidates.append(RetrievedKnowledge(
                id=f"practice:{practice.id}", source="practice", text=text,
                score=18.0 + _lexical_score(question, [*practice.tutor_hints, *practice.related_concepts], text),
                topic=practice.id, module=practice.peripheral, level=context.active_level,
                practice_id=practice.id, provenance=f"practices:{practice.id}",
            ))
    trace_match = match_code_trace(question, context.code_trace)
    if trace_match:
        item = trace_match.item
        candidates.append(RetrievedKnowledge(
            id=f"trace:{item.parameter}", source="code_trace",
            text=f"{item.code_reference}: {item.label} = {item.value}. {item.explanation}",
            score=50 + trace_match.score, topic=item.parameter, module=context.active_module,
            level=context.active_level, practice_id=context.active_practice_id,
            provenance=trace_match.provenance,
        ))
    pin_numbers = [context.selected_pin, context.pwm_pin, context.adc_pin]
    for gpio in dict.fromkeys(number for number in pin_numbers if number is not None):
        pin = pin_catalog_service.find_by_gpio(gpio)
        if not pin:
            continue
        restrictions = pin.get("restrictions", [])
        text = f"GPIO {gpio}; capacidades: {', '.join(pin.get('capabilities', []))}; restricciones: {', '.join(restrictions) or 'ninguna registrada'}."
        lexical = _lexical_score(question, [f"gpio {gpio}", "pin", *pin.get("aliases", [])], text)
        if lexical:
            candidates.append(RetrievedKnowledge(
                id=f"pin:gpio{gpio}", source="pin_catalog", text=text, score=lexical + 8,
                topic="pin_restrictions", module=context.active_module, level=context.active_level,
                practice_id=context.active_practice_id, provenance=f"pins_esp32:gpio{gpio}",
            ))
    return candidates


def retrieve(
    question: str,
    context: TutorContext,
    intent: str,
    history: list[TutorHistoryTurn] | None = None,
    *,
    top_k: int = 5,
) -> list[RetrievedKnowledge]:
    recent = history or []
    expanded_query = question
    if recent and is_follow_up(question):
        expanded_query = " ".join([turn.user for turn in recent[-2:]] + [question])
    candidates = _corpus_candidates(expanded_query, context, intent)
    candidates.extend(_context_candidates(question, context))
    candidates.extend(retrieve_graph(expanded_query, context, intent, limit=6))
    unique: dict[str, RetrievedKnowledge] = {}
    for candidate in candidates:
        if candidate.id not in unique or candidate.score > unique[candidate.id].score:
            unique[candidate.id] = candidate
    return sorted(unique.values(), key=lambda item: (-item.score, item.id))[: max(3, min(top_k, 5))]
