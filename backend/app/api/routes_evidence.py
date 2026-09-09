from fastapi import APIRouter

from app.models.evidence_models import EvidenceRecord, EvidenceSummary
from app.services import evidence_service

router = APIRouter()


@router.post("/evidence/log", response_model=EvidenceRecord)
def log_evidence(record: EvidenceRecord) -> EvidenceRecord:
    return evidence_service.log_evidence(record)


@router.get("/evidence", response_model=list[EvidenceRecord])
def list_evidence() -> list[EvidenceRecord]:
    return evidence_service.list_evidence()


@router.get("/evidence/summary", response_model=EvidenceSummary)
def evidence_summary() -> EvidenceSummary:
    return evidence_service.summarize_evidence()
