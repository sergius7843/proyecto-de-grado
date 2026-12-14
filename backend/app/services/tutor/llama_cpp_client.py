import asyncio
import logging
import os
import subprocess
import time
from pathlib import Path
from typing import Any

import httpx

from app.services.tutor.settings import TutorSettings, settings


logger = logging.getLogger(__name__)


class LlamaCppClient:
    """Lazy, localhost-only client and process owner for llama-server."""

    def __init__(self, config: TutorSettings):
        self.config = config
        self._process: subprocess.Popen[bytes] | None = None
        self._start_lock = asyncio.Lock()
        self.state = "not_started"
        self.last_error: str | None = None

    @property
    def base_url(self) -> str:
        return self.config.base_url

    def _configuration_error(self) -> str | None:
        if self.config.llm_provider != "llamacpp":
            return f"Proveedor no soportado: {self.config.llm_provider}"
        if self.config.llm_host != "127.0.0.1":
            return "TUTOR_LLM_HOST debe ser 127.0.0.1; no se permite exponer llama-server a la LAN."
        if not Path(self.config.llama_server_path).is_file():
            return f"No se encontró llama-server: {self.config.llama_server_path}"
        if not Path(self.config.llm_model_path).is_file():
            return f"No se encontró el modelo GGUF: {self.config.llm_model_path}"
        return None

    async def _probe_health(self) -> bool:
        try:
            timeout = min(float(self.config.llm_timeout_seconds), 3.0)
            async with httpx.AsyncClient(timeout=timeout) as client:
                response = await client.get(f"{self.base_url}/health")
                response.raise_for_status()
                data = response.json()
            return data.get("status") in {"ok", "ready"}
        except Exception:
            return False

    def _command(self) -> list[str]:
        return [
            str(self.config.llama_server_path),
            "--model",
            str(self.config.llm_model_path),
            "--host",
            "127.0.0.1",
            "--port",
            str(self.config.llm_port),
            "--ctx-size",
            str(self.config.llm_context),
            "--n-predict",
            str(self.config.llm_max_tokens),
            "--temp",
            str(self.config.llm_temperature),
        ]

    async def ensure_ready(self) -> bool:
        if not self.config.llm_enabled:
            self.state = "disabled"
            self.last_error = "El LLM está deshabilitado por configuración."
            return False
        if await self._probe_health():
            self.state = "ready"
            self.last_error = None
            return True

        async with self._start_lock:
            if await self._probe_health():
                self.state = "ready"
                self.last_error = None
                return True
            if self._process is not None and self._process.poll() is None:
                return await self._wait_until_ready()

            configuration_error = self._configuration_error()
            if configuration_error:
                self.state = "unavailable"
                self.last_error = configuration_error
                return False

            self.state = "starting"
            creation_flags = subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0
            try:
                self._process = subprocess.Popen(
                    self._command(),
                    cwd=Path(self.config.llama_server_path).parent,
                    stdin=subprocess.DEVNULL,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    creationflags=creation_flags,
                )
            except OSError as exc:
                self.state = "unavailable"
                self.last_error = f"No se pudo iniciar llama-server: {exc}"
                logger.exception(self.last_error)
                return False
            return await self._wait_until_ready()

    async def _wait_until_ready(self) -> bool:
        deadline = time.monotonic() + self.config.llm_startup_timeout_seconds
        while time.monotonic() < deadline:
            if self._process is not None and self._process.poll() is not None:
                self.state = "unavailable"
                self.last_error = f"llama-server terminó con código {self._process.returncode}."
                return False
            if await self._probe_health():
                self.state = "ready"
                self.last_error = None
                return True
            await asyncio.sleep(0.25)
        self.state = "unavailable"
        self.last_error = "llama-server no quedó listo antes del timeout de arranque."
        return False

    async def health(self) -> dict[str, Any]:
        if not self.config.llm_enabled:
            self.state = "disabled"
            return {"ready": False, "state": self.state, "detail": "LLM deshabilitado."}
        ready = await self._probe_health()
        if ready:
            self.state = "ready"
            self.last_error = None
        elif self.state == "ready":
            self.state = "not_started"
        detail = self.last_error
        if not ready and detail is None:
            detail = self._configuration_error() or "llama-server todavía no está listo; se iniciará en el primer uso."
        return {"ready": ready, "state": self.state, "detail": detail}

    async def _request_completion(self, payload: dict[str, Any]) -> str | None:
        async with httpx.AsyncClient(timeout=self.config.llm_timeout_seconds) as client:
            response = await client.post(f"{self.base_url}/v1/chat/completions", json=payload)
            response.raise_for_status()
            data = response.json()
        choices = data.get("choices", [])
        if not choices:
            return None
        content = choices[0].get("message", {}).get("content")
        return content.strip() if isinstance(content, str) and content.strip() else None

    async def chat(self, system_prompt: str, user_prompt: str) -> str | None:
        if not await self.ensure_ready():
            return None
        payload: dict[str, Any] = {
            "model": self.config.llm_model_name,
            "stream": False,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": self.config.llm_temperature,
            "max_tokens": self.config.llm_max_tokens,
        }
        try:
            return await self._request_completion(payload)
        except Exception as exc:
            self.state = "unavailable"
            self.last_error = f"La consulta local falló: {type(exc).__name__}."
            logger.warning("La consulta a llama.cpp falló (%s); se usará una respuesta controlada.", type(exc).__name__)
            return None

    def shutdown(self) -> None:
        if self._process is None or self._process.poll() is not None:
            return
        self._process.terminate()
        try:
            self._process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            self._process.kill()
            self._process.wait(timeout=2)
        finally:
            self._process = None
            self.state = "not_started"


llama_cpp_client = LlamaCppClient(settings)
