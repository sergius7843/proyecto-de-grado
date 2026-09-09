# Documentación de la Iteración 4

## Proyecto

**Aplicación:** ESP32 Lab Tutor  
**Iteración:** 4  
**Nombre de la iteración:** Tutor híbrido con Ollama, validación pedagógica, evidencias e integración final  
**Objetivo:** incorporar un tutor educativo híbrido que use reglas, árboles de decisión, grafo de conocimiento y Ollama como reformulador controlado, además de registrar evidencias locales de uso didáctico.

Flujo implementado:

```text
contexto de práctica -> validación pedagógica -> reglas/grafo/árbol -> Ollama opcional -> respuesta contextual -> evidencia local
```

## Escenarios y Requerimientos Cubiertos

| Código | Alcance implementado |
|---|---|
| RF-16 ampliado | Validación técnica con explicación pedagógica, severidad, acción sugerida y conceptos relacionados. |
| RF-17 | Tutor híbrido contextual conectado a práctica, módulo, nivel, pin, parámetros, validación y código generado. |
| RF-18 | Explicación de errores de validación desde el tutor. |
| RF-19 | Explicación de código generado usando trazabilidad configuración -> código. |
| RF-20 | Sugerencias de repaso a partir de dificultad, evaluación o validación. |
| RF-21 | Registro local de evidencias sin datos personales sensibles. |
| RF-22 | Estado visible de Ollama/modelo en la interfaz. |

## Alcance Implementado

Se implementó:

- integración backend con Ollama por REST usando `httpx`;
- configuración centralizada mediante variables de entorno y `backend/.env.example`;
- endpoint de salud del tutor;
- tutor híbrido con clasificación básica de intención;
- motor de reglas pedagógicas;
- árboles de decisión por dominio;
- grafo de conocimiento local;
- reformulación controlada con Ollama cuando está disponible;
- fallback por reglas cuando Ollama no responde;
- explicación de errores de validación;
- explicación de fragmentos de código generado usando trazabilidad;
- registro local de evidencias;
- pantalla de evidencias para resumen y últimos eventos;
- panel derecho de tutor integrado a la sesión real del estudiante;
- validaciones enriquecidas con explicación educativa.

No se implementó:

- generación libre de código con LLM;
- corrección automática de código escrito por el estudiante;
- chatbot abierto fuera del dominio ESP32/GPIO/ADC/PWM;
- servicios externos de IA;
- almacenamiento de datos personales;
- compilación o flasheo real en placa.

## Archivos Nuevos

### Backend

```text
backend/.env.example
backend/app/api/routes_tutor.py
backend/app/api/routes_evidence.py
backend/app/models/tutor_models.py
backend/app/models/evidence_models.py
backend/app/services/evidence_service.py
backend/app/services/tutor/__init__.py
backend/app/services/tutor/settings.py
backend/app/services/tutor/ollama_client.py
backend/app/services/tutor/intent_classifier.py
backend/app/services/tutor/rule_engine.py
backend/app/services/tutor/decision_tree_engine.py
backend/app/services/tutor/knowledge_graph_service.py
backend/app/services/tutor/prompt_builder.py
backend/app/services/tutor/response_builder.py
backend/app/services/tutor/tutor_orchestrator.py
backend/app/data/tutor_rules.json
backend/app/data/tutor_knowledge_graph.json
backend/app/data/tutor_decision_trees.json
backend/app/data/evidence_log.json
```

### Frontend

```text
frontend/src/types/tutor.ts
frontend/src/types/evidence.ts
frontend/src/services/tutorApi.ts
frontend/src/services/evidenceApi.ts
frontend/src/components/evidence/EvidenceScreen.tsx
```

### Raíz

```text
documentacion_iteracion_4.md
```

## Archivos Modificados

```text
backend/requirements.txt
backend/README.md
backend/app/main.py
backend/app/models/validation_models.py
backend/app/services/validation_engine.py
frontend/src/app/App.tsx
frontend/src/types/practice.ts
frontend/src/components/layout/TutorPanel.tsx
frontend/src/components/practices/PracticeCatalogScreen.tsx
frontend/src/components/practices/PracticeConfigurator.tsx
frontend/src/components/practices/PracticeValidationPanel.tsx
frontend/src/components/evaluations/MiniEvaluation.tsx
```

