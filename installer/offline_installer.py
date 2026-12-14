"""Instalación y autocomprobación completamente locales para Windows x64.

Este módulo no descarga ni repara artefactos. El instalador copia primero el
kit a un staging local, verifica su manifiesto SHA-256 y solo después modifica
las ubicaciones finales.
"""

from __future__ import annotations

import ctypes
import hashlib
import json
import logging
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import winreg
from dataclasses import asdict, dataclass
from datetime import datetime
from pathlib import Path, PurePosixPath
from typing import Callable, Iterable


try:
    from kit_build_constants import EXPECTED_MANIFEST_SHA256
except ImportError:  # Solo ocurre al ejecutar el código fuente o sus pruebas.
    EXPECTED_MANIFEST_SHA256 = ""


PRODUCT_NAME = "EntornoESP32"
EXPECTED_IDF_VERSION = "5.4.4"
EXPECTED_MODEL_SHA256 = "626b4a6678b86442240e33df819e00132d3ba7dddfE1cdc4fbb18e0a9615c62d".lower()
MODEL_FILENAME = "qwen2.5-3b-instruct-q4_k_m.gguf"
APP_DIRECTORY_NAME = "EntornoESP32"
MANIFEST_NAME = "SHA256SUMS.txt"
INSTALL_ROOT = Path(os.environ.get("PROGRAMFILES", r"C:\Program Files")) / APP_DIRECTORY_NAME
ESPRESSIF_ROOT = Path(r"C:\Espressif")
PROGRAM_DATA_ROOT = Path(os.environ.get("PROGRAMDATA", r"C:\ProgramData")) / APP_DIRECTORY_NAME
LOGS_ROOT = PROGRAM_DATA_ROOT / "logs"
STAGING_ROOT = Path(r"C:\E32S")
HTTP_TIMEOUT_SECONDS = 2.0


@dataclass(frozen=True)
class ManifestEntry:
    sha256: str
    relative_path: str


@dataclass
class CheckResult:
    name: str
    status: str
    detail: str


@dataclass(frozen=True)
class PathLengthReport:
    source_max_length: int
    staging_max_length: int
    espidf_destination_max_length: int
    application_destination_max_length: int
    final_destination_max_length: int
    source_longest_path: str
    staging_longest_path: str
    final_longest_path: str


class InstallFailure(RuntimeError):
    def __init__(self, stage: str, code: str, message: str, solution: str) -> None:
        super().__init__(message)
        self.stage = stage
        self.code = code
        self.message = message
        self.solution = solution

    def __str__(self) -> str:
        return (
            f"Etapa: {self.stage}\n"
            f"Código: {self.code}\n"
            f"Mensaje: {self.message}\n"
            f"Solución offline: {self.solution}"
        )


@dataclass
class InstallTransaction:
    app_backup: Path | None = None
    app_temporary: Path | None = None
    app_installed: bool = False
    installed_new_espidf: bool = False


def timestamp() -> str:
    return datetime.now().strftime("%Y%m%d_%H%M%S")


def absolute_path(path: str | os.PathLike[str]) -> Path:
    """Resolve a path lexically without requiring the target to exist."""

    return Path(os.path.abspath(os.path.expanduser(os.fspath(path))))


def windows_filesystem_path(path: str | os.PathLike[str]) -> str:
    """Return an absolute Win32 extended path, independent of LongPathsEnabled."""

    raw = os.fspath(path)
    if os.name != "nt":
        return str(absolute_path(raw))
    if raw.startswith("\\\\?\\"):
        return raw
    normalized = str(absolute_path(raw))
    if normalized.startswith("\\\\"):
        return "\\\\?\\UNC\\" + normalized[2:]
    return "\\\\?\\" + normalized


def path_exists(path: str | os.PathLike[str]) -> bool:
    return os.path.exists(windows_filesystem_path(path))


def path_is_file(path: str | os.PathLike[str]) -> bool:
    return os.path.isfile(windows_filesystem_path(path))


def path_is_dir(path: str | os.PathLike[str]) -> bool:
    return os.path.isdir(windows_filesystem_path(path))


def file_size(path: str | os.PathLike[str]) -> int:
    return os.stat(windows_filesystem_path(path)).st_size


def ensure_directory(path: str | os.PathLike[str]) -> None:
    os.makedirs(windows_filesystem_path(path), exist_ok=True)


def copy_file(source: str | os.PathLike[str], destination: str | os.PathLike[str]) -> None:
    destination_path = absolute_path(destination)
    ensure_directory(destination_path.parent)
    shutil.copy2(windows_filesystem_path(source), windows_filesystem_path(destination_path))


def replace_path(source: str | os.PathLike[str], destination: str | os.PathLike[str]) -> None:
    os.replace(windows_filesystem_path(source), windows_filesystem_path(destination))


def remove_tree(path: str | os.PathLike[str]) -> None:
    shutil.rmtree(windows_filesystem_path(path))


_STAGING_PREFIXES: tuple[tuple[tuple[str, ...], tuple[str, ...]], ...] = (
    (("payload", "esp-idf", "image"), ("idf",)),
    (("payload", "app"), ("app",)),
    (("payload", "llm"), ("llm",)),
    (("payload", "drivers"), ("drv",)),
    (("payload", "runtimes"), ("rt",)),
    (("payload", "licenses"), ("lic",)),
    (("Licencias",), ("lic-kit",)),
)


def staged_relative_path(relative: PurePosixPath | str) -> PurePosixPath:
    """Flatten the kit hierarchy into the deliberately short staging layout."""

    source = relative if isinstance(relative, PurePosixPath) else PurePosixPath(relative)
    for source_prefix, staging_prefix in _STAGING_PREFIXES:
        if source.parts[: len(source_prefix)] == source_prefix:
            return PurePosixPath(*staging_prefix, *source.parts[len(source_prefix) :])
    if len(source.parts) == 1:
        return PurePosixPath("meta", source.name)
    raise ValueError(f"Ruta del manifiesto sin destino de staging: {source.as_posix()}")


def _joined_manifest_path(
    root: Path,
    relative_path: str,
    relative_mapper: Callable[[PurePosixPath], PurePosixPath] | None = None,
) -> Path:
    relative = PurePosixPath(relative_path)
    mapped = relative_mapper(relative) if relative_mapper else relative
    return root.joinpath(*mapped.parts)


