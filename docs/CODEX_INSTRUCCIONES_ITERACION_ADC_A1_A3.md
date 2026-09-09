# CODEX — Iteración ADC A1–A3

## 0. Propósito de esta iteración

Esta iteración debe implementar el nuevo recorrido instruccional del módulo **ADC** siguiendo la progresión:

`S1 → S2 → G1 → G2 → G3 → A1 → A2 → A3 → PWM`

El objetivo no es “mejorar ADC” de forma abierta, sino **traducir una especificación pedagógica ya definida a una implementación técnica controlada**.

El agente de código **NO debe inventar contenidos, niveles, actividades, objetivos ni reglas pedagógicas nuevas** fuera de lo indicado aquí. Si encuentra una decisión no especificada, debe mantener la solución más conservadora posible y reportarla como pendiente.

---

# 1. Contexto vigente del proyecto

## 1.1. Naturaleza del sistema

El producto se entiende actualmente como un **entorno didáctico de apoyo para la enseñanza de señales y periféricos del ESP32**.

El entorno no reemplaza al docente ni al facilitador. Durante la intervención formal podrá existir una explicación inicial, acompañamiento y una síntesis del facilitador al finalizar cada tema.

El entorno es la intervención principal. Sus recursos incluyen:

- contenido conceptual;
- visualizaciones interactivas;
- actividades formativas;
- pinout interactivo;
- prácticas parametrizables;
- validación;
- trazabilidad configuración ↔ código;
- código generado a partir de plantillas;
- un **Asistente inteligente contextual** como recurso complementario.

## 1.2. El Asistente no es el centro del proyecto

El término visible principal debe ser:

**Asistente**

Cuando se necesite una denominación académica más completa:

**Asistente inteligente contextual**

Reglas vigentes:

- No usar “Tutor inteligente” como etiqueta visible principal.
- El Asistente es opcional.
- No decide si el estudiante “aprendió”.
- No certifica niveles.
- No debe ser necesario para completar una práctica.
- El LLM local es opcional y no crítico.
- Si Ollama falla, responde lentamente o no está disponible, el sistema debe seguir funcionando mediante reglas, contexto y conocimiento estructurado.
- Si el estudiante pregunta algo fuera del alcance, responder brevemente y redirigir hacia señales, GPIO, ADC, PWM, pines, parámetros, práctica o código actual.
- No realizar todavía una refactorización agresiva de nombres internos `Tutor*`, `/api/tutor`, `tutor_*` si ello arriesga regresiones. El cambio visible/pedagógico ya es prioritario y debe mantenerse.

---

# 2. Estado que debe preservarse de iteraciones anteriores

No romper ni reescribir innecesariamente lo siguiente:

- S1 y S2 con contenido conceptual breve + interacción + actividades formativas.
- G1, G2 y G3 como ruta visible actual de GPIO.
- Estados de progreso flexibles.
- Estados `not_started`, `in_progress`, `completed`, `completed_with_support`.
- Motor común de actividades formativas.
- Recuperación determinística sin bloqueo permanente.
- Botón/flujo “Continuar con apoyo” cuando corresponde.
- El Asistente nunca decide aprobación.
- Prioridad del pin de la práctica sobre cualquier pin seleccionado globalmente.
- Nuevos selectores de pin deben consumir `/api/pins` siempre que sea posible.
- ADC2 debe permanecer fuera del alcance de las prácticas formales.
- Validaciones discriminadas por `code + field`.
- La interfaz y visualizaciones deben usar una sola fuente de estado para cada práctica.
- El flujo GPIO I/II/III legacy puede seguir existiendo internamente, pero no debe regresar a la ruta visible.

---

# 3. Alcance estricto de esta iteración

## Incluir

1. Implementar el nuevo módulo ADC con niveles:
   - **A1 — Conversión analógico-digital**
   - **A2 — Resolución y representación**
   - **A3 — Selección de pin ADC1 y relación GPIO ↔ canal ADC**
