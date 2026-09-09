# Instrucciones para Codex — Iteración GPIO G1–G3 + ajuste conceptual S1/S2 + cambio visible Tutor → Asistente

## 0. Propósito de este documento

Este archivo define **qué debe implementar Codex en esta iteración, qué decisiones pedagógicas ya están cerradas y qué no debe asumir**.

La iteración tiene tres objetivos principales:

1. **mejorar S1 y S2** agregando una capa conceptual textual breve y suficiente, sin perder la interacción y variedad de actividades ya implementadas;
2. cambiar en la interfaz y textos visibles el término **“Tutor” / “Tutor inteligente”** por **“Asistente” / “Asistente inteligente contextual”**, manteniendo el componente como recurso complementario y no crítico;
3. implementar el módulo GPIO completo bajo la nueva matriz instruccional: **G1, G2 y G3**.

La implementación debe conservar la arquitectura flexible introducida en la iteración anterior y evitar regresar al modelo rígido de “3 módulos × 3 niveles” hardcodeado.

> **Regla principal:** el software debe adaptarse al diseño instruccional definido aquí. Codex no debe inventar contenidos pedagógicos, nuevas competencias, nuevos periféricos ni una secuencia distinta para facilitar la implementación.

---

# 1. Contexto actualizado del proyecto

El producto se concibe actualmente como un:

> **Entorno didáctico de apoyo para la enseñanza de señales y periféricos del ESP32.**

El entorno no pretende sustituir al docente ni enseñar de forma completamente autónoma. Durante la intervención pueden existir explicaciones, aclaraciones y síntesis realizadas por el investigador/facilitador o por el docente.

La intervención experimental es **el entorno didáctico completo como conjunto**, que puede incluir:

- contenidos conceptuales;
- visualizaciones;
- interacción;
- actividades formativas;
- pinout interactivo;
- prácticas parametrizables;
- validaciones;
- relación configuración ↔ código;
- práctica física;
- asistencia contextual opcional.

El sistema NO debe diseñarse como si el asistente inteligente fuera el tratamiento experimental por sí solo.

---

# 2. Cambio conceptual obligatorio: Tutor → Asistente

## 2.1. Término principal

Dejar de presentar al componente como **“Tutor inteligente”**.

Usar como término académico principal:

> **Asistente inteligente contextual**

En la interfaz puede abreviarse simplemente como:

> **Asistente**

## 2.2. Rol del asistente

El asistente es un recurso complementario. Puede:

- explicar conceptos;
- explicar parámetros;
- explicar errores y advertencias;
- explicar por qué un pin sirve o no para una práctica;
- explicar fragmentos del código generado;
- dar pistas;
- reformular una explicación;
- redirigir al contenido del nivel activo.

No debe:

- ser obligatorio para completar un nivel;
- aprobar/reprobar al estudiante;
- certificar dominio;
- decidir resultados del experimento;
- evaluar texto libre mediante LLM como condición de avance;
- generar soluciones ilimitadas;
- convertirse en la única fuente de retroalimentación;
- ser crítico para el funcionamiento del entorno.

## 2.3. LLM opcional y degradación segura

El sistema debe seguir funcionando aunque:

- Ollama no esté disponible;
- el modelo tarde demasiado;
- falle una petición al modelo.

La asistencia básica debe poder mantenerse mediante:

- reglas;
- contexto;
- conocimiento estructurado ya disponible.

No implementar en esta iteración un nuevo RAG, embeddings o vector store.

## 2.4. Preguntas fuera de contexto

Si el estudiante hace bromas o preguntas totalmente ajenas a la actividad, el asistente debe responder brevemente y redirigir.

Ejemplo de comportamiento esperado:

> Puedo ayudarte principalmente con Señales, GPIO, ADC, PWM o la práctica actual. Si quieres, revisamos lo que estás trabajando ahora.

No dar sermones ni respuestas largas a contenido irrelevante.

## 2.5. Alcance del renombrado en esta iteración

**Obligatorio:** cambiar textos visibles al usuario:

- encabezados;
- botones;
- etiquetas;
- tooltips;
- estados visibles;
- textos de ayuda;
- mensajes del panel;
- títulos de sección.

Preferir:

```text
Asistente
```

o cuando haga falta mayor precisión:

```text
Asistente inteligente contextual
```

**No es obligatorio** renombrar de forma masiva todos los identificadores internos existentes como:

```text
TutorPanel.tsx
TutorContext
tutor_models.py
/api/tutor
```

si hacerlo aumenta el riesgo de regresiones. Puede mantenerse deuda técnica interna documentada. Si el renombrado interno es pequeño, seguro y claramente local, Codex puede hacerlo; si no, priorizar estabilidad.

---

# 3. Estado resultante de la iteración anterior que debe preservarse

La iteración S1/S2 ya dejó implementado, según el informe previo:

- módulo introductorio Señales con S1 y S2;
- actividades interactivas y feedback inmediato;
- reintentos;
- estados de progreso flexibles;
- ruta instruccional con cantidad variable de niveles;
- contexto específico de S1/S2;
- cuatro misconceptions de Señales;
- ADC2 bloqueado en frontend/backend;
- prioridad del pin de práctica sobre el pin global;
- reglas discriminadas por `code + field`;
- ocultación de enlaces a funcionalidades incompletas;
- tests backend de regresión;
- build frontend correcto.

No deshacer estos cambios.

Antes de modificar, inspeccionar como mínimo los componentes actuales relacionados con:

```text
frontend/src/content/signals.ts
frontend/src/content/instructionalPath.ts
frontend/src/components/signals/SignalsLearningScreen.tsx
frontend/src/components/signals/SignalExplorers.tsx
frontend/src/components/signals/FormativeActivityPanel.tsx
frontend/src/components/signals/activityLogic.ts
frontend/src/state/sessionStore.ts
frontend/src/components/layout/TutorPanel.tsx
```

además de la implementación GPIO existente y los modelos/servicios backend que realmente estén involucrados.

No asumir que los paths son exactamente iguales si el proyecto cambió: inspeccionar primero.