def calculate_path_lengths(kit_root: Path, entries: Iterable[ManifestEntry], staging: Path) -> PathLengthReport:
    """Calculate the worst source, staging and installed paths before copying."""

    source_candidates: list[Path] = []
    staging_candidates: list[Path] = []
    espidf_candidates: list[Path] = []
    application_candidates: list[Path] = []
    for entry in entries:
        relative = PurePosixPath(entry.relative_path)
        source_candidates.append(kit_root.joinpath(*relative.parts))
        staging_candidates.append(staging.joinpath(*staged_relative_path(relative).parts))
        parts = relative.parts
        if parts[:3] == ("payload", "esp-idf", "image"):
            espidf_candidates.append(ESPRESSIF_ROOT.joinpath(*parts[3:]))
        elif parts[:2] == ("payload", "app"):
            application_candidates.append(INSTALL_ROOT.joinpath(*parts[2:]))
        elif parts[:2] == ("payload", "llm"):
            application_candidates.append((INSTALL_ROOT / "LLM").joinpath(*parts[2:]))
        elif parts[:2] == ("payload", "licenses"):
            application_candidates.append((INSTALL_ROOT / "Licencias").joinpath(*parts[2:]))
        elif parts == ("LICENCIA.txt",):
            application_candidates.append(INSTALL_ROOT / "LICENCIA.txt")

    def longest(candidates: list[Path]) -> tuple[int, str]:
        if not candidates:
            return 0, ""
        texts = [str(absolute_path(candidate)) for candidate in candidates]
        value = max(texts, key=len)
        return len(value), value

    source_length, source_path = longest(source_candidates)
    staging_length, staging_path = longest(staging_candidates)
    espidf_length, espidf_path = longest(espidf_candidates)
    application_length, application_path = longest(application_candidates)
    final_length, final_path = max(
        ((espidf_length, espidf_path), (application_length, application_path)),
        key=lambda item: item[0],
    )
    return PathLengthReport(
        source_max_length=source_length,
        staging_max_length=staging_length,
        espidf_destination_max_length=espidf_length,
        application_destination_max_length=application_length,
        final_destination_max_length=final_length,
        source_longest_path=source_path,
        staging_longest_path=staging_path,
        final_longest_path=final_path,
    )


def sha256_file(path: Path, chunk_size: int = 4 * 1024 * 1024) -> str:
    digest = hashlib.sha256()
    with open(windows_filesystem_path(path), "rb") as handle:
        while chunk := handle.read(chunk_size):
            digest.update(chunk)
    return digest.hexdigest()


def parse_manifest_line(line: str) -> ManifestEntry:
    match = re.fullmatch(r"([0-9a-fA-F]{64})  (.+)", line.rstrip("\r\n"))
    if not match:
        raise ValueError("Línea de manifiesto inválida")
    relative = match.group(2).replace("\\", "/")
    pure_path = PurePosixPath(relative)
    if pure_path.is_absolute() or not pure_path.parts or ".." in pure_path.parts:
        raise ValueError("Ruta insegura en el manifiesto")
    if any(":" in part or part in {"", "."} for part in pure_path.parts):
        raise ValueError("Ruta insegura en el manifiesto")
    return ManifestEntry(match.group(1).lower(), pure_path.as_posix())


def load_manifest(path: Path) -> list[ManifestEntry]:
    try:
        with open(windows_filesystem_path(path), "r", encoding="utf-8") as handle:
            lines = handle.read().splitlines()
        entries = [parse_manifest_line(line) for line in lines if line.strip()]
    except (OSError, UnicodeError, ValueError) as exc:
        raise InstallFailure(
            "integridad",
            "MANIFEST_INVALID",
            f"No se pudo leer un manifiesto válido: {exc}",
            "Vuelva a copiar el kit completo desde el medio original.",
        ) from exc
    if not entries:
        raise InstallFailure(
            "integridad",
            "MANIFEST_EMPTY",
            "El manifiesto SHA-256 está vacío.",
            "Vuelva a copiar el kit completo desde el medio original.",
        )
    return entries


def verify_manifest(
    root: Path,
    entries: Iterable[ManifestEntry],
    logger: logging.Logger | None = None,
    relative_mapper: Callable[[PurePosixPath], PurePosixPath] | None = None,
) -> None:
    entries_list = list(entries)
    for index, entry in enumerate(entries_list, start=1):
        file_path = _joined_manifest_path(root, entry.relative_path, relative_mapper)
        if not path_is_file(file_path):
            raise InstallFailure(
                "integridad",
                "FILE_MISSING",
                f"Falta el archivo crítico: {entry.relative_path}",
                "La copia del kit está dañada o incompleta. Vuelva a copiar los archivos desde el medio original.",
            )
        actual = sha256_file(file_path)
        if actual != entry.sha256:
            raise InstallFailure(
                "integridad",
                "HASH_MISMATCH",
                f"El SHA-256 no coincide para: {entry.relative_path}",
                "La copia del kit está dañada o incompleta. Vuelva a copiar los archivos desde el medio original.",
            )
        if logger and (index % 5000 == 0 or index == len(entries_list)):
            logger.info("Integridad verificada: %d/%d archivos", index, len(entries_list))


def _offline_environment() -> dict[str, str]:
    environment = os.environ.copy()
    environment.update(
        {
            "PIP_NO_INDEX": "1",
            "PIP_DISABLE_PIP_VERSION_CHECK": "1",
            "GIT_TERMINAL_PROMPT": "0",
            "HTTP_PROXY": "http://127.0.0.1:9",
            "HTTPS_PROXY": "http://127.0.0.1:9",
            "ALL_PROXY": "http://127.0.0.1:9",
            "NO_PROXY": "127.0.0.1,localhost",
        }
    )
    return environment


def is_administrator() -> bool:
    try:
        return bool(ctypes.windll.shell32.IsUserAnAdmin())
    except (AttributeError, OSError):
        return False


def is_windows_x64() -> bool:
    return os.name == "nt" and os.environ.get("PROCESSOR_ARCHITECTURE", "").upper() in {"AMD64", "ARM64"}


