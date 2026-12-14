from typing import Literal

from pydantic import BaseModel, Field


EspIdfErrorOrigin = Literal["environment", "system", "configuration", "device"]


class EspIdfStatusResponse(BaseModel):
    installed: bool
    version: str | None = None
    expected_version: str = "5.4.4"
    target: str = "esp32"
    ready: bool
    error_category: str | None = None
    message: str


class SerialPortInfo(BaseModel):
    device: str
    description: str | None = None
    manufacturer: str | None = None
    vid: int | None = None
    pid: int | None = None


class EspIdfPortsResponse(BaseModel):
    ports: list[SerialPortInfo]
    message: str


class EspIdfBuildRequest(BaseModel):
    practice_id: str = Field(min_length=1, max_length=100)
    parameters: dict[str, object]
    job_id: str | None = None


class EspIdfFlashRequest(BaseModel):
    job_id: str = Field(min_length=1, max_length=64)
    port: str = Field(min_length=1, max_length=32)


class EspIdfStep(BaseModel):
    id: str
    label: str
    status: Literal["pending", "success", "failed"]


class EspIdfOperationResponse(BaseModel):
    success: bool
    status: Literal["build_success", "build_failed", "flash_success", "flash_failed"]
    duration_ms: int
    job_id: str | None = None
    firmware_ready: bool
    exit_code: int | None = None
    error_category: str | None = None
    error_origin: EspIdfErrorOrigin | None = None
    message: str
    steps: list[EspIdfStep] = Field(default_factory=list)
    logs: str = ""