---

# 4. Alcance exacto de ESTA iteración

## 4.1. Debe implementarse

### A. Ajuste conceptual S1/S2

- agregar contenido textual breve y suficiente;
- mantener las visualizaciones e interacciones ya implementadas;
- agregar una síntesis de lo observado;
- conservar las microactividades existentes salvo correcciones necesarias;
- evitar saturar la pantalla.

### B. Cambio visible Tutor → Asistente

- actualizar terminología visible;
- mantener el asistente opcional;
- asegurar degradación funcional cuando el modelo local no esté disponible;
- comportamiento breve ante consultas fuera de contexto.

### C. GPIO G1–G3

Implementar completamente:

```text
GPIO
  ├── G1 — Entrada y salida digital
  ├── G2 — HIGH/LOW según la conexión
  └── G3 — Entradas estables: pull-up / pull-down
```

Cada nivel debe contener:

- objetivo visible;
- contenido conceptual;
- interacción;
- visualización;
- actividades formativas;
- feedback;
- misconceptions;
- contexto para el asistente;
- lógica de recuperación;
- práctica física/configurable cuando corresponda;
- relación con código cuando corresponda.

---

# 5. Fuera de alcance

No implementar todavía:

- A1/A2/A3 nuevos;
- P1/P2/P3 nuevos;
- RAG completo;
- embeddings;
- vector store;
- learner model sofisticado;
- evaluación abierta por LLM;
- dashboard docente;
- administración de estudiantes;
- autenticación/JWT;
- nuevas métricas experimentales complejas;
- flashing completo si todavía no existe;
- monitor serial completo;
- IDE/editor de código;
- UART;
- I2C;
- DAC;
- Wi-Fi;
- MQTT;
- periféricos nuevos;
- reescritura del documento académico.

No ampliar el alcance por iniciativa propia.

---

# 6. Patrón instruccional común de los niveles

A partir de esta iteración, la experiencia debería tender a esta anatomía:

```text
Qué aprenderás
      ↓
Concepto esencial
      ↓
Explora / manipula
      ↓
Qué acabas de observar
      ↓
Aplicación / práctica
      ↓
Veamos si lo entendiste
      ↓
Feedback / recuperación / asistente opcional
      ↓
Avance
```

No convertir los niveles en páginas extensas de teoría.

La capa textual debe complementar la experiencia visual, no reemplazarla.

---

# 7. Ajuste obligatorio S1 — agregar capa conceptual

## 7.1. Mantener

Conservar:

- objetivo observable actual;
- explorador digital HIGH/LOW;
- explorador analógico con slider;
- visualizaciones;
- misconceptions;
- actividades S1;
- feedback/reintentos;
- estado de progreso.

## 7.2. Agregar sección “Concepto esencial”

Debe aparecer antes o integrada de manera natural con la exploración, sin ocupar una pantalla completa.

### Texto base recomendado para S1

Codex puede ajustar redacción menor por UX, pero **no cambiar el contenido conceptual**:

> Una **señal digital** trabaja con estados discretos. En una representación básica pueden observarse niveles como LOW y HIGH. Una señal digital no necesita cambiar constantemente entre ambos estados: puede permanecer en HIGH o en LOW durante un intervalo y continuar siendo digital.
>
> Una **señal analógica**, en cambio, puede variar progresivamente dentro de un rango y adoptar valores intermedios. Este tipo de señal permite representar magnitudes físicas o eléctricas que no se reducen únicamente a dos estados.
>
> La diferencia principal no está en si la señal “se mueve mucho” o “poco”, sino en la forma en que puede tomar sus valores: discretos en una señal digital y progresivos dentro de un rango en una señal analógica.

La UI puede dividirlo en dos o tres tarjetas cortas si mejora la lectura.

## 7.3. Agregar sección “Qué observaste”

Después de manipular ambas señales, mostrar una síntesis breve:

> Al cambiar entre LOW y HIGH observaste que la señal digital trabaja con estados definidos. En la señal analógica, el valor pudo variar de forma progresiva y adoptar valores intermedios. Esta diferencia será importante cuando trabajemos con GPIO y ADC.

No introducir todavía detalles de ADC.

---

# 8. Ajuste obligatorio S2 — agregar capa conceptual

## 8.1. Mantener

Conservar:

- objetivo observable actual;
- interacción potenciómetro/voltaje/valor digital;
- resolución fija de ejemplo;
- misconceptions S2;
- actividades formativas;
- feedback/reintentos.

## 8.2. Agregar sección “Concepto esencial”

### Texto base recomendado para S2

> Una señal analógica puede existir físicamente como una variación de voltaje. Para que el microcontrolador pueda trabajar con esa información, necesita medirla y obtener una **representación digital**.
>
> Por ejemplo, el potenciómetro puede producir un voltaje de `2.2 V`, mientras que el sistema puede representar esa medición mediante un número digital. Ambos valores están relacionados, pero no significan lo mismo: el voltaje corresponde a la magnitud física y el número corresponde a una representación obtenida mediante conversión.
>
> En este nivel utilizamos una configuración fija únicamente para observar la relación. Más adelante, en ADC, veremos cómo la resolución y la configuración influyen en el rango de valores digitales disponibles.

## 8.3. Agregar sección “Qué observaste”

> Al mover el potenciómetro modificaste una magnitud física simulada y observaste cómo cambió su representación digital. El número obtenido no es la señal analógica en sí misma; es una representación que el microcontrolador puede procesar.

No convertir S2 en A1.

---

# 9. Criterio UX para el texto de S1/S2 y GPIO

El texto conceptual debe ser fácil de escanear.

Preferir:

- párrafos cortos;
- subtítulos;
- palabras clave resaltadas con moderación;
- tarjetas o bloques semánticos;
- ancho de lectura razonable.

Evitar:

- muros de texto;
- acordeones con todo oculto si eso hace que el estudiante pueda saltarse el contenido esencial sin verlo;
- más de una idea nueva compleja por bloque;
- lenguaje universitario innecesariamente técnico.

