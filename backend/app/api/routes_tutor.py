from fastapi import APIRouter

from app.models.tutor_models import (
    CodeExplanationRequest,
    TutorHealthResponse,
    TutorRequest,
    TutorResponse,
    ValidationExplanationRequest,
)
from app.services.tutor.llama_cpp_client import llama_cpp_client
from app.services.tutor.settings import settings
from app.services.tutor import tutor_orchestrator

router = APIRouter()


@router.get("/tutor/health", response_model=TutorHealthResponse)
async def tutor_health() -> TutorHealthResponse:
    health = await llama_cpp_client.health()
    available = bool(health["ready"])
    return TutorHealthResponse(
        status="ok" if available else "degraded",
        provider=settings.llm_provider,
        base_url=settings.base_url,
        model=settings.llm_model_name,
        available=available,
        fallback_available=True,
        state=str(health["state"]),
        detail=str(health["detail"]) if health.get("detail") else None,
        model_available=available,
        llm_enabled=settings.llm_enabled and available,
        fallback=None if available else "contextual_rule_retrieval",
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
