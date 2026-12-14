# ESP32 Lab Tutor Backend

Backend local de ESP32 Lab Tutor con catálogo de prácticas, validación pedagógica, generación de código por plantillas Jinja2, tutor híbrido y registro local de evidencias.

## Ejecución

Desde la raíz del proyecto:

```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
.venv/bin/uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
```

URL base:

```text
http://localhost:8000/api
```

## Endpoints

- `GET /api/health`
- `GET /api/practices`
- `GET /api/practices/{practice_id}`
- `GET /api/pins`
- `POST /api/practices/validate`
- `POST /api/code/preview`
- `GET /api/tutor/health`
- `POST /api/tutor/ask`
- `POST /api/tutor/hint`
- `POST /api/tutor/explain-validation`
- `POST /api/tutor/explain-code`
- `POST /api/evidence/log`
- `GET /api/evidence`
- `GET /api/evidence/summary`
- `GET /api/espidf/status`
- `GET /api/espidf/ports`
- `POST /api/espidf/build`
- `POST /api/espidf/flash`

## ESP-IDF 5.4.4

ESP-IDF es una dependencia local preparada antes de iniciar la aplicación. El backend no la descarga ni ejecuta comandos enviados por el frontend.

Configura la ruta en `backend/.env` o en el entorno de Windows:

```env
ESP_IDF_PATH=C:\Espressif\frameworks\esp-idf-v5.4.4
ESP_IDF_BUILD_TIMEOUT_SECONDS=900
ESP_IDF_FLASH_TIMEOUT_SECONDS=180
```

Cada compilación usa un workspace aislado bajo `runtime/workspaces/<job_id>`. Al recompilar la misma práctica desde la interfaz se conserva el directorio `build` para que ESP-IDF/Ninja pueda hacer un build incremental. El flash solo acepta un `job_id` con build exitoso y un puerto COM presente en el listado actual de `pyserial`.

## Asistente local Qwen mediante llama.cpp

El tutor usa opcionalmente `llama-server.exe` con Qwen2.5-3B-Instruct Q4_K_M. El proceso se inicia de forma diferida en el primer uso, escucha solo en `127.0.0.1`, se reutiliza y se detiene junto con FastAPI. Si faltan el ejecutable o el GGUF, las reglas, el RAG léxico, el grafo y el fallback siguen disponibles.

Variables sugeridas en `backend/.env`:

```env
TUTOR_LLM_ENABLED=true
TUTOR_LLM_PROVIDER=llamacpp
TUTOR_LLM_MODEL_NAME=Qwen2.5-3B-Instruct-Q4_K_M
TUTOR_LLAMA_SERVER_PATH=C:\ESP32Lab\LLM\llama.cpp\llama-server.exe
TUTOR_LLM_MODEL_PATH=C:\ESP32Lab\LLM\qwen2.5-3b-instruct-q4_k_m.gguf
TUTOR_LLM_HOST=127.0.0.1
TUTOR_LLM_PORT=8081
```

Las rutas explícitas son opcionales: en desarrollo se buscan ambos archivos en `<raíz-del-proyecto>\LLM`; en el ejecutable empaquetado, en `LLM` junto a la aplicación. El estado real se consulta en `GET /api/tutor/health`. La aplicación no descarga modelos.

## Nota sobre catálogo de pines

El archivo `app/data/pins_esp32.json` es una copia del catálogo del frontend en `frontend/src/content/pins_esp32.json`.
En esta iteración se usa una copia sincronizada simple para evitar romper la aplicación existente. Si se actualiza el catálogo de pines en el frontend, debe actualizarse también esta copia.