No imponer un número exacto de palabras, pero como referencia cada nivel debería contener aproximadamente **100–180 palabras de concepto esencial**, más una síntesis breve cuando el tema lo requiera.

---

# 10. GPIO — progresión instruccional cerrada

La progresión conceptual es:

```text
G1: dirección de la información
        ↓
G2: interpretación lógica según la conexión
        ↓
G3: estabilidad de una entrada digital
```

No presentar G1/G2/G3 como “fácil / medio / difícil”.

Cada nivel introduce una relación conceptual nueva.

---

# 11. G1 — Entrada y salida digital

## 11.1. Identificador

```text
G1
```

## 11.2. Nombre sugerido

**GPIO como entrada y salida digital**

## 11.3. Objetivo observable

> Seleccionar y configurar un pin GPIO como entrada o salida digital según la función que debe cumplir dentro de un circuito básico.

## 11.4. Bloom

**Comprender → Aplicar**

Acciones esperadas:

- distinguir;
- clasificar;
- relacionar;
- seleccionar;
- configurar.

## 11.5. Conceptos obligatorios

### Concepto 1 — ¿Qué es GPIO?

Texto base recomendado:

> Los pines **GPIO** permiten que el ESP32 interactúe con componentes externos mediante señales digitales. Un GPIO puede utilizarse, según sus capacidades, como entrada o como salida. Cuando funciona como **entrada**, el microcontrolador recibe información desde el circuito; por ejemplo, puede detectar el estado de un pulsador. Cuando funciona como **salida**, el ESP32 envía una señal hacia un componente externo, como un LED.
>
> Por tanto, la configuración del GPIO depende de la función que debe realizar el ESP32: si necesita conocer lo que ocurre fuera de él, utiliza una entrada; si necesita controlar un componente externo, utiliza una salida.

### Concepto 2 — HIGH y LOW como estados lógicos

> Las señales digitales trabajan con estados discretos que normalmente se representan como **HIGH** y **LOW**. Estos estados permiten expresar condiciones lógicas. En este nivel se usarán conexiones básicas para observar cómo un GPIO puede controlar o leer un dispositivo. Más adelante se analizará por qué HIGH no significa necesariamente “encendido” en todos los circuitos.

## 11.6. No introducir todavía

No desarrollar en profundidad:

- lógica activa en LOW;
- pull-up;
- pull-down;
- entrada flotante;
- interrupciones;
- registros;
- GPIO Matrix;
- PWM;
- ADC;
- umbrales eléctricos exactos;
- electrónica digital avanzada.

---

# 12. Interacción principal G1

## 12.1. Caso A — LED

Presentar una situación:

> Queremos controlar un LED desde el ESP32.

Primero preguntar conceptualmente:

```text
¿El ESP32 recibe o envía información?

○ Recibe información
● Envía información
```

Representación visual:

```text
ESP32 ─────────→ LED
```

Luego asociar:

```text
Envía información → GPIO como SALIDA
```

## 12.2. Selección del pin mediante pinout

No usar un listbox como interacción pedagógica principal si el pinout interactivo puede soportarlo.

El estudiante debe seleccionar un pin directamente desde el pinout de la placa.

Estados visuales sugeridos:

- compatible;
- disponible;
- no compatible;
- restringido/no seleccionable.

Al hover/click mostrar información relevante, por ejemplo:

```text
GPIO 23
✓ Entrada digital
✓ Salida digital
✓ Compatible con esta práctica
```

No saturar con todas las capacidades del pin si son irrelevantes para G1.

## 12.3. Caso B — pulsador

Situación:

> Ahora queremos detectar el estado de un pulsador.

Representación:

```text
Pulsador ─────────→ ESP32
```

Pregunta:

```text
¿Qué necesita hacer el ESP32?

● Leer
○ Controlar
```

Luego:

```text
Modo:
● Entrada
○ Salida
```

No usar aún `INPUT_PULLUP` como solución central.

---

# 13. Visualización G1

Debe reforzar la **dirección lógica de la información respecto al microcontrolador**.

### Salida

```text
ESP32
 GPIO
   │
   ▼
 señal digital
   │
   ▼
  LED
```

### Entrada

```text
Pulsador
   │
   ▼
 señal digital
   │
   ▼
 GPIO
   │
   ▼
 ESP32
```

Puede utilizar flechas animadas discretas.

No explicar entrada/salida como simple “corriente que entra o sale”.

---

# 14. Relación configuración ↔ código en G1

La práctica debe mostrar la relación entre la selección visual y el código generado, sin convertir G1 en clase de sintaxis C.

Ejemplo conceptual:

```c
gpio_set_direction(GPIO_NUM_23, GPIO_MODE_OUTPUT);
```

La UI debe poder resaltar:

```text
GPIO_NUM_23
↑ pin seleccionado
```

```text
GPIO_MODE_OUTPUT
↑ modo seleccionado
```

Para estado de salida:

```c
gpio_set_level(GPIO_NUM_23, 1);
```

Explicar únicamente:

```text
1 → HIGH
0 → LOW
```

Usar la API real que ya tenga el proyecto y que sea coherente con la versión actual; no introducir cambios arbitrarios de API en esta iteración.

---

# 15. Práctica G1

G1 debe asociarse a dos experiencias básicas, reutilizando infraestructura existente cuando sea posible.

## 15.1. Parte A — LED como salida

Objetivo práctico:

> Configurar un GPIO como salida y observar el efecto de HIGH/LOW en una conexión básica.

Flujo:

1. observar esquema;
2. seleccionar pin desde pinout;
3. elegir salida;
4. elegir HIGH/LOW;
5. validar;
6. observar código/trazabilidad;
7. si el sistema actual permite ejecución física, conservarla; si no, no inventar un pipeline nuevo fuera del alcance;
8. relacionar estado lógico con comportamiento esperado.

## 15.2. Parte B — pulsador como entrada

Objetivo práctico:

> Configurar un GPIO como entrada para recibir el estado de un pulsador.

No enseñar todavía pull-up interno.

