import os
import sys
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

from app.runtime_paths import environment_file, is_frozen


load_dotenv(environment_file())


def _default_llm_dir() -> Path:
    if is_frozen():
        return Path(sys.executable).resolve().parent / "LLM"
    return Path(__file__).resolve().parents[4] / "LLM"


def _path_from_env(name: str, default: Path) -> Path:
    configured = os.getenv(name)
    return Path(configured).expanduser() if configured else default


@dataclass(frozen=True)
class TutorSettings:
    llm_enabled: bool = os.getenv("TUTOR_LLM_ENABLED", "true").lower() == "true"
    llm_provider: str = os.getenv("TUTOR_LLM_PROVIDER", "llamacpp").lower()
    llm_model_name: str = os.getenv("TUTOR_LLM_MODEL_NAME", "Qwen2.5-3B-Instruct-Q4_K_M")
    llm_model_path: Path = _path_from_env(
        "TUTOR_LLM_MODEL_PATH",
        _default_llm_dir() / "qwen2.5-3b-instruct-q4_k_m.gguf",
    )
    llama_server_path: Path = _path_from_env(
        "TUTOR_LLAMA_SERVER_PATH",
        _default_llm_dir() / "llama.cpp" / "llama-server.exe",
    )
    llm_host: str = os.getenv("TUTOR_LLM_HOST", "127.0.0.1")
    llm_port: int = int(os.getenv("TUTOR_LLM_PORT", "8081"))
    llm_timeout_seconds: int = int(os.getenv("TUTOR_LLM_TIMEOUT", "45"))
    llm_startup_timeout_seconds: int = int(os.getenv("TUTOR_LLM_STARTUP_TIMEOUT", "90"))
    llm_context: int = int(os.getenv("TUTOR_LLM_CONTEXT", "2048"))
    llm_max_tokens: int = int(os.getenv("TUTOR_LLM_MAX_TOKENS", "192"))
    llm_temperature: float = float(os.getenv("TUTOR_LLM_TEMPERATURE", "0.2"))
    max_response_words: int = int(os.getenv("TUTOR_MAX_RESPONSE_WORDS", "180"))

    @property
    def base_url(self) -> str:
        return f"http://{self.llm_host}:{self.llm_port}"

    @property
    def use_llm(self) -> bool:
        """Alias temporal para consumidores que aún consultan el nombre anterior."""
        return self.llm_enabled


settings = TutorSettings()
