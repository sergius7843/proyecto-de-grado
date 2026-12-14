from typing import Literal

from pydantic import BaseModel, Field


SerialMonitorState = Literal["disconnected", "connecting", "listening", "stopped", "error"]


class SerialStartRequest(BaseModel):
    port: str = Field(min_length=4, max_length=32, pattern=r"^COM[1-9][0-9]*$")


class SerialMonitorStatus(BaseModel):
    state: SerialMonitorState
    port: str | None = None
    baud_rate: int = 115200
    message: str
    error_category: str | None = None