Si la práctica física existente requiere una resistencia externa para garantizar estado, mantener una configuración técnicamente segura y explicar solo lo necesario. No adelantar G3.

---

# 16. “Veamos si lo entendiste” — G1

Crear un banco de al menos **5 microactividades**, de las cuales el sistema puede seleccionar un subconjunto según la lógica existente.

No copiar ítems textuales del pretest/postest.

## G1-A1 — Clasificación

> Relaciona cada dispositivo con la función que cumple el GPIO del ESP32.

Ejemplo:

```text
Pulsador     → Entrada
LED          → Salida
Interruptor  → Entrada
```

La interacción puede ser drag/drop, matching o selección controlada.

## G1-A2 — Situación

> Un sensor digital debe informar al ESP32 cuando detecta una condición. ¿Cómo debe configurarse el GPIO que recibe esa información?

Respuesta esperada:

```text
Entrada
```

## G1-A3 — Selección desde pinout

> Selecciona un GPIO apropiado para controlar un LED.

Debe utilizar el pinout interactivo, no una pregunta textual tradicional.

## G1-A4 — Código ↔ modo

Mostrar una línea real equivalente a:

```c
gpio_set_direction(GPIO_NUM_23, GPIO_MODE_OUTPUT);
```

Preguntar:

> ¿Qué función cumple el GPIO en esta configuración?

Respuesta:

```text
Salida
```

## G1-A5 — Dirección de información

Mostrar:

```text
ESP32 ─────→ actuador
```

Pedir identificar el modo GPIO correspondiente.

---

# 17. Misconceptions obligatorias G1

## G1-M1

> “GPIO significa que todos los pines pueden hacer cualquier función.”

Corrección esperada:

> Los GPIO son pines de propósito general, pero los pines físicos pueden tener capacidades y restricciones diferentes. La herramienta debe ayudar a identificar cuáles son compatibles con una práctica concreta.

## G1-M2

> “Entrada o salida depende únicamente del componente conectado.”

Corrección:

> Depende de la función que debe realizar el ESP32 respecto al circuito: recibir información o controlar una salida.

## G1-M3

> “Entrada significa corriente entrando y salida significa corriente saliendo.”

Corrección:

> En este nivel, entrada y salida describen principalmente la dirección lógica de la señal o información respecto al microcontrolador.

---

# 18. Contexto del Asistente en G1

Contexto mínimo equivalente a:

```text
module: gpio
level: G1
objective: select_gpio_input_or_output
current_concept: gpio_input_output
practice: <optional led_output | button_input>
selected_pin: <optional>
selected_mode: <optional>
validation_result: <optional>
recent_error: <optional>
```

Puede explicar:

- qué es GPIO;
- entrada vs salida;
- por qué un pin sirve o no;
- qué significa la línea de código;
- por qué un LED requiere salida;
- por qué un pulsador se lee como entrada.

No debe dar contenido avanzado innecesario de G2/G3 salvo respuesta breve a una duda explícita.

---

# 19. G2 — HIGH y LOW dependen de la conexión

## 19.1. Identificador

```text
G2
```

## 19.2. Nombre sugerido

**HIGH, LOW y comportamiento del circuito**

## 19.3. Objetivo observable

> Interpretar el efecto de los estados HIGH y LOW considerando la forma en que un componente está conectado al GPIO.

## 19.4. Bloom

**Aplicar / Interpretar**

El estudiante debe deducir comportamiento, no memorizar equivalencias fijas.

---

# 20. Concepto esencial G2

### Bloque 1 — Estado lógico vs efecto físico

Texto base recomendado:

> **HIGH** y **LOW** representan estados lógicos de una señal digital, pero el efecto que producen sobre un componente depende de cómo está conectado el circuito. En una conexión común, un LED puede encenderse cuando el GPIO está en HIGH. Sin embargo, también puede existir una conexión donde el LED se active cuando el GPIO pasa a LOW.
>
> Por ello, no es correcto memorizar que HIGH siempre significa “encendido” y LOW siempre significa “apagado”. Para interpretar el comportamiento es necesario observar tanto el estado lógico enviado por el ESP32 como la conexión física del componente.

### Bloque 2 — Activo en HIGH / activo en LOW

> Una función puede considerarse **activa en HIGH** cuando se activa con un nivel lógico alto y **activa en LOW** cuando se activa con un nivel lógico bajo. Estas configuraciones aparecen en distintos circuitos y módulos electrónicos.

No profundizar en electrónica digital avanzada.

---

# 21. Interacción G2 — predicción → observación → explicación

G2 debe mostrar al menos dos configuraciones conceptuales de LED.

## 21.1. Circuito A — activo en HIGH

Representación conceptual:

```text
GPIO → resistencia → LED → GND
```

Control:

```text
[ LOW ] [ HIGH ]
```

Comportamiento esperado:

```text
HIGH → LED encendido
LOW  → LED apagado
```

## 21.2. Circuito B — activo en LOW

Representación conceptual:

```text
3.3 V → resistencia → LED → GPIO
```

Comportamiento esperado:

```text
LOW  → LED encendido
HIGH → LED apagado
```

## 21.3. Predicción obligatoria antes de revelar

Antes de mostrar el efecto, pedir una predicción:

> Si el GPIO cambia a LOW, ¿qué crees que ocurrirá con el LED en esta conexión?

Después permitir:

```text
Comprobar
```

La secuencia debe ser:

```text
Predicción → Observación → Explicación
```

No revelar todo de inmediato.

---

# 22. Visualización G2

Debe mostrar de forma simultánea:

- estado GPIO;
- tipo de conexión;
- estado del LED;
- relación entre ambos.

Ejemplo conceptual:

```text
GPIO: LOW
LED: ENCENDIDO
Tipo: activo en LOW
```

No hacer una simulación eléctrica compleja innecesaria.

---

# 23. Código en G2

Mostrar una línea equivalente a:

```c
gpio_set_level(GPIO_NUM_23, 0);
```

La UI debe asociar:

```text
0 → LOW
```

Pero **no** etiquetar automáticamente `0` como “apagar”.

