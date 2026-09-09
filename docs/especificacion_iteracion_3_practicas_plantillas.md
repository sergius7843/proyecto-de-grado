# Especificación complementaria para agente de código — Iteración 3

## Proyecto

**Aplicación:** ESP32 Lab Tutor  
**Iteración:** 3  
**Nombre recomendado de la iteración:** Prácticas parametrizables y motor de plantillas  
**Base obligatoria:** tomar como referencia el archivo base `esp32_herramienta_educativa_.md`, la documentación de la Iteración 1 y la documentación de la Iteración 2.  

La Iteración 1 dejó implementada la base local de la herramienta: selección de modo docente/estudiante, estructura general de interfaz, pinout interactivo, catálogo local de pines y persistencia básica de sesión. La Iteración 2 agregó la capa didáctica inicial: módulos GPIO, ADC y PWM, niveles, visualizaciones de señales, mini evaluaciones, progreso y tutor contextual como placeholder.

Esta tercera iteración debe convertir la herramienta en un entorno de práctica guiada. El estudiante ya no solo revisa conceptos y visualizaciones; ahora selecciona una práctica, configura parámetros permitidos, recibe validación básica, genera código desde plantillas preconfiguradas y observa la relación entre la configuración visual y el código ESP-IDF generado.

---

## Objetivo de la iteración

Implementar el catálogo de prácticas guiadas, formularios de configuración parametrizable, validación técnica básica, motor determinístico de plantillas y vista previa de código generado para prácticas introductorias de GPIO, ADC y PWM del ESP32.

El flujo central de la iteración es:

```text
selección de práctica -> configuración de parámetros -> validación básica -> generación desde plantilla -> previsualización de código -> trazabilidad configuración-código
```

---

## Escenarios funcionales atendidos

Esta iteración debe cubrir principalmente:

| Código | Escenario funcional | Alcance en esta iteración |
|---|---|---|
| EF-05 | Selección de prácticas preconfiguradas | Catálogo de prácticas por periférico y nivel. |
| EF-06 | Configuración parametrizable GPIO | Prácticas de salida LED y lectura de pulsador. |
| EF-07 | Configuración parametrizable ADC | Práctica de lectura de potenciómetro. |
| EF-08 | Configuración parametrizable PWM | Práctica de control de brillo LED. |
| EF-09 | Previsualización de código generado | Código renderizado desde plantilla y mostrado en interfaz. |
| EF-13 | Manejo de estado de práctica | Preservar práctica, parámetros, validación y código generado durante la sesión. |

---

## Requerimientos funcionales atendidos

| Código | Requerimiento | Implementación esperada |
|---|---|---|
| RF-09 | Gestionar catálogo de prácticas | Datos estructurados para prácticas GPIO, ADC y PWM. |
| RF-10 | Configurar práctica GPIO | Formulario con pin, modo, estado lógico y retardo. |
| RF-11 | Configurar práctica ADC | Formulario con pin ADC, resolución y atenuación básica. |
| RF-12 | Configurar práctica PWM | Formulario con pin, frecuencia, resolución y duty cycle. |
| RF-13 | Gestionar plantillas preconfiguradas | Plantillas Jinja2 para código ESP-IDF. |
| RF-14 | Generar código desde plantillas | Renderizar código a partir de parámetros validados. |
| RF-15 | Previsualizar código generado | Mostrar código y explicar de dónde vienen los parámetros. |
| RF-16 parcial | Validar pines y parámetros | Validación básica para bloquear combinaciones incompatibles. |

**Nota:** RF-16 se completa con mayor profundidad en la Iteración 4. En Iteración 3 se implementa una validación técnica mínima para impedir generación inválida.

---

## Principios obligatorios de implementación

1. **No rehacer lo ya implementado.** Conservar la estructura visual, navegación, estado de sesión, módulos y visualizaciones existentes.
2. **Mantener el enfoque data-driven.** Las prácticas, parámetros y plantillas deben definirse como datos o estructuras reutilizables, no como lógica quemada dentro de componentes React.
3. **El tutor no genera código.** La generación de código pertenece únicamente al motor de plantillas.
4. **La generación debe ser determinística.** Los mismos parámetros deben producir el mismo código.
5. **No convertir la herramienta en un IDE completo.** La herramienta apoya el aprendizaje de prácticas predefinidas; no permite programar lógica libre desde cero.
6. **Mostrar trazabilidad didáctica.** El estudiante debe ver cómo su selección de pin, duty, frecuencia o resolución aparece en el código generado.
7. **Ejecutar localmente.** No depender de servicios externos para prácticas, validación o generación de código.
8. **Evitar sobrecarga cognitiva.** No mostrar todos los parámetros ni todo el código desde el inicio. La interfaz debe guiar paso a paso.
9. **Mantener textos en español.** Toda la UI visible, mensajes de validación y explicaciones deben estar en español y con lenguaje comprensible para estudiantes BTH.
10. **No prometer compilación o flasheo si no se implementa y verifica.** Esta iteración se centra en previsualización y generación de estructura base. La compilación con `idf.py build` queda como opcional y no debe documentarse como cumplida si no está verificada.

---

## Alcance obligatorio de la Iteración 3

La iteración debe entregar como mínimo:

- Backend local con FastAPI.
- Catálogo de prácticas guiadas.
- Formularios parametrizables para GPIO, ADC y PWM.
- Validación básica de pines y parámetros.
- Motor de plantillas con Jinja2.
- Plantillas ESP-IDF para prácticas básicas.
- Vista previa de código generado.
- Trazabilidad configuración -> código.
- Persistencia del estado de práctica en la sesión.
- Documentación técnica de los archivos creados y modificados.
- Comandos claros para levantar frontend y backend.

---

## Fuera de alcance de la Iteración 3

No implementar todavía como obligatorio:

