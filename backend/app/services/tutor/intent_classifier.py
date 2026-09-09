from app.models.tutor_models import TutorContext


def classify_intent(message: str, context: TutorContext) -> str:
    text = message.lower()

    if any(word in text for word in ["código", "codigo", "gpio_num", "ledc_timer", "define", "línea", "linea"]):
        return "code_explanation"
    if context.validation_status == "error" or any(word in text for word in ["error", "inválido", "invalido", "no compatible"]):
        return "validation_error_explanation"
    if any(word in text for word in ["pista", "ayuda", "no entiendo", "qué hago", "que hago"]):
        return "practice_hint"
    if context.evaluation_result == "review" or any(word in text for word in ["repasar", "repaso", "fallé", "falle"]):
        return "review_suggestion"
    if any(word in text for word in ["evaluación", "evaluacion", "respuesta", "pregunta"]):
        return "evaluation_hint"
    if any(word in text for word in ["qué es", "que es", "por qué", "por que", "cómo", "como", "funciona", "significa"]):
        return "concept_explanation"

    allowed_terms = [
        "gpio",
        "adc",
        "pwm",
        "esp32",
        "pin",
        "led",
        "potenciómetro",
        "potenciometro",
        "duty",
        "frecuencia",
        "resolución",
        "resolucion",
        "high",
        "low",
        "código",
        "codigo",
        "señal",
        "senal",
        "digital",
        "analógica",
        "analogica",
        "física",
        "fisica",
        "representación",
        "representacion",
        "voltaje",
        "corriente",
        "resistencia",
        "interrupción",
        "interrupcion",
        "rebote",
        "muestreo",
        "conversión",
        "conversion",
        "ledc",
        "timer",
        "pullup",
        "pull-up",
        "pull-down",
        "pulldown",
        "flotante",
        "entrada",
        "salida",
        "pulsador",
        "actuador",
        "bits",
        "nivel",
        "niveles",
        "rango",
        "raw",
        "canal",
        "adc1",
        "adc2",
        "ciclo",
        "ciclos",
        "adaptación",
        "adaptacion",
        "escala",
        "mapeo",
        "brillo",
    ]
    if not any(term in text for term in allowed_terms):
        return "out_of_scope"

    return "concept_explanation"
