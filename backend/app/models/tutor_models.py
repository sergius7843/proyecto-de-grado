from datetime import datetime, timezone
from typing import Any, Literal
from uuid import uuid4

from pydantic import BaseModel, Field

from app.models.codegen_models import CodeTraceItem, GeneratedFile
from app.models.validation_models import ValidationIssue

TutorSource = Literal["rule", "retrieval", "code_trace", "fallback"]


class TutorArtifactScope(BaseModel):
    module: Literal["signals", "gpio", "adc", "pwm"]
    level: str
    practice_id: str
    practice_session_id: str


class TutorHistoryTurn(BaseModel):
    user: str
    assistant: str


class RetrievedKnowledge(BaseModel):
    id: str
    source: str
    text: str
    score: float
    topic: str
    module: str | None = None
    level: str | None = None
    practice_id: str | None = None
    provenance: str


class TutorContext(BaseModel):
    context_id: str = Field(default_factory=lambda: f"ctx-{uuid4()}")
    context_version: int = Field(default=1, ge=1)
    captured_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    mode: Literal["student", "teacher"] = "student"
    active_module: Literal["signals", "gpio", "adc", "pwm"] | None = None
    active_level: str | None = None
    active_practice_id: str | None = None
    practice_session_id: str | None = None
    artifact_scope: TutorArtifactScope | None = None
    practice_tutor_hints: list[str] = Field(default_factory=list)
    practice_related_concepts: list[str] = Field(default_factory=list)
    selected_pin: int | None = None
    selected_parameters: dict[str, Any] = Field(default_factory=dict)
    validation_status: Literal["valid", "warning", "error"] | None = None
    validation_issues: list[ValidationIssue] = Field(default_factory=list)
    generated_files: list[GeneratedFile] = Field(default_factory=list)
    code_trace: list[CodeTraceItem] = Field(default_factory=list)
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
    history: list[TutorHistoryTurn] = Field(default_factory=list)
    request_id: str = Field(default_factory=lambda: f"req-{uuid4()}")


class TutorResponse(BaseModel):
    answer: str
    intent: str
    source: TutorSource
    related_concepts: list[str] = Field(default_factory=list)
    suggested_actions: list[str] = Field(default_factory=list)
    used_llm: bool = False
    limitations: list[str] = Field(default_factory=list)
    provider: str = "llamacpp"
    rule_id: str | None = None
    retrieved_sources: list[str] = Field(default_factory=list)
    context_id: str | None = None
    request_id: str | None = None
    guard_status: str = "not_run"
    decision_type: str = "fallback"
    fallback_used: bool = False


class TutorHealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    provider: str = "llamacpp"
    base_url: str | None = None
    model: str
    available: bool = False
    fallback_available: bool = True
    state: str = "not_started"
    detail: str | None = None
    model_available: bool = False
    llm_enabled: bool = False
    fallback: str | None = None


class ValidationExplanationRequest(BaseModel):
    validation_code: str
    context: TutorContext
    history: list[TutorHistoryTurn] = Field(default_factory=list)
    request_id: str = Field(default_factory=lambda: f"req-{uuid4()}")


class CodeExplanationRequest(BaseModel):
    question: str
    context: TutorContext
    history: list[TutorHistoryTurn] = Field(default_factory=list)
    request_id: str = Field(default_factory=lambda: f"req-{uuid4()}")
