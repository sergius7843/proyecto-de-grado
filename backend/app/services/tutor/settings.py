import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class TutorSettings:
    ollama_base_url: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
    ollama_model: str = os.getenv("OLLAMA_MODEL", "gemma4b:e4b")
    timeout_seconds: int = int(os.getenv("OLLAMA_TIMEOUT_SECONDS", "120"))
    temperature: float = float(os.getenv("OLLAMA_TEMPERATURE", "0.2"))
    num_ctx: int = int(os.getenv("OLLAMA_NUM_CTX", "4096"))
    keep_alive: str = os.getenv("OLLAMA_KEEP_ALIVE", "15m")
    use_llm: bool = os.getenv("TUTOR_USE_LLM", "true").lower() == "true"
    max_response_words: int = int(os.getenv("TUTOR_MAX_RESPONSE_WORDS", "180"))


settings = TutorSettings()
