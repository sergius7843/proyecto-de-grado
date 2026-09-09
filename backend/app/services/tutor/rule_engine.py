import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from app.models.tutor_models import TutorContext

DATA_DIR = Path(__file__).resolve().parents[2] / "data"


@lru_cache
def list_rules() -> list[dict[str, Any]]:
    with (DATA_DIR / "tutor_rules.json").open(encoding="utf-8") as file:
        return json.load(file)


def find_rule(message: str, intent: str, context: TutorContext) -> dict[str, Any] | None:
    text = message.lower()
    rules = list_rules()

    def applies_to_context(rule: dict[str, Any]) -> bool:
        level_prefix = rule["id"].split("-", 1)[0]
        if level_prefix in {"S1", "S2", "G1", "G2", "G3", "A1", "A2", "A3", "P1", "P2", "P3"}:
            return context.active_level == level_prefix
        if rule["id"] == "PWM_IS_NOT_ANALOG":
            return context.active_module == "pwm"
        if rule["id"] == "ADC_READING_IS_NOT_VOLTAGE_DIRECTLY":
            return context.active_module == "adc" and context.active_level not in {"A1", "A2", "A3"}
        if rule["id"] == "INPUT_PULLUP_INVERTS_BUTTON_LOGIC":
            return context.active_module == "gpio" and context.active_level == "G3"
        return True

    for rule in rules:
        if not applies_to_context(rule):
            continue
        trigger_codes = set(rule.get("trigger_codes", []))
        trigger_fields = set(rule.get("trigger_fields", []))
        for issue in context.validation_issues:
            if issue.code in trigger_codes and (not trigger_fields or issue.field in trigger_fields):
                return rule
        if context.recent_error and context.recent_error in set(rule.get("trigger_recent_errors", [])):
            return rule

    if context.active_module == "gpio" and context.active_level in {"G1", "G2", "G3"}:
        contextual_rule = next(
            (
                rule
                for rule in rules
                if rule["id"].startswith(f"{context.active_level}-")
                and any(phrase in text for phrase in rule.get("trigger_phrases", []))
            ),
            None,
        )
        if contextual_rule:
            return contextual_rule

    if context.active_module == "adc" and context.active_level in {"A1", "A2", "A3"}:
        contextual_rule = next(
            (
                rule
                for rule in rules
                if rule["id"].startswith(f"{context.active_level}-")
                and any(phrase in text for phrase in rule.get("trigger_phrases", []))
            ),
            None,
        )
        if contextual_rule:
            return contextual_rule

    if context.active_module == "pwm" and context.active_level in {"P1", "P2", "P3"}:
        contextual_rule = next(
            (
                rule
                for rule in rules
                if rule["id"].startswith(f"{context.active_level}-")
                and any(phrase in text for phrase in rule.get("trigger_phrases", []))
            ),
            None,
        )
        if contextual_rule:
            return contextual_rule

    if context.active_module == "pwm" and "pwm" in text and any(word in text for word in ["analógica", "analogica", "analógico", "analogico"]):
        return next((rule for rule in rules if rule["id"] == "PWM_IS_NOT_ANALOG"), None)

    if context.active_module == "adc" and context.active_level not in {"A1", "A2", "A3"} and "adc" in text and any(word in text for word in ["voltaje", "número", "numero", "lectura"]):
        return next((rule for rule in rules if rule["id"] == "ADC_READING_IS_NOT_VOLTAGE_DIRECTLY"), None)

    if not (context.active_module == "gpio" and context.active_level in {"G1", "G2", "G3"}) and any(
        word in text for word in ["input_pullup", "pullup", "botón invertido", "boton invertido"]
    ):
        return next((rule for rule in rules if rule["id"] == "INPUT_PULLUP_INVERTS_BUTTON_LOGIC"), None)

    for rule in rules:
        if not applies_to_context(rule):
            continue
        if any(phrase in text for phrase in rule.get("trigger_phrases", [])):
            return rule

    if intent == "out_of_scope":
        return next((rule for rule in rules if rule["id"] == "OUT_OF_SCOPE_TOPIC"), None)
    if "codigo" in text or "código" in text:
        if "genera" in text or "hazme" in text or "escribe" in text:
            return next((rule for rule in rules if rule["id"] == "TUTOR_CANNOT_GENERATE_FREE_CODE"), None)

    return None
