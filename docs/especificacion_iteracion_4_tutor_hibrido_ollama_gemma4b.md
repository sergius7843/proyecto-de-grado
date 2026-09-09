# Especificación complementaria para agente de código — Iteración 4 ajustada a Ollama

## Proyecto

**Aplicación:** ESP32 Lab Tutor  
**Iteración:** 4  
**Nombre de la iteración:** Tutor híbrido con Ollama, validación pedagógica, evidencias e integración final  
**Modelo local disponible:** `gemma4b:e4b`  
**Proveedor local del LLM:** Ollama  
**Base obligatoria:** tomar como referencia el archivo base `esp32_herramienta_educativa_.md`, la documentación de Iteración 1, Iteración 2, Iteración 3 y esta especificación ajustada.

La Iteración 3 ya dejó implementado el backend FastAPI, catálogo de prácticas, validación básica, motor Jinja2, previsualización de código y trazabilidad configuración → código. Por tanto, esta Iteración 4 debe usar ese contexto real de práctica como base para el tutor híbrido, el registro de evidencias y la integración final.

---

## Objetivo de la Iteración 4

Implementar un tutor inteligente híbrido que combine:

1. reglas pedagógicas determinísticas;
2. contexto real de práctica, módulo, nivel, pin, parámetros, validación y código generado;
3. árboles de decisión simples para guiar al estudiante;
4. grafo de conocimiento local sobre GPIO, ADC, PWM, parámetros, errores y conceptos;
5. modelo local `gemma4b:e4b` mediante Ollama para reformular respuestas controladas en lenguaje natural;
6. registro local de evidencias de prácticas, evaluaciones, validaciones y consultas al tutor.

El tutor **no debe funcionar como chatbot libre** ni como generador de código. Su función es orientar, explicar, dar pistas, explicar errores, explicar fragmentos del código generado y sugerir repaso. El código debe seguir viniendo exclusivamente del motor de plantillas Jinja2 implementado en Iteración 3.

Flujo central:

```text
contexto de práctica -> validación avanzada -> reglas/grafo/árbol -> Ollama como reformulador -> respuesta contextual -> evidencia local
```

---

## Alcance de esta iteración

### Se debe implementar

- Integración backend con Ollama usando el modelo `gemma4b:e4b`.
- Endpoint de salud del tutor para verificar que Ollama esté activo y que el modelo esté disponible.
- Tutor híbrido conectado al panel derecho existente.
- Constructor de contexto del tutor basado en la sesión y la práctica actual.
- Clasificación básica de intención del estudiante.
- Motor de reglas pedagógicas.
- Árboles de decisión simples por dominio: GPIO, ADC, PWM, validación y evaluación.
- Grafo de conocimiento local en JSON.
- Adaptador Ollama para reformular respuestas controladas.
- Explicación de errores de validación.
- Explicación de fragmentos del código generado.
- Sugerencias de repaso a partir de errores o evaluación fallida.
- Registro local de evidencias.
- Integración de evidencias con progreso y práctica.
- UI del tutor mostrando estado de Ollama/modelo.

### No se debe implementar

- Generación libre de código por LLM.
- Corrección automática de código escrito por el estudiante.
- Chat abierto sobre cualquier tema.
- Dependencia obligatoria de internet.
- Almacenamiento de datos personales sensibles.
- Uso de servicios externos de IA.
- Reemplazo del docente.
- Compilación/flasheo real si no está verificado con ESP-IDF en el entorno.

---

## Configuración de Ollama

El backend debe centralizar la configuración en variables de entorno. No hardcodear el modelo en todos los archivos.

Crear o actualizar:

```text
backend/.env.example
```

