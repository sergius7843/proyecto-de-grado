# Documentación de la iteración PWM P1–P3

## Resultado

Se sustituyó el recorrido PWM legacy visible por la secuencia formativa final:

```text
S1 → S2 → G1 → G2 → G3 → A1 → A2 → A3 → P1 → P2 → P3
```

P3 cierra la ruta pública y no crea un nivel P4. Los contenidos y evaluaciones `PWM I`, `PWM II` y `PWM III` se conservan internamente para compatibilidad, pero ya no aparecen en la ruta, inicio, comprobaciones formativas ni reporte público. El estado persistido migra desbloqueos, aprobaciones y nivel activo legacy a P1, P2 y P3.

### P1 — PWM y ciclo de trabajo

- presenta PWM como señal digital que alterna entre HIGH y LOW;
- pide una predicción antes de habilitar el control interactivo;
- utiliza duty como único parámetro protagonista;
- aclara que 50 % expresa una proporción temporal y no un voltaje intermedio constante;
- muestra forma de onda y un LED virtual con lenguaje prudente sobre brillo percibido;
- reutiliza la práctica del LED con GPIO 18, 5000 Hz y 8 bits preestablecidos;
- limita la trazabilidad y el contexto del Asistente al duty pertinente en este nivel;
- incorpora cinco actividades y las misconceptions `P1-M1..M3`.

### P2 — Duty, frecuencia y resolución

- diferencia duty, frecuencia y resolución sin mezclarlos;
- define la frecuencia como ciclos por segundo y permite comparar señales con igual duty;
- representa 8 bits como 256 niveles, 10 bits como 1024 y admite además 12 bits en la práctica;
- evita asociar automáticamente frecuencia o resolución con mayor brillo o voltaje;
- mantiene una única fuente de estado para controles, forma de onda, raw de duty, práctica, código, traza y Asistente;
- valida el pin de salida y la compatibilidad didáctica frecuencia–resolución antes de generar código;
- incorpora cinco actividades y las misconceptions `P2-M1..M4`.

### P3 — Integración ADC → PWM

- presenta la cadena `potenciómetro → ADC1 → adaptación → PWM → LED` como elemento central;
- reutiliza el estado y la lógica ADC/PWM existentes;
- relaciona la posición relativa del rango ADC con el duty y el raw PWM;
- usa selectores separados para la entrada ADC1 y la salida PWM;
- mantiene ADC2 visible, pero no seleccionable, y lo rechaza también en backend;
- exige GPIO distintos para entrada y salida;
- genera código ESP-IDF desde una plantilla controlada y una traza de siete relaciones;
- incorpora cinco actividades y las misconceptions `P3-M1..M4`;
- finaliza la ruta con recuperación no bloqueante después de dos intentos.

Se preservaron Señales S1/S2, GPIO G1–G3, ADC A1–A3, prácticas anteriores, progreso, reportes, evidencias y el funcionamiento del Asistente con o sin Ollama.

## Implementación principal

### Frontend

- `frontend/src/content/pwm.ts`: objetivos, conceptos, preguntas, quince actividades y once misconceptions P1–P3.
- `frontend/src/components/pwm/pwmLogic.ts`: cálculos puros de duty, niveles, máximos, raw PWM, ciclos visibles y adaptación ADC→duty.
- `frontend/src/components/pwm/PwmExplorers.tsx`: exploradores controlados de P1, P2 y P3.
- `frontend/src/components/pwm/PwmPinSelector.tsx`: selector de salida PWM basado en `/api/pins`, con incompatibilidades y advertencias visibles.
- `frontend/src/components/pwm/PwmPracticeVisual.tsx`: visuales gobernados por `practiceSession` para la práctica PWM y la integración ADC→PWM.
- `frontend/src/components/pwm/PwmLearningScreen.tsx`: composición, navegación, prácticas y cierre de la ruta P1–P3.
- `frontend/src/components/practices/PracticeConfigurator.tsx`: exposición progresiva de parámetros, selectores ADC/PWM, validación, visual y trazabilidad por nivel.
- `frontend/src/components/layout/TutorPanel.tsx`: contexto aislado P1/P2/P3 y prioridad del estado de la práctica mientras está abierta.
- `frontend/src/state/sessionStore.ts`: estado PWM único, progreso, desbloqueo y migración desde PWM I–III.
- `frontend/src/content/instructionalPath.ts`: ruta pública final y cálculo del avance mediante `levelProgress`.
- `frontend/src/app/App.tsx`: montaje de la nueva pantalla y propagación del estado ADC/PWM.
- `frontend/src/components/adc/AdcLearningScreen.tsx`: transición explícita de A3 a PWM P1.
- `frontend/src/components/screens/StudentHome.tsx`, `frontend/src/components/lessons/LearningPathScreen.tsx`, `frontend/src/components/evaluations/EvaluationScreen.tsx`, `frontend/src/components/reports/StudentReportScreen.tsx` y `frontend/src/components/screens/PlaceholderScreen.tsx`: navegación, comprobaciones, progreso, reporte y eliminación de referencias PWM legacy visibles.
- `frontend/src/types/learning.ts`, `frontend/src/types/session.ts` y `frontend/src/types/tutor.ts`: contratos de Bloom, estado y contexto PWM/integrado.

