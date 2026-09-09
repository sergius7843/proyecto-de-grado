# Documentación de la Iteración 2

## Proyecto

**Nombre de la aplicación:** ESP32 Lab Tutor  
**Iteración:** 2  
**Objetivo de la iteración:** implementar módulos didácticos por periférico, niveles de aprendizaje, visualizaciones de señales, mini evaluaciones y bloqueo/desbloqueo básico de progreso.

Esta iteración corresponde a:

- **EF-03:** consulta de módulos didácticos por periférico.
- **EF-04:** visualización de señales digitales, analógicas y PWM.
- **RF-04:** módulo GPIO.
- **RF-05:** módulo ADC.
- **RF-06:** módulo PWM.
- **RF-07:** organización de contenido por niveles.
- **RF-08:** visualizaciones de señales.
- **RF-19:** mini evaluaciones iniciales.

## Alcance Implementado

En esta iteración se añadió la capa didáctica inicial sobre la arquitectura creada en la iteración 1.

Se implementó:

- Contenido data-driven para módulos GPIO, ADC y PWM.
- Tres niveles por cada módulo.
- Pantalla de ruta de aprendizaje.
- Pantalla real de lección por módulo y nivel.
- Visualización interactiva de señal digital.
- Visualización interactiva de señal analógica.
- Visualización interactiva de señal PWM.
- Pantalla de comparación de señales.
- Mini evaluaciones con selección de respuesta.
- Feedback inmediato al responder.
- Estado de evaluación:
  - nivel completado;
  - requiere repaso.
- Desbloqueo progresivo de niveles II y III.
- Progreso general calculado a partir de evaluaciones aprobadas.
- Preguntas sugeridas del tutor según módulo y nivel activo.

No se implementó todavía:

- generación de código;
- motor de plantillas;
- backend;
- tutor con IA real;
- prácticas parametrizables completas;
- validación formal de configuración de prácticas.

## Archivos Nuevos

```text
frontend/src/types/learning.ts
frontend/src/content/modules.ts
frontend/src/content/evaluations.ts
frontend/src/components/visuals/DigitalSignal.tsx
frontend/src/components/visuals/AnalogSignal.tsx
frontend/src/components/visuals/PwmSignal.tsx
frontend/src/components/visuals/VisualBlockRenderer.tsx
frontend/src/components/visuals/SignalComparisonScreen.tsx
frontend/src/components/evaluations/MiniEvaluation.tsx
frontend/src/components/evaluations/EvaluationScreen.tsx
frontend/src/components/lessons/LessonPage.tsx
frontend/src/components/lessons/LearningPathScreen.tsx
```

## Archivos Modificados

```text
frontend/src/app/App.tsx
frontend/src/state/sessionStore.ts
frontend/src/types/session.ts
frontend/src/components/layout/TopBar.tsx
frontend/src/components/layout/TutorPanel.tsx
frontend/src/components/screens/StudentHome.tsx
```

## Contenido Didáctico Data-Driven

### `modules.ts`

Se creó el archivo `frontend/src/content/modules.ts` para centralizar el contenido didáctico.

Cada módulo contiene:

- identificador del periférico;
- título;
- subtítulo;
- descripción;
- color pedagógico;
- tres niveles;
- objetivo por nivel;
- idea clave;
- ejemplo guiado;
- tipo de visualización;
- práctica asociada;
- preguntas sugeridas para tutor.

Los módulos incluidos son:

| Módulo | Nivel I | Nivel II | Nivel III |
|---|---|---|---|
| GPIO | Entrada y salida digital | Lógica directa e inversa | Práctica combinada |
| ADC | Señal analógica | Resolución y conversión | Umbrales |
| PWM | Concepto de PWM | Frecuencia, resolución y duty | Control gradual |

### `learning.ts`

Se añadió tipado para el contenido didáctico:

```ts
type VisualType = "digital" | "analog" | "pwm";

type LessonLevel = {
  id: LevelId;
  title: string;
  shortTitle: string;
  objective: string;
  attention: string;
  prerequisite: string;
  keyIdea: string;
  example: string;
  visualType: VisualType;
  practiceTitle: string;
  practiceDescription: string;
  evaluationId: string;
  tutorQuestions: string[];
};
```

Esto permite que las pantallas lean el contenido desde datos y no desde textos fijos dentro del componente.

## Evaluaciones

