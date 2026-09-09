# CODEX — INSTRUCCIONES DE ITERACIÓN PWM P1–P3

## 0. Propósito de esta iteración

Implementar el módulo didáctico **PWM** completo, compuesto por los niveles **P1, P2 y P3**, integrándolo en la ruta instruccional ya existente:

**S1 → S2 → G1 → G2 → G3 → A1 → A2 → A3 → P1 → P2 → P3**

Esta iteración debe respetar las decisiones pedagógicas, metodológicas y técnicas ya consolidadas en las iteraciones anteriores.

La prioridad no es agregar funcionalidades nuevas fuera del alcance, sino convertir la matriz instruccional de PWM en una implementación coherente con el resto del entorno.

---

# 1. Contexto actualizado del proyecto

El producto debe entenderse como un:

> **Entorno didáctico de apoyo para la enseñanza de señales y periféricos GPIO, ADC y PWM del ESP32.**

El entorno completo constituye la intervención educativa.

El **Asistente inteligente contextual** es únicamente un recurso complementario.

Por tanto:

- no debe ser obligatorio utilizar el Asistente;
- el flujo debe funcionar sin Ollama;
- el LLM no debe ser crítico para completar actividades;
- el Asistente no certifica aprendizaje;
- el Asistente no decide si el estudiante aprueba un nivel;
- reglas, contexto y conocimiento estructurado deben permitir respuestas básicas cuando el LLM no esté disponible;
- las etiquetas visibles deben seguir mostrando **“Asistente”**, no “Tutor”;
- no realizar una refactorización riesgosa de nombres internos `Tutor*`, `/api/tutor`, `tutor_*`, etc., salvo que sea estrictamente necesario para esta iteración.

El entorno no reemplaza al docente o facilitador. Durante la intervención formal podrá existir explicación, retroalimentación y síntesis humana al terminar cada tema.

---

# 2. Alcance estricto

## Esta iteración SÍ debe:

1. Implementar **P1, P2 y P3**.
2. Incorporar contenido conceptual breve y suficiente en cada nivel.
3. Integrar visualizaciones interactivas.
4. Incorporar actividades formativas variadas.
5. Reutilizar el motor común de recuperación y `completed_with_support`.
6. Reutilizar prácticas y componentes existentes cuando sea razonable.
7. Garantizar una única fuente de estado para los parámetros PWM.
8. Implementar la integración didáctica **ADC → PWM** en P3.
9. Mantener el Asistente contextual por nivel.
10. Integrar PWM en la ruta de aprendizaje y progreso.
11. Mantener compatibilidad con los módulos anteriores.
12. Añadir pruebas de regresión y verificaciones de esta iteración.

## Esta iteración NO debe:

- agregar UART, I2C, DAC, Wi‑Fi, timers u otros periféricos;
- convertir el sistema en un IDE;
- implementar un editor libre de código;
- implementar RAG complejo;
- implementar flashing si aún no existe;
- reescribir la arquitectura completa del Asistente;
- modificar pretest o postest;
- modificar documentos académicos;
- introducir control PID o teoría avanzada de control;
- ampliar el contenido de FreeRTOS;
- introducir cálculos complejos de temporización LEDC;
- inventar requisitos pedagógicos no descritos aquí.

Si surge una decisión pedagógica no definida en este archivo, **documentarla como pendiente y no inventarla**.

---

# 3. Principios obligatorios de diseño

## 3.1. La pedagogía manda sobre la interfaz

No adaptar los objetivos del nivel a componentes viejos si eso desvirtúa la intención pedagógica.

La secuencia general de cada nivel debe conservar el patrón:

**Qué aprenderás → Concepto esencial → Exploración/interacción → Qué acabas de observar → Práctica → Veamos si lo entendiste → recuperación/apoyo**

No es obligatorio que cada pantalla tenga exactamente esos encabezados si la UX actual ya posee una estructura equivalente, pero el contenido debe existir.

## 3.2. Fuente única de estado

Este es un requisito crítico.

Si el estudiante configura:

- frecuencia;
- duty;
- resolución;
- pin PWM;
- parámetros ADC de P3;

los mismos valores deben alimentar:

- configuración;
- visualización;
- explicación;
- práctica;
- validación;
- código generado;
- trazabilidad;
- contexto del Asistente.

