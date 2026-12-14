"""Centralized resource and writable-data paths for source and PyInstaller runs."""

from __future__ import annotations

import os
import sys
import tempfile
from functools import lru_cache
from pathlib import Path


def is_frozen() -> bool:
    return bool(getattr(sys, "frozen", False))


def app_resources_dir() -> Path:
    """Return the bundled/read-only ``app`` resource directory."""
    return Path(__file__).resolve().parent


def data_dir() -> Path:
    return app_resources_dir() / "data"


def templates_dir() -> Path:
    return app_resources_dir() / "templates"


def frontend_dist_dir() -> Path:
    if is_frozen():
        bundle_root = Path(getattr(sys, "_MEIPASS", Path(sys.executable).resolve().parent))
        return bundle_root / "frontend" / "dist"
    return Path(__file__).resolve().parents[2] / "frontend" / "dist"


def environment_file() -> Path:
    if is_frozen():
        return Path(sys.executable).resolve().parent / ".env"
    return Path(__file__).resolve().parents[1] / ".env"


def _can_write(directory: Path) -> bool:
    try:
        directory.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(prefix="entorno-esp32-", dir=directory):
            pass
        return True
    except OSError:
        return False


@lru_cache
def writable_runtime_root() -> Path:
    configured = os.getenv("ENTORNO_ESP32_RUNTIME_ROOT")
    if configured:
        candidates = [Path(configured).expanduser()]
    elif is_frozen():
        candidates = [Path(sys.executable).resolve().parent / "runtime"]
    else:
        candidates = [Path(__file__).resolve().parents[2] / "runtime"]

    local_app_data = os.getenv("LOCALAPPDATA")
    if local_app_data:
        candidates.append(Path(local_app_data) / "EntornoESP32" / "runtime")

    for candidate in candidates:
        resolved = candidate.resolve()
        if _can_write(resolved):
            return resolved

    raise OSError("No se encontró una ubicación con permisos de escritura para EntornoESP32.")


def evidence_file() -> Path:
    if is_frozen():
        return writable_runtime_root() / "data" / "evidence_log.json"
    return data_dir() / "evidence_log.json"
