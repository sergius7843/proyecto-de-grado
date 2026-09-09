# Auditoría técnica del sistema ESP32 Lab Tutor

**Fecha de inspección:** 6 de septiembre de 2026  
**Alcance:** repositorio completo disponible en `/home/sergio/cod_proy_gra`  
**Método:** lectura estática de código, configuración, datos, plantillas y documentación; seguimiento de llamadas; comprobaciones no destructivas de tipos, build, servicios y endpoints. No se modificó código fuente.

## Convenciones de este informe

- **Hecho observado:** deriva directamente del código, datos o de una comprobación ejecutada.
- **Inferencia:** interpretación señalada como tal cuando la intención no está codificada explícitamente.
- Los estados funcionales describen el prototipo inspeccionado, no garantizan comportamiento sobre hardware real.
- Las referencias indican ruta y símbolo relevante. La documentación histórica se usa únicamente para detectar intención o alcance planeado; el código tiene prioridad.

## 1. Resumen ejecutivo

El sistema real es una aplicación educativa local cliente-servidor denominada **ESP32 Lab Tutor**. El frontend es una SPA React sin enrutador URL; conserva una sesión didáctica en `localStorage` y cambia de pantalla mediante un campo `view`. El backend FastAPI expone catálogos JSON, validación de configuraciones, generación determinística de vistas previas ESP-IDF mediante Jinja2, un tutor híbrido opcional sobre Ollama y un registro global de evidencias en JSON.

### Implementado y operativo

- Selección local entre modo estudiante y docente, navegación lateral y conservación del estado en el navegador: `frontend/src/state/sessionStore.ts` — `useSessionStore()`, `selectMode()`, `changeView()`.
- Pinout interactivo de una placa ESP32 de 30 pines, con filtros GPIO/ADC/PWM/restricciones: `frontend/src/components/pinout/Esp32Pinout.tsx` — `Esp32Pinout()`, `getPinState()`.
- Tres módulos didácticos, cada uno con niveles I, II y III, visualizaciones y una pregunta de evaluación por nivel: `frontend/src/content/modules.ts` — `learningModules`; `frontend/src/content/evaluations.ts` — `evaluationQuestions`.
- Cuatro prácticas parametrizables de nivel I: dos GPIO, una ADC y una PWM: `backend/app/data/practices.json`; carga mediante `backend/app/services/practice_service.py` — `list_practices()`.
- Validación de campos obligatorios, opciones, rangos y compatibilidad de pin: `backend/app/services/validation_engine.py` — `validate_practice()`.
- Generación de `main/main.c` y `main/CMakeLists.txt` desde plantillas Jinja2 y trazabilidad parámetro-código: `backend/app/services/template_engine.py` — `preview_code()`; `backend/app/services/code_trace_service.py` — `build_trace()`.
- Tutor con clasificación por palabras clave, reglas determinísticas, decisiones contextuales codificadas, conceptos asociados y reescritura opcional mediante Ollama: `backend/app/services/tutor/tutor_orchestrator.py` — `answer_tutor()`.
- Evidencias locales y reportes: `backend/app/services/evidence_service.py`; `frontend/src/components/evidence/EvidenceScreen.tsx`; `frontend/src/components/reports/StudentReportScreen.tsx`.
- Mesa docente temporal para cargar y presentar PDF, imágenes y videos desde el navegador: `frontend/src/components/presentations/PresentationScreen.tsx` — `PresentationScreen()`.

### Parcial, prototipo o con limitaciones importantes

- **ESP-IDF/FreeRTOS:** solo se produce una vista previa de dos archivos de componente. No se exporta un proyecto completo, no se compila con ESP-IDF, no se flashea una placa y no hay monitor serial. Las plantillas usan `app_main` y `vTaskDelay`, pero no crean tareas, prioridades, colas ni sincronización FreeRTOS.
- **Prácticas:** solo existen prácticas de nivel I. Los niveles II y III del contenido abren la misma práctica básica del módulo; no existen ejercicios, respuestas, intentos ni estado explícito de finalización.
- **Visualización/configuración:** los visuales dentro del configurador tienen estado propio y no reciben los parámetros de la práctica. Por ejemplo, la práctica PWM puede estar en 5000 Hz/50 %, mientras `PwmSignal()` inicia en 1000 Hz/60 %.
- **Tutor “híbrido”:** el LLM real está conectado, pero el “grafo” no recorre relaciones y el JSON de árboles de decisión no se carga. No se envía historial conversacional al backend ni al modelo.
- **Modo docente:** es una variante de navegación, no un rol autenticado. Comparte módulos, prácticas, pinout y tutor; las funciones exclusivas reales son inicio docente, comparación de señales y presentación de archivos. “Preguntas guía” sigue siendo placeholder.
- **Reporte del estudiante:** mezcla progreso/evaluaciones del navegador actual con todas las evidencias globales marcadas como `student`; no puede separar estudiantes.

### Código o configuración aparentemente sin utilizar

- `backend/app/data/parameter_rules.json`: nota declarativa; no existe importación o lectura.
- `backend/app/data/tutor_decision_trees.json`: contiene tres árboles descriptivos, pero `decision_tree_engine.py` replica condiciones en código y no abre este archivo.
- `frontend/src/services/practiceApi.ts` — `getHealth()` y `frontend/src/services/tutorApi.ts` — `getTutorHealth()`: definidos, pero no invocados por el frontend.
- `PracticeDefinition.tutor_hints`: cargado y tipado, pero no consumido por UI ni tutor.
- El valor `graph` del tipo `TutorSource` nunca es emitido por el orquestador.
- La rama de módulo de `PlaceholderScreen()` es inaccesible desde el `App()` actual, que resuelve siempre `view === "module"` con `LessonPage`.

### Planeado pero no implementado

La especificación raíz enumera prácticas GPIO/ADC/PWM de niveles II/III y una combinada ADC→PWM, 3–5 preguntas por nivel, resaltado de líneas, chips de parámetros, desbloqueo manual docente y exportación opcional. El código actual tiene cuatro prácticas de nivel I, una pregunta por nivel, `<pre>` sin resaltador, ningún desbloqueo manual y ninguna exportación. Referencias: `esp32_herramienta_educativa_.md` — “Required Practices”, “Required Code Preview Features”, “Evaluation Rules”; contraste con `backend/app/data/practices.json`, `frontend/src/content/evaluations.ts` y `frontend/src/components/practices/CodePreviewer.tsx`.

### Hallazgo crítico de generación ADC

`validation_engine.validate_practice()` permite pines ADC2 con una advertencia, pero `pin_catalog_service.get_adc_channel_macro()` solo reconoce alias `ADC1_CHn`. `template_engine._template_context()` sustituye cualquier canal no resuelto por `ADC1_CHANNEL_0`, y la plantilla usa exclusivamente funciones `adc1_*`. Se verificó que GPIO 4, 25, 26 y 27 producen código con `#define ADC_CHANNEL_SELECTED ADC1_CHANNEL_0`, aunque no corresponden a ese canal. Por tanto, la vista previa ADC es funcional solo para los pines ADC1 del catálogo; para ADC2 genera código técnicamente incoherente.

## 2. Stack tecnológico