- Tutor inteligente real con IA.
- Grafo de conocimiento del tutor.
- Árboles de decisión pedagógicos.
- Registro local de evidencias.
- Analítica detallada de progreso.
- Compilación real con ESP-IDF.
- Carga de firmware en placa ESP32.
- Editor libre de código.
- Programación por bloques.
- Generación libre de código desde un LLM.

La Iteración 4 se encargará del tutor híbrido, validación pedagógica avanzada, evidencias e integración final.

---

# 1. Arquitectura técnica esperada

## 1.1. Arquitectura general

La aplicación debe quedar organizada como frontend + backend local:

```text
React/Vite/TypeScript Frontend
        |
        | HTTP local
        v
FastAPI Backend
        |
        | Servicios internos
        v
Catálogo de prácticas + catálogo de pines + motor de validación + motor Jinja2
```

El frontend mantiene la experiencia visual y educativa. El backend concentra la lógica técnica: lectura de prácticas, validación, renderizado de plantillas y entrega de código generado.

---

## 1.2. Estructura sugerida del backend

Crear una carpeta backend si no existe:

```text
backend/
  requirements.txt
  README.md
  app/
    __init__.py
    main.py
    api/
      __init__.py
      routes_health.py
      routes_practices.py
      routes_codegen.py
      routes_pins.py
    models/
      __init__.py
      practice_models.py
      validation_models.py
      codegen_models.py
    services/
      __init__.py
      practice_service.py
      pin_catalog_service.py
      validation_engine.py
      template_engine.py
      code_trace_service.py
    data/
      practices.json
      pins_esp32.json
      parameter_rules.json
    templates/
      gpio_led_output_basic/
        main.c.j2
        CMakeLists.txt.j2
      gpio_button_input_basic/
        main.c.j2
        CMakeLists.txt.j2
      adc_potentiometer_read_basic/
        main.c.j2
        CMakeLists.txt.j2
      pwm_led_brightness_basic/
        main.c.j2
        CMakeLists.txt.j2
```

### Dependencias mínimas

`backend/requirements.txt`:

```txt
fastapi
uvicorn[standard]
pydantic
jinja2
python-multipart
```

`python-multipart` solo es necesario si después se implementa exportación de archivos o carga de recursos. Si no se usa, puede omitirse.

---

## 1.3. Integración con el catálogo de pines existente

La Iteración 1 ya creó un catálogo local de pines en:

```text
frontend/src/content/pins_esp32.json
```

Para esta iteración hay dos opciones válidas:

### Opción A: Copia sincronizada simple

Copiar el archivo al backend:

```text
backend/app/data/pins_esp32.json
```

Ventaja: implementación simple para el agente.

### Opción B: Fuente compartida

Mover el catálogo a una carpeta común:

```text
shared/pins_esp32.json
```

y hacer que frontend y backend lo consuman desde ahí.

Ventaja: evita duplicación.

### Recomendación

Usar la **opción A** por ahora para no romper la aplicación existente. Añadir una nota en `backend/README.md` indicando que el catálogo debe mantenerse sincronizado con el frontend.

---

# 2. Backend FastAPI

## 2.1. Archivo principal

Crear:

```text
backend/app/main.py
```

Debe:

- inicializar FastAPI;
- configurar CORS para `http://localhost:5173`;
- registrar rutas de health, practices, codegen y pins;
- responder en JSON.

Ejemplo conceptual:

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes_health import router as health_router
from app.api.routes_practices import router as practices_router
from app.api.routes_codegen import router as codegen_router
from app.api.routes_pins import router as pins_router

app = FastAPI(title="ESP32 Lab Tutor Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api")
app.include_router(practices_router, prefix="/api")
app.include_router(codegen_router, prefix="/api")
app.include_router(pins_router, prefix="/api")
```

---

## 2.2. Endpoints obligatorios

| Método | Ruta | Función |
|---|---|---|
| GET | `/api/health` | Verifica que el backend está activo. |
| GET | `/api/practices` | Devuelve el catálogo de prácticas. |
| GET | `/api/practices/{practice_id}` | Devuelve detalle de una práctica. |
| GET | `/api/pins` | Devuelve el catálogo de pines del backend. |
| POST | `/api/practices/validate` | Valida una configuración de práctica. |
| POST | `/api/code/preview` | Valida y genera vista previa de código. |

### Endpoint opcional

| Método | Ruta | Función |
|---|---|---|
| POST | `/api/project/export` | Genera una estructura de proyecto ESP-IDF comprimida o en carpeta local. |

No implementar exportación si complica la entrega. La vista previa de código tiene prioridad.

---

## 2.3. Contrato de validación

### Request

```json
{
  "practice_id": "pwm_led_brightness_basic",
  "parameters": {
    "pin": 18,
    "frequency_hz": 5000,
    "resolution_bits": 8,
    "duty_percent": 60
  }
}
```

### Response válido

```json
{
  "status": "valid",
  "errors": [],
  "warnings": [],
  "normalized_parameters": {
    "pin": 18,
    "frequency_hz": 5000,
    "resolution_bits": 8,
    "duty_percent": 60
  },
  "can_generate": true
}
```

### Response con error

```json
{
  "status": "error",
  "errors": [
    {
      "code": "PIN_INPUT_ONLY_FOR_OUTPUT",
      "field": "pin",
      "message": "GPIO 34 no puede usarse como salida porque es un pin de solo entrada."
    }
  ],
  "warnings": [],
  "normalized_parameters": {
    "pin": 34,
    "frequency_hz": 5000,
    "resolution_bits": 8,
    "duty_percent": 60
  },
  "can_generate": false
}
```

---

## 2.4. Contrato de previsualización de código

### Request

```json
{
  "practice_id": "gpio_led_output_basic",
  "parameters": {
    "pin": 18,
    "initial_state": "HIGH",
    "delay_ms": 1000
  }
}
```

### Response

```json
{
  "practice_id": "gpio_led_output_basic",
  "validation": {
    "status": "valid",
    "errors": [],
    "warnings": [],
    "can_generate": true
  },
  "files": [
    {
      "path": "main/main.c",
      "language": "c",
      "content": "// código generado..."
    },
    {
      "path": "main/CMakeLists.txt",
      "language": "cmake",
      "content": "idf_component_register(SRCS \"main.c\" INCLUDE_DIRS \".\")"
    }
  ],
  "trace": [
    {
      "parameter": "pin",
      "label": "Pin seleccionado",
      "value": "GPIO 18",
      "code_reference": "#define LED_GPIO GPIO_NUM_18",
      "explanation": "El pin seleccionado en la interfaz se inserta como constante en el código."
    }
  ]
}
```

---

# 3. Modelos de datos

## 3.1. Modelo PracticeDefinition

Crear en backend:

```text
backend/app/models/practice_models.py
```

Modelo sugerido:

```python
from typing import Any, Literal
from pydantic import BaseModel

