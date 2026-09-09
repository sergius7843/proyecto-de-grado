from typing import Any, Literal

from pydantic import BaseModel

from app.models.codegen_models import CodeTraceItem, GeneratedFile
from app.models.validation_models import ValidationIssue

TutorSource = Literal["rule", "graph", "tree", "hybrid_rule_graph_llm", "fallback"]


class TutorContext(BaseModel):
    mode: Literal["student", "teacher"] = "student"
    active_module: Literal["signals", "gpio", "adc", "pwm"] | None = None
    active_level: str | None = None
    active_practice_id: str | None = None
    selected_pin: int | None = None
    selected_parameters: dict[str, Any] = {}
    validation_status: Literal["valid", "warning", "error"] | None = None
    validation_issues: list[ValidationIssue] = []
    generated_files: list[GeneratedFile] = []
    code_trace: list[CodeTraceItem] = []
    evaluation_result: Literal["passed", "review"] | None = None
    last_user_action: str | None = None
    objective: str | None = None
    current_concept: str | None = None
    recent_error: str | None = None
    selected_mode: Literal["input", "output"] | None = None
    connection_type: Literal["active_high", "active_low"] | None = None
    gpio_state: Literal["HIGH", "LOW"] | None = None
    expected_component_state: Literal["on", "off"] | None = None
    student_prediction: Literal["on", "off"] | None = None
    input_mode: Literal["none", "input", "input_pullup", "input_pulldown"] | None = None
    button_state: Literal["free", "pressed"] | None = None
    expected_reading: Literal["HIGH", "LOW", "not_guaranteed"] | None = None
    normalized_input: float | None = None
    raw_value: int | None = None
    resolution_bits: Literal[9, 10, 11, 12] | None = None
    adc_levels: int | None = None
    digital_min: int | None = None
    digital_max: int | None = None
    adc_unit: Literal["ADC1", "ADC2"] | None = None
    adc_channel: str | None = None
    duty_percent: float | None = None
    pwm_frequency_hz: int | None = None
    pwm_resolution_bits: Literal[8, 10, 12] | None = None
    pwm_levels: int | None = None
    pwm_raw_duty: int | None = None
    pwm_pin: int | None = None
    adc_pin: int | None = None
    adc_resolution_bits: Literal[9, 10, 11, 12] | None = None
    adc_raw_value: int | None = None


class TutorRequest(BaseModel):
    message: str
    context: TutorContext


class TutorResponse(BaseModel):
    answer: str
    intent: str
    source: TutorSource
    related_concepts: list[str] = []
    suggested_actions: list[str] = []
    used_llm: bool = False
    limitations: list[str] = []


class TutorHealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    provider: str = "ollama"
    base_url: str
    model: str
    model_available: bool
    llm_enabled: bool
    fallback: str | None = None


class ValidationExplanationRequest(BaseModel):
    validation_code: str
    context: TutorContext


class CodeExplanationRequest(BaseModel):
    question: str
    context: TutorContext