| Área | Tecnología observada | Configuración y uso |
|---|---|---|
| Frontend | TypeScript, TSX, CSS | `frontend/tsconfig.json`, `frontend/src/` |
| UI | React 19 | `frontend/package.json`; arranque en `frontend/src/main.tsx` |
| Bundler/dev server | Vite 6 | `frontend/vite.config.ts`; puerto 5173 |
| Estilos | Tailwind CSS 3, PostCSS, Autoprefixer | `frontend/tailwind.config.js`, `frontend/postcss.config.js`, `frontend/src/styles/globals.css` |
| Iconos | `lucide-react` | Importado por componentes de interfaz |
| Backend | Python 3, FastAPI, Uvicorn | `backend/app/main.py`, `backend/requirements.txt` |
| Contratos | Pydantic v2 | `backend/app/models/*.py`; uso de `model_dump()` y `model_copy()` |
| Templates | Jinja2 | `backend/app/services/template_engine.py`, `backend/app/templates/` |
| Cliente HTTP backend | HTTPX asíncrono | `backend/app/services/tutor/ollama_client.py` |
| Configuración `.env` | `python-dotenv` | `backend/app/services/tutor/settings.py`; ejemplo en `backend/.env.example` |
| Almacenamiento | JSON y `localStorage` | `backend/app/data/*.json`; clave `esp32-lab-tutor-session` |
| IA local | Ollama; configurado `gemma4b:e4b`, alias a `gemma4:e4b` | `backend/app/services/tutor/ollama_client.py` — `model_aliases`; `backend/.env.example` |
| Código objetivo | C, ESP-IDF, APIs `driver/gpio.h`, `driver/adc.h`, `driver/ledc.h`; FreeRTOS | `backend/app/templates/*/main.c.j2` |
| Build de componente ESP-IDF | CMake `idf_component_register` | cuatro `CMakeLists.txt.j2` |

Las versiones instaladas observadas fueron Node 22.22.1, npm 10.9.4, Python 3.12.3, React 19.2.6, Vite 6.4.2, TypeScript 5.9.3, FastAPI 0.136.3, Uvicorn 0.49.0, Pydantic 2.13.4, Jinja2 3.1.6 y HTTPX 0.28.1. Las dependencias frontend quedan reproducibles mediante `package-lock.json`; `backend/requirements.txt` no fija versiones, por lo que el entorno Python no es reproducible exactamente.

No se observan SQLite, ORM, React Router, gestor global externo, WebSocket, Docker, CI, framework de tests, linter ni SDK de ESP-IDF incluido. Ollama es el único servicio externo al proceso de la aplicación, aunque es local a la máquina.

## 3. Estructura del repositorio

```text
.
├── backend/
│   ├── app/
│   │   ├── api/                 # Routers HTTP FastAPI
│   │   ├── data/                # Catálogos, reglas, grafo y log JSON
│   │   ├── models/              # Modelos Pydantic de contratos
│   │   ├── services/            # Catálogos, validación, generación y evidencia
│   │   │   └── tutor/           # Clasificador, reglas, árbol, grafo, prompt, Ollama
│   │   ├── templates/           # 4 juegos de plantillas ESP-IDF/Jinja2
│   │   └── main.py              # Aplicación FastAPI y CORS
│   ├── .env.example
│   ├── README.md
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/                 # Composición raíz y navegación declarativa
│   │   ├── components/          # Pantallas y componentes por dominio visual
│   │   ├── content/             # Módulos, evaluaciones y copia de pines
│   │   ├── services/            # Adaptadores fetch a la API
│   │   ├── state/               # Sesión React + localStorage
│   │   ├── styles/              # CSS global y layout
│   │   ├── types/               # Contratos TypeScript
│   │   └── main.tsx             # Entrada React
│   ├── index.html
│   ├── package.json / package-lock.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── tailwind.config.js / postcss.config.js
├── ESP32_svg/
│   └── gemini-svg.svg           # Imagen base del pinout
├── documentacion_*.md           # Registro histórico de iteraciones y ampliaciones
├── especificacion_*.md          # Especificaciones de iteraciones 3 y 4
└── esp32_herramienta_educativa_.md  # Especificación/roadmap amplio
```

Se ignoraron `.venv/`, `frontend/node_modules/`, `frontend/dist/`, caches y artefactos de compilación. Los directorios `.git`, `.agents` y `.codex` disponibles están vacíos. En consecuencia, este snapshot no contiene metadatos Git utilizables y no fue posible obtener rama, commits o estado histórico real.

## 4. Arquitectura actual

No hay un patrón formal completo como Clean Architecture. Sí existe una separación práctica de SPA, API, servicios y datos, con parte de la lógica didáctica en el frontend y parte del dominio técnico en el backend.

```text
index.html → main.tsx → App.tsx
                         │
                         ├─ useSessionStore → React state → localStorage
                         ├─ AppShell → navegación / tutor / pantalla activa
                         └─ Pantallas → servicios fetch
                                          │
                                          ▼
                                    FastAPI routers
                                          │
          ┌───────────────────────────────┼──────────────────────────┐
          ▼                               ▼                          ▼
 Practice/Pin/Validation          TemplateEngine             TutorOrchestrator
          │                         │        │                 │  │  │  │
          ▼                         ▼        ▼                 ▼  ▼  ▼  ▼
      JSON data                 Jinja2   CodeTrace          rules tree graph Ollama
                                                                    │
                                                                    ▼
                                                             EvidenceService
                                                                    │
                                                                    ▼
                                                            evidence_log.json
```

### Capas y responsabilidades reales

- **Composición/UI:** `frontend/src/app/App.tsx` — `App()` actúa como router manual y controlador de alto nivel. `AppShell()` ensambla barra, navegación, tutor y contenido.
- **Estado compartido:** `frontend/src/state/sessionStore.ts` — `useSessionStore()` es un hook usado una vez por `App`; no es un store global independiente ni Context. Distribuye estado y acciones mediante props.
- **Contenido local:** módulos y evaluaciones viven exclusivamente en TypeScript; el pinout se carga desde JSON frontend.
- **Adaptación HTTP:** `frontend/src/services/apiClient.ts` centraliza `fetch` y la URL base. Los adaptadores son funciones delgadas.
- **Controladores HTTP:** `backend/app/api/routes_*.py` validan cuerpos mediante Pydantic y delegan casi directamente.
- **Dominio/servicios:** validación, render, trazabilidad, evidencia y tutor están en módulos de funciones; solo Ollama usa una clase/instancia (`OllamaClient`).
- **Repositorios:** no existen abstracciones de repositorio. Los servicios abren archivos JSON directamente y algunos aplican `lru_cache`.
- **Persistencia:** estado individual del navegador en `localStorage`; evidencia compartida del backend en un solo JSON. Catálogos son archivos estáticos de solo lectura durante ejecución.

No se identificaron dependencias circulares evidentes. El acoplamiento principal se produce por IDs y nombres de campos repetidos entre JSON, modelos Python, tipos TypeScript, UI y trazabilidad.

## 5. Puntos de entrada

### Frontend

1. `frontend/index.html` declara `#root` y carga `/src/main.tsx`.
2. `frontend/src/main.tsx` crea la raíz React bajo `StrictMode` y renderiza `App`.
3. `frontend/src/app/App.tsx` — `App()` invoca `useSessionStore()`. Si `session.mode` es nulo muestra `ModeSelection`; si existe, selecciona una pantalla según `session.view`.
4. No hay rutas URL ni React Router. Refrescar conserva vista/modo porque `readSession()` hidrata desde `localStorage`.
5. `AppShell()` monta `TutorPanel` en todas las vistas salvo `presentations`; el stepper inferior solo aparece en modo estudiante.

### Backend

1. El objeto ASGI es `backend/app/main.py` — `app`.
2. Al importar, configura CORS para `http://localhost:5173` y `http://127.0.0.1:5173` y monta seis routers bajo `/api`.
3. Los servicios se inicializan por importación. `settings = TutorSettings()` y `ollama_client = OllamaClient(...)` son singletons de módulo.
4. Los catálogos/reglas/grafo se cargan perezosamente y quedan cacheados con `lru_cache`; el log de evidencias se lee en cada operación.

No hay procesos secundarios iniciados por la aplicación. Ollama y Uvicorn deben arrancarse por separado.

## 6. Modo estudiante

### Acceso y permisos