Peripheral = Literal["gpio", "adc", "pwm"]
LevelId = Literal["I", "II", "III"]
ParameterType = Literal["number", "select", "boolean", "gpio_pin", "adc_pin", "pwm_pin"]

class PracticeParameterOption(BaseModel):
    label: str
    value: Any
    description: str | None = None

class PracticeParameter(BaseModel):
    id: str
    label: str
    type: ParameterType
    required: bool = True
    default: Any | None = None
    min: float | None = None
    max: float | None = None
    step: float | None = None
    options: list[PracticeParameterOption] = []
    help_text: str | None = None

class PracticeDefinition(BaseModel):
    id: str
    peripheral: Peripheral
    level: LevelId
    title: str
    short_title: str
    objective: str
    description: str
    required_components: list[str]
    parameters: list[PracticeParameter]
    template_id: str
    expected_result: str
    related_concepts: list[str]
    tutor_hints: list[str]
```

---

## 3.2. Modelo ValidationResult

Crear:

```text
backend/app/models/validation_models.py
```

Modelo sugerido:

```python
from typing import Any, Literal
from pydantic import BaseModel

ValidationStatus = Literal["valid", "warning", "error"]

class ValidationIssue(BaseModel):
    code: str
    field: str | None = None
    message: str

class PracticeValidationRequest(BaseModel):
    practice_id: str
    parameters: dict[str, Any]

class PracticeValidationResult(BaseModel):
    status: ValidationStatus
    errors: list[ValidationIssue] = []
    warnings: list[ValidationIssue] = []
    normalized_parameters: dict[str, Any]
    can_generate: bool
```

---

## 3.3. Modelo CodePreview

Crear:

```text
backend/app/models/codegen_models.py
```

Modelo sugerido:

```python
from typing import Any, Literal
from pydantic import BaseModel
from app.models.validation_models import PracticeValidationResult

class GeneratedFile(BaseModel):
    path: str
    language: str
    content: str

class CodeTraceItem(BaseModel):
    parameter: str
    label: str
    value: str
    code_reference: str
    explanation: str

class CodePreviewRequest(BaseModel):
    practice_id: str
    parameters: dict[str, Any]

class CodePreviewResponse(BaseModel):
    practice_id: str
    validation: PracticeValidationResult
    files: list[GeneratedFile]
    trace: list[CodeTraceItem]
