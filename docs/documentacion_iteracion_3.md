# Documentación de la Iteración 3

## Proyecto

**Aplicación:** ESP32 Lab Tutor  
**Iteración:** 3  
**Nombre de la iteración:** Prácticas parametrizables y motor de plantillas  
**Objetivo:** permitir que el estudiante seleccione una práctica guiada, configure parámetros permitidos, reciba validación técnica básica, genere código ESP-IDF desde plantillas Jinja2 y vea la trazabilidad entre configuración y código.

Flujo implementado:

```text
selección de práctica -> configuración de parámetros -> validación básica -> generación desde plantilla -> previsualización de código -> trazabilidad configuración-código
```

## Escenarios y Requerimientos Cubiertos

| Código | Alcance implementado |
|---|---|
| EF-05 | Catálogo de prácticas guiadas por periférico. |
| EF-06 | Configuración GPIO para LED y pulsador. |
| EF-07 | Configuración ADC para lectura de potenciómetro. |
| EF-08 | Configuración PWM para brillo de LED. |
| EF-09 | Previsualización de código generado desde plantillas. |
| EF-13 | Persistencia de práctica, parámetros, validación y código generado en sesión. |
| RF-09 | Catálogo estructurado de prácticas. |
| RF-10 | Formulario GPIO parametrizable. |
| RF-11 | Formulario ADC parametrizable. |
| RF-12 | Formulario PWM parametrizable. |
| RF-13 | Plantillas preconfiguradas Jinja2. |
| RF-14 | Generación determinística de código. |
| RF-15 | Vista previa de código. |
| RF-16 parcial | Validación técnica básica de pines y parámetros. |

## Alcance Implementado

Se implementó:

- Backend local con FastAPI.
- Endpoints de health, prácticas, pines, validación y previsualización de código.
- Catálogo de prácticas obligatorio para GPIO, ADC y PWM.
- Copia sincronizada del catálogo de pines para backend.
- Motor de validación básico.
- Motor de plantillas con Jinja2.
- Plantillas ESP-IDF para cuatro prácticas.
- Servicio de trazabilidad configuración -> código.
- Cliente API en frontend.
- Pantalla real de prácticas guiadas.
- Configurador parametrizable por práctica.
- Panel de validación con errores y advertencias.
- Vista previa de código por archivo.
- Trazabilidad didáctica de parámetros.
- Contexto de práctica en el tutor placeholder.
- Apertura de práctica asociada desde la página de lección.

No se implementó:

- compilación real con ESP-IDF;
- flasheo a placa;
- exportación de proyecto;
- tutor inteligente real;
- evidencias locales;
- editor libre de código.

## Archivos Nuevos

### Backend

```text
backend/README.md
backend/requirements.txt
backend/app/main.py
backend/app/api/routes_health.py
backend/app/api/routes_practices.py
backend/app/api/routes_codegen.py
backend/app/api/routes_pins.py
backend/app/models/practice_models.py
backend/app/models/validation_models.py
backend/app/models/codegen_models.py
backend/app/services/practice_service.py
backend/app/services/pin_catalog_service.py
backend/app/services/validation_engine.py
backend/app/services/template_engine.py
backend/app/services/code_trace_service.py
backend/app/data/practices.json
backend/app/data/pins_esp32.json
backend/app/data/parameter_rules.json
backend/app/templates/*/main.c.j2
backend/app/templates/*/CMakeLists.txt.j2
```

### Frontend

```text
frontend/.env.example
frontend/src/types/practice.ts
frontend/src/services/apiClient.ts
frontend/src/services/practiceApi.ts
frontend/src/services/codegenApi.ts
frontend/src/components/practices/BackendStatusBadge.tsx
frontend/src/components/practices/PracticeCatalogScreen.tsx
frontend/src/components/practices/PracticeCard.tsx
frontend/src/components/practices/PracticeConfigurator.tsx
frontend/src/components/practices/ParameterField.tsx
frontend/src/components/practices/PracticeValidationPanel.tsx
frontend/src/components/practices/CodePreviewer.tsx
frontend/src/components/practices/ConfigToCodeTrace.tsx
```

### Raíz

```text
.gitignore
documentacion_iteracion_3.md
```

## Archivos Modificados

```text
frontend/src/app/App.tsx
frontend/src/state/sessionStore.ts
frontend/src/types/session.ts
frontend/src/components/layout/TutorPanel.tsx
frontend/src/components/lessons/LessonPage.tsx
frontend/src/components/screens/PlaceholderScreen.tsx
```

## Backend

El backend está organizado como aplicación FastAPI local:

```text
React/Vite/TypeScript Frontend
        |
        | HTTP local
        v
FastAPI Backend
        |
        v
Catálogo de prácticas + catálogo de pines + validación + Jinja2
```

### Endpoints