La pregunta pedagógica es:

> ¿Qué ocurrirá con el componente según la conexión actual?

Principio que debe quedar visible:

```text
El código establece el estado lógico.
La conexión determina el efecto físico.
```

---

# 24. Práctica G2

Reutilizar el LED de G1.

No crear nuevo hardware solo para justificar el nivel.

Idealmente permitir dos configuraciones:

1. activa en HIGH;
2. activa en LOW.

Antes de ejecutar o validar:

> Predice qué ocurrirá con HIGH y LOW.

Luego:

> Comprueba y compara.

Si el sistema todavía no controla hardware físicamente, mantener la práctica configuracional/visual y no añadir flashing fuera de alcance.

---

# 25. “Veamos si lo entendiste” — G2

Crear un banco de al menos **4 microactividades**.

## G2-A1 — Interpretación de circuito

Mostrar un esquema y preguntar:

> Si el GPIO se establece en LOW, ¿qué ocurrirá con el LED?

La respuesta depende del circuito mostrado.

## G2-A2 — Detectar afirmación incorrecta

Afirmación:

> “Un GPIO en HIGH siempre enciende el componente conectado.”

El estudiante debe marcarla como incorrecta y seleccionar la razón correcta.

## G2-A3 — Código + circuito

Mostrar:

```c
gpio_set_level(GPIO_NUM_18, 0);
```

junto a una conexión activa en LOW.

Preguntar el comportamiento esperado.

## G2-A4 — Comparación

Mostrar dos conexiones distintas y pedir completar:

```text
Circuito A: HIGH → ?
Circuito B: HIGH → ?
```

---

# 26. Misconceptions obligatorias G2

## G2-M1

> “HIGH siempre significa encendido.”

Corrección:

> HIGH es un estado lógico. El efecto físico depende de la conexión.

## G2-M2

> “LOW significa que el GPIO no hace nada.”

Corrección:

> LOW es un estado lógico válido y puede ser precisamente el estado que active un circuito.

## G2-M3

> “El comportamiento depende solo del código.”

Corrección:

> El resultado depende de la combinación entre código, configuración del GPIO y conexión física.

---

# 27. Contexto del Asistente en G2

Contexto equivalente a:

```text
module: gpio
level: G2
objective: interpret_high_low_by_connection
current_concept: logical_state_vs_physical_effect
connection_type: <active_high | active_low>
gpio_state: <HIGH | LOW>
expected_component_state: <optional>
student_prediction: <optional>
recent_error: <optional>
```

Cuando el estudiante falle por asumir `HIGH = ON`, el asistente debe priorizar una pista como:

> Observa cómo está conectado el LED. El código establece HIGH o LOW, pero el efecto depende de la conexión.

No entregar siempre la respuesta final en el primer intento.

---

# 28. G3 — Entradas estables: pull-up y pull-down

## 28.1. Identificador

```text
G3
```

## 28.2. Nombre sugerido

**Entradas estables: pull-up y pull-down**

## 28.3. Objetivo observable

> Aplicar una estrategia básica de polarización mediante pull-up o pull-down para mantener una entrada digital en un estado definido e interpretar su comportamiento con un pulsador.

## 28.4. Bloom

**Comprender → Aplicar**

El estudiante debe:

- comprender la finalidad de pull-up/pull-down;
- interpretar `INPUT_PULLUP`;
- predecir el estado de un pulsador;
- reconocer una entrada sin estado definido.

---

# 29. Concepto esencial G3

### Bloque 1 — Entrada sin referencia

> Un GPIO configurado como entrada necesita recibir un estado eléctrico definido para que el microcontrolador pueda interpretar correctamente HIGH o LOW. Si una entrada queda sin una referencia adecuada, su lectura puede resultar inestable o impredecible. A esta situación se la suele denominar **entrada flotante**.

### Bloque 2 — Pull-up / pull-down

> Las resistencias **pull-up** y **pull-down** permiten establecer un estado conocido cuando ningún dispositivo está actuando sobre la entrada. Una pull-up mantiene normalmente la entrada en estado alto, mientras que una pull-down la mantiene normalmente en estado bajo. Cuando un pulsador modifica la conexión, el estado puede cambiar.

### Bloque 3 — INPUT_PULLUP

> El ESP32 puede utilizar resistencias internas de polarización en determinados GPIO. En una práctica con `INPUT_PULLUP`, el pin permanece normalmente en HIGH y puede pasar a LOW cuando el pulsador conecta la entrada a GND. Por ello, el pulsador puede producir una lógica aparentemente inversa: sin presionar se lee HIGH y al presionarlo se lee LOW.

---

# 30. No introducir en G3

No desarrollar como contenido principal:

- debounce avanzado;
- filtros RC;
- interrupciones;
- Schmitt trigger;
- registros;
- impedancia avanzada;
- dimensionamiento detallado de resistencias;
- electrónica de entrada avanzada.

Si alguno aparece en preguntas del estudiante, el asistente puede responder de forma breve y volver al objetivo actual.

---

# 31. Interacción G3

## 31.1. Etapa A — sin polarización

Mostrar conceptualmente:

```text
GPIO INPUT
   │
   └── pulsador abierto
```

Estado:

```text
No garantizado
```

No es necesario crear una simulación aleatoria de ruido.

El objetivo es comunicar:

> no existe un estado estable definido.

## 31.2. Etapa B — seleccionar polarización

Control:

```text
Polarización
○ Ninguna
● Pull-up
○ Pull-down
```

Con pull-up:

```text
Pulsador libre       → HIGH
Pulsador presionado  → LOW
```

Con pull-down, como comparación conceptual:

```text
Pulsador libre       → LOW
Pulsador activado    → HIGH
```

No es obligatorio realizar físicamente ambas variantes si el diseño actual de prácticas solo necesita una.

---

# 32. Visualización G3

Para `INPUT_PULLUP`, mostrar una tabla/estado dinámico equivalente a:

| Pulsador | Lectura |
|---|---|
| Libre | HIGH |
| Presionado | LOW |

