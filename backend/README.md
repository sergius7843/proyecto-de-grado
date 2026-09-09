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

## Ollama

El tutor usa Ollama de forma opcional. Si Ollama no está disponible, responde con reglas locales.

Variables sugeridas en `backend/.env`:

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gemma4b:e4b
OLLAMA_TIMEOUT_SECONDS=120
OLLAMA_KEEP_ALIVE=15m
TUTOR_USE_LLM=true
```

En este entorno el modelo detectado por Ollama fue `gemma4:e4b`; el adaptador del backend resuelve el alias `gemma4b:e4b -> gemma4:e4b`.

## Nota sobre catálogo de pines

El archivo `app/data/pins_esp32.json` es una copia del catálogo del frontend en `frontend/src/content/pins_esp32.json`.
En esta iteración se usa una copia sincronizada simple para evitar romper la aplicación existente. Si se actualiza el catálogo de pines en el frontend, debe actualizarse también esta copia.
