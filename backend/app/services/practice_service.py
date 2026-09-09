import json
from functools import lru_cache
from pathlib import Path

from app.models.practice_models import PracticeDefinition

DATA_DIR = Path(__file__).resolve().parents[1] / "data"


@lru_cache
def list_practices() -> list[PracticeDefinition]:
    with (DATA_DIR / "practices.json").open(encoding="utf-8") as file:
        data = json.load(file)
    return [PracticeDefinition(**item) for item in data]


def get_practice(practice_id: str) -> PracticeDefinition | None:
    return next((practice for practice in list_practices() if practice.id == practice_id), None)
