from app.models.tutor_models import TutorContext, TutorHistoryTurn
from app.services.tutor.scope_service import is_in_scope
from app.services.tutor.text_utils import normalize_text, tokenize


def classify_intent(message: str, context: TutorContext, history: list[TutorHistoryTurn] | None = None) -> str:
    text = normalize_text(message)
    tokens = set(tokenize(message))

    if not is_in_scope(message, context, history):
        return "out_of_scope"
    code_identifiers = {"codigo", "gpio_num", "ledc_timer", "define", "linea"}
    trace_parameters = {"duty", "frecuencia", "hz", "pin", "gpio", "resolucion", "canal"}
    if tokens & code_identifiers or ({"donde", "aparece", "configura"} & tokens and tokens & trace_parameters):
        return "code_explanation"
    if tokens & {"error", "invalido", "incompatible", "fallo"} or "no compatible" in text:
        return "validation_error_explanation"
    if tokens & {"pista", "ayuda"} or "no entiendo" in text or "que hago" in text:
        return "practice_hint"
    if tokens & {"repasar", "repaso", "falle"}:
        return "review_suggestion"
    if tokens & {"evaluacion", "respuesta"}:
        return "evaluation_hint"
    if "diferencia" in tokens or any(token.startswith("compar") for token in tokens) or "relacionan" in tokens or "relacion entre" in text:
        return "comparison"
    if "por que" in text and tokens & {"cambia", "falla", "funciona", "llega", "lee", "enciende", "apaga"}:
        return "diagnostic"
    if "que es" in text or "por que" in text or tokens & {"como", "funciona", "significa"}:
        return "concept_explanation"
    return "concept_explanation"