2. Incorporar contenido conceptual breve y didáctico en cada nivel.
3. Incorporar visualizaciones e interacciones especificadas en este documento.
4. Incorporar actividades formativas variadas.
5. Incorporar misconceptions específicas por nivel.
6. Reutilizar el motor de recuperación ya implementado.
7. Reutilizar `/api/pins` para selección gráfica/técnica de pines ADC.
8. Mantener **ADC1 como única unidad ADC utilizable en las prácticas**.
9. Mantener ADC2 visible solo cuando tenga sentido pedagógico, pero no seleccionable para prácticas.
10. Sincronizar resolución, visualización, rango, práctica, código y contexto del Asistente.
11. Integrar la ruta `A1 → A2 → A3 → PWM`.
12. Mantener compatibilidad/regresión con S1/S2 y G1–G3.
13. Añadir pruebas de backend y verificaciones de compilación/build.
14. Realizar un smoke visual básico en navegador si el entorno disponible lo permite.

## No incluir todavía

- Rediseño de PWM.
- RAG completo o vector database sofisticada.
- Refactorización profunda de nombres internos Tutor → Asistente.
- Eliminación total de código legacy.
- Dashboard docente nuevo.
- Sistema multiusuario.
- Estadística experimental.
- Postest/pretest.
- Flashing automático.
- Monitor serial avanzado.
- Nuevo periférico.
- ADC2 operativo.
- Explicación avanzada de calibración ADC.
- Atenuación como parámetro principal del estudiante.
- Filtros, oversampling, ruido, frecuencia de muestreo o DSP.

---

# 4. Principio instruccional común para ADC

Cada nivel debe seguir, como patrón general:

1. **Qué aprenderás**
2. **Concepto esencial**
3. **Explora / manipula**
4. **Predice antes de revelar** cuando tenga sentido
5. **Qué acabas de observar**
6. **Aplicación / práctica**
7. **Veamos si lo entendiste**
8. **Retroalimentación / recuperación**
9. **Asistente opcional**
10. **Avance**

No convertir la pantalla en una página larga de teoría. Tampoco dejarla solo como simulación visual sin explicación.

Usar texto breve, claro y técnico, adecuado a estudiantes de secundaria técnica.

---

# 5. A1 — Conversión analógico-digital

## 5.1. Nombre visible sugerido

**A1 — De una señal analógica a un valor digital**

## 5.2. Objetivo observable

> Interpretar cómo una variación en una señal analógica de entrada produce una variación en el valor digital obtenido mediante el ADC.

## 5.3. Bloom

- Comprender.
- Aplicar básico.

Procesos esperados:

- explicar para qué sirve el ADC;
- diferenciar señal física y representación digital;
- interpretar una lectura;
- predecir aumento/disminución de la lectura;
- relacionar acción física y resultado numérico.

## 5.4. Conceptos obligatorios

### Concepto esencial — ¿Qué hace un ADC?

El contenido visible debe explicar, con redacción breve y comprensible, estas ideas:

- Muchos componentes/sensores producen señales que varían de forma continua.
- El microcontrolador procesa información digital.
- El ADC permite representar una señal analógica mediante un valor digital.
- Un potenciómetro es un ejemplo apropiado para observar esa relación.
- Si aumenta la señal de entrada, normalmente aumenta la lectura digital; si disminuye, disminuye la lectura.

Texto base permitido como referencia conceptual:

> El ESP32 trabaja internamente con información digital, pero muchos componentes y sensores producen señales que pueden variar de manera continua. El convertidor analógico-digital, conocido como ADC, permite medir una señal analógica y representarla mediante un valor digital que el microcontrolador puede procesar.
>
> Por ejemplo, un potenciómetro puede producir diferentes niveles de tensión según la posición de su eje. Al conectarlo a una entrada compatible con ADC, el ESP32 obtiene un valor numérico asociado al nivel de la señal que está midiendo. Si la señal aumenta, normalmente también aumenta el valor digital obtenido; si disminuye, la lectura también disminuye.

### Concepto esencial — señal física ≠ lectura digital

Debe aparecer explícitamente:

> La señal física presente en el pin y el número obtenido por el ADC no son lo mismo. El número es una representación digital de la señal medida.

Evitar enseñar que el valor raw “es el voltaje”.

## 5.5. Qué NO introducir en A1

No desarrollar todavía:

- fórmula `2^n`;
- resolución configurable en profundidad;
- atenuación;
- calibración;
- linealidad;
- ADC1 vs ADC2 en detalle;
- canales ADC;
- tasa de muestreo;
- filtros;
- conversión raw → voltios como exacta/universal.

## 5.6. Interacción principal

Usar un **potenciómetro virtual** o control equivalente.

El estudiante debe poder modificar una entrada relativa de 0 % a 100 %.

Al moverlo deben cambiar de forma sincronizada:

- nivel/posición de entrada;
- representación visual de magnitud;
- valor raw ADC didáctico;
- explicación contextual si corresponde.

### Regla crítica

La visualización NO debe inventar una senoide temporal como si un potenciómetro generara necesariamente una onda.

Preferir:

- barra de nivel;
- medidor;
- slider;
- representación de magnitud;
- escala vertical/horizontal.

## 5.7. Predicción

Antes de revelar/modificar el valor:

> Si aumentamos la señal de entrada, ¿qué esperas que ocurra con la lectura ADC?

Opciones esperadas:

- aumentará;
- disminuirá;
- permanecerá igual.

Después permitir comprobarlo manipulando el control.

## 5.8. Síntesis “Qué acabas de observar”

Debe comunicar:

- la entrada analógica cambió;
- la lectura digital cambió;
- el ADC representa digitalmente la entrada;
- la lectura no es la señal física misma.

## 5.9. Práctica asociada A1

Reutilizar una práctica real de potenciómetro si ya existe.

Objetivo práctico:

- variar físicamente el potenciómetro;
- observar cambio de lectura;
- relacionar acción física ↔ entrada analógica ↔ valor digital.

No hacer todavía de la selección de pin el desafío principal; A3 se encargará de eso.

## 5.10. Actividades formativas A1

Implementar aproximadamente **5 actividades** variadas, usando el motor existente.

### A1-A — Ordenar secuencia

Orden esperado:

`Potenciómetro / señal analógica → ADC → valor digital`

### A1-B — Predicción

Si la señal aumenta, la lectura normalmente aumenta.

### A1-C — Clasificación

Distinguir:

- magnitud/señal física;
- representación digital.

Ejemplo conceptual:

- `1.8 V` como magnitud física aproximada;
- `2435` como lectura digital/raw.

No presentar esa correspondencia como calibración exacta.

### A1-D — Detectar error conceptual

Afirmación tipo:

> “El ADC almacena directamente una señal analógica dentro del programa.”

Debe ser identificada como incorrecta y recibir explicación.

### A1-E — Exploración

Pedir posicionar la entrada cerca de la mitad del rango y reconocer que la lectura queda aproximadamente en una zona media, sin exigir un valor único exacto.

## 5.11. Misconceptions A1

Registrar/usar identificadores equivalentes a:

- **A1-M1**: “El ADC devuelve directamente el voltaje.”
- **A1-M2**: “0–4095 es la señal analógica.”
- **A1-M3**: “La señal analógica se guarda directamente como un número fijo sin conversión.”

## 5.12. Contexto del Asistente A1

Enviar solo contexto relevante, por ejemplo:

- módulo: ADC;
- nivel: A1;
- concepto activo: conversión analógico-digital;
- posición/entrada normalizada;
- lectura raw didáctica;
- práctica activa si existe;
- error reciente/misconception;
- estado de actividad.

El Asistente puede explicar:

- qué es ADC;
- por qué cambia la lectura;
- diferencia señal/lectura;
- qué representa el potenciómetro;
- fragmentos de código relacionados.

No debe saltar automáticamente a resolver A2 o A3.

---

# 6. A2 — Resolución y representación digital

## 6.1. Nombre visible sugerido

**A2 — Resolución: cuántos niveles puede representar el ADC**

## 6.2. Objetivo observable

> Relacionar la resolución del ADC con la cantidad de niveles digitales disponibles e interpretar cómo cambia la representación numérica de una misma señal.

## 6.3. Bloom

- Comprender.
- Aplicar.

Procesos esperados:

- explicar qué significa resolución;
- relacionar bits y cantidad de niveles;
- reconocer rangos digitales;
- comparar representaciones de una misma entrada.

## 6.4. Conceptos obligatorios

Debe explicarse explícitamente:

- la resolución se expresa en bits;
- `n bits → 2^n niveles`;
- rango numérico de 0 a `2^n - 1`;
- más resolución = más niveles disponibles para representar el intervalo;
- más resolución NO significa más voltaje;
- una misma entrada relativa puede producir números diferentes al cambiar la escala/resolución.

Mostrar una tabla/representación equivalente a:

- 9 bits → 512 niveles → 0–511
- 10 bits → 1024 niveles → 0–1023
- 11 bits → 2048 niveles → 0–2047
- 12 bits → 4096 niveles → 0–4095

## 6.5. Concepto crítico

Debe aparecer con énfasis:

> Aumentar la resolución no hace que el sensor entregue más voltaje ni amplía automáticamente el rango físico de entrada. Aumenta la cantidad de niveles digitales disponibles para representar el intervalo utilizado.

## 6.6. Interacción principal

Reutilizar el mismo potenciómetro virtual de A1.

Agregar selector de resolución didáctica:

- 9 bits;
- 10 bits;
- 11 bits;
- 12 bits.

Mantener una **misma entrada normalizada** y actualizar de forma sincronizada:

- número de bits;
- cantidad de niveles;
- rango digital;
- lectura aproximada;
- visualización de discretización;
- contexto del Asistente;
- parámetros de práctica/código si están vinculados.

Ejemplo didáctico:

- entrada al 50 %;
- 9 bits → lectura alrededor de 255/256;
- 12 bits → lectura alrededor de 2047/2048.

No exigir coincidencia exacta con hardware real si existe ruido/variación; esta interacción es conceptual.

## 6.7. Visualización de discretización

Mostrar de manera visual que:

- menos bits → menos divisiones;
- más bits → más divisiones.

No usar una representación que sugiera que la señal física aumentó.

## 6.8. Regla crítica de estado único

Si el estudiante cambia `resolution_bits`, la misma selección debe gobernar:

- rango mostrado;
- lectura simulada;
- explicación;
- práctica;
- validación;
- código generado;
- trazabilidad;
- contexto del Asistente.

No permitir estados separados que vuelvan a introducir la inconsistencia histórica “configuración 10 bits / visualización 12 bits”.

## 6.9. Práctica física A2

Reutilizar el mismo circuito del potenciómetro.

No obligar a desmontar/reconstruir.

Secuencia esperada:

1. mantener una posición aproximadamente estable del potenciómetro;
2. observar lectura;
3. cambiar la resolución si la API/versión actual de ESP-IDF realmente lo soporta como está implementado;
4. comparar escalas y lecturas;
5. interpretar por qué cambia el número.

### Precaución técnica

Si la API existente no soporta coherentemente todas las resoluciones en hardware:

- mantener la interacción conceptual;
- limitar la práctica física/código a configuraciones realmente soportadas;
- documentar la diferencia;
- NO falsear compatibilidad técnica solo para cumplir la interfaz.

## 6.10. Actividades formativas A2

Implementar aproximadamente **5 actividades**.

### A2-A — Rango de 10 bits

Respuesta correcta: 0–1023.

### A2-B — Comparación de resolución

12 bits ofrece más niveles que 9 bits.

### A2-C — Interpretación

Misma entrada, distinta resolución → cambia la representación numérica porque cambia la escala.

### A2-D — Misconception

> “Aumentar de 10 a 12 bits hace que el potenciómetro produzca más voltaje.”

Incorrecto.

### A2-E — Relacionar

Asociar correctamente:

- 9 bits ↔ 0–511
- 10 bits ↔ 0–1023
- 12 bits ↔ 0–4095

## 6.11. Misconceptions A2

- **A2-M1**: “Más resolución significa mayor voltaje.”
- **A2-M2**: “12 bits significa 12 valores posibles.”
- **A2-M3**: “Una misma entrada siempre produce exactamente el mismo número aunque cambie la resolución.”
- **A2-M4**: “0–4095 es el rango universal de cualquier ADC.”

## 6.12. Contexto del Asistente A2

Enviar:

- módulo ADC;
- nivel A2;
- `resolution_bits`;
- cantidad de niveles;
- rango digital;
- entrada normalizada;
- lectura representativa;
- misconception/error reciente;
- práctica activa.

Debe explicar:

- bits;
- `2^n`;
- rango;
- por qué cambia el número;
- diferencia resolución vs voltaje.

---

# 7. A3 — Selección de pin ADC1 y relación GPIO ↔ canal ADC

## 7.1. Nombre visible sugerido

**A3 — Elegir el pin correcto para una lectura ADC**

## 7.2. Objetivo observable

> Seleccionar un pin compatible con ADC para una práctica de lectura analógica e interpretar la relación entre el GPIO físico y el canal ADC utilizado internamente.

## 7.3. Bloom

- Aplicar.
- Interpretar.

Procesos esperados:

- seleccionar pin correcto;
- interpretar capacidades;
- diferenciar GPIO físico y canal ADC;
- comprender que un pin solo entrada puede ser válido para ADC.