```

---

# 4. Catálogo de prácticas

Crear:

```text
backend/app/data/practices.json
```

El catálogo debe incluir prácticas base para cerrar la iteración. Las prácticas combinadas pueden agregarse si el agente logra hacerlo sin romper el alcance.

---

## 4.1. Prácticas obligatorias

### 4.1.1. GPIO: salida LED básica

```json
{
  "id": "gpio_led_output_basic",
  "peripheral": "gpio",
  "level": "I",
  "title": "Encender y apagar un LED con GPIO",
  "short_title": "LED con GPIO",
  "objective": "Configurar un pin GPIO como salida digital para controlar el encendido o apagado de un LED.",
  "description": "El estudiante selecciona un pin compatible como salida, elige un estado lógico inicial y observa cómo esa configuración aparece en el código ESP-IDF.",
  "required_components": ["ESP32", "LED", "Resistencia 220 ohm", "Protoboard", "Cables dupont"],
  "parameters": [
    {
      "id": "pin",
      "label": "Pin GPIO de salida",
      "type": "gpio_pin",
      "required": true,
      "help_text": "Selecciona un pin que pueda funcionar como salida. Evita pines de solo entrada."
    },
    {
      "id": "initial_state",
      "label": "Estado inicial",
      "type": "select",
      "required": true,
      "default": "HIGH",
      "options": [
        { "label": "HIGH", "value": "HIGH", "description": "Nivel lógico alto." },
        { "label": "LOW", "value": "LOW", "description": "Nivel lógico bajo." }
      ]
    },
    {
      "id": "delay_ms",
      "label": "Retardo de parpadeo en ms",
      "type": "number",
      "required": true,
      "default": 1000,
      "min": 100,
      "max": 5000,
      "step": 100
    }
  ],
  "template_id": "gpio_led_output_basic",
  "expected_result": "El LED cambia de estado según el valor lógico aplicado al pin configurado.",
  "related_concepts": ["GPIO", "salida digital", "HIGH", "LOW", "LED"],
  "tutor_hints": [
    "Recuerda que un GPIO como salida envía un estado lógico.",
    "Si el LED está conectado hacia GND, HIGH normalmente lo enciende."
  ]
}
```

---

### 4.1.2. GPIO: lectura de pulsador

```json
{
  "id": "gpio_button_input_basic",
  "peripheral": "gpio",
  "level": "I",
  "title": "Leer un pulsador con GPIO",
  "short_title": "Pulsador GPIO",
  "objective": "Configurar un pin GPIO como entrada digital para leer el estado de un pulsador.",
  "description": "El estudiante selecciona un pin compatible como entrada y elige el modo de lectura. La práctica refuerza la diferencia entre entrada y salida digital.",
  "required_components": ["ESP32", "Pulsador", "Protoboard", "Cables dupont"],
  "parameters": [
    {
      "id": "pin",
      "label": "Pin GPIO de entrada",
      "type": "gpio_pin",
      "required": true,
      "help_text": "Selecciona un pin que pueda leer señales digitales."
    },
    {
      "id": "input_mode",
      "label": "Modo de entrada",
      "type": "select",
      "required": true,
      "default": "INPUT_PULLUP",
      "options": [
        { "label": "Entrada simple", "value": "INPUT", "description": "Entrada sin resistencia interna." },
        { "label": "Entrada con pull-up", "value": "INPUT_PULLUP", "description": "Usa resistencia pull-up interna." }
      ]
    }
  ],
  "template_id": "gpio_button_input_basic",
  "expected_result": "El monitor serial muestra el estado leído del pulsador.",
  "related_concepts": ["GPIO", "entrada digital", "pulsador", "INPUT_PULLUP", "HIGH", "LOW"],
  "tutor_hints": [
    "Con INPUT_PULLUP, el estado puede parecer invertido: sin presionar suele leerse HIGH y presionado suele leerse LOW."
  ]
}
```

---

### 4.1.3. ADC: lectura de potenciómetro

```json
{
  "id": "adc_potentiometer_read_basic",
  "peripheral": "adc",
  "level": "I",
  "title": "Leer un potenciómetro con ADC",
  "short_title": "Potenciómetro ADC",
  "objective": "Seleccionar un pin compatible con ADC y leer una señal analógica como valor digital.",
  "description": "El estudiante configura una práctica donde la variación de voltaje de un potenciómetro se convierte en un valor digital leído por el ESP32.",
  "required_components": ["ESP32", "Potenciómetro", "Protoboard", "Cables dupont"],
  "parameters": [
    {
      "id": "pin",
      "label": "Pin compatible con ADC",
      "type": "adc_pin",
      "required": true,
      "help_text": "No todos los GPIO pueden leer señales analógicas. Selecciona un pin marcado como ADC."
    },
    {
      "id": "resolution_bits",
      "label": "Resolución ADC",
      "type": "select",
      "required": true,
      "default": 12,
      "options": [
        { "label": "9 bits", "value": 9 },
        { "label": "10 bits", "value": 10 },
        { "label": "11 bits", "value": 11 },
        { "label": "12 bits", "value": 12 }
      ]
    },
    {
      "id": "attenuation",
      "label": "Atenuación",
      "type": "select",
      "required": true,
      "default": "ADC_ATTEN_DB_11",
      "options": [
        { "label": "0 dB", "value": "ADC_ATTEN_DB_0" },
        { "label": "2.5 dB", "value": "ADC_ATTEN_DB_2_5" },
        { "label": "6 dB", "value": "ADC_ATTEN_DB_6" },
        { "label": "11 dB", "value": "ADC_ATTEN_DB_11" }
      ]
    }
  ],
  "template_id": "adc_potentiometer_read_basic",
  "expected_result": "El valor leído cambia cuando se gira el potenciómetro.",
  "related_concepts": ["ADC", "señal analógica", "resolución", "valor digital", "potenciómetro"],
  "tutor_hints": [
    "El ADC convierte una variación de voltaje en un número.",
    "Una resolución de 12 bits permite representar el valor en un rango aproximado de 0 a 4095."
  ]
}
```

---

### 4.1.4. PWM: control de brillo LED

```json
{
  "id": "pwm_led_brightness_basic",
  "peripheral": "pwm",
  "level": "I",
  "title": "Controlar el brillo de un LED con PWM",
  "short_title": "Brillo PWM",
  "objective": "Configurar una señal PWM mediante frecuencia, resolución y ciclo de trabajo para modificar el brillo percibido de un LED.",
  "description": "El estudiante selecciona un pin compatible, define frecuencia, resolución y duty cycle. La práctica refuerza que PWM es una señal digital modulada, no una salida analógica continua.",
  "required_components": ["ESP32", "LED", "Resistencia 220 ohm", "Protoboard", "Cables dupont"],
  "parameters": [
    {
      "id": "pin",
      "label": "Pin PWM",
      "type": "pwm_pin",
      "required": true,
      "help_text": "Selecciona un pin que pueda funcionar como salida PWM. Evita pines de solo entrada."
    },
    {
      "id": "frequency_hz",
      "label": "Frecuencia en Hz",
      "type": "number",
      "required": true,
      "default": 5000,
      "min": 100,
      "max": 20000,
      "step": 100
    },
    {
      "id": "resolution_bits",
      "label": "Resolución PWM",
      "type": "select",
      "required": true,
      "default": 8,
      "options": [
        { "label": "8 bits", "value": 8 },
        { "label": "10 bits", "value": 10 },
        { "label": "12 bits", "value": 12 }
      ]
    },
    {
      "id": "duty_percent",
      "label": "Ciclo de trabajo (%)",
      "type": "number",
      "required": true,
      "default": 50,
      "min": 0,
      "max": 100,
      "step": 5
    }
  ],
  "template_id": "pwm_led_brightness_basic",
  "expected_result": "El brillo percibido del LED cambia según el duty cycle configurado.",
  "related_concepts": ["PWM", "LEDC", "frecuencia", "resolución", "duty cycle", "brillo"],
  "tutor_hints": [
    "PWM sigue siendo una señal digital, pero cambia el tiempo en HIGH dentro de cada ciclo.",
    "Un mayor duty cycle produce más tiempo encendido y mayor brillo percibido."
  ]
}
```

---

## 4.2. Prácticas opcionales si el agente avanza

No implementar si compromete la calidad de las prácticas obligatorias.

| ID | Periférico | Nivel | Descripción |
|---|---|---|---|
| `gpio_button_controls_led` | GPIO | III | Un pulsador controla un LED. |
| `adc_threshold_led` | ADC + GPIO | III | Encender LED si la lectura ADC supera un umbral. |
| `adc_to_pwm_led` | ADC + PWM | III | Potenciómetro controla brillo mediante PWM. |

---

# 5. Motor de validación básico

Crear:

```text
backend/app/services/validation_engine.py
```

## 5.1. Validaciones mínimas obligatorias

| Código | Condición | Severidad | Mensaje esperado |
|---|---|---|---|
| `MISSING_REQUIRED_PARAMETER` | Falta un parámetro requerido | Error | Falta completar un campo obligatorio. |
| `PIN_NOT_FOUND` | El pin no existe en catálogo | Error | El pin seleccionado no está registrado. |
| `PIN_NOT_GPIO_COMPATIBLE` | Práctica GPIO con pin no programable | Error | El pin seleccionado no puede usarse como GPIO. |
| `PIN_INPUT_ONLY_FOR_OUTPUT` | Salida GPIO/PWM en pin solo entrada | Error | Este pin es solo entrada y no puede controlar un LED. |
| `PIN_NOT_ADC_COMPATIBLE` | Práctica ADC con pin sin ADC | Error | El pin seleccionado no tiene capacidad ADC. |
| `PIN_NOT_PWM_COMPATIBLE` | Práctica PWM con pin no compatible | Error | El pin seleccionado no puede usarse como salida PWM. |
| `VALUE_OUT_OF_RANGE` | Parámetro fuera de rango | Error | El valor está fuera del rango permitido. |
| `BOOT_SENSITIVE_PIN` | Pin con precaución de arranque | Advertencia | El pin puede afectar el arranque del ESP32. |
| `ADC2_WIFI_WARNING` | Pin ADC2 con posible conflicto WiFi | Advertencia | Este pin puede tener conflicto si se usa WiFi. |
| `UART0_WARNING` | Pin usado por monitor serial/programación | Advertencia | Este pin puede interferir con programación o monitor serial. |

---

## 5.2. Regla de bloqueo

- Si existe al menos un error, `can_generate = false`.
- Si solo existen advertencias, `can_generate = true`, pero la UI debe mostrar advertencia visible.
- Si no existen errores ni advertencias, `status = valid`.

---

## 5.3. Pseudocódigo sugerido

```python
def validate_practice(practice_id: str, parameters: dict) -> PracticeValidationResult:
    practice = practice_service.get_practice(practice_id)
    issues = []
    warnings = []

    # 1. Validar parámetros requeridos
    for parameter in practice.parameters:
        if parameter.required and parameter.id not in parameters:
            issues.append(error("MISSING_REQUIRED_PARAMETER", parameter.id))

    # 2. Validar pin si existe
    pin_number = parameters.get("pin")
    pin = pin_catalog.find_by_gpio(pin_number)
    if pin_number is not None and pin is None:
        issues.append(error("PIN_NOT_FOUND", "pin"))

    # 3. Validar compatibilidad según periférico
    if pin:
        if practice.peripheral == "adc" and "adc" not in pin.capabilities:
            issues.append(error("PIN_NOT_ADC_COMPATIBLE", "pin"))
        if practice.peripheral == "pwm":
            if "pwm" not in pin.capabilities or pin.inputOnly:
                issues.append(error("PIN_NOT_PWM_COMPATIBLE", "pin"))
        if practice.peripheral == "gpio":
            # dependerá del tipo de práctica
            if requires_output(practice) and pin.inputOnly:
                issues.append(error("PIN_INPUT_ONLY_FOR_OUTPUT", "pin"))

        if pin.bootSensitive:
            warnings.append(warning("BOOT_SENSITIVE_PIN", "pin"))

    # 4. Validar rangos declarados en práctica
    validate_ranges(practice, parameters, issues)

    return build_result(issues, warnings, normalize(parameters))