Y una representación de por qué cambia el estado.

Debe quedar visible que el GPIO **sigue siendo una entrada**.

---

# 33. Práctica G3

Práctica principal:

> **Pulsador con INPUT_PULLUP**

Flujo recomendado:

1. seleccionar un GPIO compatible;
2. configurar como entrada;
3. activar `INPUT_PULLUP` o la configuración equivalente usada por el proyecto;
4. observar esquema;
5. predecir:
   - libre → ?
   - presionado → ?;
6. validar;
7. observar código/trazabilidad;
8. ejecutar físicamente solo si la infraestructura existente lo permite;
9. interpretar lectura.

## 33.1. Extensión integradora de cierre GPIO

Puede existir como actividad/práctica final:

```text
Pulsador
   ↓
GPIO entrada
   ↓
estado lógico
   ↓
lógica preconfigurada
   ↓
GPIO salida
   ↓
LED
```

Objetivo:

> relacionar entrada → procesamiento simple → salida.

No convertir esta extensión en una clase de condicionales complejos.

---

# 34. Código G3

Mostrar solo el fragmento relevante de la API real utilizada por el proyecto.

Ejemplo conceptual:

```c
gpio_set_direction(GPIO_NUM_18, GPIO_MODE_INPUT);
```

más la configuración pull-up correspondiente a la API actual.

La UI debe relacionar:

```text
GPIO_MODE_INPUT
↑ modo de entrada
```

```text
pull-up
↑ estado por defecto / polarización
```

No cambiar la versión/API ESP-IDF solo para acomodar el ejemplo de este documento.

---

# 35. “Veamos si lo entendiste” — G3

Crear un banco de al menos **5 microactividades**.

## G3-A1 — INPUT_PULLUP sin presionar

> Un pulsador utiliza `INPUT_PULLUP`. Si no está presionado, ¿qué lectura esperas?

Respuesta:

```text
HIGH
```

## G3-A2 — INPUT_PULLUP presionado

> El pulsador conecta el GPIO a GND. ¿Qué estado debería leerse?

Respuesta:

```text
LOW
```

## G3-A3 — finalidad

> ¿Para qué se utiliza pull-up o pull-down en una entrada digital?

Respuesta conceptual correcta:

> Para mantener un estado definido cuando la entrada no está siendo activada.

No pedir memorización de una definición exacta.

## G3-A4 — diagnóstico

Mostrar:

```text
GPIO INPUT
pulsador abierto
sin pull-up
sin pull-down
```

Situación:

> La lectura cambia aunque el pulsador no se mueva. ¿Qué concepto revisarías primero?

Respuesta esperada:

```text
Entrada flotante / falta de polarización
```

## G3-A5 — integración

Mostrar:

```text
INPUT_PULLUP
Pulsador libre → HIGH
Pulsador presionado → LOW
```

Preguntar:

> Si queremos activar una acción cuando se presiona el pulsador, ¿qué estado debe detectar la lógica?

Respuesta:

```text
LOW
```

---

# 36. Misconceptions obligatorias G3

## G3-M1

> “Una entrada que no recibe nada siempre lee LOW.”

Corrección:

> Una entrada sin referencia puede quedar flotante y no posee un estado garantizado.

## G3-M2

> “Pull-up convierte el GPIO en una salida HIGH.”

Corrección:

> El GPIO sigue configurado como entrada; la polarización establece su estado por defecto.

## G3-M3

> “Si al presionar el pulsador se lee LOW, el circuito está mal.”

Corrección:

> Con `INPUT_PULLUP`, leer LOW al presionar es un comportamiento esperado cuando el pulsador conecta la entrada a GND.

## G3-M4

> “Pull-up y pull-down son exactamente lo mismo.”

Corrección:

> Ambas ayudan a mantener una entrada en un estado definido, pero establecen estados por defecto diferentes.

---

# 37. Contexto del Asistente en G3

Contexto equivalente a:

```text
module: gpio
level: G3
objective: stable_gpio_input
current_concept: pullup_pulldown
input_mode: <input | input_pullup | equivalent>
selected_pin: <optional>
button_state: <optional>
expected_reading: <optional>
recent_error: <optional>
```

Puede explicar:

- entrada flotante;
- pull-up;
- pull-down;
- `INPUT_PULLUP`;
- por qué libre = HIGH;
- por qué presionado = LOW;
- fragmento de código;
- por qué una lectura puede ser inestable.

Durante una actividad, preferir inicialmente pistas antes de revelar la respuesta final.

---

# 38. Lógica de recuperación común G1–G3

Reutilizar el patrón introducido en S1/S2.

Flujo recomendado:

```text
actividad inicial
     ↓
correcta → feedback → continuar
     ↓
incorrecta
     ↓
feedback específico
     ↓
actividad equivalente
     ↓
si vuelve a fallar
     ↓
recuperación interactiva
     ├── revisar concepto
     ├── manipular visual
     └── consultar Asistente opcional
     ↓
comprobación final
     ↓
continuar
```

Estados mínimos ya existentes o equivalentes:

```text
not_started
in_progress
completed
completed_with_support
```

No usar el número de intentos como calificación experimental.

No bloquear indefinidamente el acceso al contenido siguiente.

---

# 39. Relación con el pretest/postest

GPIO debe trabajar capacidades relacionadas con:

- reconocer entrada/salida;
- aplicar entrada/salida según una situación;
- interpretar una salida activa en LOW;
- interpretar `INPUT_PULLUP`;
- comprender la función de pull-up/pull-down.

Pero Codex NO debe:

- copiar preguntas exactas del pretest;
- reutilizar exactamente los mismos distractores;
- mostrar las preguntas experimentales dentro del entorno;
- diseñar el nivel como entrenamiento para responder el instrumento.

La relación debe ser:

```text
Constructo evaluado
      ↑
Objetivo instruccional
      ↑
Interacción / práctica / comprobación
```

---

# 40. Pinout como selector en GPIO

