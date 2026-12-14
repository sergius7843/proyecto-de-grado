import json
from datetime import datetime, timezone
from uuid import uuid4

from app.models.evidence_models import EvidenceRecord, EvidenceSummary
from app.runtime_paths import evidence_file

EVIDENCE_FILE = evidence_file()


def _ensure_file() -> None:
    EVIDENCE_FILE.parent.mkdir(parents=True, exist_ok=True)
    if not EVIDENCE_FILE.exists():
        EVIDENCE_FILE.write_text("[]", encoding="utf-8")


def list_evidence() -> list[EvidenceRecord]:
    _ensure_file()
    with EVIDENCE_FILE.open(encoding="utf-8") as file:
        data = json.load(file)
    return [EvidenceRecord(**item) for item in data]


def log_evidence(record: EvidenceRecord) -> EvidenceRecord:
    _ensure_file()
    records = [item.model_dump() for item in list_evidence()]
    completed = record.model_copy(
        update={
            "id": record.id or str(uuid4()),
            "timestamp": record.timestamp or datetime.now(timezone.utc).isoformat(),
        }
    )
    records.append(completed.model_dump())
    EVIDENCE_FILE.write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    return completed


def summarize_evidence() -> EvidenceSummary:
    records = list_evidence()
    validations = {"valid": 0, "warning": 0, "error": 0}
    difficulty_tags: dict[str, int] = {}
    evaluation_results = {"passed": 0, "review": 0}

    for record in records:
        if record.validation_status:
            validations[record.validation_status] += 1
        if record.evaluation_result:
            evaluation_results[record.evaluation_result] += 1
        for tag in record.difficulty_tags:
            difficulty_tags[tag] = difficulty_tags.get(tag, 0) + 1

    return EvidenceSummary(
        total_records=len(records),
        practices_opened=sum(1 for record in records if record.event_type == "practice_opened"),
        validations=validations,
        generated_code_events=sum(1 for record in records if record.generated_code),
        tutor_interactions=sum(record.tutor_interactions for record in records),
        tutor_llm_interactions=sum(1 for record in records if record.tutor_used_llm),
        difficulty_tags=difficulty_tags,
        evaluation_results=evaluation_results,
    )