## Backend

La arquitectura del tutor quedó organizada así:

```text
Frontend TutorPanel
        |
        | pregunta + contexto real
        v
FastAPI /api/tutor/*
        |
        v
TutorOrchestrator
        |
        |-- IntentClassifier
        |-- RuleEngine
        |-- DecisionTreeEngine
        |-- KnowledgeGraphService
        |-- PromptBuilder
        |-- OllamaClient opcional
        v
Respuesta educativa controlada + evidencia local
```

### Endpoints del tutor

| Método | Ruta | Función |
|---|---|---|
| GET | `/api/tutor/health` | Verifica estado del tutor, Ollama y modelo local. |
| POST | `/api/tutor/ask` | Responde una pregunta contextual del estudiante. |
| POST | `/api/tutor/hint` | Genera una pista guiada para la práctica actual. |
| POST | `/api/tutor/explain-validation` | Explica un error o advertencia de validación. |
| POST | `/api/tutor/explain-code` | Explica código generado usando trazabilidad. |

### Endpoints de evidencias

| Método | Ruta | Función |
|---|---|---|
| POST | `/api/evidence/log` | Registra un evento local de práctica, validación, tutor o evaluación. |
| GET | `/api/evidence` | Lista los registros locales. |
| GET | `/api/evidence/summary` | Devuelve un resumen agregado para seguimiento didáctico. |

## Configuración de Ollama

Archivo creado:

```text
backend/.env.example
```

Variables principales:

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gemma4b:e4b
OLLAMA_TIMEOUT_SECONDS=120
OLLAMA_TEMPERATURE=0.2
OLLAMA_NUM_CTX=4096
OLLAMA_KEEP_ALIVE=15m
TUTOR_USE_LLM=true
TUTOR_MAX_RESPONSE_WORDS=180
```

El backend funciona aunque no exista `.env`, usando valores por defecto.

Durante la verificación local, Ollama reportó el modelo disponible como:

```text
gemma4:e4b
```

La especificación indicaba:

```text
gemma4b:e4b
```

Por eso el adaptador `OllamaClient` incluye un alias controlado:

```text
gemma4b:e4b -> gemma4:e4b
```

Así se conserva la configuración pedida en la especificación y, al mismo tiempo, el backend usa el nombre real publicado por Ollama en este entorno.

## Tutor Híbrido

El tutor no genera código libre. Su comportamiento sigue este orden:

1. Recibe contexto real desde el frontend.
2. Clasifica la intención de la pregunta.
3. Busca una regla pedagógica directa.
4. Consulta árbol de decisión si corresponde.
5. Obtiene conceptos relacionados desde el grafo local.
6. Construye una respuesta base controlada.
7. Usa Ollama solo para reformular o aclarar en lenguaje natural.
8. Si Ollama falla, responde con reglas.
9. Registra evidencia local de la interacción.

Intenciones cubiertas:

- explicación conceptual;
- pista de práctica;
- explicación de error de validación;
- explicación de código;
- sugerencia de repaso;
- consulta fuera de alcance.

## Validación Pedagógica

El modelo `ValidationIssue` se amplió con:

```text
severity
educational_explanation
suggested_action
related_concepts
```

Ejemplo verificado para PWM con GPIO 34:

```json
{
  "code": "PIN_NOT_PWM_COMPATIBLE",
  "field": "pin",
  "message": "El pin seleccionado no puede usarse como salida PWM.",
  "severity": "blocking",
  "educational_explanation": "PWM necesita una salida digital capaz de alternar HIGH y LOW rápidamente.",
  "suggested_action": "Selecciona un pin PWM compatible, como GPIO 18 o GPIO 23.",
  "related_concepts": ["PWM", "salida digital", "pin solo entrada"]
}
```

## Frontend

### Panel de tutor

El panel derecho ahora:

- muestra si Ollama está conectado o si el tutor está en modo reglas;
- construye contexto desde módulo, nivel, práctica, pin, parámetros, validación y código generado;
- ofrece acciones rápidas: pista, explicar error, explicar código y repaso;
- permite preguntas contextualizadas;
- muestra la fuente de respuesta y si se usó LLM;
- conserva el límite pedagógico: orientar sin generar código libre.

### Pantalla de evidencias

Se agregó una vista de evidencias que muestra:

- total de registros;
- validaciones correctas, con advertencia y con error;
- eventos de código generado;
- consultas al tutor;
- dificultades frecuentes;
- últimos registros;
- opción para copiar resumen.

## Registro Local de Evidencias

Archivo:

```text
backend/app/data/evidence_log.json
```

Eventos registrados:

- apertura de práctica;
- validación de parámetros;
- generación de código;
- consultas al tutor;
- explicación de código;
- resultados de mini evaluación.

El registro no almacena datos personales sensibles. Está pensado como evidencia local de interacción didáctica y como insumo para seguimiento docente.

## Pruebas Realizadas

### Backend

Compilación de módulos Python:

```bash
python3 -m compileall backend/app
```

Resultado:

```text
OK
```

Salud del tutor:

```bash
curl -s http://localhost:8000/api/tutor/health
```

Resultado verificado:

```json
{
  "status": "ok",
  "provider": "ollama",
  "base_url": "http://localhost:11434",
  "model": "gemma4:e4b",
  "model_available": true,
  "llm_enabled": true,
  "fallback": null
}
```

Consulta al tutor:

```text
Pregunta: Explica PWM para un estudiante.
Resultado: respuesta educativa contextual.
Fuente: hybrid_rule_graph_llm.
used_llm: true.
```

Validación pedagógica:

```bash
curl -s -X POST http://localhost:8000/api/practices/validate \
  -H "Content-Type: application/json" \
  -d '{"practice_id":"pwm_led_brightness_basic","parameters":{"pin":34,"frequency_hz":1000,"duty_percent":50}}'
