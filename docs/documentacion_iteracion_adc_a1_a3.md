# Documentación de la iteración ADC A1–A3

## Resultado

Se reemplazó el recorrido ADC legacy visible por la secuencia formativa:

```text
S1 → S2 → G1 → G2 → G3 → A1 → A2 → A3 → PWM
```

Los niveles antiguos `ADC I`, `ADC II` y `ADC III` permanecen únicamente como contenido interno compatible. Ya no aparecen en la ruta, inicio ni mini evaluaciones. El estado persistido migra los avances ADC legacy a `A1`, `A2` y `A3`.

### A1 — Conversión analógico-digital

- diferencia explícitamente la señal física de la lectura raw;
- exige una predicción antes de habilitar el potenciómetro virtual;
- representa una magnitud relativa de 0 % a 100 % mediante una barra, no mediante una onda temporal;
- usa cinco actividades formativas variadas y registra `A1-M1` a `A1-M3`;
- mantiene ocultos pin, resolución y configuración avanzada durante la práctica para concentrarse en `entrada → ADC → lectura`.

### A2 — Resolución y representación

- permite comparar 9, 10, 11 y 12 bits;
- sincroniza entrada, lectura, niveles, rango, práctica, código y contexto del Asistente;
- usa `2^n` niveles y el rango `0–(2^n−1)`;
- recalca que más bits no producen más voltaje;
- incluye cinco actividades y registra `A2-M1` a `A2-M4`.

### A3 — Pin ADC1 y canal

- consume `/api/pins` para mostrar el pinout ADC;
- permite seleccionar únicamente ADC1;
- conserva ADC2 visible con advertencia, pero no seleccionable;
- rechaza pedagógicamente pines sin ADC;
- muestra la relación obtenida del catálogo, por ejemplo `GPIO34 → ADC1 → ADC1_CHANNEL_6`;
- reconoce GPIO34 como pin solo entrada válido para medición;
- integra selección, resolución, validación, código y trazabilidad en la práctica real del potenciómetro;
- incluye cinco actividades y registra `A3-M1` a `A3-M4`.

Se preservaron S1/S2, GPIO G1–G3, PWM, progreso, recuperación tras dos intentos, reportes, prioridad del pin de práctica y funcionamiento del Asistente sin Ollama.

## Implementación principal

### Frontend

- `frontend/src/content/adc.ts`: contenido curricular, objetivos, conceptos, preguntas, misconceptions y quince actividades A1–A3.
- `frontend/src/components/adc/adcLogic.ts`: cálculos puros de normalización, niveles, máximo y lectura raw.
- `frontend/src/components/adc/AdcExplorers.tsx`: exploradores controlados de conversión y resolución.
- `frontend/src/components/adc/AdcPinSelector.tsx`: pinout ADC1/ADC2 basado en el catálogo backend y visualización GPIO/unidad/canal.
- `frontend/src/components/adc/AdcPracticeVisual.tsx`: potenciómetro y lectura gobernados por el estado de la práctica.
- `frontend/src/components/adc/AdcLearningScreen.tsx`: composición y navegación completa A1–A3.
- `frontend/src/components/signals/activityLogic.ts`: soporte puro para actividades de ordenamiento.
- `frontend/src/components/signals/FormativeActivityPanel.tsx`: actividad de secuencia y selección gráfica ADC1 dentro del motor formativo compartido.
- `frontend/src/state/sessionStore.ts`: estado ADC único, progreso A1–A3 y migración desde ADC I–III.
- `frontend/src/content/instructionalPath.ts`: ruta nueva y cómputo de avance por `levelProgress` para ADC.
- `frontend/src/app/App.tsx`: montaje de `AdcLearningScreen` y propagación del nivel al configurador.
- `frontend/src/components/practices/PracticeConfigurator.tsx`: exposición progresiva de parámetros A1/A2/A3, pinout ADC1 y visual sincronizado.
- `frontend/src/components/layout/TutorPanel.tsx`: contexto aislado por nivel y prioridad de `practiceSession` únicamente mientras la práctica está abierta.
- `frontend/src/components/screens/StudentHome.tsx`, `frontend/src/components/lessons/LearningPathScreen.tsx`, `frontend/src/components/evaluations/EvaluationScreen.tsx`, `frontend/src/components/reports/StudentReportScreen.tsx` y `frontend/src/components/screens/PlaceholderScreen.tsx`: navegación, progreso, reporte y eliminación de referencias visibles al ADC legacy.
- `frontend/src/types/learning.ts`, `frontend/src/types/session.ts`, `frontend/src/types/practice.ts` y `frontend/src/types/tutor.ts`: contratos de actividades, estado, metadatos ADC y contexto del Asistente.

### Backend

- `backend/app/services/pin_catalog_service.py`: enriquecimiento centralizado de aliases con `adcUnit`, `adcChannel` y `adcChannelMacro`.
- `backend/app/services/validation_engine.py`: validación ADC1 y adición del mapping validado a los parámetros normalizados.
- `backend/app/services/code_trace_service.py`: traza `GPIO → ADC1 → canal` y exclusión de la atenuación como parámetro pedagógico principal.
- `backend/app/models/practice_models.py` y `backend/app/models/tutor_models.py`: soporte para parámetros internos y contexto ADC por nivel.
- `backend/app/services/tutor/prompt_builder.py`, `response_builder.py`, `decision_tree_engine.py`, `intent_classifier.py`, `knowledge_graph_service.py` y `rule_engine.py`: aislamiento A1/A2/A3, respuestas por reglas/árbol y fallback sin Ollama.

### Datos y contenido estructurado

