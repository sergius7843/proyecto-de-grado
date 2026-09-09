from pydantic import BaseModel

from app.models.validation_models import PracticeValidationResult


class GeneratedFile(BaseModel):
    path: str
    language: str
    content: str


class CodeTraceItem(BaseModel):
    parameter: str
    label: str
    value: str
    code_reference: str
    explanation: str


class CodePreviewRequest(BaseModel):
    practice_id: str
    parameters: dict[str, object]


class CodePreviewResponse(BaseModel):
    practice_id: str
    validation: PracticeValidationResult
    files: list[GeneratedFile]
    trace: list[CodeTraceItem]
