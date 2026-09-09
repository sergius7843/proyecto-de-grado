from typing import Any, Literal

from pydantic import BaseModel


class EvidenceRecord(BaseModel):
    id: str | None = None
    timestamp: str | None = None
    event_type: str = "generic"
    mode: Literal["student", "teacher"] = "student"
    module: Literal["signals", "gpio", "adc", "pwm"] | None = None
    level: str | None = None
    practice_id: str | None = None
    selected_parameters: dict[str, Any] = {}
    validation_status: Literal["valid", "warning", "error"] | None = None
    generated_code: bool = False
    evaluation_result: Literal["passed", "review"] | None = None
    tutor_interactions: int = 0
    tutor_used_llm: bool = False
    difficulty_tags: list[str] = []


class EvidenceSummary(BaseModel):
    total_records: int
    practices_opened: int
    validations: dict[str, int]
    generated_code_events: int
    tutor_interactions: int
    tutor_llm_interactions: int
    difficulty_tags: dict[str, int]
    evaluation_results: dict[str, int]
