from typing import Any

from app.models.practice_models import PracticeDefinition
from app.models.validation_models import PracticeValidationResult, ValidationIssue
from app.services import pin_catalog_service, practice_service


ISSUE_DETAILS = {
    "MISSING_REQUIRED_PARAMETER": {
        "severity": "blocking",
        "educational_explanation": "La práctica necesita todos los datos obligatorios para relacionar configuración y código.",
        "suggested_action": "Completa el campo marcado antes de validar.",
        "related_concepts": ["parámetros", "práctica guiada"],
    },
    "PIN_NOT_FOUND": {
        "severity": "blocking",
        "educational_explanation": "El pin no aparece en el catálogo usado por esta placa ESP32.",
        "suggested_action": "Selecciona un pin visible en el pinout.",
        "related_concepts": ["pinout", "ESP32"],
    },
    "PIN_NOT_GPIO_COMPATIBLE": {
        "severity": "blocking",
        "educational_explanation": "La práctica GPIO requiere un pin programable como entrada o salida digital.",
        "suggested_action": "Selecciona un GPIO programable.",
        "related_concepts": ["GPIO", "entrada digital", "salida digital"],
    },
    "PIN_INPUT_ONLY_FOR_OUTPUT": {
        "severity": "blocking",
        "educational_explanation": "Un pin de solo entrada puede leer señales, pero no puede entregar HIGH o LOW para controlar un LED.",
        "suggested_action": "Selecciona un pin de salida, como GPIO 18, 19, 21, 22 o 23.",
        "related_concepts": ["GPIO", "salida digital", "pin solo entrada"],
    },
    "PIN_NO_INTERNAL_PULLUP": {
        "severity": "blocking",
        "educational_explanation": "En esta placa, los GPIO marcados como solo entrada no ofrecen resistencias pull-up/pull-down internas.",
        "suggested_action": "Selecciona un GPIO de entrada/salida sin restricciones, como GPIO 18, 19, 21, 22, 23, 32 o 33.",
        "related_concepts": ["GPIO", "INPUT_PULLUP", "pin solo entrada"],
    },
    "PIN_NOT_ADC_COMPATIBLE": {
        "severity": "blocking",
        "educational_explanation": "Una señal analógica necesita un canal ADC. No todos los GPIO tienen esa capacidad.",
        "suggested_action": "Selecciona un pin ADC, como GPIO 32, 33, 34 o 35.",
        "related_concepts": ["ADC", "señal analógica", "pin compatible"],
    },
    "ADC2_NOT_SUPPORTED": {
        "severity": "blocking",
        "educational_explanation": "Las prácticas didácticas de esta versión usan únicamente ADC1 para evitar generar una configuración incoherente.",
        "suggested_action": "Selecciona un pin ADC1, como GPIO 32, 33, 34 o 35.",
        "related_concepts": ["ADC1", "ADC2", "práctica guiada"],
    },
    "PIN_NOT_PWM_COMPATIBLE": {
        "severity": "blocking",
        "educational_explanation": "PWM necesita una salida digital capaz de alternar HIGH y LOW rápidamente.",
        "suggested_action": "Selecciona un pin PWM compatible, como GPIO 18 o GPIO 23.",
        "related_concepts": ["PWM", "salida digital", "pin solo entrada"],
    },
    "PINS_MUST_DIFFER": {
        "severity": "blocking",
        "educational_explanation": "La práctica integrada necesita una entrada para medir y otra salida para producir PWM.",
        "suggested_action": "Selecciona GPIO diferentes para ADC1 y PWM.",
        "related_concepts": ["entrada ADC", "salida PWM", "dirección"],
    },
    "PWM_FREQUENCY_RESOLUTION_INCOMPATIBLE": {
        "severity": "blocking",
        "educational_explanation": "El temporizador dispone de una frecuencia de reloj limitada; más pasos por ciclo reducen la frecuencia máxima posible.",
        "suggested_action": "Reduce la frecuencia o selecciona una resolución menor.",
        "related_concepts": ["PWM", "frecuencia", "resolución", "LEDC"],
    },
    "VALUE_OUT_OF_RANGE": {
        "severity": "blocking",
        "educational_explanation": "Los rangos evitan configuraciones confusas o poco adecuadas para la práctica inicial.",
        "suggested_action": "Ajusta el valor dentro del rango permitido.",
        "related_concepts": ["parámetros", "rango"],
    },
    "VALUE_NOT_ALLOWED": {
        "severity": "blocking",
        "educational_explanation": "La práctica guiada solo permite opciones predefinidas para mantener el código determinístico.",
        "suggested_action": "Elige una opción de la lista.",
        "related_concepts": ["parámetros", "plantillas"],
    },
    "BOOT_SENSITIVE_PIN": {
        "severity": "warning",
        "educational_explanation": "Algunos pines influyen en el arranque del ESP32 si se conectan a niveles incorrectos.",
        "suggested_action": "Si estás empezando, usa un pin con menos restricciones.",
        "related_concepts": ["ESP32", "arranque", "restricción"],
    },
    "ADC2_WIFI_WARNING": {
        "severity": "warning",
        "educational_explanation": "En ESP32, ADC2 puede verse afectado cuando se usa WiFi.",
        "suggested_action": "Para ADC inicial, prefiere pines ADC1.",
        "related_concepts": ["ADC2", "WiFi", "ESP32"],
    },
    "UART0_WARNING": {
        "severity": "warning",
        "educational_explanation": "UART0 participa en programación y monitor serial, por eso puede interferir con la práctica.",
        "suggested_action": "Evita GPIO 1 y GPIO 3 en prácticas iniciales.",
        "related_concepts": ["UART0", "monitor serial", "programación"],
    },
}


