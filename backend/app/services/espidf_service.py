import json
import os
import re
import subprocess
import time
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable, Iterable

from dotenv import load_dotenv

from app.models.codegen_models import CodePreviewResponse
from app.models.espidf_models import (
    EspIdfOperationResponse,
    EspIdfPortsResponse,
    EspIdfStatusResponse,
    EspIdfStep,
    SerialPortInfo,
)
from app.runtime_paths import environment_file, writable_runtime_root
from app.services import template_engine


EXPECTED_VERSION = "5.4.4"
TARGET = "esp32"
JOB_METADATA_FILENAME = "job.json"
COM_PORT_PATTERN = re.compile(r"^COM[1-9][0-9]*$", re.IGNORECASE)
CMD_META_CHARACTERS = re.compile(r"[&|<>()^%!\r\n]")

load_dotenv(environment_file(), override=False)


@dataclass(frozen=True)
class _ProcessResult:
    return_code: int | None
    stdout: str
    stderr: str
    timed_out: bool = False

    @property
    def combined_output(self) -> str:
        sections = []
        if self.stdout.strip():
            sections.append(self.stdout.rstrip())
        if self.stderr.strip():
            sections.append(self.stderr.rstrip())
        return "\n".join(sections)


@dataclass(frozen=True)
class PreparedProject:
    job_id: str
    job_dir: Path
    project_dir: Path
    build_dir: Path
    logs_dir: Path
    preview: CodePreviewResponse


class EspIdfServiceError(Exception):
    def __init__(self, category: str, message: str, origin: str = "system", logs: str = "") -> None:
        super().__init__(message)
        self.category = category
        self.message = message
        self.origin = origin
        self.logs = logs


def _environment_timeout(name: str, default: int) -> int:
    raw_value = os.getenv(name)
    if not raw_value:
        return default
    try:
        value = int(raw_value)
    except ValueError:
        return default
    return max(10, value)


def _as_text(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, bytes):
        return value.decode("utf-8", errors="replace")
    return str(value)


