"""Production entry point for the portable Windows build."""

from __future__ import annotations

import ctypes
import logging
import multiprocessing
import os
import socket
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

import uvicorn

from app.main import app
from app.runtime_paths import writable_runtime_root


HOST = "127.0.0.1"
FIRST_PORT = 8765
PORT_ATTEMPTS = 50


def _find_available_port() -> int:
    for port in range(FIRST_PORT, FIRST_PORT + PORT_ATTEMPTS):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
            try:
                probe.bind((HOST, port))
            except OSError:
                continue
            return port
    raise RuntimeError("No se encontró un puerto local libre para iniciar EntornoESP32.")


def _configure_logging() -> Path:
    log_dir = writable_runtime_root() / "logs"
    log_dir.mkdir(parents=True, exist_ok=True)
    log_path = log_dir / "launcher.log"
    logging.basicConfig(
        filename=log_path,
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
        encoding="utf-8",
        force=True,
    )
    return log_path


def _open_browser_when_ready(url: str) -> None:
    health_url = f"{url}/api/health"
    for _ in range(120):
        try:
            with urllib.request.urlopen(health_url, timeout=1) as response:
                if response.status == 200:
                    if os.getenv("ENTORNO_ESP32_DISABLE_BROWSER") != "1":
                        webbrowser.open(url, new=1)
                    return
        except OSError:
            time.sleep(0.25)
    logging.error("El servidor no respondió a tiempo en %s", health_url)


def _show_error(message: str, log_path: Path | None = None) -> None:
    detail = message
    if log_path is not None:
        detail += f"\n\nRegistro: {log_path}"
    try:
        ctypes.windll.user32.MessageBoxW(0, detail, "EntornoESP32", 0x10)
    except Exception:
        pass


def main() -> None:
    log_path: Path | None = None
    try:
        log_path = _configure_logging()
        port = _find_available_port()
        url = f"http://{HOST}:{port}"
        logging.info("Iniciando EntornoESP32 en %s", url)
        threading.Thread(target=_open_browser_when_ready, args=(url,), daemon=True).start()
        uvicorn.run(
            app,
            host=HOST,
            port=port,
            reload=False,
            access_log=False,
            log_config=None,
        )
    except Exception as exc:
        logging.exception("No se pudo iniciar EntornoESP32")
        _show_error(f"No se pudo iniciar EntornoESP32.\n\n{exc}", log_path)
        raise


if __name__ == "__main__":
    multiprocessing.freeze_support()
    main()