`ModeSelection()` llama `selectMode("student")`. No existe login, usuario, contraseña, sesión de servidor ni autorización. “Estudiante” es un valor de estado local y determina navegación/renderizado; no restringe endpoints.

### Pantallas y flujo normal

- Inicio: `StudentHome()` muestra progreso, módulos, nivel disponible y pin seleccionado.
- Ruta: `LearningPathScreen()` presenta 3 módulos × 3 niveles y respeta `unlockedLevels`.
- Lección: `LessonPage()` muestra concepto, visual, práctica asociada y `MiniEvaluation`.
- Pinout: `Esp32Pinout()` consulta la copia frontend del catálogo.
- Prácticas: `PracticeCatalogScreen()` obtiene el catálogo backend; `PracticeConfigurator()` obtiene detalle/pines, valida y genera.
- Evaluaciones: `EvaluationScreen()` y `MiniEvaluation()` actualizan resultado y desbloquean el nivel siguiente.
- Reporte: `StudentReportScreen()` combina `SessionState` local con evidencia backend.
- Evidencias: `EvidenceScreen()` muestra el log global y su resumen.
- Ajustes: `settings` termina en `PlaceholderScreen()`; no está implementado.
- Tutor: `TutorPanel()` está permanentemente montado salvo en presentaciones.

### Información almacenada

`SessionState` persiste modo, vista, módulo/nivel, filtro y pin seleccionado, progreso, niveles desbloqueados, evaluaciones y toda la sesión de práctica, incluido código generado. Clave: `esp32-lab-tutor-session`. El colapso de la barra usa `esp32-sidebar-collapsed`.

Las interacciones relevantes envían eventos al backend, pero `PracticeCatalogScreen`, `PracticeConfigurator` y `MiniEvaluation` fijan `mode: "student"` en vez de usar el modo real. No hay `student_id`; todos los navegadores que apunten al mismo backend comparten evidencia.

### Relación práctica–tutor–generador

`selectPractice()` actualiza `practiceSession`; `TutorPanel.buildTutorContext()` lee esos parámetros, validación, archivos y traza. `previewCode()` devuelve archivos/traza al store, por lo que el tutor puede explicar una relación de traza. Sin embargo, el pin global del pinout tiene precedencia sobre el pin de la práctica en `selected_pin`, de modo que el prompt puede recibir dos pines contradictorios.

## 7. Modo docente

### Funcionalidades reales

- `TeacherHome()` ofrece accesos a presentación y módulos.
- `LearningPathScreen()`/`LessonPage()` permiten todos los niveles sin bloqueo mediante comprobaciones `mode === "teacher"`.
- `SignalComparisonScreen()` reúne los tres visuales; esta ruta solo aparece en navegación docente.
- `PresentationScreen()` permite archivos locales PDF/imagen/video, selección, eliminación, navegación circular y fullscreen. Los archivos permanecen en memoria mediante URLs `blob:` y se liberan al desmontar.
- Pinout, módulos, catálogo de prácticas y tutor son componentes compartidos.

### Exclusividad y límites

`App()` solo renderiza `PresentationScreen` si el modo es docente; en estudiante muestra placeholder. La navegación docente no incluye evaluaciones, reporte ni evidencias, aunque las lecciones docentes sí muestran `MiniEvaluation`, y el backend no impide acceder a nada.

“Preguntas guía” (`view: "questions"`) es placeholder. No existen creación/edición de prácticas, gestión de alumnos, desbloqueo manual, panel docente de resultados, persistencia de presentaciones ni permisos administrativos.

Al usar una práctica o mini evaluación desde una lección docente, los eventos se registran incorrectamente como estudiante por los literales de UI. Las consultas al tutor sí usan `context.mode` y quedan como docente.

## 8. Sistema de prácticas

### Catálogo y modelo

`backend/app/data/practices.json` contiene cuatro `PracticeDefinition`: `gpio_led_output_basic`, `gpio_button_input_basic`, `adc_potentiometer_read_basic` y `pwm_led_brightness_basic`. Todos son nivel I. El modelo está en `backend/app/models/practice_models.py` y su espejo TypeScript en `frontend/src/types/practice.ts`.

Cada definición contiene metadatos, componentes requeridos, parámetros, `template_id`, resultado esperado, conceptos y pistas. Una práctica no contiene pasos ejecutables, preguntas, respuesta del alumno, score, intento o criterio de cierre.

### Carga y configuración

`PracticeCatalogScreen.loadCatalog()` llama `GET /api/practices`. Al seleccionar, calcula defaults, registra `practice_opened` y llama a `sessionStore.selectPractice()`. El configurador vuelve a cargar la definición y los pines en paralelo y vuelve a completar defaults. Los parámetros se renderizan de forma data-driven por `ParameterField()`.

### Validación y resultados

`validation_engine.validate_practice()`:

1. localiza la práctica;
2. mezcla defaults con valores recibidos;
3. convierte strings compuestos solo por dígitos a enteros;
4. valida obligatorios, opciones y mínimos/máximos;
5. valida el único campo convencional `pin` contra el catálogo;
6. genera errores bloqueantes y advertencias;
7. permite generar si no existen errores.

No valida `step`, combinaciones frecuencia/resolución PWM, circuitos, conexiones, voltaje, disponibilidad de hardware ni compilabilidad. Conserva parámetros desconocidos. Una práctica inexistente en validación devuelve resultado de dominio `error` con HTTP 200; el `GET` individual sí devuelve 404.

### Ejecución/finalización

El flujo termina en vista previa/copia de texto. No hay ejecución, simulación eléctrica, compilación, flasheo o lectura de resultado real. No existe acción `finishPractice`; el reporte infiere “Completada” si encuentra un evento con `generated_code`.

## 9. GPIO, ADC y PWM

### GPIO

**Archivos:** `practices.json`; `validation_engine.py`; plantillas `gpio_led_output_basic/*` y `gpio_button_input_basic/*`; `ParameterField.tsx`; visual `DigitalSignal.tsx`.

- Salida LED: parámetros `pin` (default 18), `initial_state` (`HIGH|LOW`) y `delay_ms` (100–5000). Valida capacidad digital y bloquea pines solo entrada. La plantilla define `LED_GPIO`/`DELAY_MS`, configura salida y alterna ambos niveles en un bucle.
- Entrada botón: `pin` e `input_mode` (`INPUT|INPUT_PULLUP`). Acepta cualquier pin con entrada o salida digital y configura siempre dirección de entrada; selecciona `GPIO_PULLUP_ONLY` o `GPIO_FLOATING`.
- Las advertencias de boot, ADC2 y UART0 se calculan de forma genérica. Esto significa que elegir para GPIO un pin que también sea ADC2 puede producir una advertencia WiFi aunque esa práctica no use ADC.
- Ejemplo: GPIO 18 + HIGH + 1000 ms → validación válida → `GPIO_NUM_18` y alternancia 1/0 cada segundo.

### ADC

**Archivos:** práctica `adc_potentiometer_read_basic`; `pin_catalog_service.get_adc_channel_macro()`; plantilla `adc_potentiometer_read_basic/main.c.j2`; visual `AnalogSignal.tsx`.

- Parámetros: pin ADC (default 34), resolución 9/10/11/12 bits y atenuación 0/2.5/6/11 dB expresada como macro.
- La UI filtra cualquier pin con capability `adc`; el backend hace lo mismo y emite warning para ADC2.
- La plantilla usa API legacy `adc1_config_width`, `adc1_config_channel_atten`, `adc1_get_raw` y lee cada 500 ms.
- Restricción crítica: únicamente ADC1 se mapea correctamente. ADC2 se genera como `ADC1_CHANNEL_0`; por ello la opción visible/permitida no coincide con el código.
- El visual supone siempre 12 bits (0–4095) y 3.3 V, independientemente de la resolución/atenuación seleccionadas.
- Ejemplo válido: GPIO 34/12 bits/11 dB → `ADC1_CHANNEL_6`. Ejemplo defectuoso: GPIO 4 → warning ADC2 pero código `ADC1_CHANNEL_0`.