No se aceptan estados paralelos que puedan producir inconsistencias.

Ejemplo de error prohibido:

> configuración PWM = 5000 Hz / 50 %  
> visualización = 1000 Hz / 60 %

## 3.3. Continuidad conceptual

PWM no debe aparecer como tema aislado.

Debe enlazar explícitamente:

- P1 con S1/S2: PWM sigue siendo una señal digital;
- P3 con ADC A1–A3: una lectura ADC se utiliza como información de entrada para modificar PWM.

## 3.4. Complejidad progresiva

### P1
Solo debe protagonizar **duty cycle**.

### P2
Introduce y diferencia **duty, frecuencia y resolución**.

### P3
Integra **ADC → transformación → PWM → LED**.

No presentar desde P1 todos los parámetros LEDC simultáneamente como contenido principal.

---

# 4. Nivel P1 — PWM y ciclo de trabajo

## 4.1. Objetivo observable

> **Diferenciar una señal PWM de una señal analógica continua e interpretar cómo el ciclo de trabajo modifica la proporción de tiempo que la señal permanece en estado HIGH.**

## 4.2. Taxonomía de Bloom

Principalmente:

- **Comprender**
- **Aplicar**

Capacidades esperadas:

- diferenciar PWM de señal analógica;
- interpretar duty cycle;
- modificar duty;
- predecir cambios en tiempo HIGH/LOW;
- relacionar duty con un efecto observable básico.

## 4.3. Contenido conceptual obligatorio

### Concepto esencial — ¿Qué es PWM?

Debe explicarse, con lenguaje adecuado para estudiantes BTH, una idea equivalente a:

> La modulación por ancho de pulso (PWM) permite controlar ciertos efectos mediante una señal digital que alterna rápidamente entre HIGH y LOW. A diferencia de una señal analógica continua, el GPIO no adopta todos los valores intermedios de tensión. Lo que se modifica es cuánto tiempo permanece la señal activa dentro de cada ciclo.

### Ciclo de trabajo

Debe explicarse:

- duty se expresa normalmente como porcentaje;
- 25 % significa aproximadamente una cuarta parte del ciclo en HIGH;
- 50 % significa mitad del ciclo en HIGH;
- 75 % significa mayor tiempo en HIGH;
- PWM sigue siendo digital.

### Idea crítica

Debe aparecer explícitamente:

> **Un duty del 50 % no significa que el pin permanezca de forma constante en un voltaje intermedio.**

## 4.4. Qué NO debe introducir P1 como contenido principal

No desarrollar todavía:

- resolución PWM;
- canales/timers LEDC;
- cálculo raw;
- relación frecuencia-resolución;
- fórmulas de temporización;
- ADC→PWM;
- DAC;
- filtrado PWM;
- equivalencias absolutas entre PWM y tensión analógica.

## 4.5. Interacción principal

Implementar un control de duty, preferentemente tipo slider.

Ejemplo conceptual:

`0 % ─────────●──────── 100 %`

Al moverlo, deben cambiar de forma sincronizada:

- porcentaje;
- anchura de pulsos;
- proporción HIGH/LOW;
- visualización del LED;
- explicación breve;
- estado usado por práctica/código/Asistente cuando corresponda.

### Visuales esperados

25 %, 50 % y 75 % deben distinguirse visualmente.

Ejemplo conceptual:

```text
25 %
HIGH ┌─┐       ┌─┐
     │ │       │ │
LOW ─┘ └───────┘ └──────

50 %
HIGH ┌────┐    ┌────┐
     │    │    │    │
LOW ─┘    └────┘    └────

75 %
HIGH ┌──────┐  ┌──────┐
     │      │  │      │
LOW ─┘      └──┘      └──
```

## 4.6. Predicción antes de observar

Incluir una actividad de predicción semejante a:

> “Si aumentamos el duty de 20 % a 80 %, ¿qué ocurrirá con el tiempo que la señal permanece en HIGH?”

Luego permitir comprobarlo mediante la interacción.

Patrón deseado:

**Predicción → interacción → observación → explicación**

## 4.7. Visualización del LED

Puede utilizarse un LED virtual para mostrar el efecto didáctico del duty.

No afirmar:

> 50 % duty = exactamente 50 % del brillo perceptual.

Usar redacción prudente:

> “En esta práctica, un duty mayor suele producir un mayor brillo percibido.”

## 4.8. “Qué acabas de observar”

Debe existir una síntesis equivalente a:

> Al aumentar el duty cycle, cada ciclo permanece durante una mayor proporción de tiempo en HIGH. La señal continúa alternando entre HIGH y LOW; lo que cambia es la duración relativa de ambos estados. Por ello, PWM no debe confundirse con una salida analógica continua.

## 4.9. Práctica P1

Práctica física/conceptual:

> **LED controlado mediante PWM**

Reutilizar componentes existentes cuando sea posible:

- ESP32;
- LED;
- resistencia;
- protoboard;
- cables.

En P1:

- frecuencia preconfigurada;
- resolución preconfigurada;
- pin válido;
- **duty como parámetro protagonista**.

Flujo sugerido:

1. seleccionar/configurar práctica;
2. observar pin;
3. modificar duty;
4. visualizar señal;
5. validar;
6. generar código;
7. observar trazabilidad;
8. comprobar el LED cuando el hardware/flashing esté disponible.

No bloquear la iteración si todavía no existe flashing.

## 4.10. Actividades formativas P1

Crear aproximadamente **5 actividades** distintas.

### P1-A — Identificación visual
Seleccionar cuál señal representa aproximadamente un duty dado, por ejemplo 75 %.

### P1-B — Predicción
Si duty aumenta, determinar qué ocurre con el tiempo HIGH.

### P1-C — PWM vs analógica
Clasificar una representación PWM y una representación analógica.

### P1-D — Error conceptual
Evaluar:

> “PWM al 50 % mantiene permanentemente el GPIO a la mitad de su tensión máxima.”

Debe ser incorrecto y requerir explicación/feedback.

### P1-E — Manipulación
Ajustar una señal hasta que permanezca aproximadamente tres cuartas partes del ciclo en HIGH.

No copiar preguntas del pretest/postest.

## 4.11. Misconceptions P1

Implementar soporte explícito para:

### P1-M1
> PWM es una señal analógica.

### P1-M2
> 50 % duty significa un estado intermedio entre HIGH y LOW.

### P1-M3
> Duty y frecuencia son lo mismo.

## 4.12. Contexto del Asistente P1

Debe poder recibir, según los contratos existentes, información equivalente a:

- módulo = PWM;
- nivel = P1;
- concepto actual = duty_cycle;
- duty actual;
- práctica;
- pin;
- error reciente;
- estado de validación cuando aplique.

Puede explicar:

- qué es PWM;
- qué es duty;
- diferencia PWM/analógico;
- relación básica con LED;
- interpretación de la señal.

No iniciar explicaciones avanzadas de timers/canales LEDC salvo pregunta expresa.

---

# 5. Nivel P2 — Duty, frecuencia y resolución

## 5.1. Objetivo observable

> **Diferenciar las funciones del ciclo de trabajo, la frecuencia y la resolución de una señal PWM, relacionando cada parámetro con su efecto sobre la representación y configuración de la señal.**

## 5.2. Bloom

- **Comprender**
- **Aplicar**

Capacidades:

- explicar duty;
- explicar frecuencia;
- explicar resolución;
- modificar parámetros;
- predecir qué característica cambia;
- interpretar configuraciones.

## 5.3. Contenido conceptual obligatorio

### Frecuencia

Explicar:

> La frecuencia indica cuántos ciclos completos de la señal PWM ocurren por segundo y se expresa en hertz (Hz).

Debe quedar claro:

> **frecuencia ≠ duty**

Cambiar frecuencia modifica la rapidez de repetición, no la proporción HIGH del ciclo.

### Resolución

Explicar:

> La resolución determina cuántos niveles o pasos están disponibles para ajustar el duty cycle.

Puede utilizarse un ejemplo como:

- 8 bits → 256 niveles;
- 10 bits → 1024 niveles;

siempre que sea coherente con la configuración técnica soportada por la práctica.

### Tabla conceptual recomendada

| Parámetro | Responde a |
|---|---|
| Duty | ¿Qué proporción del ciclo está HIGH? |
| Frecuencia | ¿Cuántos ciclos ocurren por segundo? |
| Resolución | ¿Con cuántos pasos puedo ajustar el duty? |

