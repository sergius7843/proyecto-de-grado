from typing import Any, Literal

from pydantic import BaseModel

Peripheral = Literal["gpio", "adc", "pwm"]
LevelId = str
ParameterType = Literal["number", "select", "boolean", "gpio_pin", "gpio_input_pin", "gpio_output_pin", "adc_pin", "pwm_pin"]


class PracticeParameterOption(BaseModel):
    label: str
    value: Any
    description: str | None = None


class PracticeParameter(BaseModel):
    id: str
    label: str
    type: ParameterType
    required: bool = True
    default: Any | None = None
    min: float | None = None
    max: float | None = None
    step: float | None = None
    options: list[PracticeParameterOption] = []
    help_text: str | None = None
    hidden: bool = False


class PracticeDefinition(BaseModel):
    id: str
    peripheral: Peripheral
    level: LevelId
    title: str
    short_title: str
    objective: str
    description: str
    required_components: list[str]
    parameters: list[PracticeParameter]
    template_id: str
    expected_result: str
    related_concepts: list[str]
    tutor_hints: list[str]
