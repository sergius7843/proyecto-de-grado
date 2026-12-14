from fastapi import APIRouter

from app.models.espidf_models import (
    EspIdfBuildRequest,
    EspIdfFlashRequest,
    EspIdfOperationResponse,
    EspIdfPortsResponse,
    EspIdfStatusResponse,
)
from app.services.espidf_service import EspIdfServiceError, espidf_service
from app.services.serial_monitor_service import serial_monitor_service


router = APIRouter(prefix="/espidf", tags=["espidf"])


@router.get("/status", response_model=EspIdfStatusResponse)
def get_espidf_status() -> EspIdfStatusResponse:
    return espidf_service.get_status()


@router.get("/ports", response_model=EspIdfPortsResponse)
def get_serial_ports() -> EspIdfPortsResponse:
    try:
        return espidf_service.detect_ports()
    except EspIdfServiceError as exc:
        return EspIdfPortsResponse(ports=[], message=exc.message)


@router.post("/build", response_model=EspIdfOperationResponse)
def build_firmware(request: EspIdfBuildRequest) -> EspIdfOperationResponse:
    return espidf_service.build(request.practice_id, request.parameters, request.job_id)


@router.post("/flash", response_model=EspIdfOperationResponse)
def flash_firmware(request: EspIdfFlashRequest) -> EspIdfOperationResponse:
    monitor_was_active = serial_monitor_service.prepare_for_flash(request.port)
    result: EspIdfOperationResponse | None = None
    try:
        result = espidf_service.flash(request.job_id, request.port)
    finally:
        serial_monitor_service.finish_flash(
            request.port,
            success=bool(result and result.success),
            monitor_was_active=monitor_was_active,
        )
    if result is None:
        raise RuntimeError("ESP-IDF flash did not return a result.")
    return result