## 5.4. Relación frecuencia–resolución

No convertir P2 en una clase de cálculo LEDC.

Puede aparecer una nota breve:

> “Algunas combinaciones de frecuencia y resolución tienen límites técnicos en el ESP32; el entorno utiliza y valida configuraciones compatibles.”

El motor técnico debe encargarse de restricciones.

## 5.5. Interacción de frecuencia

Mantener duty fijo, por ejemplo 50 %, mientras cambia frecuencia.

La visualización debe mostrar:

- menor frecuencia → menos ciclos en una misma ventana temporal;
- mayor frecuencia → más ciclos;
- duty permanece igual.

Debe ser claramente visible que la proporción HIGH/LOW dentro de cada ciclo no cambia si duty no cambia.

## 5.6. Interacción de duty

Mantener frecuencia fija y modificar duty.

Debe reforzar:

- duty cambia proporción HIGH;
- frecuencia permanece fija.

## 5.7. Interacción de resolución

Mostrar que mayor resolución proporciona más pasos posibles para el ajuste.

No afirmar:

- más resolución = más brillo;
- más resolución = más voltaje;
- más resolución = más frecuencia.

## 5.8. Requisito crítico de sincronización

Si el estado es:

- `frequency_hz = 5000`
- `duty_percent = 50`
- `resolution_bits = 10`

esos mismos valores deben reflejarse en:

- configurador;
- visualización;
- explicación;
- práctica;
- validación;
- código generado;
- trazabilidad;
- Asistente.

No mantener estados duplicados si pueden divergir.

## 5.9. Práctica P2

Reutilizar el mismo LED.

### Experimento A
Frecuencia fija, variar duty.

### Experimento B
Duty fijo, variar frecuencia.

### Experimento C
Modificar resolución y observar:

- cantidad de niveles;
- valor raw;
- configuración;
- código/trazabilidad.

No prometer diferencias visibles de brillo por resolución.

## 5.10. Aclaración técnica obligatoria

No enseñar:

> mayor frecuencia = mayor brillo

ni:

> menor frecuencia = menor brillo

La frecuencia controla principalmente la rapidez de repetición.

Puede mencionarse que frecuencias suficientemente bajas pueden hacer perceptible el parpadeo, pero no debe ser el objetivo principal.

## 5.11. Actividades formativas P2

Crear aproximadamente **5 actividades**.

### P2-A
“Quiero aumentar la proporción de tiempo en HIGH. ¿Qué parámetro modifico?”

Respuesta: duty.

### P2-B
Dos señales tienen igual duty, pero una completa más ciclos por segundo. Identificar frecuencia.

### P2-C
Identificar qué parámetro determina la cantidad de pasos para ajustar duty.

Respuesta: resolución.

### P2-D
Comparar dos señales con igual duty y distinta frecuencia. Identificar qué característica permanece igual.

### P2-E
Evaluar:

> “Aumentar la frecuencia siempre aumenta el brillo del LED.”

Incorrecto.

## 5.12. Misconceptions P2

### P2-M1
> Duty y frecuencia significan lo mismo.

### P2-M2
> Más frecuencia significa necesariamente más brillo.

### P2-M3
> Más resolución significa mayor tensión.

### P2-M4
> Resolución indica cuántos ciclos por segundo produce PWM.

## 5.13. Contexto del Asistente P2

Información contextual útil:

- módulo;
- nivel;
- frecuencia;
- duty;
- resolución;
- valor raw de duty cuando exista;
- validación;
- práctica;
- error reciente.

Debe explicar especialmente:

- qué cambia al modificar duty;
- qué cambia al modificar frecuencia;
- qué significa resolución;
- por qué una combinación puede ser inválida.

No profundizar innecesariamente en timers/divisores.

---

# 6. Nivel P3 — Integración ADC → PWM

## 6.1. Objetivo observable

> **Aplicar la lectura de una entrada ADC para controlar proporcionalmente el ciclo de trabajo de una salida PWM e interpretar la relación entre entrada, procesamiento y salida física.**

## 6.2. Bloom

- **Aplicar**
- **Analizar básico**

Capacidades esperadas:

- relacionar ADC con duty;
- configurar una práctica integrada;
- interpretar la cadena entrada→salida;
- diagnosticar relaciones incoherentes;
- predecir comportamiento general.