### PWM

**Archivos:** práctica `pwm_led_brightness_basic`; plantilla homónima; `code_trace_service.py`; visual `PwmSignal.tsx`.

- Parámetros: pin (default 18), frecuencia 100–20000 Hz, resolución 8/10/12 bits y duty 0–100 %.
- La UI y backend excluyen pines solo entrada y requieren capability `pwm`.
- La plantilla usa LEDC low-speed, timer 0, canal 0 y reloj automático. Calcula duty como `((1 << bits) - 1) * percent / 100`.
- No valida la compatibilidad física entre frecuencia, resolución y reloj; tampoco comprueba retornos de `ledc_timer_config()`/`ledc_channel_config()`.
- El visual permite 100–5000 Hz y duty 5–95 %, rangos distintos a la práctica, y no comparte estado con ella.
- Ejemplo: GPIO 18, 5000 Hz, 8 bits, 50 % → `LEDC_TIMER_8_BIT` y duty entero 127.

## 10. Generador de código

### Flujo completo

```text
PracticeConfigurator.handleGenerate()
  → codegenApi.previewCode(practiceId, completedParameters)
  → POST /api/code/preview
  → routes_codegen.preview_code()
  → template_engine.preview_code()
       ├─ practice_service.get_practice()
       ├─ validation_engine.validate_practice()
       ├─ _template_context()
       ├─ Jinja2 Environment.get_template().render()
       └─ code_trace_service.build_trace()
  → CodePreviewResponse
  → sessionStore.setGeneratedCode()
  → CodePreviewer + ConfigToCodeTrace + localStorage
```

### Representación, validación y composición

La entrada es `{practice_id, parameters}` (`CodePreviewRequest`). El `template_id` nunca viene del cliente: se toma de la definición interna, lo que limita la selección arbitraria de plantilla. La validación devuelve parámetros normalizados. `_template_context()` añade `adc_channel_macro` si localiza un pin.

Jinja2 usa `FileSystemLoader`, autoescape deshabilitado, `trim_blocks` y `lstrip_blocks`. No usa `StrictUndefined`; un contexto faltante podría renderizar vacío si la validación no lo detecta. Cada archivo se renderiza desde una plantilla estática; no se arma el C mediante concatenación. La única poscomposición es `strip() + "\n"`. La traza sí se construye con ramas y f-strings por ID de práctica.

### Archivos y estructura producida

Siempre se devuelven:

- `main/main.c` — dinámico, renderizado desde `main.c.j2`;
- `main/CMakeLists.txt` — formalmente renderizado, pero su contenido es estático e idéntico en las cuatro prácticas.

Falta un `CMakeLists.txt` raíz con `project(...)`, además de cualquier `sdkconfig`, README o manifiesto. La respuesta es una representación JSON en memoria; no se escribe ni descarga una carpeta/ZIP.

### FreeRTOS y `app_main`

Todos los ejemplos declaran `void app_main(void)`. GPIO botón, ADC y PWM incluyen bucles con `vTaskDelay`; GPIO LED también. No se llama `xTaskCreate`, así que no hay tareas de aplicación adicionales ni prioridades configurables. La prioridad corresponde a la tarea principal administrada por ESP-IDF y no está representada en el proyecto.

### Includes e inicialización

- GPIO: `driver/gpio.h`; reset, dirección, pull o escritura.
- ADC: `driver/adc.h`; ancho y atenuación ADC1.
- PWM: `driver/ledc.h`; structs timer/canal.
- FreeRTOS: `freertos/FreeRTOS.h`, `freertos/task.h`.
- `stdio.h` se usa para lecturas/mensajes salvo la plantilla LED, donde queda innecesario.

### Manejo de errores y validación posterior

No hay `ESP_ERROR_CHECK`, inspección de códigos de retorno ni manejo de fallos de drivers. Excepciones de carga/render de plantilla se propagan como error HTTP. El frontend muestra un mensaje genérico. No hay análisis C, `idf.py build`, test de compilación o validación automática de archivos generados.

### Limitaciones verificadas

- Los cuatro defaults producen 2 archivos y trazas de 3, 2, 3 y 4 elementos respectivamente.
- Advertencias no bloquean generación, incluso cuando ADC2 produce salida incorrecta.
- La vista es texto plano; no hay resaltado sintáctico ni selección/realce de líneas.
- “Copiar” usa Clipboard API sin confirmar éxito o error.

## 11. Tutor inteligente

### Orquestación y decisión de respuesta

`tutor_orchestrator.answer_tutor()` controla el orden real:

```text
mensaje + TutorContext
  → intent_classifier.classify_intent()
  → rule_engine.find_rule()
  → decision_tree_engine.evaluate_tree()
  → fallback_response()
  → selecciona regla > árbol > fallback
  → knowledge_graph_service.related_concepts_for()
  → Ollama opcional para reescribir
  → EvidenceService.log_evidence()
```

El grafo aporta etiquetas, pero nunca decide el texto base. El LLM tampoco decide qué plantilla o validación usar; recibe una respuesta base. Si una regla prohíbe reescritura o la intención es fuera de alcance, no se llama al modelo.

### Reglas determinísticas

`rule_engine.py` carga 14 reglas desde `tutor_rules.json`, con triggers por código o frase. Corrige pines, PWM analógico, lectura ADC, pull-up, generación libre y temas fuera de alcance.

Limitación: dos reglas diferentes reaccionan al mismo `VALUE_OUT_OF_RANGE`; gana siempre `DUTY_OUT_OF_RANGE` por orden, incluso para frecuencia o `delay_ms`. Igualmente, `VALUE_NOT_ALLOWED` siempre se explica como resolución aunque el campo inválido sea estado inicial, modo de entrada o atenuación. No se usa `field` para desambiguar.

### Clasificador de intención

`intent_classifier.classify_intent()` usa substrings y prioridad fija. Detecta código antes que errores; por eso una pregunta que menciona “código” durante una validación fallida puede clasificarse como `code_explanation`. No es un modelo NLP entrenado.

### Árboles de decisión

`decision_tree_engine.evaluate_tree()` contiene condicionales hardcoded para brillo PWM, rango ADC, HIGH/LOW, pistas y repaso. Puede calcular `2**resolution - 1`. El archivo `tutor_decision_trees.json` no participa: es documentación/dato huérfano, no motor declarativo.

### Grafo/base de conocimiento

`knowledge_graph_service._graph()` carga nodos, pero `related_concepts_for()` no recorre `edges`; concatena listas hardcoded según módulo/códigos y deduplica hasta cinco etiquetas. Es un enriquecedor nominal, no recuperación relacional. No existe búsqueda semántica, embeddings, vector store o RAG.

### Contexto de práctica

`TutorPanel.buildTutorContext()` envía modo, módulo, nivel, práctica, pin, parámetros, validación/issues, archivos, traza, evaluación y última vista. `prompt_builder.summarize_context()` utiliza casi todo excepto `generated_files`, `evaluation_result` y `last_user_action`; resume solo referencias de traza, no el C completo.

Hay una inconsistencia: `selected_pin` prioriza el pin global seleccionado en el pinout sobre `selected_parameters.pin`. El generador usa este último. Si difieren, el modelo recibe un pin principal que no corresponde al código.

### LLM local

`OllamaClient` consulta `/api/tags`, resuelve el alias `gemma4b:e4b → gemma4:e4b` y llama `/api/chat` sin streaming. Envía dos mensajes: system y user. Parámetros: temperatura, ventana de contexto, timeout y keep-alive desde entorno.