```

---

# 6. Motor de plantillas

Crear:

```text
backend/app/services/template_engine.py
```

## 6.1. Reglas del motor

- Usar Jinja2.
- Renderizar plantillas en memoria para vista previa.
- No escribir archivos en disco para `/api/code/preview`.
- No aceptar rutas arbitrarias desde el frontend.
- El `template_id` debe venir del catálogo de prácticas, no del usuario.
- Antes de renderizar, validar la práctica.
- No permitir generación si hay errores bloqueantes.

---

## 6.2. Archivos por plantilla

Cada práctica debe tener al menos:

```text
main.c.j2
CMakeLists.txt.j2
```

Estructura:

```text
backend/app/templates/<template_id>/main.c.j2
backend/app/templates/<template_id>/CMakeLists.txt.j2
```

---

## 6.3. Plantilla GPIO LED básica

`backend/app/templates/gpio_led_output_basic/main.c.j2`

```c
#include <stdio.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "driver/gpio.h"

#define LED_GPIO GPIO_NUM_{{ pin }}
#define DELAY_MS {{ delay_ms }}

void app_main(void)
{
    gpio_reset_pin(LED_GPIO);
    gpio_set_direction(LED_GPIO, GPIO_MODE_OUTPUT);

    while (1) {
        gpio_set_level(LED_GPIO, {{ 1 if initial_state == "HIGH" else 0 }});
        vTaskDelay(pdMS_TO_TICKS(DELAY_MS));
        gpio_set_level(LED_GPIO, {{ 0 if initial_state == "HIGH" else 1 }});
        vTaskDelay(pdMS_TO_TICKS(DELAY_MS));
    }
}
```

`backend/app/templates/gpio_led_output_basic/CMakeLists.txt.j2`

```cmake
idf_component_register(SRCS "main.c" INCLUDE_DIRS ".")
```

---

## 6.4. Plantilla GPIO pulsador básica

`backend/app/templates/gpio_button_input_basic/main.c.j2`

```c
#include <stdio.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "driver/gpio.h"

