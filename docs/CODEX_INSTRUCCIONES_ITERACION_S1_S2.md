# Instrucciones para Codex — Iteración de saneamiento + nuevo flujo instruccional S1/S2

## 0. Propósito de este documento

Este archivo define **qué debe implementar Codex en esta iteración y qué no debe asumir**.

El objetivo no es rediseñar todo el proyecto ni ampliar funcionalidades sin control. El objetivo es:

1. sanear incoherencias técnicas críticas del prototipo actual;
2. adaptar la arquitectura para soportar una ruta instruccional flexible;
3. implementar correctamente el nuevo bloque introductorio **Señales**, con los niveles **S1** y **S2**;
4. dejar un patrón reutilizable para los módulos posteriores GPIO, ADC y PWM;
5. mantener el sistema estable y verificable mediante tests y build.

**Regla principal:** el software debe adaptarse al diseño instruccional definido aquí. No se debe modificar el contenido pedagógico para acomodarlo a la arquitectura antigua.

---

# 1. Contexto actual del proyecto

El proyecto es un entorno didáctico local para estudiantes de 6.º de secundaria del área de Electrónica/BTH, orientado a trabajar conocimientos sobre:

- señales digitales;
- señales analógicas;
- GPIO;
- ADC;
- PWM.

La investigación actual utiliza un diseño **cuasi-experimental con pretest y postest**, con dos grupos naturales ya conformados:

- grupo de control: continúa con la enseñanza habitual del docente;
- grupo experimental: utiliza este entorno didáctico.

El software corresponde únicamente a la intervención del **grupo experimental**. No se debe construir una experiencia paralela para el grupo de control.

El tratamiento experimental es **el entorno didáctico completo como conjunto**. No se debe diseñar el sistema como si el tutor, RAG, pinout o generador de código fueran tratamientos independientes.

El pretest/postest mide conocimientos; las actividades internas del software son **comprobaciones formativas**, no el instrumento experimental principal.

---

# 2. Estado técnico conocido del sistema actual

La auditoría técnica previa identificó, entre otros, los siguientes puntos relevantes:

- frontend React + TypeScript + Vite;
- backend FastAPI + Python;
- prácticas definidas desde JSON;
- validación backend;
- plantillas Jinja2 para código ESP-IDF;
- tutor contextual con reglas + modelo local;
- contenido didáctico actual en frontend;
- navegación manual basada en estado, sin React Router;
- visualizaciones actuales desacopladas de algunos parámetros de práctica;
- niveles actuales rígidos y no completamente respaldados por prácticas reales;
- ADC2 actualmente puede provocar generación incorrecta;
- existen placeholders y ramas legacy;
- no existe una suite automatizada de tests suficiente.

No se debe asumir que la implementación actual representa la arquitectura definitiva.

---

# 3. Alcance exacto de ESTA iteración

## 3.1. Debe realizarse

### A. Saneamiento técnico mínimo

1. Bloquear ADC2 para las prácticas didácticas.
2. Corregir la prioridad del pin enviado al tutor:
   - si hay práctica activa, manda el pin de la práctica;
   - si no hay práctica activa, puede usarse el pin global del pinout.
3. Corregir reglas del tutor/validación que dependan únicamente del código genérico del error:
   - distinguir por `code + field` cuando corresponda.
4. Ocultar o retirar de navegación los placeholders visibles que no estén terminados.
5. Evitar que ramas legacy o datos duplicados condicionen el nuevo flujo.
6. Mantener el build actual funcionando.

### B. Modelo instruccional flexible

La arquitectura debe dejar de asumir rígidamente:

- exactamente 3 módulos;
- exactamente 3 niveles por módulo;
- que todos los niveles tienen una práctica física;
- que toda comprobación es una sola pregunta de opción múltiple.

Debe soportar al menos esta ruta futura:

```text
Señales
  ├── S1
  └── S2
GPIO
  ├── G1
  ├── G2
  └── G3
ADC
  ├── A1
  ├── A2
  └── A3
PWM
  ├── P1
  ├── P2
  └── P3
```