- `backend/app/data/practices.json`: práctica ADC asociada a A3; atenuación conservada internamente y oculta.
- `backend/app/data/tutor_rules.json`: reglas `A1-M1..M3`, `A2-M1..M4` y `A3-M1..M4`.
- `backend/app/data/tutor_knowledge_graph.json`: conversión, raw, niveles y mapping ADC1.
- `backend/app/data/tutor_decision_trees.json`: decisiones separadas para conversión, resolución y canal.

### Pruebas

- `backend/tests/test_iteration_adc_a1_a3.py`: ocho pruebas nuevas para catálogo, mapping, ADC1, ADC2, pin sin ADC, generación, resolución, contexto, reglas y fallback.
- Las doce pruebas anteriores de S1/S2 y GPIO se conservaron sin regresión.

## Verificación

### Compilación y validación estática

```text
npm run build                         OK
python3 -m compileall -q backend/app  OK
python3 -m json.tool ...              OK en los cuatro JSON modificados
```

El build procesó 1639 módulos y generó el bundle de producción sin errores TypeScript.

### Suite backend

```text
Ran 20 tests in 0.013s
OK
```

Casos confirmados:

- GPIO34 expone `ADC1`, canal `6` y `ADC1_CHANNEL_6`;
- GPIO34 genera dos archivos con la API ADC legacy existente;
- la resolución de 10 bits produce `ADC_WIDTH_BIT_10`;
- GPIO23 se rechaza con `PIN_NOT_ADC_COMPATIBLE` y no genera archivos ni traza;
- GPIO4/ADC2 se rechaza con `ADC2_NOT_SUPPORTED` y no genera código;
- una resolución fuera de 9/10/11/12 se rechaza;
- los contextos y reglas A1, A2 y A3 no se cruzan;
- sin Ollama continúa una respuesta A2 específica por fallback.

### Smoke HTTP

Se ejecutó Uvicorn y se comprobaron:

- `GET /api/health`;
- `GET /api/pins`;
- `POST /api/practices/validate`;
- `POST /api/code/preview`;
- `GET /api/tutor/health` con `TUTOR_USE_LLM=false`;
- `POST /api/tutor/ask` para A1, A2 y A3.

Las respuestas HTTP confirmaron mapping ADC1, bloqueo ADC2, ausencia de archivos ante error y respuestas contextuales sin LLM.

### Smoke de navegador

Se verificó en una ventana de 1440 × 1000:

- orden visible `Señales, GPIO, ADC, PWM` y ausencia de ADC I–III;
- bloqueo del control A1 antes de predecir y habilitación posterior;
- finalización completa de las cinco actividades A1;
- selector A2 en 9 bits con 512 niveles, rango 0–511 y lectura media aproximada;
- finalización completa de las cinco actividades A2 y desbloqueo de A3;
- advertencia visible y no selección de GPIO4/ADC2;
- selección de GPIO34/ADC1 y mapping `ADC1_CHANNEL_6`;
- recuperación no bloqueante después de dos errores y finalización A3 con apoyo;
- práctica A1 sin pin, resolución ni atenuación visibles;
- práctica A3 con pinout, resolución, potenciómetro, validación, código y trazabilidad sincronizados;
- generación con 10 bits y `ADC1_CHANNEL_6`.

## Decisiones técnicas

### Fuente única de estado

Los exploradores A1/A2 leen y modifican `session.adcLearning`. Al abrir el configurador, sus valores inicializan `practiceSession`; mientras esa vista está activa, visual, validación, código, traza y Asistente leen de `practiceSession`. Al salir del configurador, el Asistente vuelve al estado conceptual y no reutiliza accidentalmente una práctica anterior.

### Práctica reutilizada

Se conservó `adc_potentiometer_read_basic` y la plantilla actual. A1 oculta detalles técnicos, A2 expone resolución y A3 expone pin ADC1 más resolución. La atenuación sigue preconfigurada porque la plantilla la necesita, pero no aparece como control ni como elemento principal de trazabilidad.

### Resolución

Se admiten 9, 10, 11 y 12 bits porque la plantilla existente utiliza `adc1_config_width` y los enums legacy correspondientes. La visualización es didáctica y normalizada; no promete una conversión universal o calibrada a voltios.

### Pinout y mapping

Los selectores nuevos cargan `/api/pins`. El backend deriva unidad/canal de los aliases del catálogo en un solo lugar, evitando una tabla de mapping paralela en los componentes.

### Asistente

A1 recibe entrada/raw, A2 recibe resolución/niveles/rango y A3 recibe pin/unidad/canal/validación. Las reglas y árboles respetan ese alcance y no certifican comprensión. Ollama sigue siendo opcional.

### Compatibilidad legacy

El contenido antiguo se conserva internamente para no romper PWM ni referencias existentes. La ruta y las pantallas públicas utilizan la matriz nueva, y `localStorage` migra niveles y aprobaciones ADC anteriores.

## Limitaciones y deuda técnica

- Se mantienen nombres internos `TutorPanel`, `TutorContext` y rutas `/api/tutor`; la interfaz visible usa “Asistente”.
- Los módulos y evaluaciones ADC legacy siguen en archivos internos, aunque ya no son navegables en la ruta pública.
- El pinout global legacy continúa separado del selector ADC nuevo; el selector ADC sí usa `/api/pins`.
- No existe suite formal de componentes frontend; la cobertura de esta iteración combina build TypeScript, pruebas backend y automatización de navegador.
- No se compiló el C generado con una toolchain ESP-IDF ni se realizó flashing/hardware real.
- La plantilla conserva la API ADC legacy de ESP-IDF para evitar una migración de API fuera del alcance.
- La lectura raw visual es representativa y normalizada, no una medición calibrada en voltios.