El system prompt exige español, nivel BTH, alcance GPIO/ADC/PWM, no generar código libre ni inventar pines. El user prompt incluye pregunta exacta, contexto resumido, intención, conceptos, respuesta base y máximo de palabras. `limit_words()` recorta por espacios después de recibir el texto; no valida factualidad ni cumplimiento más allá de eso.

En la inspección, Ollama estaba activo, ofrecía `gemma4:e2b` y `gemma4:e4b`, y `/api/tutor/health` confirmó `model_available: true`, `llm_enabled: true` y el alias resuelto. No se invocó `/api/tutor/ask` para no añadir una evidencia al repositorio.

Si Ollama falla, se conserva el texto base, pero `_maybe_rewrite()` marca el `source` como `fallback`, perdiendo si la base provenía de regla o árbol.

### Historial y UI

`TutorPanel` mantiene como máximo seis mensajes visibles en estado React local. No persiste el chat y no lo incluye en `TutorContext`; cada llamada es independiente. Los campos `source`/`usedLlm` se guardan en el mensaje frontend, pero la UI solo renderiza `content`, por lo que el usuario no ve qué mecanismo respondió.

`explain_code()` busca si cualquier token de la pregunta aparece como substring en una traza. Palabras breves comunes pueden seleccionar la primera traza incorrectamente; el botón genérico “Explica el código generado…” suele terminar explicando una única coincidencia, no el programa completo.

## 12. Base/grafo de conocimiento

**Formato:** JSON local en `backend/app/data/tutor_knowledge_graph.json`.  
**Contenido:** 14 nodos y 12 aristas.

Tipos de nodo: periféricos (`gpio`, `adc`, `pwm`), conceptos (señal digital/analógica, duty, frecuencia, resoluciones, pull-up), restricciones (solo entrada, boot, ADC2/WiFi) y soporte (`code_trace`). Las aristas usan relaciones como `belongs_to`, `warning`, `restricts_output` y `explains_generated_code`.

`knowledge_graph_service._graph()` carga/cachea el documento. La consulta efectiva solo crea un mapa `id → label` para el módulo activo; las 12 aristas nunca se leen. Los conceptos adicionales están duplicados literalmente en Python. La integración con tutor se limita al campo `related_concepts` y al prompt del LLM.

Estado: **prototipo parcialmente implementado**. El formato y contenido existen, pero no hay motor de grafo ni navegación de relaciones.

## 13. Modelo de datos

| Entidad | Definición/campos | Creación/modificación | Consumo/persistencia |
|---|---|---|---|
| `SessionState` | modo, vista, módulo/nivel, pin, progreso, desbloqueos, evaluaciones, práctica | `useSessionStore()` y sus acciones | `App`/pantallas/tutor; `localStorage` |
| `PracticeSessionState` | ID, parámetros, validación, archivos, traza, timestamp | `selectPractice`, `updatePracticeParameter`, `setGeneratedCode` | configurador y tutor; dentro de sesión local |
| `Esp32Pin` | id/label/GPIO/coordenadas/tipo/capabilities/aliases/restricciones/flags | JSON estático | pinout, selector y validación; dos copias JSON |
| `LearningModule`/`LessonLevel` | 3 módulos × 3 niveles; contenido, visual, práctica, evaluación, preguntas tutor | constantes TypeScript | Home, ruta, lección, tutor; no backend |
| `EvaluationQuestion` | ID, módulo/nivel, prompt, opciones, respuesta correcta, feedback | constante TypeScript | `MiniEvaluation`; resultado binario en sesión y evidencia |
| `PracticeDefinition` | metadatos, parámetros, template, resultado, conceptos, pistas | JSON → Pydantic | catálogo, validación, render, UI; archivo estático cacheado |
| `PracticeParameter` | tipo, required/default/rango/step/opciones/help | parte de definición | `ParameterField`, validación, contexto Jinja |
| `ValidationIssue/Result` | código/campo/mensaje/severidad/explicación/acción/conceptos; status, listas, normalizados, can_generate | `validation_engine` | UI, tutor, evidencia; sesión local |
| `GeneratedFile` | path, lenguaje, contenido | `template_engine._render_file()` | preview, tutor context, sesión local |
| `CodeTraceItem` | parámetro, etiqueta, valor, referencia, explicación | `code_trace_service.build_trace()` | UI y explicación del tutor; sesión local |
| `TutorContext` | estado educativo y de práctica | `TutorPanel.buildTutorContext()` | clasificador, reglas, árbol, grafo, prompt; no persistido como conversación |
| `TutorResponse` | answer, intent, source, conceptos, acciones, flag LLM, límites | orquestador | panel; solo metadatos de uso pasan a evidencia |
| `EvidenceRecord` | UUID/timestamp/evento/modo/contexto básico/resultados/tags | frontend y orquestador; backend completa ID/fecha | JSON global `evidence_log.json`, reportes |
| `EvidenceSummary` | agregados | `summarize_evidence()` | `EvidenceScreen` |
| `PresentationFile` | `File`, blob URL, kind | estado interno `PresentationScreen` | visor local; no persistencia |

Los contratos frontend/backend se duplican manualmente; no se genera TypeScript desde OpenAPI ni existe validación runtime en el cliente.

## 14. Persistencia

### Navegador

- `esp32-lab-tutor-session`: JSON de `SessionState`, escrito en cada cambio por `useEffect`.
- `esp32-sidebar-collapsed`: booleano serializado.
- El lector mezcla superficialmente defaults con datos almacenados; solo captura JSON inválido. No valida versión/esquema, por lo que datos antiguos o manipulados pueden producir estados incoherentes.
- Código generado completo se guarda en `localStorage`. Presentaciones y chat no se guardan.

### Backend

- Catálogos: `practices.json`, `pins_esp32.json`, `tutor_rules.json`, `tutor_knowledge_graph.json`; lectura y cache.
- Evidencia: `evidence_log.json`; `log_evidence()` lee todo, añade y reescribe todo el archivo con indentación.
- No hay SQLite ni base de datos.

El log existente contenía 101 registros, todos `mode=student`, 10 aperturas, 20 eventos de validación, 18 generaciones, 25 interacciones de tutor y 28 evaluaciones, con fechas entre junio y agosto de 2026. El resumen API informa 45 “validaciones” porque `summarize_evidence()` cuenta cualquier registro que lleve `validation_status`, incluidos eventos de generación y tutor; no representa únicamente acciones de validar. El código no permite distinguir si son datos de prueba o uso real.

Riesgos: escritura no atómica, ausencia de lock, posible pérdida/corrupción bajo solicitudes concurrentes, coste O(n) por inserción, crecimiento ilimitado y exposición global por `GET /api/evidence`. Tampoco hay endpoint de borrado/rotación. La afirmación “reporte del estudiante” no se sostiene como aislamiento individual porque falta identidad.

## 15. Flujos completos del sistema

### A. Iniciar aplicación

`index.html` → `main.tsx` → `App()` → `readSession()`. Si no hay modo, selección; si existe, restaura directamente la vista. El backend debe estar iniciado aparte. No hay handshake inicial: `getHealth()` está sin uso.

### B. Ingresar como estudiante

`ModeSelection.onSelectMode` → `selectMode("student")` → `view=home`, `activeModule=gpio` → `StudentHome` dentro de `AppShell`. No se valida identidad ni permiso.

### C. Seleccionar/iniciar práctica

Sidebar → `changeView("practices")` → `PracticeCatalogScreen.loadCatalog()` → `GET /practices` → selección → defaults + evidencia → `selectPractice()` → `PracticeConfigurator` → `GET /practices/{id}` + `GET /pins`.

Desde una lección: `LessonPage` usa `associatedPracticeByModule`; cualquier nivel del módulo abre el mismo ID/default básico.