En esta iteración se implementan **solo S1 y S2** de forma completa.

### C. Nuevo módulo/bloque introductorio "Señales"

Debe implementarse:

- entrada al bloque Señales;
- nivel S1;
- nivel S2;
- interacción real;
- visualización;
- comprobación formativa;
- retroalimentación;
- integración básica con tutor contextual;
- avance de S1 a S2 y de S2 hacia el siguiente bloque futuro (GPIO), sin necesidad de implementar GPIO nuevo en esta iteración.

---

# 4. Fuera de alcance de ESTA iteración

No implementar todavía:

- RAG completo;
- embeddings;
- vector store;
- grafo avanzado;
- reescritura completa del tutor;
- historial conversacional largo;
- compilación ESP-IDF desde la interfaz;
- flashing;
- monitor serial completo;
- nueva telemetría experimental avanzada;
- dashboards docentes;
- gestión de estudiantes;
- autenticación;
- cuentas de usuario;
- periféricos adicionales;
- UART;
- I2C;
- DAC;
- Wi-Fi;
- MQTT;
- nuevas prácticas GPIO/ADC/PWM fuera de correcciones necesarias.

No ampliar el alcance por iniciativa propia.

---

# 5. Principios de arquitectura a respetar

## 5.1. Fuente de verdad del estado

Cuando un parámetro tenga representación visual, configuración y efecto técnico, debe existir una **única fuente de estado**.

Ejemplo futuro para PWM:

```text
PracticeState
   ├── configurador
   ├── visualización
   ├── validación
   ├── código
   └── contexto tutor
```

No se aceptan estados independientes que puedan mostrar valores contradictorios.

Aunque S1/S2 todavía no usan prácticas hardware parametrizables, el patrón de componentes nuevos debe prepararse con esta filosofía.

## 5.2. Backend = verdad técnica

Cuando exista información técnica compartida, preferir que el backend sea la fuente de verdad.

Evitar duplicaciones innecesarias de:

- pines;
- restricciones;
- defaults técnicos;
- capacidades del hardware.

No hacer una migración masiva si no es necesaria para S1/S2, pero no introducir nuevas duplicaciones.

## 5.3. Frontend = experiencia instruccional

El frontend define:

- secuencia;
- presentación;
- interacción;
- visuales;
- microactividades;
- feedback visible.

## 5.4. Tutor = apoyo, no juez

El tutor puede:

- explicar;
- dar pistas;
- corregir conceptos erróneos;
- contextualizar;
- orientar.

El tutor NO debe:

- decidir resultados experimentales;
- certificar aprendizaje;
- aprobar/reprobar al estudiante;
- generar soluciones ilimitadas por fuera del alcance.

---

# 6. Diseño instruccional general del nuevo flujo

Cada nivel debe seguir, cuando corresponda, una secuencia similar:

```text
Situación inicial
      ↓
Predicción / activación
      ↓
Interacción
      ↓
Observación
      ↓
Explicación breve
      ↓
Aplicación
      ↓
"Veamos si lo entendiste"
      ↓
Feedback / apoyo tutor
      ↓
Avance
```

No convertir cada nivel en una página de texto seguida de un examen.

**Hacer/observar primero y explicar después** siempre que el contenido lo permita.

---

# 7. Taxonomía de Bloom y alcance cognitivo

El pretest/postest fue construido tomando en cuenta criterios cognitivos. El entorno debe trabajar las mismas capacidades, sin copiar las preguntas del instrumento.

Para S1/S2 el alcance cognitivo es:

- **Comprender**;
- interpretar;
- diferenciar;
- clasificar.

No introducir objetivos de crear/evaluar diseñando circuitos complejos.

Las actividades internas deben estar alineadas con esos procesos cognitivos.

---

# 8. ESPECIFICACIÓN PEDAGÓGICA EXACTA — S1

## 8.1. Identificador

```text
S1
```

## 8.2. Nombre sugerido

**Señales digitales y analógicas**

## 8.3. Objetivo observable