Este es el nivel cognitivo más alto del recorrido, pero no debe convertirse en un proyecto complejo.

## 6.3. Concepto esencial obligatorio

Explicar una idea equivalente a:

> Una lectura ADC puede utilizarse como información de entrada para modificar otro periférico. En esta práctica, el valor leído desde un potenciómetro se transforma a un valor adecuado para controlar el duty de una salida PWM. De esta forma, una acción física de entrada puede producir un efecto observable en una salida.

## 6.4. Cadena visual central

Debe mostrarse claramente:

```text
Potenciómetro
     ↓
señal analógica
     ↓
    ADC
     ↓
lectura digital
     ↓
adaptación de escala
     ↓
 duty PWM
     ↓
   GPIO
     ↓
    LED
```

Esta relación debe ser uno de los elementos visuales principales del nivel.

## 6.5. Adaptación de escala

No enseñar una fórmula compleja como requisito central.

Mostrar conceptualmente:

```text
ADC
0 ─────────────── máximo

PWM duty
0 % ───────────── 100 %
```

Y:

- ADC bajo → duty bajo;
- ADC medio → duty medio;
- ADC alto → duty alto;

para una relación proporcional directa.

Si los rangos de ADC y PWM son distintos, explicar:

> el sistema adapta un rango al otro.

## 6.6. Interacción principal P3

Reutilizar potenciómetro virtual/físico.

Cuando cambia la entrada, deben actualizarse coherentemente:

- lectura ADC;
- porcentaje normalizado;
- duty PWM;
- señal PWM;
- indicador de LED;
- código/trazabilidad/contexto cuando corresponda.

Ejemplo conceptual:

```text
ENTRADA
ADC: 750 / 1023

TRANSFORMACIÓN
≈ 73 %

SALIDA
PWM duty: 73 %
```

No fijar necesariamente estos números si el estado/configuración real usa otros rangos.

## 6.7. Práctica integradora P3

Material previsto:

- ESP32;
- potenciómetro;
- LED;
- resistencia;
- protoboard;
- cables.

Reutilizar circuitos/componentes ya conocidos.

Flujo:

1. seleccionar pin ADC1;
2. seleccionar pin PWM;
3. validar ambos;
4. observar lectura del potenciómetro;
5. observar transformación;
6. observar duty resultante;
7. revisar código/trazabilidad;
8. ejecutar cuando el pipeline lo permita;
9. girar potenciómetro;
10. observar cambio del LED.

## 6.8. No presentar como control avanzado

No llamar a esta práctica:

- PID;
- realimentación;
- control automático avanzado.

Conceptualmente es:

> **entrada → transformación → salida**

## 6.9. Integración con A1–A3

Debe reutilizar:

- concepto de señal analógica;
- ADC1;
- pin compatible;
- canal;
- resolución cuando aplique;
- lectura raw.

No duplicar de forma innecesaria lógica que ya existe en el módulo ADC.

## 6.10. Integración con P1–P2

Debe reutilizar:

- pin PWM;
- frecuencia;
- resolución;
- duty;
- representación de señal;
- validaciones.

P3 no debe crear una implementación paralela distinta de PWM.

## 6.11. Actividades formativas P3

Crear aproximadamente **5 actividades**.

### P3-A — Ordenar proceso
Ordenar:

Potenciómetro → ADC → adaptación → PWM → LED.

### P3-B — Predicción
Si aumenta ADC en una relación directa, determinar qué debería ocurrir con duty.

### P3-C — Diagnóstico
ADC cambia, pero duty permanece fijo. Identificar que el problema conceptual está en la relación/transformación ADC→PWM.

### P3-D — Interpretación proporcional
Una lectura está aproximadamente a mitad del rango. Esperar duty cercano a 50 % en una relación directa.

### P3-E — Coherencia
Mostrar ADC alto + duty bajo y preguntar si es coherente con una relación proporcional directa.

## 6.12. Misconceptions P3

### P3-M1
> El ADC genera PWM directamente.

### P3-M2
> El potenciómetro genera la señal PWM.

### P3-M3
> El valor ADC siempre puede copiarse directamente al duty.

### P3-M4
> PWM convierte la lectura ADC en una señal analógica real.

## 6.13. Contexto del Asistente P3

Cuando sea posible, incluir:

- módulo;
- nivel;
- pin ADC;
- unidad/canal ADC;
- resolución ADC;
- raw ADC;
- pin PWM;
- frecuencia PWM;
- resolución PWM;
- duty;
- raw duty;
- validación;
- práctica;
- código generado;
- error reciente.

Puede explicar:

- relación ADC→PWM;
- adaptación de escala;
- por qué cambia el LED;
- diferencia entre entrada y salida;
- dónde aparece cada configuración en el código.

El Asistente sigue siendo opcional.

---

# 7. Actividades formativas y recuperación

Reutilizar el mecanismo común ya implementado en S1/S2, GPIO y ADC.

Patrón esperado:

```text
actividad inicial
      ↓
error
      ↓
feedback específico
      ↓
actividad equivalente
      ↓
segundo error
      ↓
recuperación interactiva / repaso
      ↓
Asistente opcional
      ↓
continuar
```

Estados:

- `completed`
- `completed_with_support`

No bloquear indefinidamente el acceso al siguiente nivel.

El Asistente nunca decide la aprobación.

---

# 8. Selección de pines

## PWM

Utilizar la fuente de pines ya consolidada, preferentemente `/api/pins` o el mecanismo backend vigente.

No volver a codificar manualmente un nuevo catálogo si puede reutilizarse.

El selector de pin debe:

- mostrar compatibilidad;
- impedir configuraciones inválidas;
- dar feedback educativo;
- alimentar práctica/código/Asistente.

## ADC en P3

Mantener:

- ADC1 como unidad válida para las prácticas;
- ADC2 visible si corresponde, pero no seleccionable/generable.

No reintroducir ADC2 por accidente.

---

# 9. Validación

La validación debe distinguir:

- pin;
- frecuencia;
- resolución;
- duty;
- combinaciones incompatibles.

Las reglas del Asistente deben continuar discriminando correctamente por `code + field` cuando aplique.

No usar mensajes genéricos si pueden confundirse entre parámetros.

---

# 10. Código y trazabilidad

## P1

Resaltar la relación:

- duty configurado;
- valor correspondiente en código.

## P2

Resaltar:

- frecuencia;
- resolución;
- duty.

## P3

Mostrar la cadena:

- lectura ADC;
- adaptación/normalización;
- duty PWM;
- configuración del pin PWM.

El objetivo no es enseñar cada API en detalle, sino permitir reconocer:

> “este parámetro que seleccioné aparece aquí en el código”.

---

# 11. ESP-IDF

Mantener la API existente si actualmente funciona.

No modernizar masivamente LEDC ni migrar APIs durante esta iteración salvo necesidad técnica real.

La versión exacta de ESP-IDF todavía debe fijarse antes de congelar la versión experimental.

Si una configuración conceptual no es técnicamente soportada por la API/versión actual:

1. no fingir compatibilidad;
2. limitar la práctica física;
3. mantener la explicación conceptual cuando sea válida;
4. documentar la limitación.

---

# 12. Navegación y progreso

La ruta visible debe quedar:

**S1 → S2 → G1 → G2 → G3 → A1 → A2 → A3 → P1 → P2 → P3**

Después de P3:

- mostrar cierre/finalización de la ruta;
- no agregar un nuevo periférico;
- no crear un “P4” sin especificación.

La ruta anterior legacy PWM puede conservarse internamente si eliminarla implica riesgo, pero no debe competir con P1–P3 en la navegación visible.

Agregar migración de progreso si existen estados históricos PWM I/II/III y resulta necesario.

---

# 13. Compatibilidad/regresión

No romper:

- S1/S2;
- G1/G2/G3;
- A1/A2/A3;
- prácticas GPIO;
- prácticas ADC;
- bloqueo ADC2;
- Asistente sin Ollama;
- migraciones existentes;
- generación de código ya funcional;
- validaciones previas;
- `completed_with_support`.

---

# 14. Pruebas mínimas exigidas

Crear pruebas específicas para la iteración PWM.

## Backend

Probar, como mínimo:

1. configuración PWM válida;
2. pin PWM inválido;
3. duty fuera de rango;
4. frecuencia fuera de rango o incompatible;
5. resolución válida/inválida según reglas actuales;
6. generación de código con parámetros correctos;
7. trazabilidad de duty/frecuencia/resolución;
8. contexto P1;
9. contexto P2;
10. contexto P3;
11. fallback del Asistente sin Ollama;
12. integración P3 ADC1→PWM;
13. ADC2 sigue bloqueado en P3.

