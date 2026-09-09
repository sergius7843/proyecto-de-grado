import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from app.models.tutor_models import TutorContext

DATA_DIR = Path(__file__).resolve().parents[2] / "data"


@lru_cache
def _graph() -> dict[str, Any]:
    with (DATA_DIR / "tutor_knowledge_graph.json").open(encoding="utf-8") as file:
        return json.load(file)


def related_concepts_for(context: TutorContext, intent: str, issue_codes: list[str] | None = None) -> list[str]:
    labels: list[str] = []
    nodes = {node["id"]: node["label"] for node in _graph().get("nodes", [])}

    if context.active_module and context.active_module in nodes:
        labels.append(nodes[context.active_module])

    if context.active_module == "pwm":
        if context.active_level == "P1":
            labels.extend(["PWM", "Ciclo de trabajo", "Señal digital", "Proporción HIGH"])
        elif context.active_level == "P2":
            labels.extend(["PWM", "Ciclo de trabajo", "Frecuencia", "Resolución PWM", "Niveles de duty"])
        elif context.active_level == "P3":
            labels.extend(["ADC1", "Lectura raw", "Adaptación de escala", "PWM", "Entrada y salida"])
        else:
            labels.extend(["PWM", "Ciclo de trabajo", "Señal digital"])
    if context.active_module == "adc":
        if context.active_level == "A1":
            labels.extend(["ADC", "Señal física", "Conversión ADC", "Lectura raw"])
        elif context.active_level == "A2":
            labels.extend(["ADC", "Resolución ADC", "Niveles digitales", "Rango digital"])
        elif context.active_level == "A3":
            labels.extend(["ADC", "ADC1", "GPIO y canal ADC", "Capacidad del pin"])
        else:
            labels.extend(["ADC", "Señal analógica", "Resolución ADC"])
    if context.active_module == "gpio":
        if context.active_level == "G1":
            labels.extend(["GPIO", "Entrada digital", "Salida digital", "Dirección de información"])
        elif context.active_level == "G2":
            labels.extend(["GPIO", "HIGH/LOW", "Efecto físico", "Tipo de conexión"])
        elif context.active_level == "G3":
            labels.extend(["GPIO", "Entrada flotante", "Pull-up/Pull-down", "INPUT_PULLUP"])
        else:
            labels.extend(["GPIO", "Señal digital", "HIGH/LOW"])
    if context.active_module == "signals":
        if context.active_level == "S2":
            labels.extend(["Señal física", "Conversión ADC", "Representación digital"])
        else:
            labels.extend(["Señal digital", "Señal analógica", "Estados discretos"])

    codes = set(issue_codes or [])
    if "PIN_INPUT_ONLY_FOR_OUTPUT" in codes or "PIN_NOT_PWM_COMPATIBLE" in codes or "PIN_NO_INTERNAL_PULLUP" in codes:
        labels.append("Pin solo entrada")
    if "BOOT_SENSITIVE_PIN" in codes:
        labels.append("Pin sensible de arranque")
    if "ADC2_WIFI_WARNING" in codes or "ADC2_NOT_SUPPORTED" in codes:
        labels.append("ADC1 para prácticas")
    if "PWM_FREQUENCY_RESOLUTION_INCOMPATIBLE" in codes:
        labels.append("Compatibilidad frecuencia-resolución")
    if "PINS_MUST_DIFFER" in codes:
        labels.append("Entrada ADC y salida PWM")
    if intent == "code_explanation":
        labels.append("Trazabilidad configuración-código")

    unique: list[str] = []
    for label in labels:
        if label not in unique:
            unique.append(label)
    return unique[:5]