> Diferenciar una señal digital de una señal analógica a partir de su comportamiento y representación.

## 8.4. Nivel cognitivo

**Comprender**

Acciones esperadas:

- reconocer;
- diferenciar;
- clasificar.

## 8.5. Conceptos que SÍ deben enseñarse

### Señal digital

- utiliza estados discretos;
- puede permanecer estable en HIGH o LOW;
- no necesita estar cambiando continuamente para seguir siendo digital.

### Señal analógica

- puede variar progresivamente dentro de un rango;
- representa una magnitud física/eléctrica que puede tomar valores intermedios dentro de ese rango.

## 8.6. Conceptos que NO deben introducirse todavía en profundidad

- ADC1/ADC2;
- canales ADC;
- resolución ADC configurable;
- PWM detallado;
- frecuencia PWM;
- duty cycle;
- código ESP-IDF;
- CMake;
- FreeRTOS.

S1 es una introducción conceptual.

---

# 9. Experiencia de usuario S1

## 9.1. Apertura

No comenzar con un bloque largo de teoría.

Mostrar dos experiencias manipulables.

### Señal A — digital

Control sencillo:

```text
[ LOW ]   [ HIGH ]
```

La visualización debe responder inmediatamente al estado elegido.

### Señal B — analógica

Control tipo slider:

```text
0.0 V  ─────────●─────────  3.3 V
```

El valor mostrado debe cambiar de forma continua/progresiva.

Ejemplos de valores visibles:

```text
0.3 V
0.8 V
1.7 V
2.5 V
3.1 V
```

## 9.2. Pregunta inicial sugerida

> ¿Qué diferencia notas entre ambas señales?

No debe calificarse como evaluación principal.

Puede ser una activación breve o una invitación a observar.

## 9.3. Visualización digital

Debe representar estados discretos HIGH/LOW.

Representación conceptual:

```text
HIGH   ┌───────┐       ┌────
       │       │       │
LOW ───┘       └───────┘
```

No tiene que copiar exactamente ASCII; debe implementarse con SVG/CSS/canvas u otra opción existente consistente con la UI actual.

## 9.4. Visualización analógica

Debe representar variación progresiva.

Representación conceptual:

```text
       ╭──╮
    ╭──╯  ╰╮
───╯        ╰────╮
                 ╰──
```

Debe responder al slider.

## 9.5. Mensajes breves que sí pueden aparecer

Para digital:

> Una señal digital utiliza estados discretos. Puede permanecer en HIGH o LOW durante un intervalo y seguir siendo digital.

Para analógica:

> Una señal analógica puede variar progresivamente y tomar valores intermedios dentro de un rango.

No añadir párrafos extensos.

---

# 10. Misconceptions obligatorias S1

El sistema/tutor debe estar preparado para corregir al menos estas concepciones erróneas.

## S1-M1

> "Una señal digital siempre tiene que estar cambiando entre HIGH y LOW."

Corrección conceptual esperada:

> Una señal sigue siendo digital aunque permanezca en HIGH o LOW durante un periodo; lo que la caracteriza son sus estados discretos, no que esté cambiando continuamente.

## S1-M2

> "Analógico significa cualquier valor numérico."

Corrección conceptual esperada:

> Un número mostrado por un programa puede ser una representación digital. Una señal analógica se refiere a una magnitud física o eléctrica que puede variar dentro de un rango continuo.

Codex no debe inventar nuevas misconceptions en esta iteración salvo que sean solo labels técnicos sin contenido pedagógico adicional.

---

# 11. "Veamos si lo entendiste" — S1

No usar exactamente preguntas del pretest/postest.

Debe existir un banco sencillo con al menos estas tres microactividades.

## S1-A1 — Clasificación visual

Mostrar varias representaciones y pedir:

> Selecciona las que correspondan a señales digitales.

Debe haber más de una representación y al menos dos elementos a clasificar.

## S1-A2 — Predicción conceptual

Situación:

> Una señal permanece en HIGH durante 5 segundos.

Pregunta:

> ¿Deja de ser digital porque no está cambiando?

Respuesta esperada:

```text
No
```

Después debe mostrarse una explicación breve relacionada con S1-M1.

## S1-A3 — Manipulación

Instrucción:

> Ajusta el control para representar una señal analógica de aproximadamente 2 V.

Debe aceptar una tolerancia razonable, no exigir un valor exacto de punto flotante.

Ejemplo de tolerancia aceptable:

```text
1.8 V a 2.2 V
```

La tolerancia exacta puede centralizarse en configuración.

---

# 12. Lógica de avance S1

No implementar un bloqueo infinito.

Flujo recomendado:

```text
actividad
  ↓
correcta → feedback positivo → permite avanzar

incorrecta
  ↓
feedback breve
  ↓
segunda microactividad equivalente

si vuelve a fallar
  ↓
mostrar apoyo / recomendar tutor
  ↓
actividad de recuperación
  ↓
permitir continuar, registrando que requirió refuerzo
```

En esta iteración no es necesario implementar una adaptación compleja ni persistencia pedagógica avanzada.

Pero la arquitectura no debe quedar atada a "una respuesta correcta = desbloqueo definitivo".

---

# 13. Contexto mínimo del tutor para S1

Cuando el usuario está en S1, el tutor debería poder recibir contexto equivalente a:

```text
module: signals
level: S1
objective: distinguish_digital_analog
current_concept: digital_vs_analog
recent_error: <optional misconception/activity error>
```

No enviar contexto irrelevante de:

- ADC;
- PWM;
- código generado;
- CMake;
- otras prácticas;

salvo que sea estrictamente necesario por arquitectura existente.

Objetivo: demostrar el principio **contexto relevante > contexto abundante**.

---

# 14. Práctica física en S1

**No existe práctica física obligatoria.**

No insertar ESP32, protoboard o montaje solo para forzar una práctica.

S1 es virtual/interactivo.

---

# 15. ESPECIFICACIÓN PEDAGÓGICA EXACTA — S2

## 15.1. Identificador

```text
S2
```

## 15.2. Nombre sugerido

**Señal física y representación digital**

## 15.3. Objetivo observable

> Interpretar representaciones gráficas de señales y distinguir una señal física de su representación digital.

## 15.4. Nivel cognitivo

**Comprender / interpretar**

## 15.5. Concepto central

Una señal física analógica puede ser medida y posteriormente representada mediante un número digital.

Representación conceptual:

```text
Voltaje físico
     ↓
  medición
     ↓
valor digital
```

## 15.6. Conceptos que se pueden mencionar

- voltaje físico;
- lectura;
- representación digital;
- conversión como idea general.

## 15.7. Conceptos que NO deben desarrollarse aún en profundidad

- configuración detallada ADC;
- ADC1/ADC2;
- canales;
- atenuación;
- restricciones de pines;
- cálculo técnico avanzado;
- APIs ESP-IDF.

Puede aparecer una caja/elemento visual `ADC` como puente conceptual, pero todavía no debe convertirse en una lección técnica completa de ADC.

---

# 16. Experiencia de usuario S2

## 16.1. Interacción principal

Crear una visualización tipo:

```text
Potenciómetro virtual
        ↓
      2.2 V
        ↓
      [ADC]
        ↓
   valor digital
```

El estudiante debe poder modificar el potenciómetro/slider y observar simultáneamente:

- el voltaje físico simulado;
- el valor digital representado.

## 16.2. Resolución en S2

Para evitar introducir demasiadas variables, usar una resolución fija dentro de esta demostración.

Sugerencia:

```text
12 bits
0–4095
```

Pero la interfaz debe dejar claro que esto es una **configuración de ejemplo** y que más adelante se verá cómo cambia el rango.

Texto sugerido:

> En este ejemplo se usa una resolución fija. Más adelante verás cómo la resolución cambia el rango de valores digitales.

No convertir S2 en el nivel de resolución ADC.

## 16.3. Relación visual

El estudiante debe observar claramente que:

```text
2.2 V
```