La selección de pin dentro de prácticas GPIO debe, cuando sea técnicamente viable con la arquitectura actual, utilizar el **pinout interactivo** en lugar de un listbox genérico.

Requisitos:

- resaltar únicamente capacidades relevantes a la práctica;
- permitir hover/click;
- explicar por qué un pin no es compatible;
- no saturar al estudiante con funciones irrelevantes;
- usar la misma fuente de verdad técnica que el sistema ya utiliza para validación;
- no duplicar un nuevo catálogo de pines solo para G1–G3.

Si integrar el pinout requiere una refactorización importante, Codex debe realizar la mínima modificación segura y documentarla en el informe.

---

# 41. Fuente única de estado

Para cada práctica GPIO, los valores deben provenir de un estado coherente compartido.

Por ejemplo:

```text
PracticeState
   ├── pin seleccionado
   ├── modo input/output
   ├── estado HIGH/LOW
   ├── pull-up/pull-down
   ├── visualización
   ├── validación
   ├── código
   └── contexto del Asistente
```

Evitar que la visualización muestre un valor distinto al configurador o al código.

---

# 42. Compatibilidad con GPIO existente

El sistema ya posee GPIO previo a esta nueva matriz.

Codex debe:

1. inspeccionar qué partes son reutilizables;
2. preservar lógica técnica válida;
3. reemplazar o adaptar la experiencia instruccional antigua cuando contradiga G1–G3;
4. evitar mantener dos flujos GPIO paralelos visibles al estudiante;
5. migrar progreso/rutas de forma mínima y segura;
6. no borrar código útil sin confirmar que dejó de usarse;
7. documentar cualquier legacy que quede temporalmente.

No asumir que “GPIO Nivel I/II/III” actual coincide automáticamente con G1/G2/G3.

---

# 43. Texto visible y nomenclatura GPIO

Preferir etiquetas consistentes:

```text
GPIO
G1 · Entrada y salida digital
G2 · HIGH, LOW y comportamiento del circuito
G3 · Entradas estables
```

En actividades:

```text
Veamos si lo entendiste
```

No usar como etiqueta principal:

```text
Mini evaluación
Examen
Prueba
```

El concepto académico interno puede seguir siendo “comprobación formativa”.

---

# 44. No crear dependencia obligatoria del Asistente

Cada nivel debe poder completarse utilizando:

- contenido textual;
- visualización;
- interacción;
- feedback determinístico;
- actividades;
- validaciones.

El Asistente debe aparecer como opción adicional.

Si el backend/LLM falla, no debe romper:

- navegación;
- avance;
- actividad;
- validación;
- práctica;
- contenido.

---

# 45. Tests obligatorios de esta iteración

## 45.1. Preservar regresiones previas

Deben continuar pasando los tests ya agregados para:

- ADC2 bloqueado;
- ADC1 válido;
- prioridad del pin;
- `code + field`;
- contexto signals.

## 45.2. Backend

Agregar tests donde exista lógica backend nueva o modificada para GPIO/Asistente.

Como mínimo, si la arquitectura lo permite, cubrir:

- pin incompatible rechazado de forma coherente;
- pin válido aceptado;
- contexto del Asistente acepta `gpio/G1`, `gpio/G2`, `gpio/G3`;
- ausencia del modelo local no rompe una respuesta básica si existe fallback por reglas;
- reglas de misconceptions/contexto no mezclan conceptos de otro nivel de forma evidente.

## 45.3. Frontend

Si sigue sin existir framework frontend de tests, no introducir una infraestructura enorme solo para cumplir formalmente.

Pero:

- mantener lógica de actividades separada de componentes visuales;
- mantener TypeScript sin errores;
- centralizar evaluación de respuestas de G1/G2/G3 en funciones puras cuando sea razonable;
- reutilizar la arquitectura `activityLogic` o equivalente de S1/S2 si es adecuada.

## 45.4. Build y smoke tests

Ejecutar obligatoriamente:

```bash
npm run build
```

Ejecutar la suite backend real del proyecto.

Ejecutar `compileall` o equivalente si ya se usa.

Levantar Uvicorn y comprobar endpoints relevantes si procede.

Realizar smoke test manual o automatizado de:

- abrir S1;
- abrir S2;
- entrar a G1;
- completar avance G1 → G2 → G3;
- abrir Asistente;
- simular modelo local no disponible;
- confirmar que la ruta sigue funcionando.

---

# 46. Revisión visual mínima obligatoria

La iteración anterior no realizó E2E visual en navegador. Para esta iteración, realizar al menos una revisión visual manual del flujo si el entorno disponible lo permite.

Verificar especialmente:

- que el texto nuevo S1/S2 no sature;
- que las visualizaciones sigan visibles sin scroll excesivo;
- que el pinout sea usable;
- que las flechas/diagramas G1 sean comprensibles;
- que G2 muestre claramente conexión + estado + efecto;
- que G3 muestre claramente pulsador + polarización + lectura;
- que “Asistente” reemplace los textos visibles de “Tutor”;
- que no queden labels mezclados “Tutor/Asistente” en una misma experiencia.

Documentar cualquier limitación visual no resuelta.

---

# 47. No modificar todavía

No editar:

- pretest;
- postest;
- resultados del pretest;
- fichas de juicio de expertos;
- documento de grado;
- metodología académica;
- análisis estadístico;
- títulos académicos definitivos.

El objetivo de esta iteración es software + contenido instruccional ya definido.

---

# 48. Criterios de aceptación — S1/S2

La corrección S1/S2 se acepta si:

- [ ] S1 conserva sus interacciones actuales;
- [ ] S1 contiene “Concepto esencial” suficiente;
- [ ] S1 contiene síntesis de lo observado;
- [ ] S2 conserva sus interacciones actuales;
- [ ] S2 contiene “Concepto esencial” suficiente;
- [ ] S2 contiene síntesis de lo observado;
- [ ] no se convierten en páginas de teoría extensa;
- [ ] siguen funcionando las actividades y reintentos;
- [ ] el avance previo no se rompe.

---

# 49. Criterios de aceptación — cambio Tutor → Asistente

