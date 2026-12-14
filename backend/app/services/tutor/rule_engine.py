import json
from functools import lru_cache
from typing import Any

from app.models.tutor_models import TutorContext
from app.runtime_paths import data_dir
from app.services.tutor.text_utils import lexical_phrase_match, normalize_text, tokenize

DATA_DIR = data_dir()


@lru_cache
def list_rules() -> list[dict[str, Any]]:
    with (DATA_DIR / "tutor_rules.json").open(encoding="utf-8") as file:
        return json.load(file)


LEVELS = {"S1", "S2", "G1", "G2", "G3", "A1", "A2", "A3", "P1", "P2", "P3"}

VALIDATION_MODULES: dict[str, set[str]] = {
    "PIN_NOT_ADC_COMPATIBLE": {"adc", "pwm"},
    "ADC2_NOT_SUPPORTED": {"adc", "pwm"},
    "PIN_NOT_PWM_COMPATIBLE": {"pwm"},
    "PIN_INPUT_ONLY_FOR_OUTPUT": {"gpio", "pwm"},
    "PIN_BOOT_SENSITIVE_WARNING": {"gpio", "adc", "pwm"},
    "PIN_ADC2_WIFI_WARNING": {"adc", "pwm"},
    "UART0_WARNING": {"gpio", "adc", "pwm"},
    "DUTY_OUT_OF_RANGE": {"pwm"},
    "FREQUENCY_OUT_OF_RANGE": {"pwm"},
    "RESOLUTION_NOT_ALLOWED": {"adc", "pwm"},
    "PWM_FREQUENCY_RESOLUTION_INCOMPATIBLE": {"pwm"},
    "PINS_MUST_DIFFER": {"pwm"},
}


def rule_scope(rule: dict[str, Any]) -> dict[str, list[str]]:
    rule_id = rule["id"]
    prefix = rule_id.split("-", 1)[0]
    if prefix in LEVELS:
        module = {"S": "signals", "G": "gpio", "A": "adc", "P": "pwm"}[prefix[0]]
        return {"modules": [module], "levels": [prefix], "practices": []}
    if rule_id in VALIDATION_MODULES:
        return {"modules": sorted(VALIDATION_MODULES[rule_id]), "levels": [], "practices": []}
    if rule_id == "PWM_IS_NOT_ANALOG":
        return {"modules": ["pwm"], "levels": [], "practices": []}
    if rule_id == "ADC_READING_IS_NOT_VOLTAGE_DIRECTLY":
        return {"modules": ["adc"], "levels": [], "practices": []}
    if rule_id == "INPUT_PULLUP_INVERTS_BUTTON_LOGIC":
        return {"modules": ["gpio"], "levels": ["G3"], "practices": []}
    return {"modules": [], "levels": [], "practices": []}


def rule_applies_to_context(rule: dict[str, Any], context: TutorContext) -> bool:
    scope = rule_scope(rule)
    return (not scope["modules"] or context.active_module in scope["modules"]) and (
        not scope["levels"] or context.active_level in scope["levels"]
    )


def _with_metadata(rule: dict[str, Any], *, match_type: str, priority: int) -> dict[str, Any]:
    return {**rule, "scope": rule_scope(rule), "match_type": match_type, "priority": priority}


def _semantic_alias_match(rule_id: str, message: str) -> bool:
    tokens = set(tokenize(message, remove_stopwords=True))
    if rule_id == "PWM_IS_NOT_ANALOG":
        return "pwm" in tokens and bool(tokens & {"analogico", "analogica", "voltaje"})
    if rule_id == "ADC_READING_IS_NOT_VOLTAGE_DIRECTLY":
        return "adc" in tokens and bool(tokens & {"voltaje", "4095", "1023"})
    if rule_id == "INPUT_PULLUP_INVERTS_BUTTON_LOGIC":
        return bool(tokens & {"input_pullup", "pullup"})
    return False


def find_rule(message: str, intent: str, context: TutorContext) -> dict[str, Any] | None:
    rules = list_rules()

    if intent == "out_of_scope":
        rule = next((item for item in rules if item["id"] == "OUT_OF_SCOPE_TOPIC"), None)
        return _with_metadata(rule, match_type="scope", priority=10_000) if rule else None

    if intent == "validation_error_explanation":
        for index, rule in enumerate(rules):
            if not rule_applies_to_context(rule, context):
                continue
            trigger_codes = set(rule.get("trigger_codes", []))
            trigger_fields = set(rule.get("trigger_fields", []))
            for issue in context.validation_issues:
                if issue.code in trigger_codes and (not trigger_fields or issue.field in trigger_fields):
                    return _with_metadata(rule, match_type="technical_validation", priority=9_000 - index)

    for index, rule in enumerate(rules):
        if not rule_applies_to_context(rule, context):
            continue
        if context.recent_error and context.recent_error in set(rule.get("trigger_recent_errors", [])):
            return _with_metadata(rule, match_type="recent_misconception", priority=8_000 - index)

    matches: list[tuple[int, int, dict[str, Any]]] = []
    for index, rule in enumerate(rules):
        if not rule_applies_to_context(rule, context):
            continue
        phrases = rule.get("trigger_phrases", [])
        if not any(lexical_phrase_match(message, phrase) for phrase in phrases) and not _semantic_alias_match(rule["id"], message):
            continue
        scope = rule_scope(rule)
        specificity = 300 if context.active_level in scope["levels"] else 200 if context.active_module in scope["modules"] else 100
        matches.append((specificity, -index, rule))

    if matches:
        specificity, negative_index, rule = max(matches, key=lambda item: (item[0], item[1]))
        return _with_metadata(rule, match_type="lexical", priority=5_000 + specificity + negative_index)

    text = normalize_text(message)
    if intent == "code_explanation" and any(phrase in text for phrase in ["genera codigo", "hazme codigo", "escribe codigo", "programa completo"]):
        rule = next((item for item in rules if item["id"] == "TUTOR_CANNOT_GENERATE_FREE_CODE"), None)
        return _with_metadata(rule, match_type="safety", priority=9_500) if rule else None
    return None
