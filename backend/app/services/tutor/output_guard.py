import re
from dataclasses import dataclass

from app.models.tutor_models import TutorContext
from app.services import pin_catalog_service
from app.services.tutor.text_utils import normalize_text


@dataclass(frozen=True)
class GuardResult:
    accepted: bool
    status: str
    reason: str | None = None


def validate_output(answer: str, context: TutorContext, intent: str, *, max_words: int) -> GuardResult:
    text = answer.strip()
    normalized = normalize_text(text)
    if not text:
        return GuardResult(False, "rejected_empty", "respuesta vacía")
    if len(text.split()) > max_words:
        return GuardResult(False, "rejected_length", "supera el límite de palabras")
    if "```" in text or "#include" in normalized or "void app_main" in normalized or "cmakelists" in normalized:
        return GuardResult(False, "rejected_free_code", "incluye código libre")

    if intent != "comparison" and not (context.active_module == "pwm" and context.active_level == "P3"):
        contamination = {
            "adc": ("pwm", "duty", "ledc"),
            "gpio": ("resolucion adc", "duty", "ledc"),
            "pwm": ("canal adc", "adc1_channel", "lectura raw adc"),
        }
        if any(term in normalized for term in contamination.get(context.active_module or "", ())):
            return GuardResult(False, "rejected_scope", "mezcla otro módulo fuera del alcance")

    if context.validation_status == "error" and any(
        phrase in normalized for phrase in ("configuracion es valida", "todo esta correcto", "puedes generar sin corregir")
    ):
        return GuardResult(False, "rejected_validation", "contradice el estado de validación")
    if "pwm es analog" in normalized or "pwm genera un voltaje analog" in normalized:
        return GuardResult(False, "rejected_contradiction", "contradice la naturaleza digital de PWM")
    if "pwm es un sistema de control de voltaje" in normalized:
        return GuardResult(False, "rejected_contradiction", "define PWM como control de voltaje")
    if "niveles de senal analogica" in normalized:
        return GuardResult(False, "rejected_contradiction", "confunde niveles digitales con la señal analógica")
    if "frecuencia" in normalized and re.search(r"permanece\w*\s+(?:en\s+)?high\s+.*mas\s+tiempo|high\s+durante\s+mas\s+tiempo", normalized):
        return GuardResult(False, "rejected_contradiction", "atribuye más tiempo HIGH al aumento de frecuencia")
    if context.active_module == "adc" and "raw" in normalized and re.search(
        r"\d+(?:[.,]\d+)?\s*(?:v\b|volt(?:io|ios|s)?\b)", text, re.IGNORECASE
    ):
        return GuardResult(False, "rejected_unsupported_value", "inventa una conversión voltaje-raw")
    if context.active_module == "adc" and re.search(r"adc\s+es\s+un\s+amplificador", normalized):
        return GuardResult(False, "rejected_contradiction", "define incorrectamente ADC")
    if context.adc_unit == "ADC2" and "adc2" in normalized and any(term in normalized for term in ("sin problema", "totalmente compatible", "recomendado")):
        return GuardResult(False, "rejected_restriction", "ignora la restricción ADC2")

    for gpio_text in re.findall(r"\bgpio\s*(\d{1,2})\b", normalized):
        gpio = int(gpio_text)
        pin = pin_catalog_service.find_by_gpio(gpio)
        if pin is None:
            return GuardResult(False, "rejected_pin", f"GPIO {gpio} no existe en el catálogo")
        capabilities = set(pin.get("capabilities", []))
        nearby = normalized[max(0, normalized.find(f"gpio {gpio}") - 40):normalized.find(f"gpio {gpio}") + 80]
        if ("pwm" in nearby or "salida" in nearby) and "digitalOutput" not in capabilities:
            return GuardResult(False, "rejected_pin", f"GPIO {gpio} no admite salida")
        if "adc" in nearby and "adc" not in capabilities:
            return GuardResult(False, "rejected_pin", f"GPIO {gpio} no admite ADC")
    return GuardResult(True, "accepted")
