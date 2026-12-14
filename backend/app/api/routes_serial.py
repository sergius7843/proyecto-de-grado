import asyncio

from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect

from app.models.serial_models import SerialMonitorStatus, SerialStartRequest
from app.services.serial_monitor_service import SerialMonitorError, serial_monitor_service


router = APIRouter(prefix="/serial", tags=["serial"])


@router.get("/status", response_model=SerialMonitorStatus)
def get_serial_status() -> SerialMonitorStatus:
    return serial_monitor_service.status()


@router.post("/start", response_model=SerialMonitorStatus)
def start_serial_monitor(request: SerialStartRequest) -> SerialMonitorStatus:
    try:
        return serial_monitor_service.start(request.port)
    except SerialMonitorError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"category": exc.category, "message": exc.message},
        ) from exc


@router.post("/stop", response_model=SerialMonitorStatus)
def stop_serial_monitor() -> SerialMonitorStatus:
    return serial_monitor_service.stop()


@router.websocket("/ws")
async def serial_stream(websocket: WebSocket) -> None:
    await websocket.accept()
    queue = serial_monitor_service.subscribe(asyncio.get_running_loop())
    event_task = asyncio.create_task(queue.get())
    receive_task = asyncio.create_task(websocket.receive())
    try:
        while True:
            done, _ = await asyncio.wait(
                {event_task, receive_task},
                return_when=asyncio.FIRST_COMPLETED,
            )
            if receive_task in done:
                message = receive_task.result()
                if message["type"] == "websocket.disconnect":
                    break
                # The monitor is deliberately read-only; incoming payloads are ignored.
                receive_task = asyncio.create_task(websocket.receive())
            if event_task in done:
                await websocket.send_json(event_task.result())
                event_task = asyncio.create_task(queue.get())
    except WebSocketDisconnect:
        pass
    finally:
        event_task.cancel()
        receive_task.cancel()
        serial_monitor_service.unsubscribe(queue)

