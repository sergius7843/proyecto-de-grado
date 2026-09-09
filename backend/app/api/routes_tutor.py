from fastapi import APIRouter

from app.models.tutor_models import (
    CodeExplanationRequest,
    TutorHealthResponse,
    TutorRequest,
    TutorResponse,
    ValidationExplanationRequest,
)
from app.services.tutor.ollama_client import ollama_client
from app.services.tutor.settings import settings
from app.services.tutor import tutor_orchestrator

router = APIRouter()


@router.get("/tutor/health", response_model=TutorHealthResponse)
async def tutor_health() -> TutorHealthResponse:
    model_available = await ollama_client.is_model_available() if settings.use_llm else False
    llm_enabled = settings.use_llm and model_available
    return TutorHealthResponse(
        status="ok" if llm_enabled else "degraded",
        provider="ollama",
        base_url=settings.ollama_base_url,
        model=ollama_client.model,
        model_available=model_available,
        llm_enabled=llm_enabled,
        fallback=None if llm_enabled else "rule_based_tutor",
    )


@router.post("/tutor/ask", response_model=TutorResponse)
async def ask_tutor(request: TutorRequest) -> TutorResponse:
    return await tutor_orchestrator.answer_tutor(request)


@router.post("/tutor/hint", response_model=TutorResponse)
async def tutor_hint(request: TutorRequest) -> TutorResponse:
    return await tutor_orchestrator.hint(request)


@router.post("/tutor/explain-validation", response_model=TutorResponse)
async def explain_validation(request: ValidationExplanationRequest) -> TutorResponse:
    return await tutor_orchestrator.explain_validation(request)


@router.post("/tutor/explain-code", response_model=TutorResponse)
async def explain_code(request: CodeExplanationRequest) -> TutorResponse:
    return await tutor_orchestrator.explain_code(request)
