from typing import Any, Literal

from pydantic import BaseModel

ValidationStatus = Literal["valid", "warning", "error"]


class ValidationIssue(BaseModel):
    code: str
    field: str | None = None
    message: str
    severity: str = "blocking"
    educational_explanation: str | None = None
    suggested_action: str | None = None
    related_concepts: list[str] = []


class PracticeValidationRequest(BaseModel):
    practice_id: str
    parameters: dict[str, Any]


class PracticeValidationResult(BaseModel):
    status: ValidationStatus
    errors: list[ValidationIssue] = []
    warnings: list[ValidationIssue] = []
    normalized_parameters: dict[str, Any]
    can_generate: bool