## 7.4. Conceptos obligatorios

### No todos los GPIO tienen las mismas capacidades

Explicar:

- no cualquier GPIO sirve para ADC;
- la práctica requiere un pin asociado a ADC;
- la capacidad del pin debe consultarse/validarse.

### GPIO ≠ canal ADC

Debe aparecer explícitamente:

> El número GPIO identifica el pin físico/lógico de la placa. El canal ADC identifica internamente la entrada del convertidor asociada a ese pin. Por eso sus números pueden ser diferentes.

Ejemplo pedagógico válido, si sigue siendo coherente con el catálogo/backend real:

`GPIO34 → ADC1 → ADC1_CHANNEL_6`

La implementación debe **obtener esa relación del catálogo/backend**, no duplicarla manualmente si `/api/pins` ya la ofrece.

## 7.5. Alcance ADC1

Las prácticas formales del entorno usan **ADC1**.

ADC2:

- puede mostrarse en el pinout como capacidad real cuando corresponda;
- debe estar bloqueado/no seleccionable en estas prácticas;
- debe tener un mensaje pedagógico, por ejemplo:

> “Este pin dispone de capacidad ADC, pero ADC2 no forma parte de las prácticas definidas para este entorno. Selecciona un pin ADC1.”

No decir que ADC2 no existe.

No desarrollar todavía una lección extensa sobre las restricciones históricas ADC2/Wi-Fi.

## 7.6. Interacción principal — pinout

Situación:

> Conecta un potenciómetro para realizar una lectura analógica.

Mostrar pinout interactivo consumiendo `/api/pins`.

Estados visuales sugeridos:

- ADC1 compatible;
- no compatible con esta práctica;
- ADC2 — fuera del alcance;
- no disponible si corresponde por otra restricción.

Hover/click de un pin ADC1 debe mostrar, si los datos lo permiten:

- GPIO;
- entrada/salida;
- unidad ADC;
- canal;
- compatibilidad con práctica;
- advertencias relevantes.

Ejemplo:

`GPIO34`

- ✓ Entrada
- ✓ ADC1
- Canal: `ADC1_CHANNEL_6`
- ✓ Compatible con esta práctica

## 7.7. Selección inválida

### GPIO sin ADC

Mensaje pedagógico:

> Este pin no dispone de la capacidad ADC requerida para esta práctica. Busca en el pinout un GPIO asociado a ADC1.

### GPIO ADC2

Mensaje pedagógico:

> Este pin dispone de capacidad ADC, pero ADC2 no forma parte de las prácticas definidas para este entorno. Selecciona un pin ADC1.

No mostrar solo un código técnico de error.

## 7.8. Práctica integradora A3

Usar el mismo potenciómetro/circuito cuando sea posible.

Secuencia:

1. abrir práctica ADC;
2. seleccionar pin desde pinout;
3. elegir un GPIO ADC1 compatible;
4. observar unidad/canal;
5. configurar resolución si aplica;
6. validar;
7. generar/previsualizar código;
8. mostrar trazabilidad;
9. modificar potenciómetro;
10. interpretar lectura.

No convertir esta práctica en una actividad de umbrales/LED como eje principal.

## 7.9. Parámetros

### Exponer inicialmente

- pin ADC1;
- resolución, solo si técnicamente coherente con la implementación actual.

### No exponer como parámetros principales

- atenuación;
- calibración;
- tasa de muestreo;
- filtros;
- configuración avanzada.

Se pueden mantener internamente/preconfigurados en plantilla si son necesarios técnicamente.

## 7.10. Trazabilidad código

La interfaz debe ayudar a visualizar:

`GPIO seleccionado → capacidad ADC1 → canal usado en código`

Ejemplo:

`GPIO34 → ADC1 → ADC1_CHANNEL_6`

No fijar una nueva API ESP-IDF si el proyecto ya usa una API existente.

Hasta fijar versión objetivo de ESP-IDF:

- reutilizar API/plantillas actuales;
- verificar que el mapping pin → canal sea correcto;
- no “modernizar” todo el código por cuenta propia.

## 7.11. Actividades formativas A3

Implementar aproximadamente **5 actividades**.

### A3-A — Selección directa en pinout

Seleccionar un GPIO válido para ADC1.

### A3-B — Capacidad

Dado un pin sin ADC, decidir si sirve para lectura analógica.

### A3-C — GPIO vs canal

Dado:

`GPIO34 → ADC1_CHANNEL_6`