class EspIdfService:
    """Single entry point for controlled ESP-IDF build and flash operations."""

    def __init__(
        self,
        idf_path: str | Path | None = None,
        workspace_root: str | Path | None = None,
        build_timeout_seconds: int | None = None,
        flash_timeout_seconds: int | None = None,
        process_runner: Callable[..., Any] | None = None,
        ports_provider: Callable[[], Iterable[Any]] | None = None,
    ) -> None:
        self._explicit_idf_path = Path(idf_path).expanduser() if idf_path else None
        default_workspace = writable_runtime_root() / "workspaces"
        configured_workspace = workspace_root or os.getenv("ESP_IDF_WORKSPACE_ROOT")
        self.workspace_root = Path(configured_workspace).expanduser().resolve() if configured_workspace else default_workspace
        self.build_timeout_seconds = build_timeout_seconds or _environment_timeout("ESP_IDF_BUILD_TIMEOUT_SECONDS", 900)
        self.flash_timeout_seconds = flash_timeout_seconds or _environment_timeout("ESP_IDF_FLASH_TIMEOUT_SECONDS", 180)
        self._process_runner = process_runner or subprocess.run
        self._ports_provider = ports_provider

    def _configured_idf_path(self) -> Path | None:
        if self._explicit_idf_path is not None:
            return self._explicit_idf_path.resolve()
        configured = os.getenv("ESP_IDF_PATH") or os.getenv("IDF_PATH")
        return Path(configured).expanduser().resolve() if configured else None

    @staticmethod
    def _tools_path_for(idf_root: Path) -> Path:
        configured = os.getenv("IDF_TOOLS_PATH")
        if configured:
            return Path(configured).expanduser().resolve()
        if idf_root.parent.name.casefold() == "frameworks":
            return idf_root.parent.parent.resolve()
        return (Path.home() / ".espressif").resolve()

    @staticmethod
    def _managed_bootstrap_paths(tools_root: Path) -> list[Path]:
        """Locate Python and Git installed by the official Windows offline tools."""

        def newest(pattern: str) -> Path | None:
            executables = [path for path in tools_root.glob(pattern) if path.is_file()]
            if not executables:
                return None

            def version_key(path: Path) -> tuple[int, ...]:
                for part in reversed(path.parts):
                    if re.fullmatch(r"\d+(?:\.\d+)+", part):
                        return tuple(int(number) for number in part.split("."))
                return ()

            return max(executables, key=version_key).parent

        candidates = [
            newest("tools/idf-python/*/python.exe"),
            newest("tools/idf-git/*/cmd/git.exe"),
        ]
        return [candidate.resolve() for candidate in candidates if candidate is not None]

    def _process_environment(self, idf_root: Path) -> dict[str, str]:
        environment = os.environ.copy()
        tools_root = self._tools_path_for(idf_root)
        environment["IDF_PATH"] = str(idf_root.resolve())
        environment["IDF_TOOLS_PATH"] = str(tools_root)

        existing_path = environment.get("PATH", "")
        bootstrap_paths = self._managed_bootstrap_paths(tools_root)
        if bootstrap_paths:
            environment["PATH"] = os.pathsep.join([*(str(path) for path in bootstrap_paths), existing_path])
        return environment

    def _candidate_idf_paths(self) -> list[Path]:
        configured = self._configured_idf_path()
        if configured is not None:
            return [configured]

        candidates = [
            Path("C:/Espressif/frameworks/esp-idf-v5.4.4"),
            Path.home() / "esp" / "esp-idf",
        ]
        frameworks_dir = Path("C:/Espressif/frameworks")
        if frameworks_dir.is_dir():
            candidates.extend(sorted(frameworks_dir.glob("esp-idf-*"), reverse=True))

        unique: list[Path] = []
        seen: set[str] = set()
        for candidate in candidates:
            resolved = candidate.expanduser().resolve()
            key = str(resolved).casefold()
            if key not in seen:
                seen.add(key)
                unique.append(resolved)
        return unique

    def _locate_idf(self) -> Path | None:
        return next((candidate for candidate in self._candidate_idf_paths() if candidate.is_dir()), None)

    @staticmethod
    def _safe_cmd_argument(value: str | Path) -> str:
        text = str(value)
        if CMD_META_CHARACTERS.search(text):
            raise EspIdfServiceError(
                "UNSAFE_LOCAL_PATH",
                "La ruta local de ESP-IDF contiene caracteres no compatibles con la activación segura de Windows.",
                "environment",
            )
        return subprocess.list2cmdline([text])

    def _command_for(self, idf_root: Path, arguments: list[str]) -> list[str]:
        export_bat = idf_root / "export.bat"
        if not export_bat.is_file():
            raise EspIdfServiceError(
                "ESP_IDF_INCOMPLETE",
                "La instalación encontrada no contiene export.bat.",
                "environment",
            )

        quoted_export = self._safe_cmd_argument(export_bat)
        quoted_arguments = " ".join(self._safe_cmd_argument(argument) for argument in arguments)
        command = f"call {quoted_export} && idf.py {quoted_arguments}".rstrip()
        return [os.environ.get("COMSPEC") or "cmd.exe", "/d", "/s", "/c", command]

    def _run_idf(self, idf_root: Path, arguments: list[str], timeout_seconds: int) -> _ProcessResult:
        command = self._command_for(idf_root, arguments)
        kwargs: dict[str, Any] = {
            "args": command,
            "env": self._process_environment(idf_root),
            "stdout": subprocess.PIPE,
            "stderr": subprocess.PIPE,
            "text": True,
            "encoding": "utf-8",
            "errors": "replace",
            "timeout": timeout_seconds,
            "check": False,
            "shell": False,
        }
        if os.name == "nt":
            kwargs["creationflags"] = subprocess.CREATE_NO_WINDOW

        try:
            completed = self._process_runner(**kwargs)
        except subprocess.TimeoutExpired as exc:
            return _ProcessResult(
                return_code=None,
                stdout=_as_text(exc.stdout),
                stderr=_as_text(exc.stderr),
                timed_out=True,
            )
        except (OSError, subprocess.SubprocessError) as exc:
            raise EspIdfServiceError(
                "PROCESS_INTERRUPTED",
                "No se pudo iniciar o completar el proceso de ESP-IDF.",
                "environment",
                str(exc),
            ) from exc

        return _ProcessResult(
            return_code=int(completed.returncode),
            stdout=_as_text(completed.stdout),
            stderr=_as_text(completed.stderr),
        )

    def get_status(self) -> EspIdfStatusResponse:
        idf_root = self._locate_idf()
        if idf_root is None:
            configured = self._configured_idf_path()
            configured_hint = f" Ruta configurada: {configured}." if configured else ""
            return EspIdfStatusResponse(
                installed=False,
                ready=False,
                error_category="ESP_IDF_NOT_INSTALLED",
                message=(
                    "ESP-IDF no está disponible en este equipo. "
                    "Instala ESP-IDF v5.4.4 o configura ESP_IDF_PATH con su ruta."
                    f"{configured_hint}"
                ),
            )

        if not (idf_root / "export.bat").is_file():
            return EspIdfStatusResponse(
                installed=True,
                ready=False,
                error_category="ESP_IDF_INCOMPLETE",
                message="La instalación encontrada no contiene export.bat.",
            )

        try:
            result = self._run_idf(idf_root, ["--version"], timeout_seconds=60)
        except EspIdfServiceError as exc:
            return EspIdfStatusResponse(
                installed=True,
                ready=False,
                error_category=exc.category,
                message=exc.message,
            )

        if result.timed_out:
            return EspIdfStatusResponse(
                installed=True,
                ready=False,
                error_category="TIMEOUT",
                message="ESP-IDF no respondió a tiempo al comprobar su versión.",
            )

        output = result.combined_output
        version_match = re.search(r"ESP-IDF\s+v?(\d+\.\d+\.\d+)", output, re.IGNORECASE)
        version = version_match.group(1) if version_match else None
        if result.return_code != 0 or version is None:
            return EspIdfStatusResponse(
                installed=True,
                version=version,
                ready=False,
                error_category="ESP_IDF_ENVIRONMENT_ERROR",
                message="ESP-IDF fue localizado, pero su entorno no pudo activarse correctamente.",
            )
        if version != EXPECTED_VERSION:
            return EspIdfStatusResponse(
                installed=True,
                version=version,
                ready=False,
                error_category="UNEXPECTED_VERSION",
                message=f"Se detectó ESP-IDF {version}; esta iteración requiere exactamente {EXPECTED_VERSION}.",
            )
        return EspIdfStatusResponse(
            installed=True,
            version=version,
            ready=True,
            message=f"ESP-IDF {version} está listo para compilar para {TARGET}.",
        )

    def _load_ports(self) -> Iterable[Any]:
        if self._ports_provider is not None:
            return self._ports_provider()
        try:
            from serial.tools import list_ports
        except ImportError as exc:
            raise EspIdfServiceError(
                "SERIAL_DEPENDENCY_MISSING",
                "pyserial no está disponible en el entorno del backend.",
                "environment",
            ) from exc
        return list_ports.comports()

    def detect_ports(self) -> EspIdfPortsResponse:
        try:
            raw_ports = self._load_ports()
            ports = [
                SerialPortInfo(
                    device=str(port.device),
                    description=getattr(port, "description", None),
                    manufacturer=getattr(port, "manufacturer", None),
                    vid=getattr(port, "vid", None),
                    pid=getattr(port, "pid", None),
                )
                for port in raw_ports
                if getattr(port, "device", None)
            ]
        except EspIdfServiceError:
            raise
        except Exception as exc:
            raise EspIdfServiceError(
                "PORT_DETECTION_FAILED",
                "No se pudieron consultar los puertos serie del equipo.",
                "environment",
                str(exc),
            ) from exc

        ports.sort(key=lambda port: port.device.casefold())
        if not ports:
            return EspIdfPortsResponse(
                ports=[],
                message=(
                    "No se detectó un puerto serie compatible. Verifica el cable USB, la conexión del ESP32 "
                    "y el controlador USB-serie."
                ),
            )
        return EspIdfPortsResponse(ports=ports, message=f"Se detectaron {len(ports)} puerto(s) serie.")

    def _new_job(self) -> tuple[str, Path]:
        self.workspace_root.mkdir(parents=True, exist_ok=True)
        for _ in range(5):
            job_id = str(uuid.uuid4())
            job_dir = (self.workspace_root / job_id).resolve()
            try:
                job_dir.mkdir(parents=False, exist_ok=False)
            except FileExistsError:
                continue
            return job_id, job_dir
        raise EspIdfServiceError("WORKSPACE_ERROR", "No se pudo reservar un workspace aislado.")

    def _existing_job(self, job_id: str) -> tuple[str, Path]:
        try:
            parsed = uuid.UUID(job_id)
        except (ValueError, AttributeError) as exc:
            raise EspIdfServiceError("INVALID_JOB_ID", "El identificador de compilación no es válido.", "configuration") from exc
        canonical_id = str(parsed)
        if canonical_id != job_id.lower():
            raise EspIdfServiceError("INVALID_JOB_ID", "El identificador de compilación no es válido.", "configuration")
        job_dir = (self.workspace_root / canonical_id).resolve()
        if job_dir.parent != self.workspace_root.resolve() or not job_dir.is_dir():
            raise EspIdfServiceError("JOB_NOT_FOUND", "No existe una compilación previa con ese identificador.", "configuration")
        return canonical_id, job_dir

    @staticmethod
    def _metadata_path(job_dir: Path) -> Path:
        return job_dir / JOB_METADATA_FILENAME

    def _read_metadata(self, job_dir: Path) -> dict[str, Any]:
        path = self._metadata_path(job_dir)
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            raise EspIdfServiceError("JOB_METADATA_INVALID", "El estado de la compilación previa no es válido.") from exc

    def _write_metadata(self, job_dir: Path, metadata: dict[str, Any]) -> None:
        path = self._metadata_path(job_dir)
        temporary = path.with_suffix(".tmp")
        temporary.write_text(json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8")
        temporary.replace(path)

    @staticmethod
    def _safe_generated_path(project_dir: Path, relative_path: str) -> Path:
        candidate_path = Path(relative_path)
        if candidate_path.is_absolute() or ".." in candidate_path.parts:
            raise EspIdfServiceError("TEMPLATE_INTERNAL", "Una plantilla intentó generar una ruta no permitida.")
        destination = (project_dir / candidate_path).resolve()
        if not destination.is_relative_to(project_dir.resolve()):
            raise EspIdfServiceError("TEMPLATE_INTERNAL", "Una plantilla intentó salir del workspace asignado.")
        return destination

    def prepare_project(
        self,
        practice_id: str,
        parameters: dict[str, object],
        job_id: str | None = None,
    ) -> PreparedProject:
        try:
            preview = template_engine.preview_code(practice_id, parameters)
        except Exception as exc:
            raise EspIdfServiceError(
                "TEMPLATE_INTERNAL",
                "No se pudo generar el proyecto debido a un error interno de plantilla.",
                "system",
                str(exc),
            ) from exc

        if not preview.validation.can_generate:
            details = "\n".join(issue.message for issue in preview.validation.errors)
            raise EspIdfServiceError(
                "INVALID_CONFIGURATION",
                "La configuración debe superar la validación antes de compilar.",
                "configuration",
                details,
            )
        if not preview.files:
            raise EspIdfServiceError("PROJECT_INCOMPLETE", "La plantilla no produjo archivos para compilar.")

        if job_id:
            canonical_id, job_dir = self._existing_job(job_id)
            metadata = self._read_metadata(job_dir)
            if metadata.get("practice_id") != practice_id:
                raise EspIdfServiceError(
                    "JOB_PRACTICE_MISMATCH",
                    "El workspace pertenece a otra práctica.",
                    "configuration",
                )
        else:
            canonical_id, job_dir = self._new_job()

        project_dir = job_dir / "project"
        build_dir = job_dir / "build"
        logs_dir = job_dir / "logs"
        project_dir.mkdir(parents=True, exist_ok=True)
        build_dir.mkdir(parents=True, exist_ok=True)
        logs_dir.mkdir(parents=True, exist_ok=True)

        try:
            for generated_file in preview.files:
                destination = self._safe_generated_path(project_dir, generated_file.path)
                destination.parent.mkdir(parents=True, exist_ok=True)
                destination.write_text(generated_file.content, encoding="utf-8")
        except EspIdfServiceError:
            raise
        except OSError as exc:
            raise EspIdfServiceError(
                "WORKSPACE_ERROR",
                "No se pudieron escribir los archivos del proyecto aislado.",
                "system",
                str(exc),
            ) from exc

        required_files = [project_dir / "CMakeLists.txt", project_dir / "main" / "CMakeLists.txt", project_dir / "main" / "main.c"]
        if not all(path.is_file() for path in required_files):
            raise EspIdfServiceError("PROJECT_INCOMPLETE", "El proyecto generado no contiene la estructura mínima de ESP-IDF.")

        metadata = {
            "job_id": canonical_id,
            "practice_id": practice_id,
            "parameters": preview.validation.normalized_parameters,
            "target": TARGET,
            "build_success": False,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        self._write_metadata(job_dir, metadata)
        return PreparedProject(canonical_id, job_dir, project_dir, build_dir, logs_dir, preview)

    @staticmethod
    def _target_is_configured(project_dir: Path) -> bool:
        sdkconfig = project_dir / "sdkconfig"
        if not sdkconfig.is_file():
            return False
        try:
            return f'CONFIG_IDF_TARGET="{TARGET}"' in sdkconfig.read_text(encoding="utf-8", errors="replace")
        except OSError:
            return False

    @staticmethod
    def _classify_build_failure(output: str) -> str:
        normalized = output.casefold()
        if "does not contain a cmakelists.txt" in normalized or "source directory" in normalized and "does not exist" in normalized:
            return "PROJECT_INCOMPLETE"
        if "cmake error" in normalized or "cmake configuration failed" in normalized or "ninja: error" in normalized:
            return "CMAKE_CONFIGURATION"
        if "fatal error:" in normalized or "error:" in normalized:
            return "C_COMPILATION"
        if "terminated" in normalized or "interrupted" in normalized:
            return "PROCESS_INTERRUPTED"
        return "PROCESS_FAILED"

    @staticmethod
    def _classify_flash_failure(output: str) -> str:
        normalized = output.casefold()
        if "failed to connect" in normalized or "could not open" in normalized or "serial port" in normalized:
            return "DEVICE_CONNECTION"
        if "terminated" in normalized or "interrupted" in normalized:
            return "PROCESS_INTERRUPTED"
        return "FLASH_PROCESS_FAILED"

    @staticmethod
    def _operation_logs(phase: str, result: _ProcessResult) -> str:
        return f"[{phase}]\n{result.combined_output}".rstrip()

    @staticmethod
    def _write_log(logs_dir: Path, operation: str, contents: str) -> None:
        timestamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
        (logs_dir / f"{operation}-{timestamp}.log").write_text(contents + "\n", encoding="utf-8")

    @staticmethod
    def _steps(failed_at: str | None = None, completed: set[str] | None = None) -> list[EspIdfStep]:
        completed = completed or set()
        definitions = [
            ("project_prepared", "Proyecto preparado"),
            ("espidf_detected", "ESP-IDF detectado"),
            ("code_generated", "Código generado"),
            ("compilation_finished", "Compilación finalizada"),
        ]
        return [
            EspIdfStep(
                id=step_id,
                label=label,
                status="failed" if step_id == failed_at else "success" if step_id in completed else "pending",
            )
            for step_id, label in definitions
        ]

    def build(
        self,
        practice_id: str,
        parameters: dict[str, object],
        job_id: str | None = None,
    ) -> EspIdfOperationResponse:
        started = time.monotonic()
        prepared: PreparedProject | None = None
        completed_steps: set[str] = set()

        try:
            prepared = self.prepare_project(practice_id, parameters, job_id)
            completed_steps.update({"project_prepared", "code_generated"})
        except EspIdfServiceError as exc:
            return EspIdfOperationResponse(
                success=False,
                status="build_failed",
                duration_ms=int((time.monotonic() - started) * 1000),
                job_id=job_id,
                firmware_ready=False,
                error_category=exc.category,
                error_origin=exc.origin,
                message=exc.message,
                steps=self._steps(failed_at="project_prepared"),
                logs=exc.logs,
            )

        status = self.get_status()
        if not status.ready:
            return EspIdfOperationResponse(
                success=False,
                status="build_failed",
                duration_ms=int((time.monotonic() - started) * 1000),
                job_id=prepared.job_id,
                firmware_ready=False,
                error_category=status.error_category,
                error_origin="environment",
                message=status.message,
                steps=self._steps(failed_at="espidf_detected", completed=completed_steps),
            )
        completed_steps.add("espidf_detected")
        idf_root = self._locate_idf()
        if idf_root is None:
            raise RuntimeError("ESP-IDF status and path resolution became inconsistent.")

        logs: list[str] = []
        try:
            if not self._target_is_configured(prepared.project_dir):
                target_result = self._run_idf(
                    idf_root,
                    ["-C", str(prepared.project_dir), "-B", str(prepared.build_dir), "set-target", TARGET],
                    self.build_timeout_seconds,
                )
                logs.append(self._operation_logs("set-target esp32", target_result))
                if target_result.timed_out or target_result.return_code != 0:
                    combined = "\n\n".join(logs)
                    self._write_log(prepared.logs_dir, "build", combined)
                    category = "TIMEOUT" if target_result.timed_out else self._classify_build_failure(combined)
                    return EspIdfOperationResponse(
                        success=False,
                        status="build_failed",
                        duration_ms=int((time.monotonic() - started) * 1000),
                        job_id=prepared.job_id,
                        firmware_ready=False,
                        exit_code=target_result.return_code,
                        error_category=category,
                        error_origin="system" if category != "TIMEOUT" else "environment",
                        message="No se pudo configurar el target esp32 del proyecto.",
                        steps=self._steps(failed_at="compilation_finished", completed=completed_steps),
                        logs=combined,
                    )

            build_result = self._run_idf(
                idf_root,
                ["-C", str(prepared.project_dir), "-B", str(prepared.build_dir), "build"],
                self.build_timeout_seconds,
            )
            logs.append(self._operation_logs("build", build_result))
        except EspIdfServiceError as exc:
            combined = "\n\n".join(logs + ([exc.logs] if exc.logs else []))
            self._write_log(prepared.logs_dir, "build", combined)
            return EspIdfOperationResponse(
                success=False,
                status="build_failed",
                duration_ms=int((time.monotonic() - started) * 1000),
                job_id=prepared.job_id,
                firmware_ready=False,
                error_category=exc.category,
                error_origin=exc.origin,
                message=exc.message,
                steps=self._steps(failed_at="compilation_finished", completed=completed_steps),
                logs=combined,
            )

        combined = "\n\n".join(logs)
        self._write_log(prepared.logs_dir, "build", combined)
        if build_result.timed_out or build_result.return_code != 0:
            category = "TIMEOUT" if build_result.timed_out else self._classify_build_failure(combined)
            return EspIdfOperationResponse(
                success=False,
                status="build_failed",
                duration_ms=int((time.monotonic() - started) * 1000),
                job_id=prepared.job_id,
                firmware_ready=False,
                exit_code=build_result.return_code,
                error_category=category,
                error_origin="system" if category != "TIMEOUT" else "environment",
                message="No se pudo compilar el proyecto generado.",
                steps=self._steps(failed_at="compilation_finished", completed=completed_steps),
                logs=combined,
            )

        completed_steps.add("compilation_finished")
        metadata = self._read_metadata(prepared.job_dir)
        metadata.update(
            {
                "build_success": True,
                "idf_version": status.version,
                "build_duration_ms": int((time.monotonic() - started) * 1000),
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }
        )
        self._write_metadata(prepared.job_dir, metadata)
        return EspIdfOperationResponse(
            success=True,
            status="build_success",
            duration_ms=int((time.monotonic() - started) * 1000),
            job_id=prepared.job_id,
            firmware_ready=True,
            exit_code=build_result.return_code,
            message="Compilación correcta. El firmware está listo para cargarse.",
            steps=self._steps(completed=completed_steps),
            logs=combined,
        )

    def flash(self, job_id: str, port: str) -> EspIdfOperationResponse:
        started = time.monotonic()
        try:
            canonical_id, job_dir = self._existing_job(job_id)
            metadata = self._read_metadata(job_dir)
        except EspIdfServiceError as exc:
            return EspIdfOperationResponse(
                success=False,
                status="flash_failed",
                duration_ms=int((time.monotonic() - started) * 1000),
                job_id=job_id,
                firmware_ready=False,
                error_category=exc.category,
                error_origin=exc.origin,
                message=exc.message,
            )

        if not metadata.get("build_success"):
            return EspIdfOperationResponse(
                success=False,
                status="flash_failed",
                duration_ms=int((time.monotonic() - started) * 1000),
                job_id=canonical_id,
                firmware_ready=False,
                error_category="BUILD_REQUIRED",
                error_origin="configuration",
                message="Primero debe completarse una compilación exitosa.",
            )
        if not COM_PORT_PATTERN.fullmatch(port):
            return EspIdfOperationResponse(
                success=False,
                status="flash_failed",
                duration_ms=int((time.monotonic() - started) * 1000),
                job_id=canonical_id,
                firmware_ready=True,
                error_category="INVALID_PORT",
                error_origin="configuration",
                message="El puerto serie seleccionado no es válido.",
            )

        try:
            ports = self.detect_ports().ports
        except EspIdfServiceError as exc:
            return EspIdfOperationResponse(
                success=False,
                status="flash_failed",
                duration_ms=int((time.monotonic() - started) * 1000),
                job_id=canonical_id,
                firmware_ready=True,
                error_category=exc.category,
                error_origin=exc.origin,
                message=exc.message,
                logs=exc.logs,
            )
        selected_port = next((item.device for item in ports if item.device.casefold() == port.casefold()), None)
        if selected_port is None:
            return EspIdfOperationResponse(
                success=False,
                status="flash_failed",
                duration_ms=int((time.monotonic() - started) * 1000),
                job_id=canonical_id,
                firmware_ready=True,
                error_category="PORT_NOT_FOUND",
                error_origin="device",
                message="El puerto seleccionado ya no está disponible. Actualiza la lista y verifica la conexión.",
            )

        status = self.get_status()
        if not status.ready:
            return EspIdfOperationResponse(
                success=False,
                status="flash_failed",
                duration_ms=int((time.monotonic() - started) * 1000),
                job_id=canonical_id,
                firmware_ready=True,
                error_category=status.error_category,
                error_origin="environment",
                message=status.message,
            )
        idf_root = self._locate_idf()
        if idf_root is None:
            raise RuntimeError("ESP-IDF status and path resolution became inconsistent.")

        project_dir = job_dir / "project"
        build_dir = job_dir / "build"
        logs_dir = job_dir / "logs"
        try:
            result = self._run_idf(
                idf_root,
                ["-C", str(project_dir), "-B", str(build_dir), "-p", selected_port, "flash"],
                self.flash_timeout_seconds,
            )
        except EspIdfServiceError as exc:
            self._write_log(logs_dir, "flash", exc.logs)
            return EspIdfOperationResponse(
                success=False,
                status="flash_failed",
                duration_ms=int((time.monotonic() - started) * 1000),
                job_id=canonical_id,
                firmware_ready=True,
                error_category=exc.category,
                error_origin=exc.origin,
                message=exc.message,
                logs=exc.logs,
            )

        logs = self._operation_logs(f"flash {selected_port}", result)
        self._write_log(logs_dir, "flash", logs)
        if result.timed_out or result.return_code != 0:
            category = "TIMEOUT" if result.timed_out else self._classify_flash_failure(logs)
            return EspIdfOperationResponse(
                success=False,
                status="flash_failed",
                duration_ms=int((time.monotonic() - started) * 1000),
                job_id=canonical_id,
                firmware_ready=True,
                exit_code=result.return_code,
                error_category=category,
                error_origin="device" if category == "DEVICE_CONNECTION" else "environment",
                message="No se pudo cargar el firmware en el ESP32.",
                logs=logs,
            )

        metadata.update(
            {
                "last_flash_success": True,
                "last_flash_port": selected_port,
                "flash_duration_ms": int((time.monotonic() - started) * 1000),
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }
        )
        self._write_metadata(job_dir, metadata)
        return EspIdfOperationResponse(
            success=True,
            status="flash_success",
            duration_ms=int((time.monotonic() - started) * 1000),
            job_id=canonical_id,
            firmware_ready=True,
            exit_code=result.return_code,
            message=(
                "Firmware cargado correctamente. Este resultado no verifica por sí solo el montaje físico de la práctica."
            ),
            logs=logs,
        )


espidf_service = EspIdfService()