Contenido sugerido:

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gemma4b:e4b
OLLAMA_TIMEOUT_SECONDS=45
OLLAMA_TEMPERATURE=0.2
OLLAMA_NUM_CTX=4096
TUTOR_USE_LLM=true
TUTOR_MAX_RESPONSE_WORDS=180
```

También debe funcionar aunque no exista `.env`, usando estos valores por defecto:

```text
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gemma4b:e4b
TUTOR_USE_LLM=true
```

---

## Verificación manual previa del modelo

Antes de probar la herramienta, el desarrollador debe verificar:

```bash
ollama list
```

Debe aparecer el modelo:

```text
gemma4b:e4b
```

También puede probarse directamente con la API local:

```bash
curl http://localhost:11434/api/tags
```

Prueba directa de chat:

```bash
curl http://localhost:11434/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gemma4b:e4b",
    "stream": false,
    "messages": [
      {"role": "system", "content": "Responde en español, breve y con enfoque educativo."},
      {"role": "user", "content": "Explica qué es PWM para un estudiante de secundaria técnica."}
    ]
  }'
```

Si este comando falla, la herramienta no debe romperse. El tutor debe usar respuestas basadas en reglas y mostrar estado: `Ollama no disponible`.

---

## Dependencias backend sugeridas

Actualizar:

```text
backend/requirements.txt
```

Agregar si no existen:

```text
httpx
python-dotenv
```

Motivo:

- `httpx`: llamadas HTTP al servidor local de Ollama.
- `python-dotenv`: carga opcional de variables `.env` durante desarrollo.

No es obligatorio usar la librería Python oficial de Ollama. Para este proyecto se recomienda REST directo con `httpx` porque mantiene el control explícito del endpoint, payload, timeout y manejo de fallos.

---

## Arquitectura del tutor híbrido

Estructura sugerida:

```text
backend/app/
  api/
    routes_tutor.py
    routes_evidence.py
  models/
    tutor_models.py
    evidence_models.py
  services/
    tutor/
      tutor_orchestrator.py
      context_builder.py
      intent_classifier.py
      rule_engine.py
      decision_tree_engine.py
      knowledge_graph_service.py
      response_builder.py
      ollama_client.py
      prompt_builder.py
    evidence_service.py
  data/
    tutor_rules.json
    tutor_knowledge_graph.json
    tutor_decision_trees.json
    evidence_log.json
```

Diagrama lógico:

```text
Frontend TutorPanel
        |
        | pregunta + contexto de práctica
        v
FastAPI /api/tutor/ask
        |
        v
ContextBuilder
        |
        v
IntentClassifier
        |
        v
TutorOrchestrator
        |-----------------------------|
        v                             v
RuleEngine                    KnowledgeGraphService
        |                             |
        v                             v
DecisionTreeEngine ------------> ResponseBuilder
        |
        v
OllamaClient opcional
        |
        v
