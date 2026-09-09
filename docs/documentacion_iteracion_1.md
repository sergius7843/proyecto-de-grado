# Documentación de la Iteración 1

## Proyecto

**Nombre de la aplicación:** ESP32 Lab Tutor  
**Objetivo de la iteración:** construir la base local de la herramienta educativa, incluyendo selección de modo, estructura principal de interfaz, estado de sesión y primera versión del pinout interactivo del ESP32.

Esta iteración corresponde a:

- **EF-01:** acceso diferenciado a modo docente y modo estudiante.
- **EF-02:** consulta interactiva del pinout ESP32.
- **EF-13:** manejo inicial del estado de práctica/sesión.
- **RF-01:** gestionar modo docente.
- **RF-02:** gestionar modo estudiante.
- **RF-03:** presentar pinout interactivo.

## Alcance Implementado

En esta primera iteración se desarrolló únicamente la base de la aplicación. No se implementó todavía generación de código, motor de plantillas, tutor real, validaciones completas de prácticas ni módulos didácticos completos.

Se implementó:

- Aplicación frontend con React, Vite y TypeScript.
- Configuración de Tailwind CSS con la paleta definida en la especificación.
- Pantalla inicial para seleccionar modo estudiante o modo docente.
- Estructura general de la interfaz:
  - barra superior;
  - navegación lateral;
  - área principal de trabajo;
  - panel contextual del tutor como placeholder;
  - stepper inferior para el modo estudiante.
- Pantalla de inicio para estudiante.
- Pantalla de inicio para docente.
- Pinout interactivo del ESP32 de 30 pines usando el SVG existente.
- Catálogo local de pines del ESP32 en formato JSON.
- Estados visuales de pines:
  - sin filtro;
  - compatible;
  - seleccionado;
  - no compatible;
  - con precaución.
- Persistencia básica de sesión en `localStorage`.
- Comandos de desarrollo y compilación.

## Tecnologías Usadas

| Tecnología | Uso |
|---|---|
| React | Construcción de componentes de interfaz. |
| TypeScript | Tipado de sesión, pines, navegación y estado. |
| Vite | Servidor de desarrollo y empaquetado frontend. |
| Tailwind CSS | Sistema visual, layout y estilos utilitarios. |
| Lucide React | Iconografía de botones, navegación y estados. |
| localStorage | Persistencia básica de modo, vista activa, filtro y pin seleccionado. |

## Estructura Creada

```text
frontend/
  index.html
  package.json
  package-lock.json
  postcss.config.js
  tailwind.config.js
  tsconfig.json
  vite.config.ts
  .gitignore
  src/
    main.tsx
    vite-env.d.ts
    app/
      App.tsx
      navigation.ts
    components/
      layout/
        AppShell.tsx
        BottomStepper.tsx
        LeftSidebar.tsx
        TopBar.tsx
        TutorPanel.tsx
      pinout/
        Esp32Pinout.tsx
        PinBadge.tsx
        PinInfoCard.tsx
      screens/
        ModeSelection.tsx
        PlaceholderScreen.tsx
        StudentHome.tsx
        TeacherHome.tsx
    content/
      pins_esp32.json
    state/
      sessionStore.ts
    styles/
      globals.css
    types/
      session.ts
```

## Componentes Principales

### `App.tsx`

Archivo principal de la aplicación. Decide qué pantalla mostrar según el estado actual:

- selección de modo si todavía no hay modo activo;
- inicio estudiante;
- inicio docente;
- pinout interactivo;
- pantallas placeholder para secciones futuras.

También conecta el estado de sesión con los componentes de layout.

### `sessionStore.ts`

Implementa el estado de sesión inicial con React y `localStorage`.

Guarda:

- modo activo (`student` o `teacher`);
- vista actual;
- módulo activo;
- nivel actual;
- filtro activo del pinout;
- pin seleccionado;
- progreso inicial.

Acciones disponibles:

- seleccionar modo;
- cambiar vista;
- seleccionar pin;
- cambiar filtro del pinout;
- volver a selección de modo.

### `AppShell.tsx`

Define la estructura general de la aplicación una vez seleccionado un modo:

```text
TopBar
LeftSidebar | MainWorkspace | TutorPanel
BottomStepper en modo estudiante
```

Esta estructura responde al diseño recomendado en la especificación original.

### `TopBar.tsx`

Muestra información de contexto siempre visible:

- nombre de la herramienta;
- modo activo;
- módulo activo;
- nivel actual;
- estado de ejecución local;
- pin seleccionado;
- indicador de sesión guardada;
- botón para cambiar de modo.

### `LeftSidebar.tsx`

Muestra navegación visible y etiquetada. No usa navegación oculta por hover.

En modo estudiante incluye:

- Inicio;
- Ruta de aprendizaje;
- Pinout ESP32;
- GPIO;
- ADC;
- PWM;
- Prácticas guiadas;
- Mini evaluaciones;
- Evidencias;
- Ajustes.

En modo docente incluye:

- Inicio docente;
- Pinout explicativo;
- Comparar señales;
- GPIO;
- ADC;
- PWM;
- Prácticas demostrativas;
- Preguntas guía.

### `TutorPanel.tsx`

Panel contextual preparado para futuras iteraciones.

En esta primera versión:

- muestra contexto activo;
- muestra pista basada en el pin seleccionado;
- aclara que el tutor no genera código;
- ofrece preguntas sugeridas.

No hay integración con backend ni modelo de IA en esta iteración.

### `BottomStepper.tsx`

Muestra el flujo de aprendizaje del estudiante:

```text
Concepto -> Pin físico -> Señal -> Práctica -> Evaluación
```

En esta iteración funciona como orientación visual del proceso didáctico.

### `ModeSelection.tsx`

Pantalla inicial de la aplicación.

Permite elegir entre:

- modo estudiante;
- modo docente.

También comunica que la herramienta se ejecuta localmente.

### `StudentHome.tsx`

Pantalla inicial para estudiantes.

Incluye:

- objetivo de aprendizaje inicial;
- tarjetas para GPIO, ADC y PWM;
- GPIO como primer módulo disponible;
- ADC y PWM mostrados como bloqueados para respetar la progresión;
- resumen de sesión;
- acción sugerida para abrir el pinout.

### `TeacherHome.tsx`

Pantalla inicial para docentes.

Incluye:

- acceso rápido al pinout explicativo;
- tarjetas de presentación para GPIO, ADC y PWM;
- comparación conceptual breve entre señal digital, analógica y PWM.

### `Esp32Pinout.tsx`

Componente principal del pinout interactivo.

Usa el archivo SVG ubicado en:

```text
ESP32_svg/gemini-svg.svg
```

Sobre el SVG se dibuja una capa interactiva con los pines definidos en `pins_esp32.json`.

Permite filtrar por:

- GPIO;
- ADC;
- PWM;
- cuidados/restricciones.

Al seleccionar un pin, actualiza el estado de sesión y muestra su información técnica.

### `PinInfoCard.tsx`

Muestra información del pin seleccionado:

- nombre del pin;
- estado según filtro activo;
- capacidades;
- uso recomendado;
- advertencias y restricciones.

### `PinBadge.tsx`

Componente pequeño para mostrar estados visuales de los pines:

- compatible;
- seleccionado;
- no compatible;
- precaución;
- sin filtro.

## Catálogo de Pines

El archivo `frontend/src/content/pins_esp32.json` contiene la primera versión del catálogo local de pines.

Cada pin incluye:

```ts
type Esp32Pin = {
  id: string;
  label: string;
  gpio?: number;
  x: number;
  y: number;
  side: "left" | "right";
  type: "gpio" | "power" | "ground" | "system";
  capabilities: PinCapability[];
  aliases: string[];
  recommendedFor: string[];
  restrictions: string[];
  warning?: string;
  inputOnly?: boolean;
  bootSensitive?: boolean;
};
```