#define BUTTON_GPIO GPIO_NUM_{{ pin }}

void app_main(void)
{
    gpio_reset_pin(BUTTON_GPIO);
    gpio_set_direction(BUTTON_GPIO, GPIO_MODE_INPUT);

    {% if input_mode == "INPUT_PULLUP" %}
    gpio_set_pull_mode(BUTTON_GPIO, GPIO_PULLUP_ONLY);
    {% else %}
    gpio_set_pull_mode(BUTTON_GPIO, GPIO_FLOATING);
    {% endif %}

    while (1) {
        int button_state = gpio_get_level(BUTTON_GPIO);
        printf("Estado del pulsador: %d\n", button_state);
        vTaskDelay(pdMS_TO_TICKS(300));
    }
}
```

---

## 6.5. Plantilla ADC básica

`backend/app/templates/adc_potentiometer_read_basic/main.c.j2`

> Nota: el agente debe verificar nombres de APIs según la versión ESP-IDF objetivo. Si usa API moderna de `esp_adc`, mantener una estructura simple y comentada. Si usa API legacy, dejar claro en comentarios. Priorizar consistencia didáctica y compilabilidad con una versión definida.

Ejemplo orientativo:

```c
#include <stdio.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "driver/adc.h"

// Pin seleccionado en la herramienta: GPIO {{ pin }}
// Resolución seleccionada: {{ resolution_bits }} bits
// Atenuación seleccionada: {{ attenuation }}

#define ADC_CHANNEL_SELECTED {{ adc_channel_macro }}

void app_main(void)
{
    adc1_config_width(ADC_WIDTH_BIT_{{ resolution_bits }});
    adc1_config_channel_atten(ADC_CHANNEL_SELECTED, {{ attenuation }});

    while (1) {
        int raw_value = adc1_get_raw(ADC_CHANNEL_SELECTED);
        printf("Lectura ADC: %d\n", raw_value);
        vTaskDelay(pdMS_TO_TICKS(500));
    }
}
```

Para esta plantilla el backend debe resolver `adc_channel_macro` a partir del catálogo de pines. Ejemplo:

```json
{
  "gpio": 34,
  "adc_channel_macro": "ADC1_CHANNEL_6"
}
```

Si el catálogo actual no tiene canal ADC explícito, agregarlo en la copia del backend.

---

## 6.6. Plantilla PWM básica

`backend/app/templates/pwm_led_brightness_basic/main.c.j2`

```c
#include <stdio.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "driver/ledc.h"

#define PWM_GPIO GPIO_NUM_{{ pin }}
#define PWM_FREQUENCY_HZ {{ frequency_hz }}
#define PWM_RESOLUTION LEDC_TIMER_{{ resolution_bits }}_BIT
#define DUTY_PERCENT {{ duty_percent }}

static uint32_t calculate_duty(void)
{
    uint32_t max_duty = (1 << {{ resolution_bits }}) - 1;
    return (max_duty * DUTY_PERCENT) / 100;
}