preguntar si ambos identificadores representan lo mismo.

Respuesta: no.

### A3-D — Cruce con GPIO

Plantear que GPIO34 es solo entrada.

Preguntar si eso impide usarlo para leer un potenciómetro.

Respuesta: no; para ADC se requiere entrada.

### A3-E — Diagnóstico

Si el pin seleccionado no soporta ADC, identificar que debe revisarse la **capacidad del pin**.

## 7.12. Misconceptions A3

- **A3-M1**: “Cualquier GPIO puede leer una señal analógica.”
- **A3-M2**: “El número GPIO es el mismo número del canal ADC.”
- **A3-M3**: “Un pin solo entrada es inútil.”
- **A3-M4**: “Si un pin es ADC2 debe poder usarse igual en estas prácticas.”

## 7.13. Contexto del Asistente A3

Enviar únicamente lo relevante:

- módulo ADC;
- nivel A3;
- pin seleccionado;
- unidad ADC;
- canal;
- resolución si aplica;
- resultado de validación;
- práctica activa;
- fragmento/traza de código si ya existe;
- error reciente.

El Asistente puede explicar:

- por qué un pin sirve o no;
- qué significa ADC1;
- qué significa canal;
- diferencia GPIO/canal;
- por qué GPIO34 puede ser apropiado como entrada ADC;
- dónde aparece la selección en el código.

---

# 8. Relación con niveles anteriores

## 8.1. A1 debe recordar S1/S2

Incluir una referencia breve como:

> En Señales vimos que una magnitud analógica puede variar dentro de un intervalo. Ahora veremos cómo el ESP32 puede representarla digitalmente.

Y al mostrar raw:

> Este valor es la representación digital que diferenciamos anteriormente de la señal física.

No repetir toda S1/S2.

## 8.2. A3 debe recordar GPIO

Incluir una referencia breve como:

> En GPIO vimos que los pines pueden tener capacidades y restricciones diferentes. Ahora utilizaremos esa idea para seleccionar una entrada compatible con ADC1.

El cruce conceptual GPIO34 solo entrada ↔ válido para ADC es deseable.

---

# 9. Actividades formativas y recuperación

Reutilizar el mismo motor general usado en S1/S2/GPIO.

No crear una arquitectura separada para ADC.

Flujo esperado:

`actividad → error → feedback específico → actividad equivalente → recuperación interactiva → comprobación final → continuar`

Después del número de errores ya definido en el motor actual, permitir **Continuar con apoyo**.

El Asistente puede sugerirse como apoyo, pero no debe ser obligatorio.

Estados:

- `completed`
- `completed_with_support`

No usar terminología visible como:

- aprobado/reprobado;
- dominó/no dominó;
- el Asistente certifica comprensión.

---

# 10. Fuente única de estado

Este requisito es prioritario.

Durante cada nivel/práctica ADC debe existir una fuente de estado clara.

Si se abre una práctica y `practiceSession` pasa a ser la fuente de verdad, entonces deben leer de ella:

- pin ADC;
- unidad/canal;
- resolución;
- visualización;
- validación;
- código;
- trazabilidad;
- Asistente.

Evitar estados duplicados locales que puedan divergir.

Especial cuidado con:

- `resolution_bits`;
- `raw_value`/lectura didáctica;
- `selected_pin`;
- `adc_unit`;
- `adc_channel`.

---

# 11. Datos de pines

## Regla

Los nuevos componentes ADC deben consumir el catálogo del backend mediante `/api/pins` siempre que sea posible.

No crear otra lista manual ADC1 en frontend si el backend ya contiene:

- capacidades;
- ADC unit;
- canal;
- restricciones;
- input/output.

Si el endpoint no expone algún dato indispensable, ampliar el contrato de manera controlada y documentarlo.

No intentar en esta iteración consolidar todo el pinout global legacy si no es necesario para A1–A3.

---

# 12. Validación ADC

Mantener/fortalecer:

- ADC2 bloqueado;
- GPIO sin ADC rechazado;
- mapping ADC1 correcto;
- no generar código si la configuración no es válida;
- mensajes técnicos con `code + field`;
- mensajes visibles comprensibles para el estudiante.

Agregar pruebas específicas para:

- GPIO34 u otro pin conocido ADC1 válido;
- al menos un pin sin ADC;
- al menos un pin ADC2;
- mapping pin → canal;
- resolución si corresponde;
- generación no realizada ante error.