Se documentaron pines de señal, alimentación, tierra y sistema. También se añadieron restricciones didácticas importantes:

- GPIO 34, 35, 36 y 39 como pines solo de entrada.
- Pines con precaución de arranque como GPIO 2, 5, 12 y 15.
- Pines UART0 con advertencia por uso en programación y monitor serial.
- Pines ADC2 con nota sobre posible conflicto cuando se usa WiFi.
- Pines de alimentación y GND marcados como no programables.

## Lógica del Pinout

La función principal para calcular el estado visual de cada pin es `getPinState`.

Reglas actuales:

- Si el pin está seleccionado, su estado es `selected`.
- Si el filtro es GPIO, se consideran compatibles los pines con entrada o salida digital.
- Si el filtro es ADC, se consideran compatibles los pines con capacidad `adc`.
- Si el filtro es PWM, se consideran compatibles los pines con capacidad `pwm` que no sean solo entrada.
- Si el filtro es restricciones, se resaltan pines con advertencias, restricciones o condición de solo entrada.
- Pines de alimentación, GND o sistema aparecen como no compatibles para usos de señal.

## Diseño Visual

La interfaz sigue el estilo solicitado:

- fondo claro;
- superficies blancas;
- bordes grises suaves;
- jerarquía visual limpia;
- colores técnicos por periférico:
  - GPIO verde;
  - ADC naranja;
  - PWM violeta;
  - navegación azul;
  - advertencias ámbar;
  - errores rojos;
  - éxito esmeralda.

Los tokens de color se declararon en:

```text
frontend/src/styles/globals.css
frontend/tailwind.config.js
```

## Criterios de Aceptación Cubiertos

| Criterio | Estado |
|---|---|
| El usuario puede seleccionar modo estudiante o docente. | Cumplido |
| La navegación lateral es visible y entendible. | Cumplido |
| Existe panel de tutor contextual como placeholder. | Cumplido |
| El pinout muestra estados default, compatible, selected, incompatible y warning. | Cumplido |
| Seleccionar un pin muestra información del pin. | Cumplido |
| La UI usa estilo blanco, didáctico y técnico. | Cumplido |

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

Se ejecutaron estos pasos:

```bash
npm install
npm run build
npm run dev
curl -I http://localhost:5173/
```

Resultados:

- instalación de dependencias correcta;
- compilación TypeScript y Vite correcta;
- servidor Vite activo en `http://localhost:5173/`;
- respuesta HTTP 200 desde la URL local;
- el SVG del ESP32 se integró correctamente como asset de Vite.

## Archivos Generados por Herramientas

Durante la instalación y compilación se generaron:

- `frontend/node_modules/`;
- `frontend/dist/`;
- `frontend/package-lock.json`;
- `frontend/tsconfig.tsbuildinfo`.

Se añadió `.gitignore` para evitar versionar:

```text
node_modules/
dist/
*.tsbuildinfo
.env
.env.local
```

## Pendientes para la Iteración 2

Según la especificación, la siguiente iteración debe enfocarse en:

- rutas o vistas reales para módulos GPIO, ADC y PWM;
- tres niveles por módulo como contenido data-driven;
- visualización de señal digital;
- visualización de señal analógica;
- visualización de señal PWM;
- componentes de mini evaluación;
- bloqueo y desbloqueo de niveles;
- preguntas sugeridas del tutor basadas en la lección activa.

No deben implementarse todavía:

- generación de código;
- motor Jinja2;
- backend de tutor real;
- exportación de proyectos ESP-IDF.

## Estado Final de la Iteración

La primera iteración deja una base funcional y navegable para continuar el desarrollo. El usuario ya puede seleccionar un modo, consultar el pinout del ESP32, cambiar filtros de compatibilidad y seleccionar pines para ver información educativa básica.

La aplicación está preparada para que la iteración 2 agregue contenido didáctico, visualizaciones de señales y mini evaluaciones sin rehacer la arquitectura principal.