def _run(
    command: list[str],
    *,
    stage: str,
    timeout: int,
    accepted_codes: set[int] | None = None,
    cwd: Path | None = None,
    environment: dict[str, str] | None = None,
    logger: logging.Logger | None = None,
) -> subprocess.CompletedProcess[str]:
    accepted = accepted_codes or {0}
    effective_environment = environment.copy() if environment is not None else _offline_environment()
    exact_cwd = absolute_path(cwd if cwd is not None else Path.cwd())
    command_text = subprocess.list2cmdline([str(part) for part in command])
    process_context = (
        f"Comando exacto: {command_text}\n"
        f"cwd exacto: {exact_cwd}\n"
        f"IDF_PATH detectado: {effective_environment.get('IDF_PATH', '<no definido>')}\n"
        f"IDF_TOOLS_PATH detectado: {effective_environment.get('IDF_TOOLS_PATH', '<no definido>')}"
    )
    if logger:
        logger.info("Ejecutando proceso local. %s", process_context.replace("\n", " | "))
    try:
        result = subprocess.run(
            command,
            # cmd.exe rechaza un cwd con prefijo \\?\ como si fuera UNC. Los
            # procesos se ejecutan en destinos deliberadamente cortos; el
            # prefijo extendido queda reservado para operaciones de archivos.
            cwd=str(exact_cwd) if cwd else None,
            env=effective_environment,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=timeout,
            check=False,
            shell=False,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
    except (OSError, subprocess.SubprocessError) as exc:
        if logger:
            logger.error("No se pudo iniciar el proceso. %s | Error: %s", process_context.replace("\n", " | "), exc)
        raise InstallFailure(
            stage,
            "PROCESS_START_FAILED",
            f"{process_context}\nError: {exc}",
            "Revise el log y confirme que el artefacto local del kit está completo.",
        ) from exc
    if result.returncode not in accepted:
        output = "\n".join(part.strip() for part in (result.stdout, result.stderr) if part.strip())
        detail = f"{process_context}\nSalida:\n{output[-4000:] or 'El proceso local terminó con error.'}"
        if logger:
            logger.error("El proceso terminó con EXIT_%s. %s", result.returncode, detail.replace("\n", " | "))
        raise InstallFailure(
            stage,
            f"EXIT_{result.returncode}",
            detail,
            "No se intentará una reparación por Internet. Revise el artefacto y el log antes de reintentar.",
        )
    return result


def _registry_value(root: int, subkey: str, name: str) -> object | None:
    try:
        with winreg.OpenKey(root, subkey) as key:
            value, _ = winreg.QueryValueEx(key, name)
            return value
    except OSError:
        return None


def vc_runtime_present() -> bool:
    keys = (
        r"SOFTWARE\Microsoft\VisualStudio\14.0\VC\Runtimes\x64",
        r"SOFTWARE\WOW6432Node\Microsoft\VisualStudio\14.0\VC\Runtimes\x64",
    )
    registered = any(_registry_value(winreg.HKEY_LOCAL_MACHINE, key, "Installed") == 1 for key in keys)
    system32 = Path(os.environ.get("SystemRoot", r"C:\Windows")) / "System32"
    required_dlls = ("MSVCP140.dll", "VCRUNTIME140.dll", "VCRUNTIME140_1.dll")
    return registered and all(path_is_file(system32 / name) for name in required_dlls)


def ensure_vc_runtime(staging: Path, logger: logging.Logger) -> str:
    if vc_runtime_present():
        logger.info("Runtime VC++ x64 ya instalado; no se reinstala.")
        return "present"
    installer = staging / "rt" / "VC_redist.x64.exe"
    if not path_is_file(installer):
        raise InstallFailure(
            "runtime",
            "VC_REDIST_MISSING",
            "Falta Microsoft Visual C++ Redistributable x64 en el payload.",
            "Use una copia íntegra del kit final.",
        )
    logger.info("Instalando runtime VC++ x64 desde el payload local.")
    _run(
        [str(installer), "/install", "/quiet", "/norestart"],
        stage="runtime",
        timeout=600,
        accepted_codes={0, 1638, 3010},
        logger=logger,
    )
    if not vc_runtime_present():
        raise InstallFailure(
            "runtime",
            "VC_REDIST_NOT_DETECTED",
            "El instalador terminó, pero el runtime VC++ x64 no quedó registrado.",
            "Reinicie Windows si el log indica 3010 y repita la autocomprobación.",
        )
    return "installed"


def _enumerate_subkeys(root: int, subkey: str) -> list[str]:
    try:
        with winreg.OpenKey(root, subkey) as key:
            count = winreg.QueryInfoKey(key)[0]
            return [winreg.EnumKey(key, index) for index in range(count)]
    except OSError:
        return []


def ch340_registered_ports() -> list[str]:
    base = r"SYSTEM\CurrentControlSet\Enum\USB\VID_1A86&PID_7523"
    ports: list[str] = []
    for instance in _enumerate_subkeys(winreg.HKEY_LOCAL_MACHINE, base):
        value = _registry_value(winreg.HKEY_LOCAL_MACHINE, f"{base}\\{instance}\\Device Parameters", "PortName")
        if isinstance(value, str) and re.fullmatch(r"COM[1-9][0-9]*", value, re.IGNORECASE):
            ports.append(value.upper())
    return sorted(set(ports))


def ch340_is_connected() -> bool:
    pnputil = Path(os.environ.get("SystemRoot", r"C:\Windows")) / "System32" / "pnputil.exe"
    if not path_is_file(pnputil):
        return False
    try:
        result = subprocess.run(
            [str(pnputil), "/enum-devices", "/connected", "/deviceids"],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            errors="replace",
            timeout=30,
            check=False,
            shell=False,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
    except (OSError, subprocess.SubprocessError):
        return False
    return result.returncode == 0 and "VID_1A86&PID_7523" in result.stdout.upper()


def pnputil_path() -> Path:
    return Path(os.environ.get("SystemRoot", r"C:\Windows")) / "System32" / "pnputil.exe"


def default_browser_registered() -> bool:
    prog_id = _registry_value(
        winreg.HKEY_CURRENT_USER,
        r"Software\Microsoft\Windows\Shell\Associations\UrlAssociations\http\UserChoice",
        "ProgId",
    )
    if isinstance(prog_id, str) and prog_id:
        command = _registry_value(winreg.HKEY_CLASSES_ROOT, rf"{prog_id}\shell\open\command", "")
        if isinstance(command, str) and command.strip():
            return True
    fallback = _registry_value(winreg.HKEY_CLASSES_ROOT, r"http\shell\open\command", "")
    return isinstance(fallback, str) and bool(fallback.strip())


def ensure_ch340_driver(staging: Path, logger: logging.Logger) -> str:
    ports = ch340_registered_ports()
    if ports:
        logger.info("CH340 ya registrado con puerto(s) %s; no se reinstala.", ", ".join(ports))
        return f"present:{','.join(ports)}"
    if not ch340_is_connected():
        logger.info("No hay CH340 conectado; el driver queda disponible sin instalarse.")
        return "not_required_no_connected_device"
    inf_path = staging / "drv" / "CH340" / "CH341SER.INF"
    if not path_is_file(inf_path):
        raise InstallFailure(
            "driver",
            "CH340_DRIVER_MISSING",
            "Se detectó un CH340 sin COM, pero falta CH341SER.INF.",
            "Use una copia íntegra del kit final.",
        )
    pnputil = pnputil_path()
    logger.info("Instalando únicamente el driver CH340/WCH firmado.")
    _run([str(pnputil), "/add-driver", str(inf_path), "/install"], stage="driver", timeout=180, logger=logger)
    ports = ch340_registered_ports()
    if not ports:
        raise InstallFailure(
            "driver",
            "CH340_COM_NOT_CREATED",
            "El paquete de driver se instaló, pero todavía no aparece un puerto COM para CH340.",
            "Desconecte y reconecte la placa, cambie el cable USB y ejecute la autocomprobación.",
        )
    return f"installed:{','.join(ports)}"


def _managed_git(esp_root: Path) -> Path | None:
    candidates = sorted((esp_root / "tools" / "idf-git").glob("*/cmd/git.exe"), reverse=True)
    return candidates[0] if candidates else None


def _managed_python(esp_root: Path) -> tuple[Path, Path] | None:
    """Return ESP-IDF's bundled Python and its matching portable venv."""

    candidates = sorted((esp_root / "tools" / "idf-python").glob("*/python.exe"), reverse=True)
    for executable in candidates:
        version_match = re.fullmatch(r"(\d+)\.(\d+)(?:\.\d+)?", executable.parent.name)
        if not version_match:
            continue
        major, minor = version_match.groups()
        environment = esp_root / "python_env" / f"idf5.4_py{major}.{minor}_env"
        if path_is_file(environment / "Scripts" / "python.exe"):
            return executable, environment
    return None


def _first_matching_file(root: Path, pattern: str) -> Path | None:
    candidates = sorted(root.glob(pattern), reverse=True)
    return next((candidate for candidate in candidates if path_is_file(candidate)), None)


def _espidf_runtime_context(esp_root: Path) -> tuple[Path, Path, dict[str, str]]:
    framework = esp_root / "frameworks" / f"esp-idf-v{EXPECTED_IDF_VERSION}"
    export_bat = framework / "export.bat"
    if not path_is_file(export_bat):
        raise InstallFailure(
            "ESP-IDF",
            "ESP_IDF_INCOMPLETE",
            f"No existe {export_bat}.",
            "No se intentará descargar ni reparar. Use nuevamente la imagen íntegra del kit.",
        )
    environment = _offline_environment()
    environment["IDF_PATH"] = str(framework)
    environment["IDF_TOOLS_PATH"] = str(esp_root)
    managed_python = _managed_python(esp_root)
    managed_git = _managed_git(esp_root)
    if not managed_python:
        raise InstallFailure(
            "ESP-IDF",
            "MANAGED_PYTHON_MISSING",
            "La imagen no contiene el Python portable y su entorno virtual de ESP-IDF.",
            "Use nuevamente la imagen íntegra del kit.",
        )
    python_executable, python_environment = managed_python
    required_tools = {
        "idf.py": framework / "tools" / "idf.py",
        "Git administrado": managed_git,
        "CMake": _first_matching_file(esp_root / "tools" / "cmake", "*/bin/cmake.exe"),
        "Ninja": _first_matching_file(esp_root / "tools" / "ninja", "*/ninja.exe"),
        "toolchain esp32": _first_matching_file(
            esp_root / "tools" / "xtensa-esp-elf",
            "*/xtensa-esp-elf/bin/xtensa-esp32-elf-gcc.exe",
        ),
    }
    missing_tools = [name for name, path in required_tools.items() if path is None or not path_is_file(path)]
    if missing_tools:
        raise InstallFailure(
            "ESP-IDF",
            "ESP_IDF_TOOLS_MISSING",
            "Faltan herramientas portables requeridas: " + ", ".join(missing_tools),
            "No se intentará descargar ni reparar. Use nuevamente la imagen íntegra del kit.",
        )
    if not path_is_dir(framework / "components" / "soc" / "esp32"):
        raise InstallFailure(
            "ESP-IDF",
            "ESP32_TARGET_MISSING",
            "La imagen no contiene los componentes del target esp32.",
            "No se intentará descargar ni reparar. Use nuevamente la imagen íntegra del kit.",
        )
    environment["IDF_PYTHON_ENV_PATH"] = str(python_environment)
    bootstrap_paths = [python_executable.parent]
    if managed_git:
        bootstrap_paths.append(managed_git.parent)
    environment["PATH"] = os.pathsep.join(
        [*(str(path) for path in bootstrap_paths), environment.get("PATH", "")]
    )
    return framework, export_bat, environment


def validate_espidf(esp_root: Path, logger: logging.Logger | None = None) -> str:
    framework, _, environment = _espidf_runtime_context(esp_root)
    comspec = environment.get("COMSPEC", "cmd.exe")
    command = "call export.bat >nul && idf.py --version"
    result = _run(
        [comspec, "/d", "/c", command],
        stage="ESP-IDF",
        timeout=120,
        cwd=framework,
        environment=environment,
        logger=logger,
    )
    output = "\n".join(part for part in (result.stdout, result.stderr) if part)
    match = re.search(r"ESP-IDF\s+v?(\d+\.\d+\.\d+)", output, re.IGNORECASE)
    if not match or match.group(1) != EXPECTED_IDF_VERSION:
        raise InstallFailure(
            "ESP-IDF",
            "ESP_IDF_VERSION_INVALID",
            output[-4000:] or f"No se confirmó ESP-IDF {EXPECTED_IDF_VERSION}.",
            "No se intentará una reparación remota. Restaure la imagen verificada del kit.",
        )
    if logger:
        logger.info(
            "ESP-IDF %s superó la validación runtime de framework, Python, herramientas, target y versión; "
            "la metadata Git no se inspecciona en destino.",
            EXPECTED_IDF_VERSION,
        )
    return EXPECTED_IDF_VERSION


def run_espidf_build_smoke_test(esp_root: Path, logger: logging.Logger) -> float:
    _, _, environment = _espidf_runtime_context(esp_root)
    checks_root = PROGRAM_DATA_ROOT / "checks"
    ensure_directory(checks_root)
    project = Path(tempfile.mkdtemp(prefix="idf-", dir=str(checks_root)))
    started = time.monotonic()
    try:
        ensure_directory(project / "main")
        (project / "CMakeLists.txt").write_text(
            "cmake_minimum_required(VERSION 3.16)\n"
            "include($ENV{IDF_PATH}/tools/cmake/project.cmake)\n"
            "project(entorno_esp32_runtime_check)\n",
            encoding="utf-8",
        )
        (project / "main" / "CMakeLists.txt").write_text(
            'idf_component_register(SRCS "main.c" INCLUDE_DIRS ".")\n',
            encoding="utf-8",
        )
        (project / "main" / "main.c").write_text("void app_main(void) {}\n", encoding="utf-8")
        comspec = environment.get("COMSPEC", "cmd.exe")
        # El destino soportado es C:\Espressif. Usar la variable ya validada
        # evita el doble escape de comillas que cmd.exe aplica al argumento /c.
        command = r"call %IDF_PATH%\export.bat >nul && idf.py set-target esp32 >nul && idf.py build"
        _run(
            [comspec, "/d", "/s", "/c", command],
            stage="ESP-IDF build offline",
            timeout=900,
            cwd=project,
            environment=environment,
            logger=logger,
        )
        firmware = project / "build" / "entorno_esp32_runtime_check.bin"
        if not path_is_file(firmware):
            raise InstallFailure(
                "ESP-IDF build offline",
                "BUILD_ARTIFACT_MISSING",
                f"El build terminó sin generar {firmware}.",
                "Use nuevamente la imagen íntegra del kit; no se intentará reparar por Internet.",
            )
        elapsed = time.monotonic() - started
        logger.info("Build offline mínimo para target esp32 aprobado en %.3f s.", elapsed)
        return elapsed
    finally:
        try:
            _safe_remove_tree(project, checks_root)
        finally:
            try:
                os.rmdir(windows_filesystem_path(checks_root))
            except OSError:
                pass


def _safe_remove_tree(path: Path, allowed_parent: Path) -> None:
    resolved = absolute_path(path)
    parent = absolute_path(allowed_parent)
    resolved_text = os.path.normcase(str(resolved))
    parent_text = os.path.normcase(str(parent))
    try:
        inside_parent = os.path.commonpath((resolved_text, parent_text)) == parent_text
    except ValueError:
        inside_parent = False
    if resolved_text == parent_text or not inside_parent:
        raise RuntimeError(f"Se rechazó borrar una ruta fuera del ámbito esperado: {resolved}")
    if path_exists(resolved):
        remove_tree(resolved)


def install_espidf(staging: Path, transaction: InstallTransaction, logger: logging.Logger) -> str:
    if path_exists(ESPRESSIF_ROOT):
        try:
            validate_espidf(ESPRESSIF_ROOT, logger)
        except InstallFailure as exc:
            raise InstallFailure(
                "ESP-IDF",
                "EXISTING_INSTALLATION_INVALID",
                f"Ya existe C:\\Espressif, pero no es una instalación íntegra: {exc.message}",
                "Renombre o retire manualmente C:\\Espressif después de respaldarlo y vuelva a ejecutar el instalador.",
            ) from exc
        logger.info("ESP-IDF existente válido; no se modifica.")
        return "existing_valid"

    source = staging / "idf"
    if not path_is_dir(source):
        raise InstallFailure(
            "ESP-IDF",
            "ESP_IDF_IMAGE_MISSING",
            "Falta la imagen local de ESP-IDF en el payload.",
            "Use una copia íntegra del kit final.",
        )
    temporary_target = ESPRESSIF_ROOT.with_name(f"Espressif.installing-{timestamp()}")
    if path_exists(temporary_target):
        raise InstallFailure(
            "ESP-IDF",
            "STALE_TRANSACTION",
            f"Ya existe una instalación temporal: {temporary_target}",
            "Revise el log anterior y retire esa carpeta temporal antes de reintentar.",
        )
    replace_path(source, temporary_target)
    replace_path(temporary_target, ESPRESSIF_ROOT)
    transaction.installed_new_espidf = True
    validate_espidf(ESPRESSIF_ROOT, logger)
    return "installed_from_verified_image"


def install_application(staging: Path, transaction: InstallTransaction, logger: logging.Logger) -> None:
    staged_app = staging / "app"
    staged_llm = staging / "llm"
    staged_licenses = staging / "lic"
    if not path_is_file(staged_app / "EntornoESP32.exe") or not path_is_dir(staged_llm):
        raise InstallFailure(
            "aplicación",
            "APP_PAYLOAD_INCOMPLETE",
            "La aplicación o el LLM no están completos en el staging verificado.",
            "Use una copia íntegra del kit final.",
        )
    model = staged_llm / MODEL_FILENAME
    if not path_is_file(model) or sha256_file(model) != EXPECTED_MODEL_SHA256:
        raise InstallFailure(
            "LLM",
            "MODEL_HASH_INVALID",
            "El GGUF del staging no coincide con el modelo Qwen aprobado.",
            "Use una copia íntegra del kit final.",
        )
    install_parent = INSTALL_ROOT.parent
    ensure_directory(install_parent)
    temporary_target = install_parent / f"{APP_DIRECTORY_NAME}.installing-{timestamp()}"
    if path_exists(temporary_target):
        raise InstallFailure(
            "aplicación",
            "STALE_TRANSACTION",
            f"Ya existe {temporary_target}.",
            "Revise el log anterior y retire esa carpeta temporal antes de reintentar.",
        )
    transaction.app_temporary = temporary_target
    replace_path(staged_app, temporary_target)
    replace_path(staged_llm, temporary_target / "LLM")
    if path_is_dir(staged_licenses):
        replace_path(staged_licenses, temporary_target / "Licencias")
    license_file = staging / "meta" / "LICENCIA.txt"
    if path_is_file(license_file):
        copy_file(license_file, temporary_target / "LICENCIA.txt")

    if path_exists(INSTALL_ROOT):
        backup = install_parent / f"{APP_DIRECTORY_NAME}.backup-{timestamp()}"
        replace_path(INSTALL_ROOT, backup)
        transaction.app_backup = backup
    replace_path(temporary_target, INSTALL_ROOT)
    transaction.app_temporary = None
    transaction.app_installed = True
    logger.info("Aplicación instalada en %s", INSTALL_ROOT)


def _request_json(url: str, *, timeout: float = HTTP_TIMEOUT_SECONDS) -> dict[str, object]:
    with urllib.request.urlopen(url, timeout=timeout) as response:
        return json.loads(response.read().decode("utf-8"))


def _free_loopback_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
        probe.bind(("127.0.0.1", 0))
        return int(probe.getsockname()[1])


def _wait_for_health(url: str, timeout_seconds: int) -> dict[str, object]:
    deadline = time.monotonic() + timeout_seconds
    last_error = "sin respuesta"
    while time.monotonic() < deadline:
        try:
            return _request_json(url)
        except (OSError, ValueError, urllib.error.URLError) as exc:
            last_error = str(exc)
            time.sleep(0.25)
    raise InstallFailure(
        "self-check",
        "HEALTH_TIMEOUT",
        f"El servicio local no quedó disponible: {last_error}",
        "Revise el log de instalación y el antivirus; no se requiere Internet.",
    )


def _stop_process(process: subprocess.Popen[object]) -> None:
    if process.poll() is not None:
        return
    process.terminate()
    try:
        process.wait(timeout=10)
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait(timeout=5)


def check_application_api(install_root: Path, logger: logging.Logger) -> tuple[CheckResult, CheckResult]:
    executable = install_root / "EntornoESP32.exe"
    if not path_is_file(executable):
        raise InstallFailure("self-check", "APP_NOT_FOUND", f"No existe {executable}.", "Reinstale desde el kit verificado.")
    before = set()
    for port in range(8765, 8815):
        try:
            _request_json(f"http://127.0.0.1:{port}/api/health", timeout=0.1)
            before.add(port)
        except Exception:
            pass
    environment = _offline_environment()
    environment["ENTORNO_ESP32_DISABLE_BROWSER"] = "1"
    # Esta fase comprueba explícitamente que el backend y su fallback funcionan
    # sin LLM. Qwen se carga y valida de forma independiente justo después.
    environment["TUTOR_LLM_ENABLED"] = "false"
    try:
        process = subprocess.Popen(
            [str(executable)],
            cwd=str(install_root),
            env=environment,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
    except OSError as exc:
        raise InstallFailure(
            "self-check",
            "APP_START_FAILED",
            str(exc),
            "Revise antivirus, permisos y que la distribución onedir esté completa.",
        ) from exc
    try:
        deadline = time.monotonic() + 45
        selected_port: int | None = None
        health: dict[str, object] = {}
        while time.monotonic() < deadline and selected_port is None:
            if process.poll() is not None:
                raise InstallFailure(
                    "self-check",
                    "APP_EXITED",
                    f"EntornoESP32.exe terminó con código {process.returncode}.",
                    "Revise el log launcher.log y la cuarentena del antivirus.",
                )
            for port in range(8765, 8815):
                if port in before:
                    continue
                try:
                    health = _request_json(f"http://127.0.0.1:{port}/api/health", timeout=0.2)
                    selected_port = port
                    break
                except Exception:
                    pass
            if selected_port is None:
                time.sleep(0.25)
        if selected_port is None:
            raise InstallFailure(
                "self-check",
                "APP_HEALTH_TIMEOUT",
                "Frontend/FastAPI no respondió en los puertos locales previstos.",
                "Revise launcher.log y permita EntornoESP32.exe en el antivirus local.",
            )
        tutor = _wait_for_health(f"http://127.0.0.1:{selected_port}/api/tutor/health", 45)
        if health.get("status") != "ok":
            raise InstallFailure("self-check", "APP_HEALTH_INVALID", str(health), "Revise launcher.log.")
        if tutor.get("fallback_available") is not True:
            raise InstallFailure(
                "self-check",
                "TUTOR_FALLBACK_MISSING",
                str(tutor),
                "Reinstale la aplicación desde el kit verificado.",
            )
        logger.info("Frontend/FastAPI disponible en 127.0.0.1:%d", selected_port)
        return (
            CheckResult("Frontend/FastAPI", "OK", f"127.0.0.1:{selected_port}"),
            CheckResult("Tutor fallback", "OK", "fallback_available=true"),
        )
    finally:
        _stop_process(process)


def check_qwen(install_root: Path, logger: logging.Logger) -> CheckResult:
    server = install_root / "LLM" / "llama.cpp" / "llama-server.exe"
    model = install_root / "LLM" / MODEL_FILENAME
    if not path_is_file(server) or not path_is_file(model):
        raise InstallFailure("self-check", "LLM_MISSING", "Falta llama-server o el GGUF.", "Reinstale desde el kit verificado.")
    if sha256_file(model) != EXPECTED_MODEL_SHA256:
        raise InstallFailure("self-check", "MODEL_HASH_INVALID", "El hash del GGUF no coincide.", "Reinstale desde el kit verificado.")
    port = _free_loopback_port()
    qwen_log = LOGS_ROOT / f"qwen_selfcheck_{timestamp()}.log"
    started = time.monotonic()
    with qwen_log.open("w", encoding="utf-8") as output:
        try:
            process = subprocess.Popen(
                [
                    str(server),
                    "--model",
                    str(model),
                    "--host",
                    "127.0.0.1",
                    "--port",
                    str(port),
                    "--ctx-size",
                    "2048",
                    "--n-predict",
                    "192",
                    "--temp",
                    "0.2",
                ],
                cwd=str(server.parent),
                env=_offline_environment(),
                stdout=output,
                stderr=subprocess.STDOUT,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            )
        except OSError as exc:
            raise InstallFailure(
                "self-check",
                "QWEN_START_FAILED",
                str(exc),
                f"Revise el runtime VC++ y el log {qwen_log}.",
            ) from exc
        try:
            health = _wait_for_health(f"http://127.0.0.1:{port}/health", 120)
            if health.get("status") != "ok":
                raise InstallFailure("self-check", "QWEN_HEALTH_INVALID", str(health), f"Revise {qwen_log}.")
        finally:
            _stop_process(process)
    elapsed = time.monotonic() - started
    logger.info("Qwen listo en %.3f s; proceso detenido tras la prueba.", elapsed)
    return CheckResult("Qwen puede iniciar", "OK", f"/health=ok en {elapsed:.3f} s")


def run_self_check(install_root: Path = INSTALL_ROOT, logger: logging.Logger | None = None) -> list[CheckResult]:
    active_logger = logger or configure_logging("selfcheck")
    if not path_is_file(install_root / "EntornoESP32.exe"):
        raise InstallFailure(
            "self-check",
            "APP_NOT_FOUND",
            f"No existe {install_root / 'EntornoESP32.exe'}.",
            "Instale nuevamente desde el kit verificado.",
        )
    if not default_browser_registered():
        raise InstallFailure(
            "self-check",
            "BROWSER_MISSING",
            "Windows no tiene un navegador registrado para abrir direcciones HTTP locales.",
            "Instale previamente un navegador desde un paquete offline autorizado y repita la comprobación.",
        )
    if not path_is_file(pnputil_path()):
        raise InstallFailure(
            "self-check",
            "PNPUTIL_MISSING",
            "La imagen de Windows no contiene pnputil.exe para administrar el driver CH340.",
            "Use una imagen de Windows que conserve la administración de drivers o prepare el driver manualmente offline.",
        )
    results = [
        CheckResult("Aplicación encontrada", "OK", str(install_root / "EntornoESP32.exe")),
        CheckResult("Navegador local", "OK", "asociación HTTP registrada"),
        CheckResult("Administrador de drivers", "OK", str(pnputil_path())),
    ]
    version = validate_espidf(ESPRESSIF_ROOT, active_logger)
    build_elapsed = run_espidf_build_smoke_test(ESPRESSIF_ROOT, active_logger)
    results.extend(
        [
            CheckResult("ESP-IDF instalado", "OK", str(ESPRESSIF_ROOT)),
            CheckResult("Versión ESP-IDF", "OK", version),
            CheckResult("Target", "OK", "esp32"),
            CheckResult("idf.py disponible", "OK", f"ESP-IDF {version}"),
            CheckResult("Build offline ESP-IDF", "OK", f"esp32 en {build_elapsed:.3f} s"),
        ]
    )
    frontend, fallback = check_application_api(install_root, active_logger)
    results.extend([frontend, fallback])
    results.append(CheckResult("llama-server encontrado", "OK", str(install_root / "LLM" / "llama.cpp" / "llama-server.exe")))
    results.append(CheckResult("GGUF encontrado/hash válido", "OK", EXPECTED_MODEL_SHA256))
    results.append(check_qwen(install_root, active_logger))
    ports = ch340_registered_ports()
    results.append(CheckResult("Puertos COM CH340", "INFO", ", ".join(ports) if ports else "No detectado"))
    report = LOGS_ROOT / f"selfcheck_{timestamp()}.json"
    report.write_text(json.dumps([asdict(result) for result in results], ensure_ascii=False, indent=2), encoding="utf-8")
    active_logger.info("Self-check guardado en %s", report)
    return results


def configure_logging(prefix: str = "instalacion") -> logging.Logger:
    LOGS_ROOT.mkdir(parents=True, exist_ok=True)
    log_path = LOGS_ROOT / f"{prefix}_{timestamp()}.log"
    logger = logging.getLogger(f"{PRODUCT_NAME}.{prefix}")
    logger.setLevel(logging.INFO)
    logger.handlers.clear()
    file_handler = logging.FileHandler(log_path, encoding="utf-8")
    file_handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s"))
    logger.addHandler(file_handler)
    logger.propagate = False
    setattr(logger, "log_path", log_path)
    return logger


def _manifest_hash_is_valid(manifest: Path) -> bool:
    return bool(EXPECTED_MANIFEST_SHA256) and sha256_file(manifest) == EXPECTED_MANIFEST_SHA256.lower()


def _allocate_staging() -> Path:
    ensure_directory(STAGING_ROOT)
    for slot in range(1, 10):
        candidate = STAGING_ROOT / str(slot)
        try:
            os.mkdir(windows_filesystem_path(candidate))
            return candidate
        except FileExistsError:
            continue
    raise InstallFailure(
        "copia local",
        "STAGING_SLOTS_EXHAUSTED",
        f"No hay un slot temporal libre bajo {STAGING_ROOT}.",
        f"Cierre otros instaladores y elimine únicamente los slots obsoletos de {STAGING_ROOT} después de revisar los logs.",
    )


def _remove_staging(staging: Path, logger: logging.Logger) -> None:
    try:
        _safe_remove_tree(staging, STAGING_ROOT)
        logger.info("Staging corto eliminado: %s", staging)
    except (OSError, RuntimeError) as exc:
        logger.warning("No se pudo limpiar el staging corto %s: %s", staging, exc)
        return
    try:
        os.rmdir(windows_filesystem_path(STAGING_ROOT))
    except OSError:
        pass


def copy_and_verify_kit(kit_root: Path, logger: logging.Logger) -> Path:
    manifest = kit_root / MANIFEST_NAME
    if not path_is_file(manifest) or not _manifest_hash_is_valid(manifest):
        raise InstallFailure(
            "integridad",
            "MANIFEST_HASH_MISMATCH",
            "El manifiesto del kit no coincide con el incorporado en el instalador.",
            "La copia del kit está dañada o incompleta. Vuelva a copiar los archivos desde el medio original.",
        )
    entries = load_manifest(manifest)
    required_bytes = 0
    for entry in entries:
        source_file = _joined_manifest_path(kit_root, entry.relative_path)
        if not path_is_file(source_file):
            raise InstallFailure(
                "integridad",
                "SOURCE_FILE_MISSING",
                f"El kit fuente no contiene {entry.relative_path}.",
                "La copia del kit está dañada o incompleta. Vuelva a copiar los archivos desde el medio original.",
            )
        required_bytes += file_size(source_file)
    ensure_directory(STAGING_ROOT)
    free_bytes = shutil.disk_usage(STAGING_ROOT).free
    if free_bytes < required_bytes + 1024 * 1024 * 1024:
        raise InstallFailure(
            "copia local",
            "DISK_SPACE_INSUFFICIENT",
            f"Se requieren al menos {(required_bytes + 1024 ** 3) / 1024 ** 3:.1f} GiB libres en C:.",
            "Libere espacio en disco y vuelva a ejecutar el instalador.",
        )
    staging = _allocate_staging()
    try:
        path_report = calculate_path_lengths(kit_root, entries, staging)
        logger.info(
            "Preflight de rutas: source=%d, staging=%d, destino_espidf=%d, destino_app=%d, destino_final=%d.",
            path_report.source_max_length,
            path_report.staging_max_length,
            path_report.espidf_destination_max_length,
            path_report.application_destination_max_length,
            path_report.final_destination_max_length,
        )
        logger.info("Ruta más larga de staging: %s", path_report.staging_longest_path)
        logger.info("Ruta final más larga: %s", path_report.final_longest_path)
        logger.info("Copiando archivos desde %s a staging corto %s", kit_root, staging)
        for index, entry in enumerate(entries, start=1):
            source = _joined_manifest_path(kit_root, entry.relative_path)
            destination = _joined_manifest_path(staging, entry.relative_path, staged_relative_path)
            copy_file(source, destination)
            if index % 5000 == 0 or index == len(entries):
                logger.info("Copia local: %d/%d archivos", index, len(entries))
        verify_manifest(staging, entries, logger, relative_mapper=staged_relative_path)
    except Exception as exc:
        _remove_staging(staging, logger)
        if isinstance(exc, InstallFailure):
            raise
        raise InstallFailure(
            "copia local",
            "LOCAL_COPY_FAILED",
            str(exc),
            "Compruebe el USB y el espacio libre, luego copie nuevamente el kit completo.",
        ) from exc
    logger.info("La copia local superó la verificación SHA-256 completa.")
    return staging


def _write_shortcut_via_wsh(target: Path, logger: logging.Logger) -> None:
    cscript = Path(os.environ.get("SystemRoot", r"C:\Windows")) / "System32" / "cscript.exe"
    public = Path(os.environ.get("PUBLIC", r"C:\Users\Public"))
    if not cscript.is_file():
        logger.warning("Windows Script Host no está disponible; no se creó acceso directo.")
        return
    desktop = public / "Desktop"
    desktop.mkdir(parents=True, exist_ok=True)
    shortcut = desktop / "Entorno ESP32.lnk"
    script = PROGRAM_DATA_ROOT / "crear_acceso_directo.vbs"
    target_text = str(target).replace('"', '""')
    shortcut_text = str(shortcut).replace('"', '""')
    working_text = str(target.parent).replace('"', '""')
    script.write_text(
        "Set shell = CreateObject(\"WScript.Shell\")\n"
        f"Set link = shell.CreateShortcut(\"{shortcut_text}\")\n"
        f"link.TargetPath = \"{target_text}\"\n"
        f"link.WorkingDirectory = \"{working_text}\"\n"
        "link.Description = \"Entorno ESP32\"\n"
        "link.Save\n",
        encoding="utf-16",
    )
    try:
        _run([str(cscript), "//nologo", str(script)], stage="acceso directo", timeout=30, logger=logger)
    except InstallFailure as exc:
        logger.warning("No se pudo crear el acceso directo: %s", exc)
    finally:
        try:
            script.unlink()
        except OSError:
            pass


def rollback(transaction: InstallTransaction, logger: logging.Logger) -> None:
    if transaction.app_temporary and path_exists(transaction.app_temporary):
        try:
            _safe_remove_tree(transaction.app_temporary, INSTALL_ROOT.parent)
            logger.info("Se eliminó la instalación temporal fallida de la aplicación.")
        except (OSError, RuntimeError) as exc:
            logger.error("No se pudo eliminar la instalación temporal fallida: %s", exc)
    if transaction.app_installed and path_exists(INSTALL_ROOT):
        try:
            _safe_remove_tree(INSTALL_ROOT, INSTALL_ROOT.parent)
            logger.info("Se eliminó la nueva aplicación tras el fallo controlado.")
        except (OSError, RuntimeError) as exc:
            logger.error("No se pudo eliminar la nueva aplicación fallida: %s", exc)
    if transaction.app_backup and path_exists(transaction.app_backup) and not path_exists(INSTALL_ROOT):
        try:
            replace_path(transaction.app_backup, INSTALL_ROOT)
            logger.info("Se restauró la versión anterior de la aplicación.")
        except OSError as exc:
            logger.error("No se pudo restaurar la aplicación anterior: %s", exc)
    if transaction.installed_new_espidf and path_exists(ESPRESSIF_ROOT):
        try:
            _safe_remove_tree(ESPRESSIF_ROOT, ESPRESSIF_ROOT.parent)
            logger.info("Se eliminó la nueva imagen ESP-IDF tras el fallo controlado.")
        except (OSError, RuntimeError) as exc:
            logger.error("No se pudo eliminar la nueva imagen ESP-IDF fallida: %s", exc)


def finalize(transaction: InstallTransaction, logger: logging.Logger) -> None:
    if transaction.app_backup and path_exists(transaction.app_backup):
        _safe_remove_tree(transaction.app_backup, INSTALL_ROOT.parent)
        logger.info("Se eliminó el respaldo de la aplicación tras completar todas las verificaciones.")


def uninstall_application(logger: logging.Logger) -> None:
    if not is_administrator():
        raise InstallFailure("permisos", "ADMIN_REQUIRED", "Se requieren permisos de administrador.", "Ejecute el instalador como administrador.")
    if path_exists(INSTALL_ROOT):
        _safe_remove_tree(INSTALL_ROOT, INSTALL_ROOT.parent)
        logger.info("Aplicación eliminada de %s", INSTALL_ROOT)
    else:
        logger.info("La aplicación no estaba instalada.")
    logger.info("ESP-IDF, drivers, runtime VC++ y datos de usuario se conservaron.")


def install(kit_root: Path, *, launch: bool = True) -> list[CheckResult]:
    logger = configure_logging()
    log_path = getattr(logger, "log_path", LOGS_ROOT)
    transaction = InstallTransaction()
    staging: Path | None = None
    try:
        if not is_windows_x64():
            raise InstallFailure("sistema", "WINDOWS_X64_REQUIRED", "Se requiere Windows x64.", "Use una PC Windows 10/11 x64 compatible.")
        if not is_administrator():
            raise InstallFailure(
                "permisos",
                "ADMIN_REQUIRED",
                "El instalador no tiene privilegios de administrador.",
                "Cierre y ejecute Instalar_EntornoESP32.exe como administrador.",
            )
        logger.info("Inicio de instalación offline. Red no requerida.")
        staging = copy_and_verify_kit(kit_root, logger)
        try:
            ensure_vc_runtime(staging, logger)
        except InstallFailure:
            raise
        except (OSError, shutil.Error) as exc:
            raise InstallFailure("runtime", "RUNTIME_STAGE_FAILED", str(exc), "Revise el log y el payload local.") from exc
        try:
            ensure_ch340_driver(staging, logger)
        except InstallFailure:
            raise
        except (OSError, shutil.Error) as exc:
            raise InstallFailure("driver", "DRIVER_STAGE_FAILED", str(exc), "Revise el log y el paquete CH340 local.") from exc
        try:
            install_espidf(staging, transaction, logger)
        except InstallFailure:
            raise
        except (OSError, shutil.Error) as exc:
            raise InstallFailure("ESP-IDF", "ESP_IDF_STAGE_FAILED", str(exc), "Revise permisos y espacio en C:.") from exc
        try:
            install_application(staging, transaction, logger)
        except InstallFailure:
            raise
        except (OSError, shutil.Error) as exc:
            raise InstallFailure("aplicación", "APP_STAGE_FAILED", str(exc), "Cierre instancias abiertas y vuelva a intentar.") from exc
        _write_shortcut_via_wsh(INSTALL_ROOT / "EntornoESP32.exe", logger)
        results = run_self_check(INSTALL_ROOT, logger)
        finalize(transaction, logger)
        logger.info("Instalación finalizada correctamente.")
        if launch:
            subprocess.Popen([str(INSTALL_ROOT / "EntornoESP32.exe")], cwd=str(INSTALL_ROOT), env=_offline_environment())
        return results
    except Exception:
        logger.exception("La instalación se detuvo; no se continuará con etapas posteriores.")
        rollback(transaction, logger)
        raise
    finally:
        if staging and path_exists(staging):
            _remove_staging(staging, logger)
        logger.info("Log de instalación: %s", log_path)


def format_results(results: list[CheckResult]) -> str:
    return "\n".join(f"{result.name:<36} {result.status:<5} {result.detail}" for result in results)
