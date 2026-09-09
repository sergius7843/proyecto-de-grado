from typing import Any

from fastapi import APIRouter

from app.services import pin_catalog_service

router = APIRouter()


@router.get("/pins")
def list_pins() -> list[dict[str, Any]]:
    return pin_catalog_service.list_pins()