NO es lo mismo que:

```text
2730
```

El primero representa la magnitud física simulada.

El segundo representa un valor digital asociado a esa medición bajo una configuración concreta.

---

# 17. Misconceptions obligatorias S2

## S2-M1

> "Una señal analógica siempre tiene valores de 0 a 1023" (o cualquier rango digital fijo).

Corrección esperada:

> La señal física se expresa como una magnitud, por ejemplo voltaje. El rango numérico obtenido depende de cómo se realiza la conversión digital y de su resolución.

## S2-M2

> "El número que muestra el microcontrolador es la señal analógica en sí misma."

Corrección esperada:

> El número es una representación digital obtenida a partir de la medición de la señal física.

---

# 18. "Veamos si lo entendiste" — S2

Debe existir un banco sencillo con al menos estas tres microactividades.

## S2-A1 — Clasificación de representaciones

Mostrar varias gráficas/representaciones y pedir:

> Clasifica cada una como digital o analógica.

No reutilizar exactamente elementos del pretest.

## S2-A2 — Relación señal/lectura

Mostrar algo equivalente a:

```text
Potenciómetro → 2.4 V → ADC → 2978
```

Preguntar:

> ¿Cuál valor corresponde a la magnitud física y cuál corresponde a la representación digital?

Respuesta esperada:

```text
2.4 V = magnitud física
2978 = representación digital
```

## S2-A3 — Corrección conceptual

Mostrar la afirmación:

> "La señal del potenciómetro está entre 0 y 4095."

Pedir al estudiante identificar/corregir el problema de la afirmación mediante una interacción controlada.

No usar texto libre evaluado por LLM como condición para avanzar.

Puede ser:

- selección de fragmento;
- opciones de corrección;
- emparejamiento;
- drag/drop.

---

# 19. Lógica de avance S2

Aplicar la misma filosofía que S1:

- feedback inmediato;
- reintento con actividad equivalente;
- tutor opcional si existe dificultad;
- no bloqueo infinito.

Al completar S2, la UI puede mostrar el siguiente bloque:

```text
Siguiente: GPIO
```

No es obligatorio implementar el contenido nuevo de GPIO en esta iteración.

Si GPIO actual existe, evitar romperlo. Si conectar automáticamente S2 al GPIO actual produce incoherencia instruccional, mostrar un estado de transición controlado y documentarlo en el informe final de Codex.

---

# 20. Contexto mínimo del tutor para S2

Contexto equivalente a:

```text
module: signals
level: S2
objective: interpret_physical_vs_digital_representation
current_concept: physical_signal_vs_digital_value
recent_error: <optional misconception/activity error>
```

Si el usuario pregunta por ADC en detalle, el tutor puede responder de forma introductoria y recordar que el módulo ADC lo desarrollará después.

No convertir S2 en una explicación extensa de ADC.

---

# 21. Práctica física en S2

**No existe práctica física obligatoria.**

S2 sigue siendo virtual/interactivo.

La práctica física con potenciómetro se reservará para ADC A1.

---

# 22. Requisitos de UX/UI para S1/S2

1. Mantener coherencia visual con el sistema existente.
2. Evitar páginas saturadas de texto.
3. Priorizar interacción directa.
4. Feedback visible e inmediato.
5. Animaciones suaves y funcionales; no decorativas.
6. Diseño usable en resoluciones típicas del laboratorio.
7. Evitar dependencias gráficas pesadas innecesarias.
8. Reutilizar componentes cuando tenga sentido.
9. No insertar placeholders visibles tipo "Próximamente" dentro del recorrido experimental.
10. Si una función no está lista, no mostrarla al estudiante.

---

# 23. Requisitos técnicos del modelo de contenidos

Codex debe analizar la estructura actual (`modules.ts`, evaluaciones, session store y componentes asociados) y proponer/implementar la mínima refactorización necesaria para que el contenido pueda representar:

- módulos con cantidad variable de niveles;
- niveles sin práctica física;
- diferentes tipos de comprobación;
- metadatos pedagógicos;
- misconceptions;
- objetivo observable;
- Bloom/proceso cognitivo;
- contexto tutor asociado;
- estado de refuerzo si es necesario.

No sobre-ingenierizar.

No crear un framework pedagógico genérico enorme si una estructura TypeScript clara y extensible es suficiente.

---

# 24. Requisitos de comprobaciones formativas

La arquitectura debe permitir más de un tipo de actividad.

Como mínimo considerar tipos equivalentes a:

```text
classification
binary_prediction
slider_target
matching
controlled_correction
```

No es obligatorio crear una abstracción perfecta para todos los futuros tipos en esta iteración.

Implementar lo necesario para S1 y S2 sin impedir extensión posterior.

No usar el LLM como evaluador de texto libre para desbloquear niveles.

---

# 25. Estado y progreso

No asumir que:

```text
una pregunta correcta = dominio absoluto
```

El estado debería poder distinguir al menos conceptualmente:

```text
not_started
in_progress
completed
completed_with_support
```

Si introducir todos esos estados rompe demasiado el store actual, implementar una variante mínima equivalente y documentar la decisión.

El progreso no debe quedar hardcodeado a "3 niveles por módulo".

---

# 26. Tutor — cambios mínimos de esta iteración

No reescribir completamente el tutor.

Sí hacer:

1. prioridad correcta del pin de práctica cuando exista;
2. mejor discriminación de errores por `field` cuando corresponda;
3. soporte de contexto para módulo `signals` y niveles S1/S2;
4. misconceptions S1/S2;
5. evitar enviar contexto técnico irrelevante en estas pantallas si la arquitectura lo permite de forma razonable.

No implementar todavía:

- RAG;
- embeddings;
- learner model sofisticado;
- clasificación LLM de dominio;
- evaluación automática de explicaciones abiertas.

---

# 27. ADC2 — corrección obligatoria aunque S1/S2 no lo usen

La auditoría detectó que ADC2 puede terminar generando código ADC1 incoherente.

Para esta versión del proyecto:

> Las prácticas didácticas utilizarán únicamente ADC1.

Comportamiento esperado:

- ADC1: seleccionable;
- ADC2: puede mostrarse en el pinout por fidelidad del hardware, pero debe quedar deshabilitado/no seleccionable para prácticas ADC;
- mensaje informativo sugerido:

> ADC2 existe en el ESP32, pero no se utiliza en las prácticas de esta versión. Selecciona un pin ADC1.

No implementar soporte técnico completo de ADC2 en esta iteración.

---

# 28. Tests obligatorios

Agregar tests automatizados mínimos donde sea razonable.

## 28.1. Backend

Como mínimo cubrir:

- ADC2 bloqueado/no válido para práctica ADC;
- ADC1 válido;
- regla por `code + field` donde exista conflicto actual;
- contexto/tutor no rompe con módulo `signals`.

## 28.2. Frontend

Si el proyecto no tiene framework de tests frontend y agregarlo es desproporcionado para esta iteración, NO introducir una infraestructura enorme sin necesidad.

En ese caso:

- mantener TypeScript strict/typecheck;
- agregar tests unitarios solo si se puede hacer con una dependencia razonable;
- como mínimo separar lógica pura de actividades para que sea testeable posteriormente.

## 28.3. Build

Ejecutar obligatoriamente:

```bash
npm run build
```

O el comando equivalente real del proyecto.

Backend:

- comprobar import/arranque;
- ejecutar tests;
- smoke test de endpoints modificados si procede.

---

# 29. No modificar el pretest/postest

Codex NO debe:

- editar el instrumento;
- copiar preguntas exactas al software;
- convertir preguntas del pretest en actividades idénticas;
- recalcular su puntuación;
- alterar criterios de Bloom del instrumento.

El entorno trabaja los mismos constructos, pero con experiencias diferentes.

---

# 30. No actualizar todavía todo el documento académico

El documento académico actual contiene metodología antigua y partes desactualizadas.

No es objetivo de esta iteración reescribir:

- Capítulo I;
- Capítulo III;
- metodología completa;
- tablas académicas;
- bibliografía.

Solo desarrollar el software según la versión metodológica actual.

---

# 31. Protocolo de trabajo que debe seguir Codex

## Paso 1 — Inspección

Antes de modificar código:

1. identificar archivos exactos relacionados con:
   - módulos;
   - niveles;
   - evaluaciones;
   - session store;
   - LessonPage;
   - visuales;
   - TutorPanel;
   - tutor backend;
   - validación;
   - pin catalog;
   - navegación;
2. confirmar qué partes pueden reutilizarse;
3. detectar qué cambios afectarían funcionalidad existente.

## Paso 2 — Plan breve

Preparar un plan de cambios por archivo/componente.

No hacer una reescritura masiva sin justificarla.

## Paso 3 — Implementación incremental

Orden recomendado:

1. correcciones P0 pequeñas;
2. modelo flexible de niveles;
3. módulo Señales;
4. S1;
5. comprobaciones S1;
6. S2;
7. comprobaciones S2;
8. contexto tutor S1/S2;
9. progreso/avance;
10. tests/build.

## Paso 4 — Verificación

Ejecutar:

- typecheck;
- build;
- tests;
- smoke backend;
- revisión de consola;
- revisión de errores de TypeScript.

## Paso 5 — Informe final

Codex debe entregar un informe con:

1. resumen de cambios;
2. archivos modificados;
3. decisiones de arquitectura;
4. tests ejecutados;
5. resultados del build;
6. funcionalidades verificadas;
7. limitaciones que quedan;
8. posibles mejoras observadas;
9. cualquier desviación respecto a este documento, con justificación.

---

# 32. Criterios de aceptación de la iteración

La iteración se considera aceptable si se cumple todo lo siguiente:

## Arquitectura

- [ ] la ruta instruccional admite cantidad variable de niveles;
- [ ] Señales puede tener 2 niveles;
- [ ] no se rompe GPIO/ADC/PWM actual por la refactorización;
- [ ] el progreso no depende rígidamente de 3 niveles.

## S1

- [ ] existe interacción digital LOW/HIGH;
- [ ] existe interacción analógica mediante slider;
- [ ] visuales reaccionan al estado;
- [ ] aparecen explicaciones breves correctas;
- [ ] existen al menos 3 microactividades;
- [ ] S1-M1 y S1-M2 pueden ser corregidas por feedback/tutor;
- [ ] no existe práctica física obligatoria.

## S2

- [ ] existe relación visual señal física → ADC conceptual → valor digital;
- [ ] potenciómetro virtual modifica voltaje y lectura;
- [ ] se diferencia claramente magnitud física de representación digital;
- [ ] existen al menos 3 microactividades;
- [ ] S2-M1 y S2-M2 pueden ser corregidas por feedback/tutor;
- [ ] no existe práctica física obligatoria.

## Tutor

- [ ] reconoce contexto `signals/S1`;
- [ ] reconoce contexto `signals/S2`;
- [ ] no usa pin global por encima del pin de práctica cuando existe práctica;
- [ ] las reglas ambiguas de errores usan `field` cuando corresponda.

## ADC

- [ ] ADC2 queda bloqueado para las prácticas actuales;
- [ ] ADC1 continúa funcionando.

## Calidad

- [ ] TypeScript compila;
- [ ] frontend build exitoso;
- [ ] backend arranca;
- [ ] tests agregados pasan;
- [ ] no quedan placeholders visibles nuevos;
- [ ] no se agregan periféricos o features fuera de alcance.

---

# 33. Regla final para el agente

Si durante la implementación aparece una decisión pedagógica no definida aquí, **no inventarla como si fuera requisito definitivo**.

Se puede:

1. implementar una solución técnica neutra y reversible;
2. documentar la duda en el informe final;
3. proponer alternativas para revisión humana.

No ampliar el contenido didáctico por iniciativa propia.

La prioridad es:

> fidelidad pedagógica + coherencia técnica + cambios controlados.