### D. Configurar GPIO

`ParameterField()` filtra pines digital I/O y actualiza `practiceSession`. Validar llama `/practices/validate`; el backend comprueba salida para LED o acepta entrada para botón. Resultado vuelve al panel/store.

### E. Configurar ADC

Selector muestra capabilities ADC → resolución/atenuación → validación. ADC1 se mapea por alias; ADC2 solo advierte y luego se renderiza erróneamente como ADC1 canal 0.

### F. Configurar PWM

Selector excluye `inputOnly` → sliders frecuencia/duty y select resolución → validación independiente de rangos → template LEDC. Visual adyacente no refleja valores elegidos.

### G. Generar código

`handleGenerate()` puede ejecutarse incluso sin validación previa; el backend siempre revalida. Si `can_generate`, renderiza dos archivos, construye traza, los guarda localmente y registra evidencia. Si hay warning, genera igualmente.

### H. Consultar al tutor

`TutorPanel` construye contexto → endpoint ask/hint/explain → orquestador selecciona regla/árbol/fallback → opcional Ollama → registra evidencia → respuesta se agrega al chat local. No se envía historial.

### I. Finalizar práctica

No existe. Volver al catálogo llama `clearPracticeSession()` y borra práctica/resultado/código local actual. El reporte considera completada cualquier práctica que tenga al menos un evento de generación en el log global.

### J. Utilizar modo docente

Selección docente → `TeacherHome` → módulos sin bloqueo, pinout, señales, prácticas compartidas o presentación. Archivos de presentación se mantienen hasta recarga/desmontaje. Preguntas guía es placeholder. No hay gestión de clase/estudiantes.

## 16. Funcionalidades existentes

| Funcionalidad | Estado | Archivos principales | Dependencias/observaciones |
|---|---|---|---|
| Arranque SPA y navegación | Funcional con limitaciones | `main.tsx`, `App.tsx`, `navigation.ts` | Sin URL router ni deep links |
| Sesión local | Funcional con limitaciones | `sessionStore.ts` | Sin versión/esquema/usuario |
| Modo estudiante | Funcional con limitaciones | `ModeSelection`, `StudentHome`, navegación | Modo de UI, no rol seguro |
| Modo docente | Parcialmente implementada | `TeacherHome`, `PresentationScreen`, `SignalComparisonScreen` | Sin gestión docente real; preguntas placeholder |
| Pinout | Funcional con limitaciones | `Esp32Pinout`, dos JSON de pines | Copias manuales hoy idénticas |
| Contenido GPIO/ADC/PWM | Funcional | `modules.ts`, `LessonPage` | 3 niveles por módulo, estático en cliente |
| Visuales | Prototipo | `DigitalSignal`, `AnalogSignal`, `PwmSignal` | Interactivos pero desconectados de práctica |
| Mini evaluaciones | Funcional con limitaciones | `evaluations.ts`, `MiniEvaluation` | 1 pregunta/nivel, clave en cliente, progreso binario |
| Catálogo de prácticas | Funcional con limitaciones | `practices.json`, `PracticeCatalogScreen` | Solo 4 prácticas nivel I |
| Validación | Funcional con limitaciones | `validation_engine.py` | No valida combinaciones/hardware; warnings excesivos |
| Generación GPIO | Funcional con limitaciones | templates GPIO | Vista previa, no compilada |
| Generación ADC1 | Funcional con limitaciones | template ADC, pin service | API legacy; sin build ESP-IDF |
| Generación ADC2 | Rota | mismos | Genera `ADC1_CHANNEL_0` incorrecto |
| Generación PWM | Funcional con limitaciones | template PWM | No comprueba frecuencia/resolución ni retornos |
| Trazabilidad | Funcional con limitaciones | `code_trace_service.py` | Hardcoded por practice ID |
| Exportación/compilación/flasheo | Planeada no implementada | Ninguno | Solo copiar texto |
| Tutor por reglas | Funcional con limitaciones | `rule_engine.py`, `tutor_rules.json` | Ambigüedad por códigos genéricos |
| Árboles de decisión | Prototipo | `decision_tree_engine.py` | Hardcoded; JSON no utilizado |
| Grafo | Prototipo | `knowledge_graph_service.py`, JSON | Aristas no consultadas |
| Tutor LLM local | Funcional con limitaciones | `ollama_client.py`, `prompt_builder.py` | Sin streaming/historial; depende de Ollama/modelo |
| Explicación de código | Parcialmente implementada | `tutor_orchestrator.explain_code()` | Matching de tokens frágil, una traza |
| Evidencias | Funcional con limitaciones | `evidence_service.py`, `EvidenceScreen` | Global, no concurrente/atómico |
| Reporte estudiante | Parcialmente implementada | `StudentReportScreen` | Mezcla datos locales y globales |
| Presentaciones | Funcional con limitaciones | `PresentationScreen` | Solo memoria; visor del navegador |
| Ajustes | Prototipo/placeholder | `PlaceholderScreen` | Sin configuración UI |
| Preguntas guía docente | Prototipo/placeholder | `navigation.ts`, `PlaceholderScreen` | Sin pantalla funcional |

## 17. Código legacy o sospechoso

- `PlaceholderScreen()` conserva una pantalla de módulo de la primera iteración, pero `App()` intercepta `module` antes de llegar a ella. **Sospecha:** rama legacy.
- `parameter_rules.json` declara que la validación vive en Python y no se importa. **Estado:** aparentemente sin uso.
- `tutor_decision_trees.json` describe exactamente los tres casos duplicados en `decision_tree_engine.py`, sin loader. **Estado:** dato huérfano o diseño declarativo abandonado.
- `getHealth()` y `getTutorHealth()` quedaron tras retirar indicadores de interfaz, según `documentacion_correccion_tutor_llm.md`; no hay referencias. **Estado:** API cliente no usada.
- `TutorSource="graph"` está en contratos, pero ningún camino lo devuelve. **Estado:** variante muerta.
- `tutor_hints` en prácticas nunca se lee fuera de modelos/tipos. **Estado:** contenido no conectado.
- `backend/app/templates/adc_potentiometer_read_basic/main.c.j2` declara explícitamente API ADC “legacy”. **Estado:** decisión antigua consciente; compatibilidad depende de la versión ESP-IDF no declarada.
- `settings` y `questions` están en navegación/tipos, pero desembocan en placeholder. **Estado:** scaffolding planeado.
- El stepper incluye `signals` para estudiante, pero su navegación no ofrece esa vista, y no considera `practice-configurator` como paso práctica. **Estado:** modelo de flujo desalineado.

No se encontraron `TODO` o `FIXME` en fuentes. Los documentos de iteraciones anteriores no son fuente ejecutable y contienen afirmaciones ya superadas o incompletas; deben leerse como historial.

## 18. Duplicación y deuda técnica

- Catálogo de pines duplicado byte a byte entre frontend/backend; sincronización manual requerida.
- Defaults de práctica se calculan en catálogo y configurador, y además se duplican valores en `LessonPage.associatedPracticeDefaults`.
- IDs/nombres de prácticas se repiten en `practices.json`, `LessonPage`, `TutorPanel`, `StudentReportScreen`, `code_trace_service` y validación `_practice_requires_output()`.
- Contratos Pydantic/TypeScript duplicados manualmente.
- Conceptos del grafo se repiten hardcoded en `knowledge_graph_service.py`; árboles se duplican entre JSON y Python; reglas de validación y respuestas de tutor se conectan solo por strings.
- `App()` concentra navegación, guards de modo y wiring de todas las acciones.
- `TutorPanel` mezcla construcción de dominio/contexto, chat, dispatch de endpoints y UI.
- `StudentReportScreen` (348 líneas), `PresentationScreen` (305), `LessonPage` (284), `PracticeConfigurator` (269) y `TutorPanel` (265) concentran varias responsabilidades.
- `evidence_service` mezcla almacenamiento, IDs/tiempo y agregación.
- Lógica de dominio aparece en UI: estado “completada”, tasa de éxito, recomendaciones, compatibilidad preliminar de pines y asociación nivel-práctica.
- No se observó ciclo de imports, pero existe alto acoplamiento semántico por strings sin registro central.