| Método | Ruta | Función |
|---|---|---|
| GET | `/api/health` | Verifica backend activo. |
| GET | `/api/practices` | Devuelve catálogo de prácticas. |
| GET | `/api/practices/{practice_id}` | Devuelve detalle de práctica. |
| GET | `/api/pins` | Devuelve catálogo de pines. |
| POST | `/api/practices/validate` | Valida parámetros. |
| POST | `/api/code/preview` | Valida y genera código. |

### CORS

El backend permite solicitudes desde:

```text
http://localhost:5173
http://127.0.0.1:5173
```

## Catálogo de Prácticas

Archivo:

```text
backend/app/data/practices.json
```

Prácticas implementadas:

| ID | Periférico | Nivel | Descripción |
|---|---|---|---|
| `gpio_led_output_basic` | GPIO | I | Encender y apagar LED con salida GPIO. |
| `gpio_button_input_basic` | GPIO | I | Leer pulsador con entrada GPIO. |
| `adc_potentiometer_read_basic` | ADC | I | Leer potenciómetro con ADC. |
| `pwm_led_brightness_basic` | PWM | I | Controlar brillo de LED con PWM. |

Cada práctica define:

- título;
- objetivo;
- descripción;
- componentes;
- parámetros;
- plantilla asociada;
- resultado esperado;
- conceptos relacionados;
- pistas para tutor.

## Validación

Archivo:

```text
backend/app/services/validation_engine.py
```

Validaciones implementadas:

- parámetro requerido faltante;
- pin no encontrado;
- pin no programable como GPIO;
- pin solo entrada usado como salida;
- pin sin capacidad ADC;
- pin no compatible con PWM;
- valor numérico fuera de rango;
- opción no permitida;
- advertencia por pin sensible de arranque;
- advertencia por ADC2 y posible conflicto con WiFi;
- advertencia por UART0.

Regla aplicada:

- con errores: `can_generate = false`;
- solo advertencias: `can_generate = true`;
- sin errores ni advertencias: `status = valid`.

## Motor de Plantillas

Archivo:

```text
backend/app/services/template_engine.py
```

Características:

- usa Jinja2;
- renderiza en memoria;
- no escribe archivos para vista previa;
- no acepta rutas arbitrarias desde frontend;
- obtiene `template_id` desde el catálogo de prácticas;
- valida antes de generar;
- bloquea generación si hay errores.

Plantillas creadas:

```text
gpio_led_output_basic/main.c.j2
gpio_button_input_basic/main.c.j2
adc_potentiometer_read_basic/main.c.j2
pwm_led_brightness_basic/main.c.j2
```

Cada plantilla incluye también:

```text
CMakeLists.txt.j2
```

## Trazabilidad Configuración -> Código

Archivo:

```text
backend/app/services/code_trace_service.py
```

Este servicio genera relaciones didácticas como:

- parámetro configurado;
- valor seleccionado;
- línea o fragmento de código relacionado;
- explicación breve.

Ejemplo:

```text
Pin seleccionado: GPIO 18
Código: #define LED_GPIO GPIO_NUM_18
Explicación: el pin seleccionado se inserta como constante para configurar la salida digital.
```

## Frontend

### Catálogo

Archivo:

```text
frontend/src/components/practices/PracticeCatalogScreen.tsx
```

Funciones:

- consulta `/api/health`;
- carga `/api/practices`;
- filtra por GPIO, ADC y PWM;
- muestra tarjetas didácticas;
- abre el configurador con parámetros por defecto.

### Configurador

Archivo:

```text
frontend/src/components/practices/PracticeConfigurator.tsx
```

Funciones:

- carga detalle de práctica;
- carga catálogo de pines desde backend;
- renderiza campos según tipo de parámetro;
- valida configuración;
- genera vista previa;
- reutiliza visualizaciones de Iteración 2;
- conserva el estado al cambiar de vista.

### Campos de Parámetros

Archivo:

```text
frontend/src/components/practices/ParameterField.tsx
```

Soporta:

- `number`;
- `select`;
- `boolean`;
- `gpio_pin`;
- `adc_pin`;
- `pwm_pin`.

Los selectores de pines filtran según compatibilidad básica.

### Vista Previa de Código

Archivo:

```text
frontend/src/components/practices/CodePreviewer.tsx
```

Características:

- pestañas por archivo generado;
- código en fondo oscuro;
- fuente monoespaciada;
- botón copiar;
- aviso de plantilla preconfigurada;
- sin edición directa.

### Panel de Validación

Archivo:

```text
frontend/src/components/practices/PracticeValidationPanel.tsx
```

Muestra:

- configuración válida;
- advertencias;
- errores bloqueantes;
- mensajes comprensibles para estudiante.

## Estado de Sesión

Archivo modificado:

```text
frontend/src/state/sessionStore.ts
```

Se agregó:

