from __future__ import annotations

import asyncio
import re
import threading
from functools import partial
from typing import Any, Callable, Iterable

from serial import Serial, SerialException
from serial.tools import list_ports

from app.models.serial_models import SerialMonitorStatus


SERIAL_BAUD_RATE = 115200
SERIAL_READ_TIMEOUT_SECONDS = 0.2
SUBSCRIBER_QUEUE_LIMIT = 256
COM_PORT_PATTERN = re.compile(r"^COM[1-9][0-9]*$", re.IGNORECASE)


class SerialMonitorError(Exception):
    def __init__(self, category: str, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.category = category
        self.message = message
        self.status_code = status_code


class SerialMonitorService:
    """Owns one read-only serial connection and streams complete lines to subscribers."""

    def __init__(
        self,
        ports_provider: Callable[[], Iterable[Any]] | None = None,
        serial_factory: Callable[..., Any] | None = None,
    ) -> None:
        self._ports_provider = ports_provider or list_ports.comports
        self._serial_factory = serial_factory or Serial
        self._lock = threading.RLock()
        self._serial: Any | None = None
        self._reader_thread: threading.Thread | None = None
        self._stop_event: threading.Event | None = None
        self._flash_in_progress = False
        self._subscribers: dict[asyncio.Queue[dict[str, Any]], asyncio.AbstractEventLoop] = {}
        self._status = SerialMonitorStatus(
            state="disconnected",
            message="Monitor serial desconectado.",
        )

    @staticmethod
    def _device_name(port: Any) -> str | None:
        if isinstance(port, str):
            return port
        device = getattr(port, "device", None)
        return str(device) if device else None

    def _detected_port(self, requested_port: str) -> str:
        if not COM_PORT_PATTERN.fullmatch(requested_port):
            raise SerialMonitorError("INVALID_PORT", "El puerto serie seleccionado no es válido.")
        try:
            devices = [self._device_name(port) for port in self._ports_provider()]
        except Exception as exc:
            raise SerialMonitorError(
                "PORT_DETECTION_FAILED",
                "No se pudieron consultar los puertos serie del equipo.",
                503,
            ) from exc
        selected = next(
            (device for device in devices if device and device.casefold() == requested_port.casefold()),
            None,
        )
        if selected is None:
            raise SerialMonitorError(
                "PORT_NOT_FOUND",
                "El puerto seleccionado no está disponible. Verifica la conexión y actualiza la lista.",
                404,
            )
        return selected

    def status(self) -> SerialMonitorStatus:
        with self._lock:
            return self._status.model_copy(deep=True)

    def _set_status(
        self,
        state: str,
        message: str,
        *,
        port: str | None = None,
        error_category: str | None = None,
    ) -> SerialMonitorStatus:
        status = SerialMonitorStatus(
            state=state,
            port=port,
            baud_rate=SERIAL_BAUD_RATE,
            message=message,
            error_category=error_category,
        )
        with self._lock:
            self._status = status
        self._broadcast({"type": "status", "status": status.model_dump()})
        return status.model_copy(deep=True)

    @staticmethod
    def _enqueue(queue: asyncio.Queue[dict[str, Any]], event: dict[str, Any]) -> None:
        if queue.full():
            try:
                queue.get_nowait()
            except asyncio.QueueEmpty:
                pass
        try:
            queue.put_nowait(event)
        except asyncio.QueueFull:
            pass

    def _broadcast(self, event: dict[str, Any]) -> None:
        with self._lock:
            subscribers = list(self._subscribers.items())
        for queue, loop in subscribers:
            try:
                loop.call_soon_threadsafe(partial(self._enqueue, queue, event.copy()))
            except RuntimeError:
                self.unsubscribe(queue)

    def subscribe(self, loop: asyncio.AbstractEventLoop) -> asyncio.Queue[dict[str, Any]]:
        queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue(maxsize=SUBSCRIBER_QUEUE_LIMIT)
        with self._lock:
            self._subscribers[queue] = loop
            status_event = {"type": "status", "status": self._status.model_dump()}
        queue.put_nowait(status_event)
        return queue

    def unsubscribe(self, queue: asyncio.Queue[dict[str, Any]]) -> None:
        with self._lock:
            self._subscribers.pop(queue, None)

    @staticmethod
    def _open_error(exc: BaseException, port: str) -> SerialMonitorError:
        detail = str(exc).casefold()
        if isinstance(exc, PermissionError) or any(
            marker in detail for marker in ("access is denied", "acceso denegado", "permission", "busy", "being used")
        ):
            return SerialMonitorError(
                "PORT_BUSY",
                f"El puerto {port} está siendo utilizado por otro proceso.",
                409,
            )
        return SerialMonitorError(
            "SERIAL_OPEN_FAILED",
            f"No se pudo abrir {port}. Verifica que la ESP32 esté conectada.",
            409,
        )

    def start(self, requested_port: str) -> SerialMonitorStatus:
        selected_port = self._detected_port(requested_port)
        with self._lock:
            if self._flash_in_progress:
                raise SerialMonitorError(
                    "FLASH_IN_PROGRESS",
                    "Espera a que termine la carga antes de iniciar el monitor serial.",
                    409,
                )
            if (
                self._status.state in {"connecting", "listening"}
                and self._status.port
                and self._status.port.casefold() == selected_port.casefold()
            ):
                return self._status.model_copy(deep=True)
            previous_active = self._status.state in {"connecting", "listening"}

        if previous_active:
            self.stop("Se cerró el monitor anterior para cambiar de puerto.")

        self._set_status(
            "connecting",
            f"Abriendo {selected_port} a {SERIAL_BAUD_RATE} baudios...",
            port=selected_port,
        )
        try:
            serial_handle = self._serial_factory(
                port=selected_port,
                baudrate=SERIAL_BAUD_RATE,
                timeout=SERIAL_READ_TIMEOUT_SECONDS,
            )
        except (SerialException, OSError, ValueError) as exc:
            error = self._open_error(exc, selected_port)
            self._set_status(
                "error",
                error.message,
                port=selected_port,
                error_category=error.category,
            )
            raise error from exc

        stop_event = threading.Event()
        reader_thread = threading.Thread(
            target=self._read_loop,
            args=(serial_handle, stop_event, selected_port),
            name=f"serial-monitor-{selected_port}",
            daemon=True,
        )
        with self._lock:
            if self._flash_in_progress:
                try:
                    serial_handle.close()
                finally:
                    self._set_status(
                        "stopped",
                        "El monitor se detuvo para permitir la carga del firmware.",
                        port=selected_port,
                    )
                raise SerialMonitorError(
                    "FLASH_IN_PROGRESS",
                    "Espera a que termine la carga antes de iniciar el monitor serial.",
                    409,
                )
            self._serial = serial_handle
            self._stop_event = stop_event
            self._reader_thread = reader_thread
        self._set_status(
            "listening",
            f"Escuchando {selected_port} a {SERIAL_BAUD_RATE} baudios.",
            port=selected_port,
        )
        reader_thread.start()
        return self.status()

    def _read_loop(self, serial_handle: Any, stop_event: threading.Event, port: str) -> None:
        try:
            while not stop_event.is_set():
                try:
                    raw_line = serial_handle.readline()
                except (SerialException, OSError, TypeError) as exc:
                    if not stop_event.is_set():
                        self._set_status(
                            "error",
                            f"Se perdió la conexión con {port}. Verifica el cable USB.",
                            port=port,
                            error_category="SERIAL_DISCONNECTED",
                        )
                    break
                if not raw_line:
                    continue
                if isinstance(raw_line, bytes):
                    line = raw_line.decode("utf-8", errors="replace").rstrip("\r\n")
                else:
                    line = str(raw_line).rstrip("\r\n")
                self._broadcast({"type": "line", "line": line})
        finally:
            try:
                serial_handle.close()
            except (SerialException, OSError):
                pass
            with self._lock:
                if self._serial is serial_handle:
                    self._serial = None
                    self._stop_event = None
                    self._reader_thread = None

    def stop(self, message: str = "Monitor serial detenido.") -> SerialMonitorStatus:
        with self._lock:
            serial_handle = self._serial
            stop_event = self._stop_event
            reader_thread = self._reader_thread
            port = self._status.port
            if stop_event is not None:
                stop_event.set()

        if serial_handle is not None:
            try:
                serial_handle.close()
            except (SerialException, OSError):
                pass
        if reader_thread is not None and reader_thread is not threading.current_thread():
            reader_thread.join(timeout=max(1.0, SERIAL_READ_TIMEOUT_SECONDS * 4))

        with self._lock:
            if self._serial is serial_handle:
                self._serial = None
                self._stop_event = None
                self._reader_thread = None
        return self._set_status("stopped", message, port=port)

    def prepare_for_flash(self, port: str) -> bool:
        """Reserve serial access for flashing and close any active monitor first."""
        with self._lock:
            self._flash_in_progress = True
            was_active = self._status.state in {"connecting", "listening"}
        if was_active:
            self.stop("Monitor detenido automáticamente para liberar el puerto antes de cargar.")
        return was_active

    def finish_flash(self, port: str, success: bool, monitor_was_active: bool) -> SerialMonitorStatus:
        with self._lock:
            self._flash_in_progress = False
            if monitor_was_active:
                message = (
                    "La carga terminó. Puedes iniciar nuevamente el monitor serial."
                    if success
                    else "La carga terminó con un error. El monitor permanece detenido; puedes iniciarlo nuevamente."
                )
                return self._set_status("stopped", message, port=port)
            return self._status.model_copy(deep=True)

    def shutdown(self) -> None:
        self.stop("Monitor serial detenido al cerrar la aplicación.")


serial_monitor_service = SerialMonitorService()