Se acepta si:

- [ ] el usuario ve “Asistente”, no “Tutor inteligente”, en el flujo principal;
- [ ] no existen textos visibles contradictorios relevantes;
- [ ] el Asistente es opcional;
- [ ] el sistema sigue funcionando si el LLM/modelo local no responde;
- [ ] las preguntas fuera de dominio reciben respuesta breve y redirección;
- [ ] no se usa LLM para decidir aprobación de niveles;
- [ ] no se realiza una refactorización interna riesgosa solo por renombrado.

---

# 50. Criterios de aceptación — G1

G1 se acepta si:

- [ ] explica entrada vs salida mediante dirección de información;
- [ ] contiene texto conceptual breve;
- [ ] contiene interacción LED/salida;
- [ ] contiene interacción pulsador/entrada;
- [ ] utiliza pinout como selector o justifica técnicamente por qué no se pudo en esta iteración;
- [ ] muestra relación configuración ↔ código;
- [ ] tiene al menos 5 microactividades disponibles;
- [ ] contempla G1-M1, G1-M2 y G1-M3;
- [ ] tiene feedback y recuperación;
- [ ] el Asistente recibe contexto de G1;
- [ ] no introduce pull-up como contenido central.

---

# 51. Criterios de aceptación — G2

G2 se acepta si:

- [ ] explica que HIGH/LOW no equivalen universalmente a encendido/apagado;
- [ ] contiene dos configuraciones conceptuales active-high/active-low;
- [ ] usa predicción antes de revelar resultado;
- [ ] visualiza estado GPIO + conexión + estado del componente;
- [ ] relaciona `gpio_set_level(..., 0/1)` con LOW/HIGH, no con apagar/encender universal;
- [ ] tiene al menos 4 microactividades;
- [ ] contempla G2-M1, G2-M2 y G2-M3;
- [ ] el Asistente da pistas contextuales;
- [ ] reutiliza hardware/infraestructura de G1 cuando sea razonable.

---

# 52. Criterios de aceptación — G3

G3 se acepta si:

- [ ] explica entrada flotante sin simulación exagerada;
- [ ] explica pull-up y pull-down;
- [ ] explica `INPUT_PULLUP`;
- [ ] muestra libre → HIGH y presionado → LOW para la práctica principal;
- [ ] incluye práctica con pulsador `INPUT_PULLUP` o equivalente técnicamente correcto;
- [ ] tiene al menos 5 microactividades;
- [ ] contempla G3-M1, G3-M2, G3-M3 y G3-M4;
- [ ] puede cerrar con una integración pulsador → LED;
- [ ] el Asistente recibe contexto de G3;
- [ ] no introduce debounce/interrupciones como nuevo tema principal.

---

# 53. Criterios de aceptación generales

La iteración completa se acepta si:

- [ ] la ruta flexible sigue funcionando;
- [ ] S1 → S2 → G1 → G2 → G3 es navegable;
- [ ] no se crean niveles hardcodeados globalmente a exactamente 3;
- [ ] no se rompen ADC/PWM existentes;
- [ ] ADC2 continúa bloqueado;
- [ ] el pin de práctica sigue teniendo prioridad contextual;
- [ ] la UI no muestra placeholders experimentales;
- [ ] el build frontend pasa;
- [ ] los tests backend pasan;
- [ ] se agregan tests razonables para los cambios;
- [ ] se realiza una revisión visual mínima;
- [ ] se documentan limitaciones y deuda técnica restante.

---

# 54. Protocolo de trabajo esperado para Codex

Antes de editar:

1. inspeccionar el estado actual del repositorio;
2. leer los archivos de S1/S2 y la implementación GPIO existente;
3. identificar qué componentes pueden reutilizarse;
4. identificar riesgos de regresión;
5. definir el plan de cambios mínimo.

Durante la implementación:

1. aplicar primero el parche conceptual S1/S2;
2. aplicar el cambio visible Tutor → Asistente;
3. construir/adaptar G1;
4. verificar;
5. construir G2;
6. verificar;
7. construir G3;
8. verificar;
9. ejecutar tests/build;
10. realizar smoke/revisión visual.

No hacer una reescritura total del frontend/backend salvo que exista una razón técnica demostrable.

---

# 55. Informe final obligatorio de Codex

Al terminar, entregar un resumen que incluya:

## Resultado

- qué se implementó;
- qué flujo quedó disponible;
- qué cambió en S1/S2;
- qué cambió de Tutor → Asistente.

## Implementación principal

Listar archivos modificados con una frase de propósito por archivo.

## Verificación

Indicar resultados de:

- build frontend;
- tests backend;
- typecheck;
- smoke tests;
- revisión visual/manual;
- fallback del Asistente sin LLM si pudo probarse.

## Decisiones técnicas

Explicar brevemente:

- cómo reutilizó/refactorizó GPIO anterior;
- cómo modeló G1/G2/G3;
- cómo evitó estados duplicados;
- cómo integró pinout como selector;
- cómo implementó actividades y recuperación;
- cómo manejó el renombrado Tutor → Asistente.

## Limitaciones/deuda técnica

Listar explícitamente:

- cualquier label viejo que quede internamente;
- cualquier parte de GPIO legacy aún presente;
- actividades que requieran revisión visual adicional;
- práctica física que no pudo verificarse;
- tests que aún falten;
- cualquier dependencia de la versión ESP-IDF que deba congelarse después.

---

# 56. Regla final

Si durante la implementación existe una contradicción entre:

1. la interfaz anterior;
2. el código legacy;
3. el diseño pedagógico definido en este documento;

la prioridad es:

```text
1. seguridad y corrección técnica
2. diseño pedagógico de este documento
3. estabilidad de la arquitectura actual
4. compatibilidad visual con el flujo antiguo
```

No conservar una decisión pedagógica antigua únicamente porque ya estaba programada.

Si surge una decisión pedagógica no definida aquí y que pueda modificar el contenido, Bloom, la secuencia o el alcance, **no asumirla**: documentarla como pendiente en el informe final en lugar de inventarla.
