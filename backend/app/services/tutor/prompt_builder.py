from app.models.tutor_models import TutorContext
from app.services.tutor.settings import settings

SYSTEM_PROMPT = """Eres el asistente inteligente contextual de ESP32 Lab para estudiantes de 6.º de secundaria técnica del área de electrónica.
Responde siempre en español claro, breve y pedagógico.
Tu alcance está limitado a GPIO, ADC, PWM, señales básicas, pines del ESP32, parámetros de prácticas, validaciones y código generado desde plantillas.
No generes código libre. No inventes capacidades de pines. No des soluciones completas de mini evaluaciones; ofrece pistas.
Si la pregunta sale del alcance, indícalo y sugiere consultar al docente.
Responde la pregunta concreta del estudiante usando el contexto y la respuesta base como fundamento.
Puedes ampliar la explicación con conocimiento técnico general confiable del dominio, pero no contradigas la validación, el catálogo de pines ni la respuesta base."""


def summarize_context(context: TutorContext) -> str:
    if context.active_module == "signals":
        return "\n".join(
            [
                f"Módulo: {context.active_module}",
                f"Nivel: {context.active_level or 'sin nivel'}",
                f"Objetivo: {context.objective or 'sin objetivo'}",
                f"Concepto actual: {context.current_concept or 'sin concepto'}",
                f"Error reciente: {context.recent_error or 'sin error reciente'}",
            ]
        )

    if context.active_module == "gpio" and context.active_level in {"G1", "G2", "G3"}:
        parts = [
            "Módulo: gpio",
            f"Nivel: {context.active_level}",
            f"Objetivo: {context.objective or 'sin objetivo'}",
            f"Concepto actual: {context.current_concept or 'sin concepto'}",
            f"Error reciente: {context.recent_error or 'sin error reciente'}",
        ]
        if context.selected_pin is not None:
            parts.append(f"Pin seleccionado: GPIO {context.selected_pin}")
        if context.active_level == "G1":
            parts.append(f"Modo seleccionado: {context.selected_mode or 'sin seleccionar'}")
        elif context.active_level == "G2":
            parts.extend(
                [
                    f"Tipo de conexión: {context.connection_type or 'sin seleccionar'}",
                    f"Estado GPIO: {context.gpio_state or 'sin seleccionar'}",
                    f"Predicción del estudiante: {context.student_prediction or 'sin predicción'}",
                    f"Estado esperado del componente: {context.expected_component_state or 'sin calcular'}",
                ]
            )
        else:
            parts.extend(
                [
                    f"Modo de entrada: {context.input_mode or 'sin seleccionar'}",
                    f"Estado del pulsador: {context.button_state or 'sin seleccionar'}",
                    f"Lectura esperada: {context.expected_reading or 'sin calcular'}",
                ]
            )
        if context.active_practice_id:
            parts.extend(
                [
                    f"Práctica: {context.active_practice_id}",
                    f"Parámetros: {context.selected_parameters}",
                    f"Estado de validación: {context.validation_status or 'sin validar'}",
                    f"Errores o advertencias: {[issue.message for issue in context.validation_issues]}",
                ]
            )
        return "\n".join(parts)

    if context.active_module == "adc" and context.active_level in {"A1", "A2", "A3"}:
        parts = [
            "Módulo: adc",
            f"Nivel: {context.active_level}",
            f"Objetivo: {context.objective or 'sin objetivo'}",
            f"Concepto actual: {context.current_concept or 'sin concepto'}",
            f"Error reciente: {context.recent_error or 'sin error reciente'}",
            f"Estado de actividad: {context.last_user_action or 'sin acción registrada'}",
        ]
        if context.active_level == "A1":
            parts.extend(
                [
                    f"Entrada normalizada: {context.normalized_input if context.normalized_input is not None else 'sin entrada'}%",
                    f"Lectura raw didáctica: {context.raw_value if context.raw_value is not None else 'sin lectura'}",
                ]
            )
        elif context.active_level == "A2":
            parts.extend(
                [
                    f"Resolución: {context.resolution_bits or 'sin seleccionar'} bits",
                    f"Cantidad de niveles: {context.adc_levels if context.adc_levels is not None else 'sin calcular'}",
                    f"Rango digital: {context.digital_min if context.digital_min is not None else '?'}–{context.digital_max if context.digital_max is not None else '?'}",
                    f"Entrada normalizada: {context.normalized_input if context.normalized_input is not None else 'sin entrada'}%",
                    f"Lectura representativa: {context.raw_value if context.raw_value is not None else 'sin lectura'}",
                ]
            )
        else:
            parts.extend(
                [
                    f"Pin seleccionado: GPIO {context.selected_pin}" if context.selected_pin is not None else "Pin seleccionado: sin pin",
                    f"Unidad ADC: {context.adc_unit or 'sin unidad'}",
                    f"Canal ADC: {context.adc_channel or 'sin canal'}",
                    f"Resolución: {context.resolution_bits or 'sin seleccionar'} bits",
                    f"Estado de validación: {context.validation_status or 'sin validar'}",
                    f"Errores o advertencias: {[issue.message for issue in context.validation_issues]}",
                ]
            )
        if context.active_practice_id:
            parts.extend(
                [
                    f"Práctica: {context.active_practice_id}",
                    f"Parámetros relevantes: {context.selected_parameters}",
                    f"Trazabilidad disponible: {[item.code_reference for item in context.code_trace]}",
                ]
            )
        return "\n".join(parts)

    if context.active_module == "pwm" and context.active_level in {"P1", "P2", "P3"}:
        parts = [
            "Módulo: pwm",
            f"Nivel: {context.active_level}",
            f"Objetivo: {context.objective or 'sin objetivo'}",
            f"Concepto actual: {context.current_concept or 'sin concepto'}",
            f"Error reciente: {context.recent_error or 'sin error reciente'}",
            f"Duty: {context.duty_percent if context.duty_percent is not None else 'sin seleccionar'}%",
        ]
        if context.active_level == "P2":
            parts.extend(
                [
                    f"Pin PWM: GPIO {context.pwm_pin}" if context.pwm_pin is not None else "Pin PWM: sin pin",
                    f"Frecuencia: {context.pwm_frequency_hz or 'sin seleccionar'} Hz",
                    f"Resolución PWM: {context.pwm_resolution_bits or 'sin seleccionar'} bits",
                    f"Niveles PWM: {context.pwm_levels if context.pwm_levels is not None else 'sin calcular'}",
                    f"Duty raw: {context.pwm_raw_duty if context.pwm_raw_duty is not None else 'sin calcular'}",
                ]
            )
        elif context.active_level == "P3":
            parts.extend(
                [
                    f"Entrada ADC1: GPIO {context.adc_pin}" if context.adc_pin is not None else "Entrada ADC1: sin pin",
                    f"Unidad/canal: {context.adc_unit or 'sin unidad'} / {context.adc_channel or 'sin canal'}",
                    f"Resolución ADC: {context.adc_resolution_bits or 'sin seleccionar'} bits",
                    f"Entrada normalizada: {context.normalized_input if context.normalized_input is not None else 'sin entrada'}%",
                    f"ADC raw: {context.adc_raw_value if context.adc_raw_value is not None else 'sin calcular'}",
                    f"Salida PWM: GPIO {context.pwm_pin}" if context.pwm_pin is not None else "Salida PWM: sin pin",
                    f"Frecuencia PWM: {context.pwm_frequency_hz or 'sin seleccionar'} Hz",
                    f"Resolución PWM: {context.pwm_resolution_bits or 'sin seleccionar'} bits",
                    f"PWM raw adaptado: {context.pwm_raw_duty if context.pwm_raw_duty is not None else 'sin calcular'}",
                ]
            )
        if context.active_practice_id:
            parts.extend(
                [
                    f"Práctica: {context.active_practice_id}",
                    f"Parámetros relevantes: {context.selected_parameters}",
                    f"Estado de validación: {context.validation_status or 'sin validar'}",
                    f"Errores o advertencias: {[issue.message for issue in context.validation_issues]}",
                    f"Trazabilidad disponible: {[item.code_reference for item in context.code_trace]}",
                ]
            )
        return "\n".join(parts)

    parts = [
        f"Modo: {context.mode}",
        f"Módulo: {context.active_module or 'sin módulo'}",
        f"Nivel: {context.active_level or 'sin nivel'}",
        f"Práctica: {context.active_practice_id or 'sin práctica'}",
        f"Pin seleccionado: {context.selected_pin if context.selected_pin is not None else 'sin pin'}",
        f"Parámetros: {context.selected_parameters}",
        f"Estado de validación: {context.validation_status or 'sin validar'}",
        f"Errores o advertencias: {[issue.message for issue in context.validation_issues]}",
        f"Trazabilidad disponible: {[item.code_reference for item in context.code_trace]}",
    ]
    return "\n".join(parts)


def build_user_prompt(question: str, context: TutorContext, intent: str, related_concepts: list[str], base_response: str) -> str:
    return f"""Pregunta exacta del estudiante:
{question}

Contexto actual:
{summarize_context(context)}

Intención detectada:
{intent}

Conceptos relacionados:
{', '.join(related_concepts)}

Respuesta base controlada:
{base_response}

Tarea:
Responde directamente la pregunta exacta. Usa la respuesta base como punto de partida y amplíala cuando la pregunta necesite una explicación más profunda.
Mantén el nivel de secundaria técnica, relaciona la explicación con la práctica actual cuando sea útil y evita información que no puedas sostener con el contexto.
No generes código libre. Máximo {settings.max_response_words} palabras."""