---

# 13. Código generado y ESP-IDF

No modernizar la API ESP-IDF por iniciativa propia.

La versión objetivo todavía debe fijarse posteriormente.

Por ahora:

- reutilizar las plantillas/API actuales;
- asegurar exactitud del mapping ADC1;
- mantener previsualización;
- mantener trazabilidad;
- si una resolución no es técnicamente compatible con la API actual, reportarlo y limitar la parte física/código sin eliminar la explicación conceptual.

No introducir flashing automático en esta iteración.

---

# 14. Asistente contextual — comportamiento global ADC

El Asistente es complementario.

Debe poder responder sobre:

- concepto ADC;
- señal analógica vs lectura raw;
- resolución;
- rangos;
- selección de pin;
- ADC1;
- canal;
- errores de validación;
- fragmentos de código.

Debe usar el nivel actual para no introducir complejidad innecesaria.

Ejemplo:

- En A1 priorizar conversión.
- En A2 priorizar resolución.
- En A3 priorizar pin/canal.

Preguntas fuera del contexto educativo:

- responder brevemente;
- redirigir a la práctica o contenido actual.

Si Ollama no responde:

- fallback por reglas/contexto;
- no bloquear flujo.

---

# 15. Navegación y progreso

Ruta visible esperada:

`S1 → S2 → G1 → G2 → G3 → A1 → A2 → A3 → PWM`

Al finalizar A3 debe aparecer claramente una continuación hacia el módulo PWM existente, pero **sin rediseñar PWM todavía**.

El antiguo ADC I/II/III puede mantenerse internamente si hace falta para compatibilidad, pero no debe competir visualmente con A1/A2/A3.

Si existe progreso legacy ADC, realizar una migración mínima solo si es necesaria para no romper usuarios/datos de desarrollo.

No sobreinvertir tiempo en migración de evidencias antiguas.

---

# 16. Componentes reutilizables deseables

No es obligatorio usar estos nombres, pero la arquitectura debe favorecer reutilización.

Posibles piezas:

- `AdcLearningScreen`
- `AdcExplorers`
- `AdcResolutionExplorer`
- `AdcPinSelector`
- `AdcConceptSection`
- lógica de actividades en el motor común existente
- store ADC integrado al estado instruccional/session existente

No duplicar `FormativeActivityPanel` ni su lógica salvo necesidad real.

---

# 17. Tests mínimos

## Backend

Agregar una suite específica de esta iteración, idealmente equivalente a:

`test_iteration_adc_a1_a3.py`

Cubrir al menos:

1. pin ADC1 válido;
2. mapping GPIO → ADC1 channel correcto;
3. pin sin ADC rechazado;
4. ADC2 rechazado;
5. generación bloqueada ante error;
6. generación correcta para ADC1;
7. contexto del Asistente A1/A2/A3;
8. fallback del Asistente sin Ollama;
9. aislamiento de reglas entre niveles ADC;
10. si aplica, resolución/rango.

Mantener todas las pruebas existentes verdes.

## Frontend

Como mínimo:

- `npm run build`;
- typecheck;
- funciones puras para cálculo de rango/resolución si se crean;
- smoke browser si es viable;
- verificar visualmente A1, A2 y A3.

No introducir un framework pesado de testing solo por esta iteración si no es necesario.

---

# 18. Smoke visual requerido

Revisar, como mínimo:

## A1

- concepto visible;
- potenciómetro virtual;
- lectura sincronizada;
- actividad formativa;
- Asistente.

## A2

- selector de resolución;
- actualización de rango;
- misma entrada con distinta representación;
- no desincronización visual;
- misconception de “más bits = más voltaje”.

## A3

- pinout;
- ADC1 seleccionable;
- ADC2 bloqueado;
- canal visible;
- configuración/práctica;
- trazabilidad al código.

Idealmente probar a una resolución de escritorio similar a la usada en la iteración GPIO.

---

# 19. Criterios de aceptación funcional

La iteración se considera aceptable cuando:

- [ ] existe A1, A2 y A3 en la ruta visible;
- [ ] A1 explica y representa conversión analógico-digital;
- [ ] A1 diferencia señal física y lectura digital;
- [ ] A2 cambia resolución de forma sincronizada;
- [ ] A2 muestra rangos correctos para 9/10/11/12 bits en la parte conceptual;
- [ ] A2 no enseña que mayor resolución significa mayor voltaje;
- [ ] A3 utiliza pinout y `/api/pins`;
- [ ] A3 permite seleccionar solo ADC1 para práctica formal;
- [ ] A3 muestra relación GPIO ↔ unidad ADC ↔ canal;
- [ ] ADC2 permanece bloqueado;
- [ ] un pin sin ADC es rechazado pedagógicamente;
- [ ] visual/práctica/código/Asistente comparten estado coherente;
- [ ] existen actividades variadas en A1/A2/A3;
- [ ] recuperación no bloquea indefinidamente;
- [ ] `completed_with_support` funciona;
- [ ] el Asistente no decide aprobación;
- [ ] Ollama sigue siendo opcional;
- [ ] S1/S2 y G1/G2/G3 no se rompen;
- [ ] PWM anterior sigue accesible después de A3;
- [ ] build frontend correcto;
- [ ] pruebas backend correctas;
- [ ] JSON/configuración válida;
- [ ] smoke HTTP correcto;
- [ ] smoke visual básico correcto si el entorno lo permite.

---

# 20. Criterios de aceptación pedagógica

- [ ] Cada nivel tiene un objetivo claro y distinto.
- [ ] A1 trabaja conversión, no resolución avanzada.
- [ ] A2 trabaja resolución, no selección de pin como eje.
- [ ] A3 trabaja capacidad del pin/canal ADC1.
- [ ] No se copian preguntas del pretest/postest.
- [ ] Las actividades ejercitan el mismo constructo mediante situaciones distintas.
- [ ] No se sobrecarga al estudiante con parámetros avanzados.
- [ ] La explicación textual complementa, no reemplaza, la interacción.
- [ ] Las visualizaciones no transmiten conceptos técnicamente falsos.
- [ ] El Asistente funciona como apoyo, no como evaluador.
- [ ] La ruta completa conserva progresión S1/S2 → GPIO → ADC.

---

# 21. Deuda técnica que NO debe bloquear esta iteración

No detener el desarrollo por:

- nombres internos `TutorPanel`, `TutorContext`, `/api/tutor`, etc.;
- archivos legacy de módulos/evaluaciones antiguas;
- pinout global legacy aún duplicado si los nuevos selectores ya usan `/api/pins`;
- ausencia de flashing;
- ausencia de suite frontend formal completa;
- versión ESP-IDF aún no congelada.

Sí reportar estas deudas al final si siguen presentes.

---

# 22. Entregable esperado de Codex

Al finalizar, entregar un informe con:

## Resultado

- recorrido final implementado;
- comportamiento A1/A2/A3;
- preservación de S1/S2/GPIO/PWM.

## Implementación principal

Separada en:

- frontend;
- backend;
- datos/contenido;
- pruebas.

Para cada archivo relevante incluir ruta y breve función.

## Verificación

Reportar:

- `npm run build`;
- número de tests y resultado;
- `compileall`;
- validación JSON;
- endpoints/smoke HTTP;
- casos ADC1/ADC2/pin sin ADC;
- mapping GPIO→canal;
- smoke navegador.

## Decisiones técnicas

Explicar decisiones tomadas para:

- estado único;
- reutilización de práctica de potenciómetro;
- resolución;
- pinout;
- Asistente;
- compatibilidad legacy.

## Limitaciones y deuda técnica

Enumerar claramente lo que quedó pendiente.

---

# 23. Prioridad general

Orden de prioridad dentro de esta iteración:

1. **Exactitud pedagógica y técnica.**
2. **Coherencia de estado.**
3. **No romper lo existente.**
4. **Interacción clara.**
5. **Práctica realista y reutilizable.**
6. **Actividades formativas variadas.**
7. **Asistente contextual opcional.**
8. **Compatibilidad con código/plantillas actuales.**
9. **Limpieza técnica no crítica.**

Si existe conflicto entre agregar una funcionalidad vistosa y mantener exactitud/coherencia, elegir siempre exactitud/coherencia.

---

# 24. Regla final para el agente

No asumir que el software actual es la referencia pedagógica correcta.

La referencia pedagógica de esta iteración es **este documento**.

El código existente debe adaptarse a esta especificación en la medida necesaria, manteniendo regresión y compatibilidad razonables.

Si una limitación técnica impide implementar fielmente alguna parte, no inventar una aproximación engañosa: implementar la alternativa técnicamente correcta y reportar la diferencia.
