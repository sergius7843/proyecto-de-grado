from fastapi import APIRouter, HTTPException

from app.models.practice_models import PracticeDefinition
from app.models.validation_models import PracticeValidationRequest, PracticeValidationResult
from app.services import practice_service, validation_engine

router = APIRouter()


@router.get("/practices", response_model=list[PracticeDefinition])
def list_practices() -> list[PracticeDefinition]:
    return practice_service.list_practices()


@router.get("/practices/{practice_id}", response_model=PracticeDefinition)
def get_practice(practice_id: str) -> PracticeDefinition:
    practice = practice_service.get_practice(practice_id)
    if practice is None:
        raise HTTPException(status_code=404, detail="Práctica no encontrada.")
    return practice


@router.post("/practices/validate", response_model=PracticeValidationResult)
def validate_practice(request: PracticeValidationRequest) -> PracticeValidationResult:
    return validation_engine.validate_practice(request.practice_id, request.parameters)
