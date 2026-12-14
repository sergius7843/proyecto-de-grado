from app.models.tutor_models import RetrievedKnowledge, TutorContext, TutorHistoryTurn
from app.services.tutor.text_utils import normalize_text


def limit_words(text: str, max_words: int) -> str:
    words = text.strip().split()
    if len(words) <= max_words:
        return text.strip()
    return " ".join(words[:max_words]).rstrip(".,;") + "."


def fallback_response(
    intent: str,
    context: TutorContext,
    question: str = "",
    retrieved: list[RetrievedKnowledge] | None = None,
    history: list[TutorHistoryTurn] | None = None,
) -> tuple[str, list[str]]:
    text = normalize_text(question)
    if intent == "out_of_scope":
        return (
            "Ese tema está fuera del alcance de este asistente. Puedo ayudarte con Señales, GPIO, ADC, PWM y las prácticas ESP32 del entorno.",
            ["Volver al módulo actual"],
        )

    if context.active_module == "adc" and context.active_level == "A2":
        if "1023" in text:
            return (
                "El máximo es 1023 con 10 bits porque hay 2^10 = 1024 niveles, numerados desde 0 hasta 1023.",
                ["Comparar con 12 bits", "Revisar niveles y rango"],
            )
        if "4095" in text or "voltio" in text:
            return (
                "4095 no significa voltios. Es el valor raw máximo de una escala ADC de 12 bits: 4096 niveles numerados de 0 a 4095.",
                ["Distinguir lectura raw y voltaje", "Revisar la resolución"],
            )

    if retrieved and question:
        best = next((item for item in retrieved if item.source != "knowledge_graph" and len(item.text.split()) >= 8), None)
        if best:
            return (best.text, ["Relacionar la explicación con el contexto actual"])

    if context.active_module == "signals":
        if context.active_level == "S2":
            return (
                "Distingue primero la magnitud física de su representación: el voltaje es la señal de entrada y el ADC produce un número digital que la aproxima.",
                ["Mueve el potenciómetro virtual", "Compara voltaje y valor digital"],
            )
        return (
            "Observa si la señal usa estados discretos o puede tomar valores intermedios. Una señal digital puede permanecer estable en HIGH o LOW y seguir siendo digital.",
            ["Cambia HIGH y LOW", "Mueve el control analógico"],
        )

    if context.active_module == "gpio" and context.active_level in {"G1", "G2", "G3"}:
        if intent == "validation_error_explanation" and context.validation_issues:
            issue = context.validation_issues[0]
            explanation = issue.educational_explanation or issue.message
            action = issue.suggested_action or "Corrige el parámetro marcado y vuelve a validar."
            return (f"{issue.message} {explanation}", [action])
        if intent == "code_explanation":
            return (
                "Puedo explicar el fragmento generado mediante su trazabilidad. Revisa cómo el pin, el modo y el estado seleccionados aparecen en las líneas resaltadas.",
                ["Revisar la relación configuración-código"],
            )
        if context.active_level == "G1":
            return (
                "Sigue la dirección de la información respecto al ESP32: si recibe un estado, el GPIO es entrada; si controla un componente, es salida. Comprueba también que el pin tenga la capacidad requerida.",
                ["Comparar LED y pulsador", "Revisar el pinout"],
            )
        if context.active_level == "G2":
            return (
                "Primero identifica si la conexión es activa en HIGH o activa en LOW. El código fija el estado lógico; la conexión determina si ese estado enciende o apaga el LED.",
                ["Registrar una predicción", "Comparar ambas conexiones"],
            )
        return (
            "Observa qué referencia mantiene estable la entrada. Con INPUT_PULLUP, el GPIO sigue siendo entrada: normalmente lee HIGH y cambia a LOW cuando el pulsador lo conecta a GND.",
            ["Comparar pulsador libre y presionado", "Revisar la polarización"],
        )

    if context.active_module == "adc" and context.active_level in {"A1", "A2", "A3"}:
        if intent == "validation_error_explanation" and context.validation_issues:
            issue = context.validation_issues[0]
            explanation = issue.educational_explanation or issue.message
            action = issue.suggested_action or "Corrige el parámetro marcado y vuelve a validar."
            return (f"{issue.message} {explanation}", [action])
        if intent == "code_explanation":
            return (
                "Revisa la trazabilidad de la práctica: muestra dónde aparecen en el código los parámetros pertinentes al nivel actual sin generar código nuevo.",
                ["Abrir la relación configuración-código"],
            )
        if context.active_level == "A1":
            return (
                "El potenciómetro representa una entrada física variable. El ADC la convierte en una lectura raw digital: ambas están relacionadas, pero la señal y el número no son lo mismo.",
                ["Mover la entrada normalizada", "Comparar señal y lectura"],
            )
        if context.active_level == "A2":
            resolution = context.resolution_bits or 12
            levels = context.adc_levels or 2 ** resolution
            maximum = context.digital_max if context.digital_max is not None else levels - 1
            return (
                f"Con {resolution} bits hay {levels} niveles y un rango digital de 0 a {maximum}. Más bits mejoran la representación; no aumentan el voltaje de entrada.",
                ["Comparar otra resolución", "Mantener la misma entrada"],
            )
        return (
            "Para esta práctica debes elegir un GPIO asociado a ADC1. El número del GPIO identifica el pin y el canal ADC identifica su entrada interna; por eso pueden ser diferentes. ADC2 queda fuera del alcance formal.",
            ["Consultar el pinout ADC1", "Revisar GPIO, unidad y canal"],
        )

    if context.active_module == "pwm" and context.active_level in {"P1", "P2", "P3"}:
        if intent == "validation_error_explanation" and context.validation_issues:
            issue = context.validation_issues[0]
            explanation = issue.educational_explanation or issue.message
            action = issue.suggested_action or "Corrige el parámetro marcado y vuelve a validar."
            return (f"{issue.message} {explanation}", [action])
        if intent == "code_explanation":
            return (
                "La trazabilidad muestra cómo los parámetros pertinentes del nivel llegan a las constantes, configuraciones y actualizaciones de la plantilla, sin generar código libre.",
                ["Revisar la relación configuración-código"],
            )
        if context.active_level == "P1":
            duty = context.duty_percent if context.duty_percent is not None else 50
            return (
                f"PWM sigue siendo una señal digital entre HIGH y LOW. Con {duty:g} % de duty, permanece aproximadamente esa proporción de cada ciclo en HIGH; no fija un voltaje intermedio.",
                ["Comparar la anchura de los pulsos", "Probar otro duty"],
            )
        if context.active_level == "P2":
            resolution = context.pwm_resolution_bits or 8
            levels = context.pwm_levels or 2 ** resolution
            return (
                f"Duty controla la proporción HIGH, frecuencia los ciclos por segundo y resolución los pasos de ajuste. Con {resolution} bits hay {levels} niveles; ni más frecuencia ni más resolución equivalen automáticamente a más brillo.",
                ["Cambiar un parámetro a la vez", "Validar la combinación"],
            )
        return (
            "Sigue la cadena potenciómetro → ADC1 → adaptación de escala → PWM → LED. El ADC aporta una lectura; el programa la adapta al rango de duty y el GPIO PWM produce la salida digital modulada.",
            ["Comparar ADC raw y PWM raw", "Revisar ambos GPIO"],
        )

    if intent == "code_explanation":
        return (
            "Puedo explicar el código usando la trazabilidad generada. Selecciona una línea o pregunta por el parámetro que aparece en el código.",
            ["Revisar la trazabilidad configuración-código"],
        )
    if intent == "validation_error_explanation":
        if context.validation_issues:
            issue = context.validation_issues[0]
            explanation = issue.educational_explanation or issue.message
            action = issue.suggested_action or "Corrige el parámetro marcado y vuelve a validar."
            return (f"{issue.message} {explanation}", [action])
        return ("Revisa el panel de validación. Si hay un error, corrige primero el pin o el parámetro marcado.", ["Volver a validar"])
    if intent == "practice_hint":
        return ("Cambia un parámetro a la vez y observa la visualización. Relaciona lo que eliges con el pin, la señal y el código generado.", ["Observar visualización", "Validar configuración"])
    if intent == "evaluation_hint":
        return ("Piensa en el concepto clave del nivel y observa la señal. No busques memorizar: relaciona el comportamiento físico con el parámetro.", ["Repasar concepto", "Mirar visualización"])
    if intent == "review_suggestion":
        return ("Te conviene repasar el concepto del módulo activo, usar la visualización y luego intentar de nuevo la mini evaluación.", ["Repasar módulo", "Pedir una pista"])
    return ("Puedo ayudarte principalmente con Señales, GPIO, ADC, PWM o la práctica actual. Si quieres, revisamos lo que estás trabajando ahora.", ["Volver al contenido activo"])
