from app.models.tutor_models import TutorContext


def evaluate_tree(message: str, intent: str, context: TutorContext) -> str | None:
    text = message.lower()

    if context.active_module == "pwm" and context.active_level == "P1" and any(word in text for word in ["pwm", "duty", "ciclo", "high", "analógica", "analogica", "brillo"]):
        duty = context.duty_percent
        if duty is not None:
            return f"Con {duty:g} % de duty, la salida permanece aproximadamente esa proporción de cada ciclo en HIGH. Continúa siendo digital y alterna entre HIGH y LOW; un duty mayor suele aumentar el brillo percibido en esta práctica."
        return "Selecciona un duty y observa qué fracción de cada ciclo permanece en HIGH. PWM no fija un voltaje analógico intermedio."

    if context.active_module == "pwm" and context.active_level == "P2" and any(word in text for word in ["duty", "frecuencia", "resolución", "resolucion", "bits", "ciclos", "brillo"]):
        resolution = context.pwm_resolution_bits or 8
        levels = context.pwm_levels or 2 ** resolution
        return f"En el estado actual, duty es {context.duty_percent if context.duty_percent is not None else '?'} %, frecuencia {context.pwm_frequency_hz or '?'} Hz y resolución {resolution} bits ({levels} niveles). Son propiedades distintas: proporción HIGH, ciclos por segundo y pasos de ajuste."

    if context.active_module == "pwm" and context.active_level == "P3" and any(word in text for word in ["adc", "pwm", "potenciómetro", "potenciometro", "adapta", "escala", "cadena", "led"]):
        if context.adc_raw_value is not None and context.pwm_raw_duty is not None:
            duty = context.duty_percent if context.duty_percent is not None else 0
            return f"La cadena actual mide ADC raw {context.adc_raw_value}, lo adapta a {duty:g} % de duty y obtiene PWM raw {context.pwm_raw_duty}. ADC y PWM usan funciones y GPIO distintos."
        return "Sigue potenciómetro → ADC1 → adaptación → PWM → LED. La adaptación relaciona posiciones relativas cuando los rangos raw son diferentes."

    if context.active_module == "adc" and context.active_level == "A1" and any(word in text for word in ["lectura", "número", "numero", "voltaje", "potenciómetro", "potenciometro", "convierte"]):
        return "La entrada del potenciómetro es una magnitud física variable. El ADC la convierte en una lectura raw relacionada, pero esa lectura no es el voltaje escrito directamente."

    if context.active_module == "adc" and context.active_level == "A2" and any(word in text for word in ["resolución", "resolucion", "bits", "niveles", "rango", "voltaje", "lectura"]):
        resolution = context.resolution_bits or 12
        levels = context.adc_levels or 2 ** resolution
        maximum = context.digital_max if context.digital_max is not None else levels - 1
        return f"Con {resolution} bits existen 2^{resolution} = {levels} niveles y el rango digital va de 0 a {maximum}. La entrada física no gana voltaje al aumentar los bits."

    if context.active_module == "adc" and context.active_level == "A3" and any(word in text for word in ["pin", "gpio", "adc1", "adc2", "canal", "solo entrada"]):
        if context.selected_pin is not None and context.adc_unit and context.adc_channel:
            return f"GPIO {context.selected_pin} identifica el pin de la placa; {context.adc_unit} identifica el convertidor y {context.adc_channel} su canal interno. Son identificadores relacionados, no el mismo número."
        return "Consulta el pinout y elige un GPIO asociado a ADC1. ADC2 puede existir en la placa, pero no se selecciona en estas prácticas."

    if context.active_module == "gpio" and context.active_level == "G1" and any(word in text for word in ["entrada", "salida", "recibe", "envía", "envia"]):
        return "Entrada y salida describen la dirección lógica respecto al ESP32: una entrada recibe información del circuito y una salida envía una señal de control."

    if context.active_module == "gpio" and context.active_level == "G2" and any(word in text for word in ["high", "low", "enciende", "apaga"]):
        return "HIGH y LOW son estados lógicos. Antes de deducir el efecto, identifica si la conexión es activa en HIGH o activa en LOW."

    if context.active_module == "gpio" and context.active_level == "G3" and any(word in text for word in ["pull", "flotante", "pulsador", "estable"]):
        return "La polarización mantiene la entrada en un estado definido. Con INPUT_PULLUP, libre suele leerse HIGH y presionado hacia GND se lee LOW."

    if intent == "practice_hint":
        if context.validation_status == "error":
            return "Primero corrige el error de validación. Revisa si el pin elegido es compatible con la práctica."
        return "Mira el parámetro principal de la práctica y compáralo con la visualización. Cambia un valor a la vez para observar su efecto."

    if intent == "review_suggestion":
        return "Conviene repasar el concepto del módulo activo, manipular el visual y luego repetir la comprobación con una pista del Asistente."

    return None