def _issue(code: str, field: str | None, message: str, default_severity: str) -> ValidationIssue:
    details = ISSUE_DETAILS.get(code, {})
    return ValidationIssue(
        code=code,
        field=field,
        message=message,
        severity=str(details.get("severity", default_severity)),
        educational_explanation=details.get("educational_explanation"),
        suggested_action=details.get("suggested_action"),
        related_concepts=details.get("related_concepts", []),
    )


def _error(code: str, field: str | None, message: str) -> ValidationIssue:
    return _issue(code, field, message, "blocking")


def _warning(code: str, field: str | None, message: str) -> ValidationIssue:
    return _issue(code, field, message, "warning")


def _normalize_value(value: Any) -> Any:
    if isinstance(value, str):
        stripped = value.strip()
        if stripped.isdigit():
            return int(stripped)
        return stripped
    return value


def _defaults_for(practice: PracticeDefinition) -> dict[str, Any]:
    defaults: dict[str, Any] = {}
    for parameter in practice.parameters:
        if parameter.default is not None:
            defaults[parameter.id] = parameter.default
    return defaults


def _practice_requires_output(practice: PracticeDefinition) -> bool:
    return practice.id in {"gpio_led_output_basic", "pwm_led_brightness_basic"}


def _validate_required(practice: PracticeDefinition, parameters: dict[str, Any], errors: list[ValidationIssue]) -> None:
    for parameter in practice.parameters:
        if parameter.required and (parameter.id not in parameters or parameters[parameter.id] in [None, ""]):
            errors.append(_error("MISSING_REQUIRED_PARAMETER", parameter.id, f"Falta completar el campo obligatorio: {parameter.label}."))


def _validate_select_options(practice: PracticeDefinition, parameters: dict[str, Any], errors: list[ValidationIssue]) -> None:
    for parameter in practice.parameters:
        if parameter.type != "select" or parameter.id not in parameters:
            continue
        allowed = [option.value for option in parameter.options]
        if parameters[parameter.id] not in allowed:
            errors.append(
                _error(
                    "VALUE_NOT_ALLOWED",
                    parameter.id,
                    f"El valor seleccionado para {parameter.label} no pertenece a las opciones permitidas."
                )
            )


def _validate_ranges(practice: PracticeDefinition, parameters: dict[str, Any], errors: list[ValidationIssue]) -> None:
    for parameter in practice.parameters:
        if parameter.type != "number" or parameter.id not in parameters:
            continue
        try:
            value = float(parameters[parameter.id])
        except (TypeError, ValueError):
            errors.append(_error("VALUE_OUT_OF_RANGE", parameter.id, f"El valor de {parameter.label} debe ser numérico."))
            continue

        if parameter.min is not None and value < parameter.min:
            errors.append(
                _error(
                    "VALUE_OUT_OF_RANGE",
                    parameter.id,
                    f"{parameter.label} debe ser mayor o igual a {parameter.min}."
                )
            )
        if parameter.max is not None and value > parameter.max:
            errors.append(
                _error(
                    "VALUE_OUT_OF_RANGE",
                    parameter.id,
                    f"{parameter.label} debe ser menor o igual a {parameter.max}."
                )
            )


