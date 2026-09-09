from typing import Any

from app.models.codegen_models import CodeTraceItem
from app.models.practice_models import PracticeDefinition
from app.services import pin_catalog_service


def build_trace(practice: PracticeDefinition, parameters: dict[str, Any]) -> list[CodeTraceItem]:
    pin = parameters.get("pin")

    if practice.id == "gpio_led_output_basic":
        initial_state = parameters.get("initial_state", "HIGH")
        initial_level = "1" if initial_state == "HIGH" else "0"
        return [
            CodeTraceItem(
                parameter="pin",
                label="Pin seleccionado",
                value=f"GPIO {pin}",
                code_reference=f"#define LED_GPIO GPIO_NUM_{pin}",
                explanation="El pin seleccionado se inserta como constante para configurar la salida digital.",
            ),
            CodeTraceItem(
                parameter="initial_state",
                label="Estado inicial",
                value=str(initial_state),
                code_reference=f"gpio_set_level(LED_GPIO, {initial_level})",
                explanation="HIGH se representa como 1 lógico y LOW como 0 lógico en la escritura del pin.",
            ),
            CodeTraceItem(
                parameter="delay_ms",
                label="Retardo",
                value=f"{parameters.get('delay_ms')} ms",
                code_reference=f"#define DELAY_MS {parameters.get('delay_ms')}",
                explanation="El retardo seleccionado define el tiempo de espera entre cambios de estado.",
            ),
        ]

    if practice.id in {"gpio_button_input_basic", "gpio_button_input_pullup"}:
        input_mode = str(parameters.get("input_mode", "INPUT"))
        pull_reference = "gpio_set_pull_mode(BUTTON_GPIO, GPIO_PULLUP_ONLY)" if input_mode == "INPUT_PULLUP" else "gpio_set_pull_mode(BUTTON_GPIO, GPIO_FLOATING)"
        return [
            CodeTraceItem(
                parameter="pin",
                label="Pin seleccionado",
                value=f"GPIO {pin}",
                code_reference=f"#define BUTTON_GPIO GPIO_NUM_{pin}",
                explanation="El pin seleccionado se configura como entrada para leer el pulsador.",
            ),
            CodeTraceItem(
                parameter="input_mode",
                label="Modo de entrada",
                value=input_mode,
                code_reference=pull_reference,
                explanation="El modo define si el ejemplo usa pull-up interna o espera una referencia externa para mantener estable la entrada.",
            ),
        ]

    if practice.id == "adc_potentiometer_read_basic":
        selected_pin = pin_catalog_service.find_by_gpio(pin)
        adc_unit = selected_pin.get("adcUnit", "ADC1") if selected_pin else "ADC1"
        channel_macro = pin_catalog_service.get_adc_channel_macro(selected_pin) if selected_pin else None
        channel_macro = channel_macro or "canal ADC1 no identificado"
        return [
            CodeTraceItem(
                parameter="pin",
                label="GPIO → ADC1 → canal",
                value=f"GPIO {pin} → {adc_unit} → {channel_macro}",
                code_reference=f"adc1_get_raw({channel_macro})",
                explanation="El GPIO identifica el pin físico y el macro identifica el canal interno ADC1 que utiliza el código.",
            ),
            CodeTraceItem(
                parameter="resolution_bits",
                label="Resolución",
                value=f"{parameters.get('resolution_bits')} bits",
                code_reference=f"adc1_config_width(ADC_WIDTH_BIT_{parameters.get('resolution_bits')})",
                explanation="La resolución determina cuántos pasos digitales representan la señal analógica.",
            ),
        ]

    if practice.id == "pwm_led_brightness_basic":
        return [
            CodeTraceItem(
                parameter="pin",
                label="Pin PWM",
                value=f"GPIO {pin}",
                code_reference=f"#define PWM_GPIO GPIO_NUM_{pin}",
                explanation="El pin seleccionado se configura como salida PWM usando el periférico LEDC.",
            ),
            CodeTraceItem(
                parameter="frequency_hz",
                label="Frecuencia",
                value=f"{parameters.get('frequency_hz')} Hz",
                code_reference=f"#define PWM_FREQUENCY_HZ {parameters.get('frequency_hz')}",
                explanation="La frecuencia define cuántos ciclos PWM se generan por segundo.",
            ),
            CodeTraceItem(
                parameter="resolution_bits",
                label="Resolución PWM",
                value=f"{parameters.get('resolution_bits')} bits",
                code_reference=f"#define PWM_RESOLUTION LEDC_TIMER_{parameters.get('resolution_bits')}_BIT",
                explanation="La resolución define cuántos pasos de duty se pueden representar.",
            ),
            CodeTraceItem(
                parameter="duty_percent",
                label="Duty cycle",
                value=f"{parameters.get('duty_percent')}%",
                code_reference=f"#define DUTY_PERCENT {parameters.get('duty_percent')}",
                explanation="El duty define qué porcentaje del ciclo permanece la señal en HIGH.",
            ),
        ]

    if practice.id == "pwm_adc_led_control":
        adc_pin = parameters.get("adc_pin")
        pwm_pin = parameters.get("pwm_pin")
        channel_macro = parameters.get("adc_channel_macro", "canal ADC1 no identificado")
        adc_bits = parameters.get("adc_resolution_bits")
        pwm_bits = parameters.get("pwm_resolution_bits")
        frequency = parameters.get("frequency_hz")
        return [
            CodeTraceItem(
                parameter="adc_pin",
                label="Entrada ADC1",
                value=f"GPIO {adc_pin} → {channel_macro}",
                code_reference=f"adc1_get_raw({channel_macro})",
                explanation="El GPIO de entrada se traduce al canal ADC1 que mide el potenciómetro.",
            ),
            CodeTraceItem(
                parameter="adc_resolution_bits",
                label="Resolución ADC",
                value=f"{adc_bits} bits",
                code_reference=f"adc1_config_width(ADC_WIDTH_BIT_{adc_bits})",
                explanation="Esta resolución establece el rango de la lectura raw de entrada.",
            ),
            CodeTraceItem(
                parameter="scaling",
                label="Adaptación de escala",
                value="ADC raw → PWM raw",
                code_reference="uint32_t pwm_raw = map_adc_to_pwm(adc_raw);",
                explanation="La función conserva la proporción de la lectura al pasar del rango ADC al rango PWM.",
            ),
            CodeTraceItem(
                parameter="pwm_pin",
                label="Salida PWM",
                value=f"GPIO {pwm_pin}",
                code_reference=f"#define PWM_GPIO GPIO_NUM_{pwm_pin}",
                explanation="El segundo GPIO entrega la señal PWM digital hacia el LED.",
            ),
            CodeTraceItem(
                parameter="frequency_hz",
                label="Frecuencia PWM",
                value=f"{frequency} Hz",
                code_reference=f"#define PWM_FREQUENCY_HZ {frequency}",
                explanation="La frecuencia determina cuántos ciclos PWM se producen por segundo.",
            ),
            CodeTraceItem(
                parameter="pwm_resolution_bits",
                label="Resolución PWM",
                value=f"{pwm_bits} bits",
                code_reference=f"#define PWM_RESOLUTION LEDC_TIMER_{pwm_bits}_BIT",
                explanation="La resolución establece los pasos disponibles para representar el duty.",
            ),
            CodeTraceItem(
                parameter="pwm_output",
                label="Actualización de salida",
                value="Duty adaptado",
                code_reference="ledc_set_duty(..., pwm_raw); ledc_update_duty(...);",
                explanation="Cada lectura adaptada actualiza el duty que controla el LED.",
            ),
        ]

    return []