Respuesta final controlada
```

---

## Principio clave del tutor

El tutor debe seguir este orden:

```text
1. Determinar contexto real.
2. Clasificar intención.
3. Buscar regla directa.
4. Consultar árbol de decisión si corresponde.
5. Consultar grafo de conocimiento para conceptos relacionados.
6. Construir respuesta base controlada.
7. Enviar a Ollama solo para reformular o aclarar.
8. Validar límites de respuesta.
9. Registrar evidencia.
```

El LLM no debe decidir la verdad técnica del sistema. La verdad técnica sale de:

- catálogo de pines;
- catálogo de prácticas;
- resultado de validación;
- trazabilidad configuración → código;
- reglas pedagógicas;
- grafo de conocimiento.

---

## Endpoints requeridos

### 1. Salud del tutor

```text
GET /api/tutor/health
```

Respuesta esperada si todo está disponible:

```json
{
  "status": "ok",
  "provider": "ollama",
  "base_url": "http://localhost:11434",
  "model": "gemma4b:e4b",
  "model_available": true,
  "llm_enabled": true
}
```

Respuesta si Ollama no está activo:

```json
{
  "status": "degraded",
  "provider": "ollama",
  "model": "gemma4b:e4b",
  "model_available": false,
  "llm_enabled": false,
  "fallback": "rule_based_tutor"
}
```

### 2. Preguntar al tutor

```text
POST /api/tutor/ask
```

Request:

```json
{
  "message": "¿Por qué cambia el brillo del LED?",
  "context": {
    "mode": "student",
    "active_module": "pwm",
    "active_level": "II",
    "active_practice_id": "pwm_led_brightness_basic",
    "selected_parameters": {
      "pin": 18,
      "frequency_hz": 5000,
      "resolution_bits": 8,
      "duty_percent": 60
    },
    "validation_status": "valid"
  }
}
```

Response:

```json
{
  "answer": "El brillo cambia porque el duty cycle modifica cuánto tiempo permanece la señal en HIGH dentro de cada ciclo. Con 60%, el LED permanece encendido más tiempo que con 20%, por eso se percibe más brillante.",
  "intent": "concept_explanation",
  "source": "hybrid_rule_graph_llm",
  "related_concepts": ["PWM", "ciclo de trabajo", "señal digital"],
  "suggested_actions": ["Observa la visualización PWM", "Compara duty 25%, 50% y 75%"],
  "used_llm": true
}
```

### 3. Pedir pista

```text
POST /api/tutor/hint
```

Uso:

- práctica actual;
- mini evaluación;
- error de validación;
- dificultad detectada.

La pista no debe dar la respuesta final de una evaluación.

### 4. Explicar error de validación

```text
POST /api/tutor/explain-validation
```

Request:

```json
{
  "validation_code": "PIN_INPUT_ONLY_FOR_OUTPUT",
  "context": {
    "active_practice_id": "gpio_led_output_basic",
    "selected_parameters": {
      "pin": 34
    }
  }
}
```

Response esperada:

```json
{
  "answer": "GPIO 34 es un pin de solo entrada. Puede leer señales, pero no puede encender un LED porque para eso necesita funcionar como salida. Selecciona un GPIO con capacidad de salida, por ejemplo GPIO 18, 19, 21, 22 o 23.",
  "related_concepts": ["GPIO", "salida digital", "pin solo entrada"],
  "suggested_actions": ["Abrir filtro GPIO en el pinout", "Seleccionar un pin compatible"]
}
```

### 5. Explicar código generado

```text
POST /api/tutor/explain-code
```

Request:

```json
{
  "question": "¿Por qué aparece LEDC_TIMER_8_BIT?",
  "context": {
    "active_practice_id": "pwm_led_brightness_basic",
    "selected_parameters": {
      "resolution_bits": 8
    },
    "code_trace": [
      {
        "parameter_label": "Resolución",
        "selected_value": "8 bits",
        "code_fragment": "LEDC_TIMER_8_BIT",
        "explanation": "La resolución seleccionada se inserta en la configuración del temporizador LEDC."
      }
    ]
  }
}
```

Response esperada:

```json
{
  "answer": "Aparece `LEDC_TIMER_8_BIT` porque elegiste una resolución de 8 bits en la práctica PWM. Esa resolución define cuántos niveles puede usar el temporizador para representar el duty cycle.",
  "related_concepts": ["PWM", "resolución", "LEDC"],
  "suggested_actions": ["Revisar la trazabilidad configuración-código"]
}
```

---

## Modelos de datos sugeridos

### TutorContext

```ts
type TutorContext = {
  mode: "student" | "teacher";
  active_module?: "gpio" | "adc" | "pwm";
  active_level?: "I" | "II" | "III";
  active_practice_id?: string;
  selected_pin?: number;
  selected_parameters?: Record<string, unknown>;
  validation_status?: "valid" | "warning" | "error";
  validation_issues?: ValidationIssue[];
  generated_files?: GeneratedFile[];
  code_trace?: CodeTraceItem[];
  evaluation_result?: "passed" | "review";
  last_user_action?: string;
};
```

### TutorRequest

```ts
type TutorRequest = {
  message: string;
  context: TutorContext;
};
```

### TutorResponse

```ts
type TutorResponse = {
  answer: string;
  intent: string;
  source: "rule" | "graph" | "tree" | "hybrid_rule_graph_llm" | "fallback";
  related_concepts: string[];
  suggested_actions: string[];
  used_llm: boolean;
  limitations?: string[];
};
```

---

## Clasificación de intención

Implementar un clasificador simple por reglas. No usar LLM para esto en la primera versión.

Intenciones mínimas:

| Intent | Cuándo se activa |
|---|---|
| `concept_explanation` | Preguntas tipo “qué es”, “por qué”, “cómo funciona”. |
| `practice_hint` | “dame una pista”, “no entiendo qué hacer”. |
| `validation_error_explanation` | Hay error activo o pregunta por error. |
| `code_explanation` | Pregunta por una línea, constante o fragmento de código. |
| `evaluation_hint` | Está en mini evaluación y pide ayuda. |
| `review_suggestion` | Evaluación fallida o estado requiere repaso. |
| `out_of_scope` | Pregunta fuera de GPIO, ADC, PWM, ESP32 básico o práctica actual. |

---

## Reglas pedagógicas mínimas

Crear:

```text
backend/app/data/tutor_rules.json
```

Reglas requeridas:

1. `PIN_NOT_ADC_COMPATIBLE`
2. `PIN_NOT_PWM_COMPATIBLE`
3. `PIN_INPUT_ONLY_FOR_OUTPUT`
4. `PIN_BOOT_SENSITIVE_WARNING`
5. `PIN_ADC2_WIFI_WARNING`
6. `UART0_WARNING`
7. `DUTY_OUT_OF_RANGE`
8. `FREQUENCY_OUT_OF_RANGE`
9. `RESOLUTION_NOT_ALLOWED`
10. `PWM_IS_NOT_ANALOG`
11. `ADC_READING_IS_NOT_VOLTAGE_DIRECTLY`
12. `INPUT_PULLUP_INVERTS_BUTTON_LOGIC`
13. `TUTOR_CANNOT_GENERATE_FREE_CODE`
14. `OUT_OF_SCOPE_TOPIC`

Cada regla debe contener:

```json
{
  "id": "PIN_INPUT_ONLY_FOR_OUTPUT",
  "trigger_codes": ["PIN_INPUT_ONLY_FOR_OUTPUT"],
  "related_concepts": ["GPIO", "salida digital", "pin solo entrada"],
  "base_response": "El pin seleccionado es de solo entrada. Puede leer señales, pero no puede controlar un LED como salida.",
  "suggested_actions": ["Selecciona un pin con capacidad de salida", "Revisa el filtro GPIO del pinout"],
  "can_use_llm_rewrite": true
}
```

---

## Árboles de decisión pedagógicos

Crear:

```text
backend/app/data/tutor_decision_trees.json
```

No implementar un motor complejo. Basta con árboles simples representados por condiciones.

### Árbol PWM: explicar brillo

```text
Pregunta: ¿Por qué cambia el brillo?
  ├─ Si práctica activa = pwm_led_brightness_basic y duty existe
  │    └─ Explicar duty -> tiempo HIGH -> brillo percibido.
  ├─ Si no hay duty configurado
  │    └─ Pedir configurar duty y observar visualización.
  └─ Si el estudiante dice “analógico”
       └─ Aclarar que PWM es digital modulada, no voltaje analógico continuo.