void app_main(void)
{
    ledc_timer_config_t ledc_timer = {
        .speed_mode = LEDC_LOW_SPEED_MODE,
        .timer_num = LEDC_TIMER_0,
        .duty_resolution = PWM_RESOLUTION,
        .freq_hz = PWM_FREQUENCY_HZ,
        .clk_cfg = LEDC_AUTO_CLK
    };
    ledc_timer_config(&ledc_timer);

    ledc_channel_config_t ledc_channel = {
        .speed_mode = LEDC_LOW_SPEED_MODE,
        .channel = LEDC_CHANNEL_0,
        .timer_sel = LEDC_TIMER_0,
        .intr_type = LEDC_INTR_DISABLE,
        .gpio_num = PWM_GPIO,
        .duty = calculate_duty(),
        .hpoint = 0
    };
    ledc_channel_config(&ledc_channel);

    while (1) {
        printf("PWM activo en GPIO {{ pin }} con duty {{ duty_percent }}%%\n");
        vTaskDelay(pdMS_TO_TICKS(1000));
    }
}
```

---

# 7. Servicio de trazabilidad configuración -> código

Crear:

```text
backend/app/services/code_trace_service.py
```

Este servicio debe generar una lista de relaciones didácticas entre parámetros y código.

Ejemplo para GPIO:

```json
[
  {
    "parameter": "pin",
    "label": "Pin seleccionado",
    "value": "GPIO 18",
    "code_reference": "#define LED_GPIO GPIO_NUM_18",
    "explanation": "El pin seleccionado en la interfaz se inserta como constante para configurar la salida."
  },
  {
    "parameter": "initial_state",
    "label": "Estado inicial",
    "value": "HIGH",
    "code_reference": "gpio_set_level(LED_GPIO, 1)",
    "explanation": "HIGH se representa como 1 lógico en la escritura del pin."
  }
]
```

Ejemplo para PWM:

```json
[
  {
    "parameter": "frequency_hz",
    "label": "Frecuencia",
    "value": "5000 Hz",
    "code_reference": ".freq_hz = 5000",
    "explanation": "La frecuencia define cuántos ciclos PWM se generan por segundo."
  },
  {
    "parameter": "duty_percent",
    "label": "Duty cycle",
    "value": "60%",
    "code_reference": "#define DUTY_PERCENT 60",
    "explanation": "El duty define qué porcentaje del ciclo permanece la señal en HIGH."
  }
]
```

---

# 8. Frontend: componentes nuevos

Crear carpeta:

```text
frontend/src/components/practices/
```

Componentes sugeridos:

```text
PracticeCatalogScreen.tsx
PracticeCard.tsx
PracticeConfigurator.tsx
ParameterField.tsx
PracticeValidationPanel.tsx
CodePreviewer.tsx
ConfigToCodeTrace.tsx
BackendStatusBadge.tsx
```

---

## 8.1. PracticeCatalogScreen

Función:

- cargar prácticas desde `/api/practices`;
- mostrar filtros por periférico GPIO, ADC, PWM;
- mostrar título, objetivo, nivel y componentes;
- permitir abrir configuración de práctica.

Diseño:

- cards blancas;
- badges por periférico;
- botón `Configurar práctica`;
- no sobrecargar con detalles técnicos extensos.

---

## 8.2. PracticeConfigurator

Función:

- mostrar los parámetros declarados por la práctica;
- renderizar campos según tipo;
- validar al cambiar parámetros o al presionar `Validar`;
- generar código al presionar `Generar vista previa`;
- mostrar panel de validación;
- mostrar visualización relacionada si aplica.

Comportamiento esperado:

```text
1. El estudiante selecciona parámetros.
2. El sistema valida.
3. Si hay errores, se bloquea la generación.
4. Si no hay errores, se habilita la vista previa.
5. El código aparece con trazabilidad.
```

---

## 8.3. ParameterField

Debe soportar:

| Tipo | UI sugerida |
|---|---|
| `number` | input numérico o slider si tiene min/max. |
| `select` | selector con opciones. |
| `gpio_pin` | selector de pines compatibles + enlace al pinout. |
| `adc_pin` | selector filtrado a pines ADC. |
| `pwm_pin` | selector filtrado a pines PWM y no solo entrada. |
| `boolean` | switch o checkbox. |

Para pines, se puede usar el catálogo existente del frontend o pedir `/api/pins`.

---

## 8.4. PracticeValidationPanel

Muestra:

- estado válido;
- advertencias;
- errores bloqueantes;
- mensaje de acción sugerida;
- botón `Revisar pinout` si el error es de pin.

Ejemplos de mensajes:

```text
Configuración válida. Ya puedes generar la vista previa del código.
```

```text
No se puede generar código todavía. GPIO 34 es de solo entrada y no puede controlar un LED.
```

```text
Advertencia: GPIO 12 puede afectar el arranque del ESP32 si se conecta incorrectamente.
```

---

## 8.5. CodePreviewer

Debe mostrar:

- pestañas por archivo generado (`main/main.c`, `main/CMakeLists.txt`);
- código con fuente monoespaciada;
- botón copiar;
- aviso: `Este código fue generado desde una plantilla preconfigurada.`;
- no permitir edición directa del código en esta iteración.

---

## 8.6. ConfigToCodeTrace

Debe mostrar una tabla o lista:

| Parámetro configurado | Código relacionado | Explicación |
|---|---|---|

Esta parte es didácticamente importante. No omitir.

---

# 9. Actualización de navegación

La navegación lateral ya tiene una opción `Prácticas guiadas`. En Iteración 3 debe abrir una pantalla real, no placeholder.

Rutas/vistas sugeridas:

```ts
"practices"              -> PracticeCatalogScreen
"practice-configurator"  -> PracticeConfigurator
```

También permitir que desde una lección se abra su práctica asociada.

En `LessonPage`, el placeholder de práctica guiada debe cambiar a una tarjeta con botón:

```text
Abrir práctica guiada asociada
```

Ejemplo:

- GPIO I -> `gpio_led_output_basic` o `gpio_button_input_basic`.
- ADC I -> `adc_potentiometer_read_basic`.
- PWM I -> `pwm_led_brightness_basic`.

---

# 10. Estado de sesión extendido

Actualizar `frontend/src/state/sessionStore.ts` y tipos de sesión.

Agregar algo equivalente a:

```ts
type PracticeSessionState = {
  selectedPracticeId?: string;
  selectedPracticeParameters: Record<string, unknown>;
  validationResult?: PracticeValidationResult;
  generatedFiles?: GeneratedFile[];
  codeTrace?: CodeTraceItem[];
  lastGeneratedAt?: string;
};
```

Integrarlo dentro de `SessionState`.

Acciones nuevas sugeridas:

```ts
selectPractice(practiceId: string): void;
updatePracticeParameter(key: string, value: unknown): void;
setPracticeValidation(result: PracticeValidationResult): void;
setGeneratedCode(files: GeneratedFile[], trace: CodeTraceItem[]): void;
clearPracticeSession(): void;
```

Persistir en `localStorage` como ya se hace con otros datos.

---

# 11. Servicio API en frontend

Crear:

```text
frontend/src/services/apiClient.ts
frontend/src/services/practiceApi.ts
frontend/src/services/codegenApi.ts
```

`apiClient.ts` debe centralizar la URL base:

```ts
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api";
```

Agregar `.env.example`:

```text
VITE_API_BASE_URL=http://localhost:8000/api
```

---

# 12. Estados de carga y error

La UI debe manejar:

- backend apagado;
- práctica no encontrada;
- error de validación;
- error al generar código;
- timeout o error HTTP;
- catálogo vacío.

No mostrar errores técnicos crudos al estudiante. Mostrar mensaje comprensible:

```text
No se pudo conectar con el backend local. Verifica que el servidor FastAPI esté ejecutándose en http://localhost:8000.
```

---

# 13. Diseño visual

Mantener el estilo definido:

- tema claro;
- cards blancas;
- bordes suaves;
- GPIO verde;
- ADC naranja;
- PWM violeta;
- errores rojos;
- advertencias ámbar;
- código en fondo oscuro;
- textos breves.

La pantalla de prácticas debe verse como un laboratorio didáctico, no como un panel corporativo.

Wireframe sugerido:

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ ESP32 Lab Tutor        Prácticas guiadas        Backend: conectado          │
├───────────────┬───────────────────────────────────────────────┬─────────────┤
│ Sidebar       │ Catálogo / Configuración                      │ TutorPanel  │
│ Prácticas ●   │                                               │ placeholder │
│ GPIO          │ ┌──────────────┐ ┌──────────────┐            │ contextual  │
│ ADC           │ │ LED GPIO     │ │ Potenciómetro│            │             │
│ PWM           │ │ GPIO Nivel I │ │ ADC Nivel I  │            │             │
│               │ │ [Configurar] │ │ [Configurar] │            │             │
│               │ └──────────────┘ └──────────────┘            │             │
└───────────────┴───────────────────────────────────────────────┴─────────────┘
```