## 19. Tests

No hay archivos de test, configuración de Jest/Vitest/Pytest, mocks, fixtures ni scripts `test`. Tampoco hay pruebas automatizadas de endpoints, tutor, persistencia, UI o código generado.

### Cobertura efectiva

- **Sin cobertura automatizada:** store, navegación, modos, contenido, evaluaciones, pinout, prácticas, validación, templates, trazabilidad, tutor, Ollama, evidencia, reportes y presentaciones.
- **Sin validación de C generado:** no existe compilación ESP-IDF, análisis estático C ni snapshot test.
- La documentación registra pruebas manuales históricas, pero no son repetibles automáticamente y no sustituyen una suite.

### Comprobaciones ejecutadas para esta auditoría

- Parseo AST de todos los `.py`: correcto.
- TypeScript `--noEmit`: correcto.
- Render de las cuatro prácticas con defaults: correcto en términos de servicio/estructura.
- Casos negativos de validación inspeccionados directamente y caso ADC2 verificado.
- Build Vite desde `frontend/` hacia `/tmp`: correcto, 1620 módulos transformados.
- Smoke HTTP con Uvicorn temporal: `GET /api/health`, `GET /api/practices`, `GET /api/tutor/health` y `POST /api/code/preview` respondieron 200. El proceso fue detenido después.

## 20. Compilación y ejecución

### Instalación declarada

```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
.venv/bin/uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000

cd frontend
npm install
npm run dev
```

Frontend: `npm run build` ejecuta `tsc -b && vite build`; `npm run preview` sirve `dist`. Backend no tiene paquete instalable, Makefile ni script; depende de `--app-dir backend` o `PYTHONPATH` equivalente.

### Resultado observado

- Dependencias ya estaban instaladas; no se reinstalaron para respetar la restricción de no modificar el proyecto.
- Typecheck y build frontend fueron satisfactorios. El build de auditoría se escribió en `/tmp`, no en `frontend/dist`.
- Backend arrancó correctamente en `127.0.0.1:8000` y sus endpoints de lectura/generación respondieron.
- Ollama local estaba disponible y el endpoint de salud resolvió el modelo configurado.
- No existe script lint, por lo que lint es **imposible de ejecutar como tarea del proyecto**.
- `idf.py` no estaba disponible en el entorno y la salida no constituye un proyecto raíz completo; no se pudo compilar C/ESP-IDF.

## 21. Configuración y variables de entorno

| Variable/configuración | Default | Controla |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8000/api` | Base de fetch frontend (`apiClient.ts`) |
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Servidor Ollama |
| `OLLAMA_MODEL` | `gemma4b:e4b` | Modelo solicitado; alias interno a `gemma4:e4b` |
| `OLLAMA_TIMEOUT_SECONDS` | `120` | Timeout HTTP del cliente |
| `OLLAMA_TEMPERATURE` | `0.2` | Temperatura de generación |
| `OLLAMA_NUM_CTX` | `4096` | Ventana de contexto |
| `OLLAMA_KEEP_ALIVE` | `15m` | Permanencia del modelo cargado |
| `TUTOR_USE_LLM` | `true` | Activa reescritura LLM |
| `TUTOR_MAX_RESPONSE_WORDS` | `180` | Límite posterior y prompt |
| CORS | dos orígenes 5173 | `backend/app/main.py` |
| Puerto Vite | 5173 | `frontend/vite.config.ts` |

No se encontraron secretos ni credenciales en ejemplos. No hay configuración por ambiente para ruta de datos, archivo de evidencia, CORS, placa ESP32 o versión ESP-IDF. `load_dotenv()` se ejecuta sin ruta explícita y `python-dotenv` usa `find_dotenv()` para buscar hacia arriba desde el archivo llamador; con la estructura actual puede localizar `backend/.env` desde `settings.py`.

## 22. Dependencias entre funcionalidades

```text
Aplicación
├── SessionState/localStorage
│   ├── modos y navegación
│   ├── progreso/evaluaciones
│   ├── pin seleccionado
│   └── PracticeSession
├── Contenido didáctico frontend
│   ├── modules.ts → lecciones → visuales
│   └── evaluations.ts → MiniEvaluation → progreso + evidencia
├── Pinout
│   ├── pins_esp32.json (frontend) → UI/tutor selectedPin
│   └── pins_esp32.json (backend) → selector/validación/codegen ADC
├── Prácticas
│   ├── practices.json → PracticeService
│   ├── PinCatalogService
│   ├── ValidationEngine
│   ├── TemplateEngine → Jinja2 templates
│   ├── CodeTraceService
│   └── EvidenceService
├── Tutor
│   ├── SessionState/PracticeSession → TutorContext
│   ├── IntentClassifier
│   ├── RuleEngine → tutor_rules.json
│   ├── DecisionTreeEngine (hardcoded)
│   ├── KnowledgeGraphService → nodos JSON
│   ├── PromptBuilder
│   ├── OllamaClient → Ollama/Gemma
│   └── EvidenceService
└── Reportes
    ├── EvidenceService → evidence_log.json global
    └── SessionState local (progreso/evaluaciones)