```

### Árbol ADC: explicar lectura

```text
Pregunta: ¿Qué representa el número del ADC?
  ├─ Si resolución existe
  │    └─ Explicar rango según bits.
  ├─ Si pin no es ADC
  │    └─ Explicar necesidad de canal ADC.
  └─ Si pregunta por voltaje
       └─ Explicar conversión aproximada voltaje -> valor digital.
```

### Árbol GPIO: explicar HIGH/LOW

```text
Pregunta: ¿HIGH siempre enciende?
  ├─ Si práctica LED directa
  │    └─ HIGH enciende si LED va hacia GND.
  ├─ Si lógica inversa / INPUT_PULLUP
  │    └─ LOW puede representar activación según conexión.
  └─ Si no hay práctica activa
       └─ Explicación general con ejemplo de LED.
```

---

## Grafo de conocimiento local

Crear:

```text
backend/app/data/tutor_knowledge_graph.json
```

Implementar como JSON, no usar base de datos externa.

Nodos mínimos:

```json
{
  "nodes": [
    {"id": "gpio", "type": "peripheral", "label": "GPIO"},
    {"id": "adc", "type": "peripheral", "label": "ADC"},
    {"id": "pwm", "type": "peripheral", "label": "PWM"},
    {"id": "digital_signal", "type": "concept", "label": "Señal digital"},
    {"id": "analog_signal", "type": "concept", "label": "Señal analógica"},
    {"id": "duty_cycle", "type": "concept", "label": "Ciclo de trabajo"},
    {"id": "adc_resolution", "type": "concept", "label": "Resolución ADC"},
    {"id": "input_only_pin", "type": "restriction", "label": "Pin solo entrada"},
    {"id": "boot_sensitive_pin", "type": "restriction", "label": "Pin sensible de arranque"},
    {"id": "code_trace", "type": "support", "label": "Trazabilidad configuración-código"}
  ],
  "edges": [
    {"from": "duty_cycle", "to": "pwm", "type": "belongs_to"},
    {"from": "duty_cycle", "to": "digital_signal", "type": "modifies_high_time"},
    {"from": "adc_resolution", "to": "adc", "type": "belongs_to"},
    {"from": "input_only_pin", "to": "gpio", "type": "restricts_output"},
    {"from": "code_trace", "to": "pwm", "type": "explains_generated_code"}
  ]
}
```

Funciones mínimas:

- buscar conceptos por intención;
- buscar conceptos relacionados con un error;
- buscar conceptos relacionados con una práctica;
- devolver una lista corta para construir contexto.

---

## Adaptador Ollama

Crear:

```text
backend/app/services/tutor/ollama_client.py
```

Responsabilidades:

- leer `OLLAMA_BASE_URL` y `OLLAMA_MODEL`;
- verificar `/api/tags`;
- enviar mensajes a `/api/chat`;
- usar `stream: false` para simplificar la integración;
- aplicar timeout;
- manejar errores sin romper el backend;
- devolver `None` si Ollama no responde.

Pseudoimplementación:

```python
class OllamaClient:
    def __init__(self, base_url: str, model: str, timeout: int = 45):
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.timeout = timeout

    async def is_model_available(self) -> bool:
        # GET {base_url}/api/tags
        # comprobar si model == gemma4b:e4b aparece en models[].name
        ...

    async def chat(self, system_prompt: str, user_prompt: str) -> str | None:
        # POST {base_url}/api/chat
        # payload: model, stream=false, messages=[...]
        ...