```ts
practiceSession: {
  selectedPracticeId?: string;
  selectedPracticeParameters: Record<string, unknown>;
  validationResult?: PracticeValidationResult;
  generatedFiles?: GeneratedFile[];
  codeTrace?: CodeTraceItem[];
  lastGeneratedAt?: string;
}
```

Acciones nuevas:

- `selectPractice`;
- `updatePracticeParameter`;
- `setPracticeValidation`;
- `setGeneratedCode`;
- `clearPracticeSession`.

## Tutor Placeholder

Archivo modificado:

```text
frontend/src/components/layout/TutorPanel.tsx
```

Ahora muestra contexto de práctica:

- práctica seleccionada;
- pin;
- frecuencia;
- duty;
- estado de validación.

Se mantiene la regla:

```text
El tutor no genera código. El código proviene de plantillas preconfiguradas.
```

## Integración con Lecciones

Archivo modificado:

```text
frontend/src/components/lessons/LessonPage.tsx
```

La sección de práctica guiada ya no es solo placeholder. Ahora incluye botón:

```text
Abrir práctica guiada
```

Asociaciones iniciales:

| Módulo | Práctica asociada |
|---|---|
| GPIO | `gpio_led_output_basic` |
| ADC | `adc_potentiometer_read_basic` |
| PWM | `pwm_led_brightness_basic` |

## Comandos de Ejecución

### Backend

Crear entorno e instalar dependencias:

```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
```

Levantar backend:

```bash
.venv/bin/uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
```

URL:

```text
http://localhost:8000/api
```

### Frontend

Instalar dependencias:

```bash
cd frontend
npm install
```

Levantar frontend:

```bash
cd frontend
npm run dev
```

URL:

```text
http://localhost:5173/
```

## Pruebas Realizadas

### Backend

Compilación de módulos Python:

```bash
python3 -m compileall backend/app
```

Resultado:

```text
Correcto
```

Health:

```bash
curl -s http://localhost:8000/api/health
```

Resultado:

```json
{"status":"ok","service":"ESP32 Lab Tutor Backend"}
```

Generación de código:

```bash
curl -s -X POST http://localhost:8000/api/code/preview \
  -H "Content-Type: application/json" \
  -d '{"practice_id":"gpio_led_output_basic","parameters":{"pin":18,"initial_state":"HIGH","delay_ms":1000}}'
```

Resultado verificado:

- `validation.status = valid`;
- 2 archivos generados;
- trazabilidad con 3 elementos.

Validación con advertencia:

```bash
curl -s -X POST http://localhost:8000/api/practices/validate \
  -H "Content-Type: application/json" \
  -d '{"practice_id":"gpio_led_output_basic","parameters":{"pin":2,"initial_state":"HIGH","delay_ms":1000}}'
```

Resultado verificado:

- `status = warning`;
- `can_generate = true`;
- advertencias por arranque y ADC2/WiFi.

Validación bloqueante:

```bash
curl -s -X POST http://localhost:8000/api/practices/validate \
  -H "Content-Type: application/json" \
  -d '{"practice_id":"pwm_led_brightness_basic","parameters":{"pin":34,"frequency_hz":5000,"resolution_bits":8,"duty_percent":60}}'
```

Resultado verificado:

- `status = error`;
- `can_generate = false`;
- error `PIN_NOT_PWM_COMPATIBLE`.

### Frontend

Build:

```bash
cd frontend
npm run build
```

Resultado:

```text
Correcto
```

Verificación HTTP:

```bash
curl -I http://localhost:5173/
```

Resultado:

```text
HTTP/1.1 200 OK
```

## Capturas Sugeridas

Para documentar visualmente la iteración en el informe:

1. Catálogo de prácticas guiadas con backend conectado.
2. Configurador de práctica PWM con parámetros visibles.
3. Panel de validación mostrando configuración válida.
4. Validación bloqueante usando GPIO 34 en PWM.
5. Vista previa del archivo `main/main.c`.
6. Trazabilidad configuración -> código.
7. Tutor contextual mostrando práctica y parámetros.

## Criterios de Aceptación

| Criterio | Estado |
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

## Pendientes para Iteración 4

La siguiente iteración debe enfocarse en:

- tutor híbrido real;
- reglas pedagógicas;
- árboles de decisión;
- grafo de conocimiento;
- validación pedagógica avanzada;
- explicación de errores por tutor;
- explicación del código generado;
- registro local de evidencias;
- integración final;
- posible exportación de proyecto si se decide incluirla;
- mejora del manejo de evidencias y dificultades detectadas.

## Estado Final

La herramienta ya permite completar un ciclo funcional de práctica parametrizable:

```text
elige práctica -> configura parámetros -> valida -> genera código -> comprende dónde aparece su configuración en el código
```

La Iteración 3 deja al proyecto preparado para que la Iteración 4 use el contexto real de práctica, validación y código generado como base del tutor híbrido y del registro de evidencias.