```

## 23. Puntos de alto acoplamiento

- **`SessionState`/`useSessionStore`:** afecta composición, navegación, lecciones, prácticas, tutor, reportes y top bar.
- **IDs de práctica:** cambiar un ID exige revisar catálogo, asociaciones de lección, validación, trazabilidad, tutor y reporte.
- **Esquema de pines/capabilities/aliases:** afecta pinout, selector, validación y mapeo ADC; las dos copias amplían el radio de impacto.
- **`PracticeDefinition.parameters`:** alimenta UI, normalización, Jinja2 y traza; nombres como `pin`, `resolution_bits` y `duty_percent` están asumidos fuera del modelo.
- **Códigos `ValidationIssue`:** conectan validación, reglas, tutor, tags y UI.
- **`EvidenceRecord`:** conecta múltiples pantallas, tutor, almacenamiento y agregados; no hay migración de esquema.
- **`App()` y `AppShell()`:** controlan accesibilidad aparente de todas las vistas y presencia del tutor.
- **`TutorContext`:** frontera entre navegador y tutor; inconsistencias se propagan a reglas, prompt y evidencia.
- **Plantillas + `code_trace_service`:** deben mantenerse manualmente alineados; la traza no se deriva del AST/render.

## 24. Hallazgos importantes

1. ADC2 se ofrece y valida, pero produce canal ADC1 incorrecto.
2. La salida “ESP-IDF” no es un proyecto completo y nunca se comprueba contra una versión de ESP-IDF.
3. La aplicación no interactúa con un ESP32 físico.
4. Modo docente/estudiante no implica autenticación o permisos backend.
5. Uso docente de prácticas/evaluaciones queda etiquetado como estudiante.
6. “Mi reporte” agrega todos los eventos student del backend, no un alumno individual.
7. El log ya contiene 101 eventos y no distingue prueba/producción.
8. Los visuales del configurador no representan los parámetros configurados.
9. Los niveles II/III existen como contenido/evaluación, pero reutilizan prácticas de nivel I.
10. Una única respuesta correcta desbloquea el nivel siguiente; responder mal después puede bajar progreso a `review`, pero no vuelve a bloquear niveles ya abiertos.
11. Las respuestas correctas de evaluaciones están empaquetadas en el cliente y son inspeccionables.
12. El grafo tiene aristas declaradas que jamás participan en consulta.
13. El JSON de árboles no participa en ejecución.
14. Reglas genéricas de rango/opción pueden explicar el campo equivocado.
15. No hay historial real para el LLM aunque la UI parezca chat.
16. El pin global puede contradecir el pin de la práctica en el contexto del tutor.
17. El health del backend/tutor existe, pero el frontend no lo consulta ni muestra modo degradado.
18. Las presentaciones no se suben a servidor: esto favorece privacidad local, pero se pierden al recargar.
19. Toda la evidencia se puede leer y escribir sin autenticación; CORS no sustituye control de acceso.
20. La persistencia JSON reescribe el archivo completo sin exclusión mutua.
21. El resumen de evidencias sobrerrepresenta “validaciones”: agrega todo evento que conserva un estado de validación, no solo eventos `validation_*`.

## 25. Preguntas abiertas

1. ¿Cuál es la placa ESP32 exacta y la versión objetivo de ESP-IDF contra la que debe compilar el código?
2. ¿ADC2 debe bloquearse, eliminarse de la práctica o implementarse con su API/canal correcto?
3. ¿“Modo” seguirá siendo una preferencia local o debe convertirse en roles autenticados?
4. ¿Cómo se identificarán estudiantes, cursos y docentes para separar evidencia y reportes?
5. ¿Los 101 registros actuales son datos de prueba, demostración o uso que deban preservarse?
6. ¿Qué evento define realmente que una práctica fue completada?
7. ¿Se implementarán prácticas propias de niveles II/III y la práctica combinada ADC→PWM?
8. ¿Las mini evaluaciones deben cumplir 3–5 preguntas y umbral de 70 %, o la pregunta binaria actual es la decisión final?
9. ¿Los visuales deben vincularse a parámetros de práctica o permanecer como demostraciones independientes?
10. ¿El archivo de árboles debe convertirse en fuente de verdad o eliminarse en una fase futura?
11. ¿Las aristas del grafo deben consultarse realmente o basta la lista hardcoded de conceptos?
12. ¿Debe el tutor conservar/enviar historial y mostrar cuándo opera con reglas o LLM?
13. ¿Debe el reporte docente existir y dónde se accede a la evidencia global?
14. ¿Se requiere exportar un proyecto completo, compilar, flashear y/o abrir monitor serial?
15. ¿Las presentaciones deben persistir o su temporalidad es intencional?
16. ¿`backend/.env` debe cargarse con ruta explícita independientemente del directorio de arranque?

## 26. Índice de archivos clave

- `frontend/src/main.tsx` — bootstrap React.
- `frontend/src/app/App.tsx` — router manual y composición de pantallas.
- `frontend/src/app/navigation.ts` — menús por modo.
- `frontend/src/state/sessionStore.ts` — estado, progreso y persistencia local.
- `frontend/src/types/session.ts` — contrato de sesión y pines.
- `frontend/src/content/modules.ts` — nueve lecciones de GPIO/ADC/PWM.
- `frontend/src/content/evaluations.ts` — nueve preguntas con respuesta/feedback.
- `frontend/src/components/layout/AppShell.tsx` — layout compartido y montaje del tutor.
- `frontend/src/components/layout/TutorPanel.tsx` — contexto, chat y acciones de tutor.
- `frontend/src/components/lessons/LessonPage.tsx` — flujo contenido→visual→práctica→evaluación.
- `frontend/src/components/practices/PracticeCatalogScreen.tsx` — catálogo y apertura.
- `frontend/src/components/practices/PracticeConfigurator.tsx` — carga, edición, validación y generación.
- `frontend/src/components/practices/ParameterField.tsx` — campos data-driven y filtro de pines.
- `frontend/src/components/practices/CodePreviewer.tsx` — vista/copia de archivos.
- `frontend/src/components/practices/ConfigToCodeTrace.tsx` — trazabilidad didáctica.
- `frontend/src/components/pinout/Esp32Pinout.tsx` — pinout interactivo.
- `frontend/src/components/evaluations/MiniEvaluation.tsx` — evaluación binaria y evidencia.
- `frontend/src/components/reports/StudentReportScreen.tsx` — agregación de reporte.
- `frontend/src/components/presentations/PresentationScreen.tsx` — visor docente temporal.
- `frontend/src/services/apiClient.ts` — cliente HTTP y base URL.
- `backend/app/main.py` — aplicación FastAPI, CORS y routers.
- `backend/app/api/routes_practices.py` — catálogo y validación HTTP.
- `backend/app/api/routes_codegen.py` — preview HTTP.
- `backend/app/api/routes_tutor.py` — endpoints del tutor/health.
- `backend/app/api/routes_evidence.py` — lectura/escritura/resumen de evidencia.
- `backend/app/models/practice_models.py` — esquema de prácticas.
- `backend/app/models/validation_models.py` — esquema de validación.
- `backend/app/models/codegen_models.py` — archivos y trazas generadas.
- `backend/app/models/tutor_models.py` — contexto y respuesta del tutor.
- `backend/app/models/evidence_models.py` — registro y resumen.
- `backend/app/services/practice_service.py` — carga/cache de prácticas.
- `backend/app/services/pin_catalog_service.py` — pines y resolución ADC1.
- `backend/app/services/validation_engine.py` — reglas técnicas/pedagógicas.
- `backend/app/services/template_engine.py` — render Jinja2 y composición de respuesta.
- `backend/app/services/code_trace_service.py` — mapeo manual parámetro-código.
- `backend/app/services/evidence_service.py` — persistencia JSON y agregados.
- `backend/app/services/tutor/tutor_orchestrator.py` — decisión central del tutor.
- `backend/app/services/tutor/intent_classifier.py` — intención por keywords.
- `backend/app/services/tutor/rule_engine.py` — selección de reglas JSON.
- `backend/app/services/tutor/decision_tree_engine.py` — decisiones contextuales hardcoded.
- `backend/app/services/tutor/knowledge_graph_service.py` — etiquetas de conceptos.
- `backend/app/services/tutor/prompt_builder.py` — system/user prompt.
- `backend/app/services/tutor/ollama_client.py` — disponibilidad, alias y chat Ollama.
- `backend/app/services/tutor/settings.py` — variables de entorno.
- `backend/app/data/practices.json` — cuatro prácticas ejecutables por el sistema.
- `backend/app/data/pins_esp32.json` — catálogo backend de 30 pines.
- `frontend/src/content/pins_esp32.json` — copia frontend del mismo catálogo.
- `backend/app/data/tutor_rules.json` — 14 reglas determinísticas.
- `backend/app/data/tutor_knowledge_graph.json` — nodos/aristas del prototipo de grafo.
- `backend/app/data/tutor_decision_trees.json` — árboles declarativos actualmente sin uso.
- `backend/app/data/evidence_log.json` — registro global persistido.
- `backend/app/templates/*/main.c.j2` — cuatro plantillas C ESP-IDF.
- `backend/app/templates/*/CMakeLists.txt.j2` — definición de componente repetida.
- `frontend/package.json` — scripts y dependencias frontend.
- `backend/requirements.txt` — dependencias Python sin versionar.
- `backend/.env.example` / `frontend/.env.example` — configuración de ejecución.

---

**Conclusión:** el repositorio contiene un prototipo educativo avanzado y navegable, con un ciclo real de catálogo→configuración→validación→vista previa→trazabilidad→tutor/evidencia. Su frontera actual termina antes de ejecución física o compilación ESP-IDF. Los mayores desajustes entre lo que la interfaz sugiere y lo que el sistema garantiza son ADC2, aislamiento de estudiantes/reportes, conexión visual-parámetros, completitud de niveles/prácticas y profundidad real de árbol/grafo/historial del tutor.
