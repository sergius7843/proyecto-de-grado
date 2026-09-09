from fastapi import APIRouter

from app.models.codegen_models import CodePreviewRequest, CodePreviewResponse
from app.services import template_engine

router = APIRouter()


@router.post("/code/preview", response_model=CodePreviewResponse)
def preview_code(request: CodePreviewRequest) -> CodePreviewResponse:
    return template_engine.preview_code(request.practice_id, request.parameters)