No es obligatorio que sean exactamente 13 tests separados, pero sí cubrir estos casos.

---

# 15. Verificación frontend

Como todavía no existe una suite frontend formal completa, realizar al menos:

- `npm run build`;
- TypeScript sin errores;
- smoke visual en navegador;
- revisión P1;
- revisión P2;
- revisión P3;
- actividades;
- recuperación;
- navegación;
- sincronización de parámetros;
- pinout;
- Asistente;
- práctica integrada P3;
- código/trazabilidad.

Revisar en una resolución de escritorio equivalente a las utilizadas en iteraciones anteriores.

---

# 16. Criterios de aceptación

La iteración se considera terminada únicamente si:

- [ ] P1 está integrado en la ruta visible.
- [ ] P2 está integrado en la ruta visible.
- [ ] P3 está integrado en la ruta visible.
- [ ] P1 diferencia PWM de analógico.
- [ ] P1 permite manipular duty.
- [ ] P2 diferencia duty, frecuencia y resolución.
- [ ] La visualización PWM usa exactamente el estado configurado.
- [ ] No existen valores visuales independientes que contradigan la práctica.
- [ ] P3 integra ADC1 → adaptación → PWM.
- [ ] P3 reutiliza los conceptos/estado ADC en lugar de duplicarlos innecesariamente.
- [ ] ADC2 continúa bloqueado.
- [ ] Los pines inválidos no generan código.
- [ ] Hay actividades variadas en P1, P2 y P3.
- [ ] La recuperación sigue siendo no bloqueante.
- [ ] `completed_with_support` continúa funcionando.
- [ ] El Asistente funciona con y sin Ollama.
- [ ] El Asistente no decide la aprobación.
- [ ] La terminología visible sigue siendo “Asistente”.
- [ ] Se mantiene la generación/trazabilidad existente.
- [ ] Los módulos anteriores no presentan regresiones.
- [ ] `npm run build` finaliza correctamente.
- [ ] `compileall` finaliza correctamente.
- [ ] tests backend correctos.
- [ ] smoke HTTP correcto.
- [ ] smoke visual correcto.
- [ ] la ruta termina en P3 sin introducir contenido nuevo no solicitado.

---

# 17. Deuda técnica que NO debe distraer esta iteración

Puede permanecer documentada:

- nombres internos `Tutor*`;
- pinout global legacy si todavía existe;
- ausencia de flashing;
- ausencia de hardware físico real durante la verificación automática;
- API ESP-IDF/LEDC legacy;
- ausencia de suite frontend formal completa;
- deuda de accesibilidad;
- archivos de contenido legacy excluidos de la ruta.

No hacer refactorizaciones grandes únicamente para “limpiar” esas deudas durante P1–P3.

---

# 18. Informe esperado al finalizar

Entregar un informe Markdown con:

## Resultado
- ruta final;
- P1;
- P2;
- P3;
- actividades;
- Asistente;
- prácticas;
- migraciones.

## Implementación principal
Separar:

### Frontend
- archivos relevantes;
- componentes;
- contenido;
- estado;
- visualizaciones;
- actividades;
- navegación.

### Backend
- prácticas;
- validación;
- generación;
- trazabilidad;
- Asistente;
- tests.

## Verificación
Incluir:

- build;
- compileall;
- tests;
- JSON;
- HTTP;
- navegador;
- casos PWM válidos/inválidos;
- integración ADC→PWM;
- fallback sin Ollama.

## Decisiones técnicas
Indicar reutilización, migraciones, estado compartido, validación y cualquier decisión necesaria.

## Limitaciones y deuda técnica
Ser explícito.

---

# 19. Regla final

No ampliar el alcance.

La finalidad de esta iteración es cerrar el recorrido educativo:

**Señales → GPIO → ADC → PWM**

P3 representa el final del contenido instruccional principal de esta versión.

Después de esta iteración, el trabajo debe pasar a integración, revisión visual, pruebas, ESP-IDF/compilación, protocolo de intervención y congelamiento de la versión experimental, no a crear nuevos periféricos o niveles.