### Backend

- `backend/app/data/practices.json`: asociación de la práctica base con P2 y nueva práctica `pwm_adc_led_control` para P3.
- `backend/app/templates/pwm_adc_led_control/main.c.j2` y `CMakeLists.txt.j2`: plantilla controlada con ADC1, adaptación proporcional y actualización LEDC.
- `backend/app/services/validation_engine.py`: validación de ambos GPIO, ADC1, salida PWM, rangos, resoluciones, separación entrada/salida y combinación frecuencia–resolución.
- `backend/app/services/template_engine.py`: resolución del canal ADC desde `adc_pin` para la plantilla integrada.
- `backend/app/services/code_trace_service.py`: traza de pin/canal ADC, resoluciones, adaptación, salida, frecuencia y actualización de duty.
- `backend/app/models/tutor_models.py`: campos contextuales de duty, frecuencia, resoluciones, raw y pines ADC/PWM.
- `backend/app/services/tutor/prompt_builder.py`, `response_builder.py`, `decision_tree_engine.py`, `intent_classifier.py`, `knowledge_graph_service.py` y `rule_engine.py`: respuestas y aislamiento específicos para P1, P2 y P3.
- `backend/app/data/tutor_rules.json`: reglas de misconceptions y validaciones PWM/integradas.
- `backend/app/data/tutor_knowledge_graph.json`: proporción HIGH, niveles PWM, adaptación de escala y cadena ADC→PWM.
- `backend/app/data/tutor_decision_trees.json`: decisiones declarativas P1/P2/P3.
- `backend/tests/test_iteration_pwm_p1_p3.py`: once pruebas nuevas con casos agrupados de práctica, integración, contexto, reglas y fallback.

## Fuente única de estado

Los exploradores leen y modifican `session.pwmLearning`; P3 comparte además `session.adcLearning`. Al abrir una práctica, esos valores inicializan `practiceSession`. A partir de allí, controles, visualización, validación, plantilla, traza y Asistente consumen la misma configuración seleccionada.

P1 es una excepción pedagógica deliberada: la plantilla conserva los parámetros técnicos necesarios, pero la interfaz fija pin, frecuencia y resolución y solo ofrece duty. El Asistente recibe el duty y una traza filtrada, no el estado avanzado de P2.

## Validaciones PWM

La práctica base acepta:

- duty de 0 a 100 %;
- frecuencia de 100 a 20000 Hz;
- resolución PWM de 8, 10 o 12 bits;
- un GPIO con capacidad PWM y salida digital.

La relación didáctica de compatibilidad usa el límite de reloj ya asumido por la configuración LEDC existente: se bloquea una combinación cuando `frecuencia × 2^resolución` supera 80 MHz. Esta comprobación evita aceptar pares imposibles sin introducir cálculo avanzado de temporizadores en la interfaz.

La práctica P3 añade:

- entrada perteneciente a ADC1;
- rechazo formal de ADC2 y de GPIO sin ADC;
- salida compatible con PWM;
- GPIO de entrada y salida diferentes;
- resolución ADC de 9, 10, 11 o 12 bits;
- generación únicamente cuando no existen errores bloqueantes.

## Verificación

### Compilación y datos

```text
npm run build                                      OK
.venv/bin/python -m compileall -q backend/app      OK
python -m json.tool en todos los JSON backend      OK
```

El build procesó 1645 módulos y produjo el bundle de producción sin errores TypeScript. Vite mantuvo únicamente su advertencia informativa preexistente sobre un chunk superior a 500 kB.

### Suite backend

```text
Ran 31 tests in 0.067s
OK
```

Las 11 pruebas nuevas confirmaron, con subcasos adicionales:

- configuración PWM válida y parametrización exacta de pin, frecuencia, resolución y duty;
- rechazo del GPIO34 como salida PWM;
- bloqueo de duty y frecuencia fuera de rango sin archivos ni traza;
- rechazo de resolución no permitida;
- aceptación de 20000 Hz/10 bits y rechazo de 20000 Hz/12 bits;
- generación P3 con GPIO34, `ADC1_CHANNEL_6`, GPIO18, adaptación y actualización LEDC;
- rechazo de ADC2, GPIO sin ADC, salida PWM inválida y uso del mismo GPIO;
- aislamiento del contexto y de las reglas P1/P2/P3;
- respuesta P3 específica cuando Ollama no está disponible.

También pasaron las 20 pruebas anteriores de S1/S2, GPIO y ADC.

### Smoke HTTP

Con Uvicorn se comprobaron respuestas reales de:

- `GET /api/health`;
- `GET /api/pins`;
- `GET /api/practices`;
- `POST /api/practices/validate`;
- `POST /api/code/preview` para casos válidos e inválidos;
- `GET /api/tutor/health` con `TUTOR_USE_LLM=false`;
- `POST /api/tutor/ask` para P1, P2 y P3.

El smoke confirmó 30 entradas en el catálogo, GPIO34→ADC1 canal 6, GPIO18 con PWM/salida, ausencia de código al seleccionar ADC2, dos archivos para P3, siete elementos de traza y respuestas específicas sin LLM.

### Smoke de navegador

Se verificó en Google Chrome a 1440 × 1000:

- ruta visible ordenada S1, S2, G1, G2, G3, A1, A2, A3, P1, P2 y P3, sin PWM I–III;
- ausencia de desbordamiento horizontal (`scrollWidth 1425`, `innerWidth 1440`);
- control P1 bloqueado antes de la predicción y habilitado tras comprobarla;
- práctica P1 con solo duty visible, configuración fija y traza limitada a duty;
- sincronización P2 a 65 %, 3000 Hz y 10 bits, con raw 665/1023 tanto en el explorador como en la práctica y el Asistente;
- validación y código P2 con los mismos valores;
- cadena P3 visible con ADC, adaptación, PWM y LED;
- cambio de la entrada a 80 %, lectura ADC 3276/4095 y duty PWM raw 818/1023;
- ADC2 visible y no seleccionable, conservando GPIO34 como entrada;
- práctica P3 con ambos selectores, validación correcta, `ADC1_CHANNEL_6`, `map_adc_to_pwm`, `ledc_update_duty` y siete trazas visibles;
- dos intentos incorrectos seguidos de `Continuar con apoyo`;
- finalización P3 como `completed_with_support`, mensaje de ruta completada y ausencia de P4;
- reporte con P2/P3, conteo P1–P3 y sin etiquetas PWM legacy;
- solicitudes de recursos observadas con HTTP 200.

## Decisiones técnicas

### Reutilización y compatibilidad

P1 y P2 reutilizan `pwm_led_brightness_basic` y su plantilla. P3 agrega una práctica separada porque combina dos periféricos y necesita validar dos GPIO. Se mantuvieron las API legacy `driver/adc.h` y `driver/ledc.h` existentes para no ampliar la iteración a una modernización mayor de ESP-IDF.

### Adaptación de escala

La visualización normaliza la entrada como porcentaje. La plantilla realiza la relación entera:

```text
pwm_raw = adc_raw × pwm_max / adc_max
```

Esto expresa la intención educativa sin presentar el valor ADC como duty ni convertir PWM en una supuesta señal analógica real.

### Asistente

P1 recibe duty; P2 añade pin PWM, frecuencia, resolución, niveles y raw; P3 añade los campos ADC1 y la transformación completa. Reglas, árbol, grafo y fallback respetan esos límites. Ollama continúa siendo opcional y nunca genera código libre.

## Limitaciones y deuda técnica

- Las lecciones y mini evaluaciones PWM I–III permanecen en archivos internos por compatibilidad, aunque no son navegables en la ruta pública.
- La comprobación frecuencia–resolución usa un límite didáctico conservador de 80 MHz; no sustituye el cálculo completo del divisor LEDC para todas las variantes de ESP32/ESP-IDF.
- La relación entre duty y brillo es perceptual y aproximada; la interfaz evita prometer linealidad exacta.
- No existe aún una suite formal de componentes frontend; la cobertura combina build, pruebas backend y automatización real del navegador.
- El código C generado no se compiló con una toolchain ESP-IDF ni se realizó flashing o ensayo con hardware.
- La plantilla integrada utiliza APIs ADC/LEDC legacy para conservar compatibilidad con la base existente.