def _validate_pin(
    practice: PracticeDefinition,
    parameters: dict[str, Any],
    errors: list[ValidationIssue],
    warnings: list[ValidationIssue],
) -> dict[str, Any] | None:
    pin_number = parameters.get("pin")
    if pin_number is None or pin_number == "":
        return None

    pin = pin_catalog_service.find_by_gpio(pin_number)
    if pin is None:
        errors.append(_error("PIN_NOT_FOUND", "pin", "El pin seleccionado no está registrado en el catálogo del ESP32."))
        return None

    capabilities = pin.get("capabilities", [])
    if practice.peripheral == "gpio" and not ("digitalInput" in capabilities or "digitalOutput" in capabilities):
        errors.append(_error("PIN_NOT_GPIO_COMPATIBLE", "pin", "El pin seleccionado no puede usarse como GPIO programable."))

    if practice.peripheral == "gpio" and _practice_requires_output(practice):
        if pin.get("inputOnly") or "digitalOutput" not in capabilities:
            errors.append(
                _error(
                    "PIN_INPUT_ONLY_FOR_OUTPUT",
                    "pin",
                    f"GPIO {pin_number} es solo entrada y no puede controlar un LED."
                )
            )

    if practice.id == "gpio_button_input_pullup" and pin.get("inputOnly"):
        errors.append(
            _error(
                "PIN_NO_INTERNAL_PULLUP",
                "pin",
                f"GPIO {pin_number} es solo entrada y no dispone de pull-up interna en este ESP32.",
            )
        )

    if practice.peripheral == "adc":
        if "adc" not in capabilities:
            errors.append(_error("PIN_NOT_ADC_COMPATIBLE", "pin", "El pin seleccionado no tiene capacidad ADC."))
        elif pin_catalog_service.is_adc2_pin(pin):
            errors.append(
                _error(
                    "ADC2_NOT_SUPPORTED",
                    "pin",
                    "ADC2 existe en el ESP32, pero no se utiliza en las prácticas de esta versión. Selecciona un pin ADC1.",
                )
            )

    if practice.peripheral == "pwm" and (pin.get("inputOnly") or "pwm" not in capabilities):
        errors.append(_error("PIN_NOT_PWM_COMPATIBLE", "pin", "El pin seleccionado no puede usarse como salida PWM."))

    if pin.get("bootSensitive"):
        warnings.append(_warning("BOOT_SENSITIVE_PIN", "pin", f"GPIO {pin_number} puede afectar el arranque del ESP32 si se conecta incorrectamente."))

    if practice.peripheral != "adc" and pin_catalog_service.is_adc2_pin(pin):
        warnings.append(_warning("ADC2_WIFI_WARNING", "pin", f"GPIO {pin_number} usa ADC2 y puede tener conflicto si se usa WiFi."))

    if pin_catalog_service.is_uart0_pin(pin):
        warnings.append(_warning("UART0_WARNING", "pin", f"GPIO {pin_number} puede interferir con programación o monitor serial."))

    return pin


