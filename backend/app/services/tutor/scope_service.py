from app.models.tutor_models import TutorContext, TutorHistoryTurn
from app.services.tutor.text_utils import normalize_text, tokenize


DOMAIN_TERMS = {
    "1023",
    "4095",
    "adc",
    "adc1",
    "adc2",
    "analogica",
    "analogico",
    "bits",
    "brillo",
    "canal",
    "ciclo",
    "codigo",
    "corriente",
    "digital",
    "duty",
    "entrada",
    "esp32",
    "frecuencia",
    "gpio",
    "high",
    "led",
    "ledc",
    "lectura",
    "low",
    "mapeo",
    "maximo",
    "muestreo",
    "nivel",
    "niveles",
    "pin",
    "potenciometro",
    "pull",
    "pulldown",
    "pullup",
    "pulsador",
    "pwm",
    "rango",
    "raw",
    "resistencia",
    "resolucion",
    "salida",
    "senal",
    "timer",
    "voltaje",
}

CONTEXTUAL_ACTION_TERMS = {
    "ayuda",
    "error",
    "explica",
    "funciona",
    "invalido",
    "pista",
    "represento",
    "repasar",
    "repaso",
}

KNOWN_OUT_OF_SCOPE = {"fotosintesis", "futbol", "historia", "literatura"}

FOLLOW_UP_PHRASES = {
    "y por que",
    "por que",
    "y como",
    "como asi",
    "explicame mas",
    "y eso",
}


def is_follow_up(question: str) -> bool:
    normalized = normalize_text(question)
    return normalized in FOLLOW_UP_PHRASES or (len(tokenize(question)) <= 4 and normalized.startswith(("y ", "por que", "como")))


def is_in_scope(question: str, context: TutorContext, history: list[TutorHistoryTurn] | None = None) -> bool:
    tokens = set(tokenize(question))
    if tokens & KNOWN_OUT_OF_SCOPE:
        return False
    if tokens & DOMAIN_TERMS:
        return True
    if context.active_module and tokens & CONTEXTUAL_ACTION_TERMS:
        return True
    if history and is_follow_up(question):
        previous = " ".join(f"{turn.user} {turn.assistant}" for turn in history[-3:])
        return bool(set(tokenize(previous)) & DOMAIN_TERMS)
    return False