```

---

## Prompt controlado para Ollama

El modelo debe recibir una respuesta base generada por reglas/grafo/árbol y solo debe reformularla.

### System prompt recomendado

```text
Eres el tutor didáctico local de ESP32 Lab Tutor para estudiantes de 6.º de secundaria técnica del área de electrónica.
Responde siempre en español claro, breve y pedagógico.
Tu alcance está limitado a GPIO, ADC, PWM, señales básicas, pines del ESP32, parámetros de prácticas, validaciones y código generado desde plantillas.
No generes código libre. No inventes capacidades de pines. No des soluciones completas de mini evaluaciones; ofrece pistas.
Si la pregunta sale del alcance, indícalo y sugiere consultar al docente.
Usa únicamente el contexto proporcionado y la respuesta base controlada.
```

### User prompt interno recomendado

```text
Contexto actual:
{contexto_resumido}

Intención detectada:
{intent}

Conceptos relacionados:
{related_concepts}

Respuesta base controlada:
{base_response}

Tarea:
Reformula la respuesta base para que sea clara para un estudiante de secundaria técnica. No agregues información técnica nueva. No generes código. Máximo 180 palabras.
```

---

## Fallback sin Ollama

La herramienta debe funcionar aunque Ollama no esté activo.

Si Ollama falla:

- `used_llm = false`;
- `source = "fallback"` o `source = "rule"`;
- devolver la respuesta base controlada;
- mostrar en UI: `Tutor local: modo reglas`;
- no bloquear prácticas ni generación de código.

Esto es importante para factibilidad técnica y presentación: el sistema no depende completamente del LLM para funcionar.

---

## Frontend: TutorPanel integrado

Actualizar:

```text
frontend/src/components/layout/TutorPanel.tsx
```

Debe incluir:

- estado de tutor: `Ollama conectado`, `Modelo no disponible`, `Modo reglas`;
- modelo activo: `gemma4b:e4b`;
- contexto visible:
  - módulo;
  - nivel;
  - práctica;
  - pin;
  - parámetros principales;
  - estado de validación;
- entrada de pregunta;
- historial breve de conversación;
- botones rápidos.

Botones mínimos:

```text
[Dame una pista]
[Explica este error]
[Explica el código]
[¿Qué debo repasar?]
```

Reglas UI:

- No mostrar una caja de chat gigante que compita con la práctica.
- Mantener respuestas cortas.
- Mostrar advertencia: `El tutor orienta, no genera código libre`.
- Si Ollama no está disponible, permitir usar el modo reglas.

---

## Integración con validación de Iteración 3

La validación básica de Iteración 3 debe extenderse para entregar mensajes pedagógicos.

Nuevo modelo recomendado:

```ts
type ValidationIssue = {
  code: string;
  severity: "blocking" | "warning" | "info";
  field?: string;
  message: string;
  educational_explanation: string;
  suggested_action: string;
  related_concepts: string[];
};
```

Si ya existe `ValidationIssue`, ampliarlo sin romper compatibilidad frontend.

Ejemplo:

```json
{
  "code": "PIN_NOT_PWM_COMPATIBLE",
  "severity": "blocking",
  "field": "pin",
  "message": "GPIO 34 no es compatible con PWM.",
  "educational_explanation": "GPIO 34 es de solo entrada. Una señal PWM necesita que el pin pueda funcionar como salida para controlar el LED.",
  "suggested_action": "Selecciona un pin PWM compatible, como GPIO 18 o GPIO 23.",
  "related_concepts": ["PWM", "salida digital", "pin solo entrada"]
}
```

---

## Explicación del código generado

El tutor debe usar el `codeTrace` generado en Iteración 3.

No debe analizar todo el código libremente. Debe responder sobre trazas existentes.

Ejemplos de preguntas soportadas:

- “¿Dónde aparece el pin que elegí?”
- “¿Por qué aparece GPIO_NUM_18?”
- “¿Qué significa duty_percent?”
- “¿Por qué aparece LEDC_TIMER_8_BIT?”
- “¿Dónde está la frecuencia que elegí?”

Si no encuentra relación en `codeTrace`, responder:

```text
No encuentro esa relación en la trazabilidad de esta práctica. Revisa primero los parámetros configurados o consulta al docente si deseas analizar una parte más avanzada del código.
```

---

## Registro local de evidencias

Crear:

```text
backend/app/services/evidence_service.py
backend/app/data/evidence_log.json
backend/app/api/routes_evidence.py
```

Endpoints:

```text
POST /api/evidence/log
GET  /api/evidence
GET  /api/evidence/summary
```

Estructura:

```ts
type EvidenceRecord = {
  id: string;
  timestamp: string;
  mode: "student" | "teacher";
  module?: "gpio" | "adc" | "pwm";
  level?: "I" | "II" | "III";
  practice_id?: string;
  selected_parameters?: Record<string, unknown>;
  validation_status?: "valid" | "warning" | "error";
  generated_code?: boolean;
  evaluation_result?: "passed" | "review";
  tutor_interactions?: number;
  tutor_used_llm?: boolean;
  difficulty_tags?: string[];
};
```

Eventos a registrar:

- práctica abierta;
- validación ejecutada;
- código generado;
- error bloqueante;
- advertencia aceptada;
- consulta al tutor;
- pista solicitada;
- explicación de error solicitada;
- explicación de código solicitada;
- mini evaluación aprobada;
- mini evaluación marcada para repaso.

No registrar nombre del estudiante, correo, dirección ni datos personales sensibles.

---

## Pantalla de evidencias

Actualizar o implementar:

```text
frontend/src/components/evidence/EvidenceScreen.tsx
```

Debe mostrar:

- prácticas realizadas;
- validaciones correctas, con advertencia y con error;
- cantidad de consultas al tutor;
- dificultades frecuentes;
- evaluaciones aprobadas o en repaso;
- exportación visual simple o botón “copiar resumen”.

No convertirlo en sistema de calificaciones complejo.

---

## Integración final del flujo educativo

Al final de Iteración 4, el flujo completo debe funcionar así:

```text
Estudiante abre módulo
  -> revisa concepto y visualización
  -> abre práctica guiada
  -> configura parámetros
  -> sistema valida
  -> si hay error, tutor explica
  -> si es válido, genera código
  -> estudiante revisa trazabilidad
  -> tutor explica relación parámetro-código
  -> estudiante completa mini evaluación
  -> sistema registra evidencia
  -> progreso se actualiza