def _validate_integrated_pwm_adc_pins(
    parameters: dict[str, Any],
    errors: list[ValidationIssue],
    warnings: list[ValidationIssue],
) -> None:
    adc_number = parameters.get("adc_pin")
    pwm_number = parameters.get("pwm_pin")
    adc_pin = pin_catalog_service.find_by_gpio(adc_number)
    pwm_pin = pin_catalog_service.find_by_gpio(pwm_number)

    if adc_number not in [None, ""]:
        if adc_pin is None:
            errors.append(_error("PIN_NOT_FOUND", "adc_pin", "El pin ADC seleccionado no está registrado en el catálogo."))
        elif "adc" not in adc_pin.get("capabilities", []):
            errors.append(_error("PIN_NOT_ADC_COMPATIBLE", "adc_pin", f"GPIO {adc_number} no dispone de capacidad ADC."))
        elif pin_catalog_service.is_adc2_pin(adc_pin):
            errors.append(_error("ADC2_NOT_SUPPORTED", "adc_pin", "ADC2 no forma parte de la práctica integrada. Selecciona un pin ADC1."))
        else:
            parameters["adc_unit"] = adc_pin.get("adcUnit")
            parameters["adc_channel"] = adc_pin.get("adcChannel")
            parameters["adc_channel_macro"] = adc_pin.get("adcChannelMacro")

    if pwm_number not in [None, ""]:
        if pwm_pin is None:
            errors.append(_error("PIN_NOT_FOUND", "pwm_pin", "El pin PWM seleccionado no está registrado en el catálogo."))
        elif pwm_pin.get("inputOnly") or "pwm" not in pwm_pin.get("capabilities", []) or "digitalOutput" not in pwm_pin.get("capabilities", []):
            errors.append(_error("PIN_NOT_PWM_COMPATIBLE", "pwm_pin", f"GPIO {pwm_number} no puede utilizarse como salida PWM."))
        else:
            if pwm_pin.get("bootSensitive"):
                warnings.append(_warning("BOOT_SENSITIVE_PIN", "pwm_pin", f"GPIO {pwm_number} puede afectar el arranque si se conecta incorrectamente."))
            if pin_catalog_service.is_uart0_pin(pwm_pin):
                warnings.append(_warning("UART0_WARNING", "pwm_pin", f"GPIO {pwm_number} puede interferir con programación o monitor serial."))

    if adc_number not in [None, ""] and pwm_number not in [None, ""] and str(adc_number) == str(pwm_number):
        errors.append(_error("PINS_MUST_DIFFER", "pwm_pin", "La entrada ADC y la salida PWM deben utilizar GPIO diferentes."))


def _validate_pwm_timer_combination(practice: PracticeDefinition, parameters: dict[str, Any], errors: list[ValidationIssue]) -> None:
    if practice.id not in {"pwm_led_brightness_basic", "pwm_adc_led_control"}:
        return
    resolution_field = "pwm_resolution_bits" if practice.id == "pwm_adc_led_control" else "resolution_bits"
    try:
        frequency = int(parameters.get("frequency_hz"))
        resolution = int(parameters.get(resolution_field))
    except (TypeError, ValueError):
        return
    if resolution in {8, 10, 12} and frequency * (2 ** resolution) > 80_000_000:
        errors.append(
            _error(
                "PWM_FREQUENCY_RESOLUTION_INCOMPATIBLE",
                "frequency_hz",
                f"{frequency} Hz con {resolution} bits supera el límite didáctico validado para LEDC.",
            )
        )


def validate_practice(practice_id: str, parameters: dict[str, Any]) -> PracticeValidationResult:
    practice = practice_service.get_practice(practice_id)
    if practice is None:
        return PracticeValidationResult(
            status="error",
            errors=[_error("PRACTICE_NOT_FOUND", None, "La práctica solicitada no existe en el catálogo.")],
            warnings=[],
            normalized_parameters={},
            can_generate=False,
        )

    normalized_parameters = _defaults_for(practice)
    normalized_parameters.update({key: _normalize_value(value) for key, value in parameters.items()})

    errors: list[ValidationIssue] = []
    warnings: list[ValidationIssue] = []

    _validate_required(practice, normalized_parameters, errors)
    _validate_select_options(practice, normalized_parameters, errors)
    _validate_ranges(practice, normalized_parameters, errors)
    _validate_pwm_timer_combination(practice, normalized_parameters, errors)
    selected_pin = None if practice.id == "pwm_adc_led_control" else _validate_pin(practice, normalized_parameters, errors, warnings)
    if practice.id == "pwm_adc_led_control":
        _validate_integrated_pwm_adc_pins(normalized_parameters, errors, warnings)
    if practice.peripheral == "adc" and selected_pin is not None:
        if selected_pin.get("adcUnit") is not None:
            normalized_parameters["adc_unit"] = selected_pin["adcUnit"]
        if selected_pin.get("adcChannel") is not None:
            normalized_parameters["adc_channel"] = selected_pin["adcChannel"]
        if selected_pin.get("adcChannelMacro") is not None:
            normalized_parameters["adc_channel_macro"] = selected_pin["adcChannelMacro"]

    status = "error" if errors else "warning" if warnings else "valid"
    return PracticeValidationResult(
        status=status,
        errors=errors,
        warnings=warnings,
        normalized_parameters=normalized_parameters,
        can_generate=not errors,
    )
