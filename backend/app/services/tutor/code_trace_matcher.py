from dataclasses import dataclass

from app.models.codegen_models import CodeTraceItem
from app.services.tutor.text_utils import normalize_text, tokenize


PARAMETER_ALIASES: dict[str, set[str]] = {
    "duty_percent": {"duty", "ciclo de trabajo", "porcentaje", "brillo"},
    "pwm_frequency_hz": {"frecuencia", "hz", "ciclos por segundo"},
    "frequency_hz": {"frecuencia", "hz", "ciclos por segundo"},
    "pwm_resolution_bits": {"resolución pwm", "bits pwm", "resolucion"},
    "resolution_bits": {"resolución", "bits", "resolucion adc"},
    "pin": {"pin", "gpio"},
    "pwm_pin": {"pin pwm", "gpio pwm", "salida pwm"},
    "adc_pin": {"pin adc", "gpio adc", "entrada adc"},
    "adc_channel": {"canal", "canal adc", "adc1_channel"},
    "input_mode": {"input_pullup", "pullup", "modo de entrada"},
}


@dataclass(frozen=True)
class TraceMatch:
    item: CodeTraceItem
    score: int
    provenance: str


def _aliases(item: CodeTraceItem) -> set[str]:
    parameter = normalize_text(item.parameter)
    aliases = set(PARAMETER_ALIASES.get(parameter, set()))
    aliases.add(item.parameter.replace("_", " "))
    aliases.add(item.label)
    if "duty" in parameter:
        aliases.update(PARAMETER_ALIASES["duty_percent"])
    if "frequency" in parameter or "frecuencia" in parameter:
        aliases.update(PARAMETER_ALIASES["frequency_hz"])
    return {normalize_text(alias) for alias in aliases if alias}


def match_code_trace(question: str, trace: list[CodeTraceItem]) -> TraceMatch | None:
    query = normalize_text(question)
    query_tokens = set(tokenize(question, remove_stopwords=True))
    ranked: list[TraceMatch] = []
    for item in trace:
        score = 0
        for alias in _aliases(item):
            alias_tokens = set(tokenize(alias, remove_stopwords=True))
            if alias and alias in query:
                score = max(score, 100 + len(alias_tokens) * 5)
            elif alias_tokens and alias_tokens <= query_tokens:
                score = max(score, 60 + len(alias_tokens) * 5)
        parameter_tokens = set(tokenize(item.parameter.replace("_", " "), remove_stopwords=True))
        label_tokens = set(tokenize(item.label, remove_stopwords=True))
        score += len(query_tokens & parameter_tokens) * 8
        score += len(query_tokens & label_tokens) * 4
        if score:
            ranked.append(TraceMatch(item=item, score=score, provenance=f"code_trace:{item.parameter}:{item.code_reference}"))
    if not ranked:
        return None
    ranked.sort(key=lambda match: (-match.score, match.item.parameter, match.item.code_reference))
    return ranked[0]