```

---

## Pruebas manuales obligatorias

### 1. Ollama disponible

```bash
curl http://localhost:11434/api/tags
```

Resultado esperado:

- respuesta JSON;
- modelo `gemma4b:e4b` listado.

### 2. Backend tutor health

```bash
curl http://localhost:8000/api/tutor/health
```

Resultado esperado:

```json
{
  "status": "ok",
  "model": "gemma4b:e4b",
  "model_available": true
}
```

### 3. Pregunta conceptual PWM

```bash
curl -s -X POST http://localhost:8000/api/tutor/ask \
  -H "Content-Type: application/json" \
  -d '{
    "message": "¿PWM es una señal analógica?",
    "context": {
      "mode": "student",
      "active_module": "pwm",
      "active_level": "I",
      "active_practice_id": "pwm_led_brightness_basic"
    }
  }'
```

Debe responder que PWM es una señal digital modulada, no una señal analógica continua.

### 4. Error de pin incompatible

Usar práctica PWM con GPIO 34.

Resultado esperado:

- validación bloqueante;
- botón “Explica este error”;
- tutor explica que GPIO 34 es solo entrada y no sirve como salida PWM.

### 5. Explicación de código

Generar práctica PWM con resolución 8 bits y preguntar:

```text
¿Por qué aparece LEDC_TIMER_8_BIT?
```

Debe explicar usando la trazabilidad de código.

### 6. Fallback sin Ollama

Apagar Ollama o cambiar temporalmente el modelo a uno inexistente.

Resultado esperado:

- `/api/tutor/health` devuelve `degraded`;
- el TutorPanel muestra `Modo reglas`;
- las respuestas básicas siguen funcionando;
- la aplicación no se cae.

### 7. Evidencia registrada

Después de validar, generar código y preguntar al tutor, revisar:

```bash
curl http://localhost:8000/api/evidence/summary
```

Debe mostrar eventos registrados sin datos personales sensibles.

---

## Criterios de aceptación

| Criterio | Estado esperado |
|---|---|
| El backend detecta si Ollama está activo. | Cumplido |
| El backend detecta si `gemma4b:e4b` está disponible. | Cumplido |
| El tutor responde preguntas contextuales desde el panel derecho. | Cumplido |
| El tutor usa reglas/grafo/árbol antes de llamar al LLM. | Cumplido |
| Ollama solo reformula respuestas controladas. | Cumplido |
| El tutor no genera código libre. | Cumplido |
| El tutor explica errores de validación. | Cumplido |
| El tutor explica trazabilidad de código generado. | Cumplido |
| La app funciona en modo reglas si Ollama falla. | Cumplido |
| Se registran evidencias locales. | Cumplido |
| No se almacenan datos personales sensibles. | Cumplido |
| El flujo módulo → práctica → código → tutor → evidencia queda integrado. | Cumplido |

---

## Capturas recomendadas para documentar Iteración 4

1. TutorPanel mostrando estado `Ollama conectado` y modelo `gemma4b:e4b`.
2. Tutor respondiendo una pregunta conceptual sobre PWM.
3. Validación bloqueante de GPIO 34 en PWM.
4. Tutor explicando el error de GPIO 34.
5. Código generado con trazabilidad visible.
6. Tutor explicando un fragmento del código generado.
7. Pantalla de evidencias con registros locales.
8. Tutor en modo fallback/reglas si Ollama no está activo.

---

## Nota para documentación académica

En el documento del proyecto debe explicarse que el tutor es híbrido porque combina reglas, contexto, árboles de decisión pedagógicos, grafo de conocimiento y un modelo local mediante Ollama. El modelo local `gemma4b:e4b` no se presenta como fuente autónoma de verdad técnica, sino como componente de reformulación y lenguaje natural. La validez técnica de las respuestas se sostiene en reglas, contenidos internos, catálogo de pines, prácticas parametrizables, validaciones y trazabilidad de código.

Esto permite defender que la herramienta mantiene control pedagógico, operación local y reducción de dependencia externa.
