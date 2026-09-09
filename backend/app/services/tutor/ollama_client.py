import asyncio
import logging
from typing import Any

import httpx

from app.services.tutor.settings import settings


logger = logging.getLogger(__name__)


class OllamaClient:
    def __init__(self, base_url: str, model: str, timeout: int = 120):
        self.base_url = base_url.rstrip("/")
        self.configured_model = model
        self.model = model
        self.timeout = timeout
        self._model_resolved = False
        self._resolve_lock = asyncio.Lock()
        self.model_aliases = {
            "gemma4b:e4b": "gemma4:e4b"
        }

    async def _resolve_model(self, force_refresh: bool = False) -> bool:
        if self._model_resolved and not force_refresh:
            return True

        async with self._resolve_lock:
            if self._model_resolved and not force_refresh:
                return True

            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(f"{self.base_url}/api/tags")
                response.raise_for_status()
                data = response.json()

            available_models = {item.get("name") for item in data.get("models", [])}
            if self.model in available_models:
                self._model_resolved = True
                return True

            alias = self.model_aliases.get(self.model)
            if alias in available_models:
                self.model = alias
                self._model_resolved = True
                return True

            return False

    async def is_model_available(self) -> bool:
        try:
            return await self._resolve_model(force_refresh=True)
        except Exception:
            logger.exception("No se pudo consultar la disponibilidad del modelo de Ollama.")
            return False

    async def chat(self, system_prompt: str, user_prompt: str) -> str | None:
        try:
            if not await self._resolve_model():
                logger.warning(
                    "El modelo configurado de Ollama no está disponible: %s",
                    self.configured_model,
                )
                return None
        except Exception:
            logger.exception("No se pudo resolver el modelo de Ollama antes de la consulta.")
            return None

        payload: dict[str, Any] = {
            "model": self.model,
            "stream": False,
            "keep_alive": settings.keep_alive,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "options": {
                "temperature": settings.temperature,
                "num_ctx": settings.num_ctx,
            },
        }

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(f"{self.base_url}/api/chat", json=payload)
                response.raise_for_status()
                data = response.json()
            content = data.get("message", {}).get("content")
            return content.strip() if isinstance(content, str) and content.strip() else None
        except Exception:
            self._model_resolved = False
            logger.exception("La consulta al modelo de Ollama falló; se usará la respuesta controlada.")
            return None


ollama_client = OllamaClient(settings.ollama_base_url, settings.ollama_model, settings.timeout_seconds)