Configurador:

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ Práctica: Controlar brillo LED con PWM                                      │
├───────────────────────────────┬─────────────────────────────────────────────┤
│ Parámetros                    │ Señal / Código                              │
│ Pin: GPIO 18                  │ Visualización PWM                            │
│ Frecuencia: 5000 Hz           │ Código generado                              │
│ Resolución: 8 bits            │ Trazabilidad configuración -> código         │
│ Duty: 60%                     │                                             │
│ Estado: compatible            │                                             │
└───────────────────────────────┴─────────────────────────────────────────────┘
```

---

# 14. Asociación con visualizaciones existentes

La Iteración 2 ya implementó visualizaciones:

- `DigitalSignal.tsx`
- `AnalogSignal.tsx`
- `PwmSignal.tsx`

Reutilizarlas dentro de prácticas:

| Práctica | Visualización recomendada |
|---|---|
| GPIO LED | DigitalSignal con HIGH/LOW. |
| GPIO pulsador | DigitalSignal con lectura HIGH/LOW. |
| ADC potenciómetro | AnalogSignal con slider y valor. |
| PWM brillo LED | PwmSignal con duty/frecuencia. |

Para PWM, sincronizar el slider de `duty_percent` con la visualización si es posible.

---

# 15. Relación con tutor placeholder

En Iteración 3 el tutor sigue sin IA real, pero debe recibir contexto de práctica.

Actualizar `TutorPanel.tsx` para mostrar:

```text
Contexto actual:
Práctica: Controlar brillo LED con PWM
Pin: GPIO 18
Frecuencia: 5000 Hz
Duty: 60%
Estado: Configuración válida
```

También debe mantener el aviso:

```text
El tutor no genera código. El código proviene de plantillas preconfiguradas.
```

La conexión real del tutor al backend se implementa en Iteración 4.

---

# 16. Criterios de aceptación

La Iteración 3 se considera completada si cumple:

| Criterio | Estado esperado |
|---|---|
| Existe backend FastAPI ejecutable localmente. | Cumplido |
| `/api/health` responde correctamente. | Cumplido |
| El frontend muestra prácticas reales desde catálogo. | Cumplido |
| El estudiante puede configurar una práctica GPIO. | Cumplido |
| El estudiante puede configurar una práctica ADC. | Cumplido |
| El estudiante puede configurar una práctica PWM. | Cumplido |
| El sistema bloquea generación si el pin no es compatible. | Cumplido |
| El sistema muestra advertencias para pines de precaución. | Cumplido |
| El código se genera desde plantillas Jinja2. | Cumplido |
| El código generado se muestra en pantalla. | Cumplido |
| La interfaz muestra trazabilidad configuración -> código. | Cumplido |
| El estado de práctica persiste al cambiar de vista. | Cumplido |
| El tutor no genera código. | Cumplido |
| La UI mantiene estilo claro, técnico y didáctico. | Cumplido |

---

# 17. Pruebas mínimas

## 17.1. Backend

Ejecutar:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Linux/Mac
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Verificar:

```bash
curl http://localhost:8000/api/health
curl http://localhost:8000/api/practices
```

Validación:

```bash
curl -X POST http://localhost:8000/api/practices/validate \
  -H "Content-Type: application/json" \
  -d '{"practice_id":"pwm_led_brightness_basic","parameters":{"pin":18,"frequency_hz":5000,"resolution_bits":8,"duty_percent":60}}'
```

Código:

```bash
curl -X POST http://localhost:8000/api/code/preview \
  -H "Content-Type: application/json" \
  -d '{"practice_id":"gpio_led_output_basic","parameters":{"pin":18,"initial_state":"HIGH","delay_ms":1000}}'
```

---

## 17.2. Frontend

Ejecutar:

```bash
cd frontend
npm install
npm run dev
```

Verificar:

- pantalla de prácticas carga;
- se puede seleccionar práctica;
- se puede configurar parámetro;
- errores aparecen si pin no es compatible;
- código aparece si configuración es válida;
- trazabilidad aparece bajo el código.

---

## 17.3. Build

Ejecutar:

```bash
cd frontend
npm run build
```

No debe haber errores TypeScript.

---

# 18. Documentación que debe entregar el agente al finalizar

Crear un archivo:

```text
documentacion_iteracion_3.md
```

Debe incluir:

- objetivo de la iteración;
- escenarios y requerimientos cubiertos;
- alcance implementado;
- archivos nuevos;
- archivos modificados;
- descripción del backend;
- descripción del catálogo de prácticas;
- descripción del motor de validación;
- descripción del motor de plantillas;
- descripción de la previsualización de código;
- descripción de la trazabilidad configuración -> código;
- capturas sugeridas;
- comandos de ejecución;
- pruebas realizadas;
- pendientes para Iteración 4.

Pendientes para Iteración 4 que debe mencionar:

- tutor híbrido real;
- reglas pedagógicas;
- árboles de decisión;
- grafo de conocimiento;
- validación pedagógica avanzada;
- explicación de errores por tutor;
- explicación de código generado;
- registro local de evidencias;
- integración final.

---

# 19. Cierre esperado

Al finalizar la Iteración 3, ESP32 Lab Tutor debe permitir que el estudiante complete un ciclo funcional de práctica parametrizable:

```text
elige práctica -> configura parámetros -> valida -> genera código -> comprende dónde aparece su configuración en el código
```

La herramienta debe quedar preparada para que la Iteración 4 incorpore el tutor híbrido, usando el contexto real de práctica, la validación y el código generado como base para explicar, orientar y registrar evidencias.