### `evaluations.ts`

Se creó un banco inicial de mini evaluaciones.

Cada nivel tiene una pregunta asociada:

- `gpio-I`
- `gpio-II`
- `gpio-III`
- `adc-I`
- `adc-II`
- `adc-III`
- `pwm-I`
- `pwm-II`
- `pwm-III`

Cada evaluación contiene:

- pregunta;
- opciones de respuesta;
- opción correcta;
- feedback si acierta;
- feedback si falla;
- pista de repaso.

## Estado de Sesión Extendido

El tipo `SessionState` ahora incluye:

```ts
unlockedLevels: Record<Peripheral, LevelId[]>;
evaluationResults: Record<string, "passed" | "review">;
```

También se añadió el tipo:

```ts
type LevelId = "I" | "II" | "III";
```

### Estado inicial

Cada módulo empieza con el Nivel I disponible:

```ts
unlockedLevels: {
  gpio: ["I"],
  adc: ["I"],
  pwm: ["I"]
}
```

Esto permite que ADC y PWM tengan una ruta visible desde el inicio, mientras que el avance interno de cada módulo mantiene bloqueo progresivo.

### Acciones nuevas

En `sessionStore.ts` se agregaron:

- `selectLevel(moduleId, levelId, view?)`
- `passEvaluation(moduleId, levelId)`
- `markEvaluationForReview(moduleId, levelId)`

### Progreso general

El progreso se calcula a partir de evaluaciones aprobadas:

```text
evaluaciones aprobadas / 9 niveles totales
```

El resultado se muestra como porcentaje en la barra superior y en el inicio estudiante.

## Pantalla de Ruta de Aprendizaje

Archivo:

```text
frontend/src/components/lessons/LearningPathScreen.tsx
```

Función:

- mostrar GPIO, ADC y PWM;
- mostrar los tres niveles de cada módulo;
- indicar niveles bloqueados;
- indicar niveles completados;
- permitir abrir niveles disponibles;
- permitir al docente abrir todos los niveles sin bloqueo.

## Pantalla de Lección

Archivo:

```text
frontend/src/components/lessons/LessonPage.tsx
```

Cada lección muestra:

- encabezado del módulo;
- selector de niveles;
- estado del nivel;
- concepto;
- objetivo;
- conocimiento previo;
- idea clave;
- ejemplo guiado;
- visualización interactiva;
- práctica guiada como placeholder;
- mini evaluación.

### Bloqueo de niveles

En modo estudiante:

- Nivel I está disponible desde el inicio.
- Nivel II se desbloquea al aprobar la evaluación de Nivel I.
- Nivel III se desbloquea al aprobar la evaluación de Nivel II.

En modo docente:

- todos los niveles están disponibles.

## Visualizaciones Implementadas

### Señal digital

Archivo:

```text
frontend/src/components/visuals/DigitalSignal.tsx
```

Funcionalidad:

- alternar entre LOW y HIGH;
- ver la forma de señal digital;
- ver un LED de ejemplo;
- relacionar HIGH/LOW con el estado físico del LED.

Uso didáctico:

- GPIO Nivel I;
- GPIO Nivel II;
- GPIO Nivel III.

### Señal analógica

Archivo:

```text
frontend/src/components/visuals/AnalogSignal.tsx
```

Funcionalidad:

- slider de lectura entre 0 y 4095;
- estimación de voltaje entre 0 V y 3.3 V;
- representación visual de variación analógica.

Uso didáctico:

- ADC Nivel I;
- ADC Nivel II;
- ADC Nivel III.

### Señal PWM

Archivo:

```text
frontend/src/components/visuals/PwmSignal.tsx
```

Funcionalidad:

- slider de duty cycle;
- slider de frecuencia;
- representación de pulsos HIGH/LOW;
- barra de brillo percibido.

Uso didáctico:

- PWM Nivel I;
- PWM Nivel II;
- PWM Nivel III.

### Comparación de señales

Archivo:

```text
frontend/src/components/visuals/SignalComparisonScreen.tsx
```

Permite ver juntas:

- señal digital;
- señal analógica;
- señal PWM.

Esta vista está conectada a la navegación docente como “Comparar señales”.

## Mini Evaluación

Archivo:

```text
frontend/src/components/evaluations/MiniEvaluation.tsx
```

Funcionalidad:

- muestra una pregunta breve;
- muestra opciones de respuesta;
- permite comprobar respuesta;
- entrega feedback inmediato;
- marca el nivel como completado si acierta;
- marca “requiere repaso” si falla;
- sugiere volver al visual o consultar al tutor.

La evaluación no se presenta como examen final, sino como verificación formativa antes de avanzar.

## Tutor Contextual Mejorado

Archivo modificado:

```text
frontend/src/components/layout/TutorPanel.tsx
```

Antes el tutor mostraba preguntas fijas.

Ahora:

- lee el módulo activo;
- lee el nivel activo;
- muestra la idea clave de la lección;
- muestra preguntas sugeridas según el contenido actual;
- conserva la pista basada en el pin seleccionado.

Ejemplo de preguntas por contexto:

- GPIO I:
  - ¿Qué ocurre con un LED hacia GND cuando el pin está en HIGH?
  - ¿Por qué un GPIO debe configurarse como entrada o salida?
- ADC I:
  - ¿Por qué un potenciómetro necesita un pin ADC?
  - ¿Qué representa el número que devuelve el ADC?
- PWM I:
  - ¿PWM es una señal analógica o digital?
  - ¿Qué significa tiempo en HIGH?

El tutor sigue siendo un placeholder contextual. No genera código ni usa IA real todavía.

## Inicio Estudiante Actualizado

Archivo modificado:

```text
frontend/src/components/screens/StudentHome.tsx
```

Cambios:

- ahora usa `learningModules` como fuente de datos;
- muestra GPIO, ADC y PWM con Nivel I disponible;
- muestra niveles completados por módulo;
- muestra progreso general;
- permite abrir GPIO I directamente;
- enlaza a la ruta de aprendizaje.

## Barra Superior Actualizada

Archivo modificado:

```text
frontend/src/components/layout/TopBar.tsx
```

Se agregó:

- progreso general en porcentaje.

La barra superior ahora muestra:

- modo;
- módulo activo;
- nivel activo;
- progreso;
- ejecución local;
- pin seleccionado;
- estado de sesión guardada.

## Criterios de Aceptación Cubiertos

| Criterio | Estado |
|---|---|
| El estudiante puede abrir GPIO Nivel I y ver concepto, visual y práctica placeholder. | Cumplido |
| ADC y PWM tienen rutas de aprendizaje visibles. | Cumplido |
| Las visualizaciones reaccionan a sliders o toggles. | Cumplido |
| La mini evaluación muestra preguntas y feedback inmediato. | Cumplido |
| Una evaluación fallida sugiere repaso o consulta al tutor. | Cumplido |
| Hay bloqueo/desbloqueo básico por nivel. | Cumplido |
| El tutor muestra preguntas sugeridas según la lección activa. | Cumplido |

## Comandos de Ejecución

Instalar dependencias:

```bash
cd frontend
npm install
```

Ejecutar en desarrollo:

```bash
cd frontend
npm run dev
```

URL local:

```text
http://localhost:5173/
```

Compilar para producción:

```bash
cd frontend
npm run build
```

## Verificación Realizada

Se ejecutó:

```bash
npm run build
curl -I http://localhost:5173/
```

Resultados:

- compilación TypeScript correcta;
- build de Vite correcto;
- servidor local respondió HTTP 200;
- los assets siguen integrando el SVG del ESP32;
- no se agregaron nuevas dependencias externas.

## Pendientes para la Iteración 3

Según la especificación, la siguiente iteración debe enfocarse en:

- catálogo de prácticas guiadas;
- formularios de configuración de prácticas;
- validación de pines y parámetros;
- motor de plantillas determinístico;
- generación de código desde plantillas;
- vista de código generado;
- trazabilidad configuración -> código;
- prácticas para:
  - GPIO LED output;
  - ADC lectura de potenciómetro;
  - PWM control de brillo.

No debe delegarse la generación de código al tutor. El código debe salir del motor de plantillas.

## Estado Final de la Iteración

La aplicación ya no es solo una base navegable. Ahora funciona como una primera herramienta didáctica interactiva:

- muestra módulos reales;
- organiza aprendizaje por niveles;
- permite interactuar con señales;
- evalúa comprensión básica;
- controla avance por nivel;
- adapta el panel de tutor al contexto.

La arquitectura queda preparada para que la iteración 3 conecte prácticas parametrizables y generación determinística de código ESP-IDF.
