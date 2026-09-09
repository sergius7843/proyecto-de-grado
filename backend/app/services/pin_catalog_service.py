import json
import re
from functools import lru_cache
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).resolve().parents[1] / "data"


@lru_cache
def list_pins() -> list[dict[str, Any]]:
    with (DATA_DIR / "pins_esp32.json").open(encoding="utf-8") as file:
        pins = json.load(file)

    enriched: list[dict[str, Any]] = []
    for raw_pin in pins:
        pin = dict(raw_pin)
        for alias in pin.get("aliases", []):
            match = re.fullmatch(r"ADC([12])_CH(\d+)", str(alias))
            if match:
                pin["adcUnit"] = f"ADC{match.group(1)}"
                pin["adcChannel"] = int(match.group(2))
                pin["adcChannelMacro"] = f"ADC{match.group(1)}_CHANNEL_{match.group(2)}"
                break
        enriched.append(pin)
    return enriched


def find_by_gpio(gpio: int | str | None) -> dict[str, Any] | None:
    if gpio is None or gpio == "":
        return None

    try:
        gpio_number = int(gpio)
    except (TypeError, ValueError):
        return None

    return next((pin for pin in list_pins() if pin.get("gpio") == gpio_number), None)


def get_adc_channel_macro(pin: dict[str, Any]) -> str | None:
    macro = pin.get("adcChannelMacro")
    if isinstance(macro, str) and macro.startswith("ADC1_CHANNEL_"):
        return macro
    aliases = pin.get("aliases", [])
    for alias in aliases:
        match = re.fullmatch(r"ADC1_CH(\d+)", alias)
        if match:
            return f"ADC1_CHANNEL_{match.group(1)}"
    return None


def is_adc2_pin(pin: dict[str, Any]) -> bool:
    return pin.get("adcUnit") == "ADC2" or any(str(alias).startswith("ADC2_") for alias in pin.get("aliases", []))


def is_uart0_pin(pin: dict[str, Any]) -> bool:
    return any("UART0" in str(alias) for alias in pin.get("aliases", []))