```

Resultado:

```text
status = error
code = PIN_NOT_PWM_COMPATIBLE
can_generate = false
explicación educativa presente
acción sugerida presente
conceptos relacionados presentes
```

Resumen de evidencias:

```bash
curl -s http://localhost:8000/api/evidence/summary
```

Resultado:

```text
OK
```

### Frontend

Build de producción:

```bash
npm run build
```

Resultado:

```text
OK
```

Frontend servido con Vite:

```bash
curl -s http://localhost:5173/
```

Resultado:

```text
OK
```

## Estado Final de la Iteración

La Iteración 4 quedó implementada como una integración funcional entre:

```text
React/Vite/TypeScript
FastAPI
Jinja2
validación pedagógica
tutor híbrido local
Ollama
Gemma local
registro de evidencias
```

El sistema mantiene la decisión central del proyecto: el estudiante recibe orientación y explicación, pero el código se genera de forma determinística desde plantillas verificables.

## Cómo Ejecutar el Proyecto

### 1. Levantar Ollama

En una terminal, verificar que Ollama esté activo:

```bash
curl http://localhost:11434/api/tags
```

Debe aparecer un modelo compatible. En este entorno se verificó:

```text
gemma4:e4b
```

Si deseas usar explícitamente ese nombre, crea `backend/.env` con:

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gemma4:e4b
TUTOR_USE_LLM=true
```

Si Ollama no está disponible, la aplicación sigue funcionando con tutor basado en reglas.

### 2. Instalar y ejecutar backend

Desde la raíz del proyecto:

```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
.venv/bin/uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
```

API base:

```text
http://localhost:8000/api
```

Health del backend:

```text
http://localhost:8000/api/health
```

Health del tutor:

```text
http://localhost:8000/api/tutor/health
```

### 3. Instalar y ejecutar frontend

En otra terminal:

```bash
cd frontend
npm install
npm run dev
```

Abrir:

```text
http://localhost:5173/
```

### 4. Flujo recomendado de prueba

1. Abrir la aplicación en modo estudiante.
2. Entrar a una lección de GPIO, ADC o PWM.
3. Abrir una práctica guiada.
4. Configurar parámetros.
5. Validar y generar previsualización de código.
6. Consultar el panel derecho del tutor.
7. Revisar la pantalla de evidencias.
