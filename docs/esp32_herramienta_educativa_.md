# ESP32 Educational Tool — Coding Agent Reference

## Project Overview

This is a **local-execution educational tool** for teaching ESP32 peripherals (GPIO, ADC, PWM) to secondary technical students (Bachillerato Técnico Humanístico, BTH). It includes a teacher mode, a student mode, an interactive pinout, guided practices with code generation from templates, and a hybrid AI tutor.

---

## Functional Requirements

| Code  | Requirement                        | Description                                                                                         | Priority |
|-------|------------------------------------|-----------------------------------------------------------------------------------------------------|----------|
| RF-01 | Manage teacher mode                | Mode oriented to content explanation, signal visualization and example demonstrations.              | High     |
| RF-02 | Manage student mode                | Mode oriented to module browsing, practice development and tutor usage.                             | High     |
| RF-03 | Present interactive pinout         | Visual representation of the ESP32 to query pins, functions and restrictions.                       | High     |
| RF-04 | Manage GPIO didactic module        | Present content, examples and practices related to digital I/O.                                     | High     |
| RF-05 | Manage ADC didactic module         | Present content, examples and practices related to analog reading and digital conversion.           | High     |
| RF-06 | Manage PWM didactic module         | Present content, examples and practices related to frequency, resolution and duty cycle.            | High     |
| RF-07 | Organize content by levels         | Structure each peripheral's content in progressively complex levels.                                | High     |
| RF-08 | Present signal visualizations      | Visually represent digital signals, analog signals and PWM signals.                                 | High     |
| RF-09 | Manage practice catalog            | Offer guided practices associated with GPIO, ADC and PWM.                                           | High     |
| RF-10 | Configure GPIO practice            | Allow configuring digital output/input practices with compatible pins.                              | High     |
| RF-11 | Configure ADC practice             | Allow selecting ADC-compatible pins and basic reading parameters.                                   | High     |
| RF-12 | Configure PWM practice             | Allow configuring pin, frequency, resolution and duty cycle within defined values.                  | High     |
| RF-13 | Manage preconfigured templates     | Store base code structures associated with specific practices.                                      | High     |
| RF-14 | Generate code from templates       | Insert user-selected parameters into preconfigured templates.                                       | High     |
| RF-15 | Preview generated code             | Show generated code and its relationship to the configured practice.                                | Medium   |
| RF-16 | Validate pins and parameters       | Verify compatibility between pin, peripheral and parameters before generating a practice.           | High     |
| RF-17 | Integrate hybrid intelligent tutor | Offer conceptual assistance based on active module, level and practice.                             | High     |
| RF-18 | Contextualize tutor responses      | Tutor must consider peripheral, level, practice and configured parameters when guiding the student. | High     |
| RF-19 | Apply mini evaluations             | Present brief questions or activities to verify comprehension before advancing levels.              | Medium   |
| RF-20 | Log basic usage evidence           | Save basic information about completed practices, evaluation results and identified difficulties.    | Medium   |

---

## Non-Functional Requirements

| Code   | Requirement                        | Description                                                                                                    | Priority |
|--------|------------------------------------|----------------------------------------------------------------------------------------------------------------|----------|
| RNF-01 | Local execution                    | Must run on a local machine without requiring a permanent internet connection.                                  | High     |
| RNF-02 | Understandable interface           | Interface must present information clearly for secondary technical students.                                    | High     |
| RNF-03 | Coherent visual organization       | Modules, practices, pinout, tutor and code must be organized consistently.                                     | High     |
| RNF-04 | Reduced cognitive load             | Avoid presenting too many concepts or parameters simultaneously.                                               | High     |
| RNF-05 | Language appropriate to level      | Explanations, warnings and tutor responses must use language accessible to BTH students.                       | High     |
| RNF-06 | Pedagogical control of tutor       | Tutor must stay within the scope of GPIO, ADC, PWM and defined practices.                                      | High     |
| RNF-07 | Separation: tutor vs code gen      | Tutor must NOT freely generate practice code; that is exclusively the template engine's responsibility.        | High     |
| RNF-08 | Preventive validation              | System must block incompatible or confusing configurations before generating a practice.                       | High     |
| RNF-09 | Config-to-code traceability        | Student must be able to see how their selected parameters appear reflected in the generated code.              | High     |
| RNF-10 | ESP32 compatibility                | All practices and validations must target the ESP32 as the reference board.                                    | High     |

---

## Functional Scenarios

| Code  | Functional Scenario                                     | Main Actor          | Learning Relationship                                                                 |
|-------|---------------------------------------------------------|---------------------|---------------------------------------------------------------------------------------|
| EF-01 | Differentiated access to teacher and student mode       | Teacher / Student   | Organizes resources according to role in the educational process.                    |
| EF-02 | ESP32 interactive pinout consultation                   | Teacher / Student   | Facilitates the relationship between physical pin, function and technical restriction.|
| EF-03 | Didactic module consultation by peripheral              | Teacher / Student   | Allows studying GPIO, ADC and PWM through organized content.                         |
| EF-04 | Visualization of digital, analog and PWM signals        | Teacher / Student   | Supports understanding of abstract concepts through visual resources.                |
| EF-05 | Selection of preconfigured practices                    | Student             | Links reviewed content with guided lab activities.                                   |
| EF-06 | Parametrizable GPIO practice configuration              | Student             | Allows applying digital I/O via LED and button.                                      |
| EF-07 | Parametrizable ADC practice configuration               | Student             | Allows relating an analog signal to a digital value.                                 |
| EF-08 | Parametrizable PWM practice configuration               | Student             | Allows modifying parameters such as frequency, resolution and duty cycle.            |
| EF-09 | Preview of code generated from templates                | Student             | Shows the relationship between visual configuration and generated code.              |
| EF-10 | Pin and parameter compatibility validation              | System              | Prevents incompatible configurations and reinforces technical restrictions.          |
| EF-11 | Contextual interaction with the intelligent tutor       | Student             | Provides conceptual guidance during modules and practices.                           |
| EF-12 | Tutor contextualization based on active practice        | System / Tutor      | Enables responses related to the peripheral, level and selected parameters.          |
| EF-13 | Practice state management                               | System              | Preserves practice, parameters, validations and generated code during the session.   |

---

## Iteration Plan (Development Roadmap)

### Iteration 1 — Base Architecture, Usage Modes and Interactive Pinout
- **Goal:** Build the local base of the tool, main navigation, teacher/student modes and initial ESP32 representation.
- **Linked scenarios:** EF-01, EF-02, EF-13
- **Linked requirements:** RF-01, RF-02, RF-03
- **Output:** Base interface, mode selection, initial interactive pinout and basic session state.

### Iteration 2 — Didactic Modules and Signal Visualization
- **Goal:** Implement educational modules per peripheral and visual representations of digital, analog and PWM signals.
- **Linked scenarios:** EF-03, EF-04
- **Linked requirements:** RF-04, RF-05, RF-06, RF-07, RF-08, RF-19
- **Output:** GPIO, ADC and PWM modules organized by levels, signal visualizations and initial mini evaluations.

### Iteration 3 — Parametrizable Practices and Template Engine
- **Goal:** Develop the practice catalog, parameter configuration and controlled code generation via templates.
- **Linked scenarios:** EF-05, EF-06, EF-07, EF-08, EF-09, EF-13
- **Linked requirements:** RF-09, RF-10, RF-11, RF-12, RF-13, RF-14, RF-15
- **Output:** Configurable GPIO, ADC and PWM practices, template engine and code preview.

### Iteration 4 — Validations, Intelligent Tutor and Integration
- **Goal:** Integrate full validations, contextual intelligent tutor, evidence logging and final component integration.
- **Linked scenarios:** EF-10, EF-11, EF-12, EF-13
- **Linked requirements:** RF-16, RF-17, RF-18, RF-19, RF-20
- **Output:** Integrated system with validations, contextual tutor, mini evaluations and basic evidence log.

---

## Instructional Design

### Content Organization by Module and Level

| Module | Level I                              | Level II                                               | Level III                                   |
|--------|--------------------------------------|--------------------------------------------------------|---------------------------------------------|
| GPIO   | Digital I/O fundamentals             | Direct/inverse logic, pull-up/pull-down resistors      | GPIO in combined practices                  |
| ADC    | Analog signal and basic reading      | Resolution, reading range and digital value conversion | Value interpretation and threshold usage    |
| PWM    | Basic PWM concept and brightness     | Frequency, resolution and duty cycle                   | Gradual control and combined practices      |

Each level = brief learning unit: content → visual → guided practice → mini evaluation.
If evaluation shows difficulty → system suggests content review or tutor consultation.

---

### GPIO Module Detail

| Level   | Content                                              | Learning Objective                                                                                         | Associated Practice                                              | Brief Evaluation                                                                  |
|---------|------------------------------------------------------|------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------|-----------------------------------------------------------------------------------|
| GPIO I  | Digital I/O, HIGH/LOW states, basic LED and button   | Recognize that a GPIO pin can be input or output and that its states represent logic levels.               | Turn LED on/off via output pin. Read button state via input pin. | Identify what happens when a pin is configured as HIGH or LOW output.            |
| GPIO II | Direct logic, inverse logic, INPUT_PULLUP, pull-up/down | Understand that HIGH doesn't always mean "on" and LOW doesn't always mean "off", depending on wiring.  | Control LED/relay under direct and inverse logic. Read button with INPUT_PULLUP. | Differentiate direct vs inverse logic wiring behavior.               |
| GPIO III | GPIO in combined practices and simple sequences     | Apply digital I/O in a practice where an input action produces an output behavior.                        | Button that controls a LED or a simple LED sequence.             | Explain the relationship between input, logic condition and physical output.     |

**Tutor scope for GPIO:** logic states, connections, inverse logic, pin configuration. Example tutor questions: "Is the LED connected at anode or cathode?" / "What value is read when the button is not pressed with INPUT_PULLUP?"

---

### ADC Module Detail

| Level   | Content                                              | Learning Objective                                                                                                      | Associated Practice                                               | Brief Evaluation                                                                            |
|---------|------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------|---------------------------------------------------------------------------------------------|
| ADC I   | Digital vs analog signal. Basic potentiometer reading | Recognize that an analog signal varies within a voltage range and that ADC converts it to a digital value.             | Read a potentiometer via an ADC-compatible pin.                   | Identify what type of pin is used to read an analog signal.                                |
| ADC II  | Resolution, reading range and voltage-to-digital relationship | Understand that ADC reading depends on resolution and that the obtained value is a digital approximation.     | Visualize potentiometer variation and its digital value mapping.  | Relate a low/mid/high ADC reading to a physical potentiometer variation.                   |
| ADC III | Value interpretation, thresholds and basic decisions | Apply ADC reading to activate an output or modify behavior based on a defined threshold.                               | Turn on LED when potentiometer reading exceeds a set value.       | Explain why an analog reading can be used for program decision-making.                     |

**Tutor scope for ADC:** analog vs digital difference, ADC function, voltage-reading-value relationship. Can guide when student selects non-ADC-compatible pin or misinterprets read value.

---

### PWM Module Detail

| Level   | Content                                               | Learning Objective                                                                                                 | Associated Practice                                              | Brief Evaluation                                                                       |
|---------|-------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------|----------------------------------------------------------------------------------------|
| PWM I   | Basic PWM concept, fast digital signal, brightness    | Recognize that PWM modifies the perceived effect of an output by changing activation time.                        | Basic LED brightness control via PWM.                            | Identify that PWM is not a continuous analog signal but a modulated digital signal.   |
| PWM II  | Duty cycle, frequency and resolution                  | Understand how duty cycle modifies high-state time and how frequency and resolution affect signal control.         | Modify duty cycle and observe brightness changes visually.       | Relate a higher duty cycle to a longer signal activation time.                        |
| PWM III | Gradual control and combined practices                | Apply PWM in a practice where another value or input modifies the output behavior.                                 | Control LED brightness with the value read from a potentiometer. | Explain how an ADC reading can be used to modify a PWM output.                        |

**Tutor scope for PWM:** analog voltage vs PWM difference, duty cycle effects, frequency/resolution/percentage confusion. Can relate visual signal representation to physical LED behavior.

---

### Mini Evaluation Types

| Activity Type         | Description                                                             | Example                                                                          |
|-----------------------|-------------------------------------------------------------------------|----------------------------------------------------------------------------------|
| Conceptual question   | Verifies understanding of a definition or basic difference.             | What is the difference between a digital and an analog signal?                  |
| Signal interpretation | Asks to identify behavior of a visually represented signal.             | Identify which signal is PWM and which is analog.                               |
| Pin selection         | Evaluates whether the student knows which pin to use for a practice.    | Choose an ADC-compatible pin to read a potentiometer.                           |
| Connection analysis   | Checks the relationship between physical wiring and logic state.        | Determine if an LED turns on with HIGH or LOW based on its connection.          |
| Guided practice       | Configure parameters and observe generated code.                        | Configure PWM to control LED brightness.                                        |
| Combined practice     | Integrates more than one peripheral in an activity.                     | Read a potentiometer with ADC and use that value to modify PWM.                 |

---

### Student Advancement Path

| Stage               | Student Action                                  | System Response                                                              |
|---------------------|-------------------------------------------------|------------------------------------------------------------------------------|
| Module start        | Selects GPIO, ADC or PWM.                       | System shows the initial level and module objectives.                        |
| Conceptual review   | Reads explanation and observes visual resources.| System presents examples and signal or wiring representations.               |
| Guided practice     | Configures parameters within allowed options.   | System validates config and shows its relationship to generated code.        |
| Mini evaluation     | Answers brief questions or interprets a case.   | System determines if student can advance or needs review.                    |
| Feedback            | Consults doubts or receives recommendations.    | Tutor delivers hints, explanations or guiding questions.                     |
| Advancement         | Completes current level.                        | System enables the next level or an integration practice.                    |

---

## System Architecture — Main Components

| Component                    | Main Function                                                                                       |
|------------------------------|-----------------------------------------------------------------------------------------------------|
| Main interface               | Access to teacher mode, student mode, didactic modules, practices and intelligent tutor.            |
| Didactic modules             | Present content organized by peripheral and learning level.                                         |
| Interactive pinout           | Visually represents the ESP32 board; allows querying pins, functions and restrictions.              |
| Pin and peripheral catalog   | Stores capabilities, restrictions and compatibilities of ESP32 pins.                                |
| Practice manager             | Manages preconfigured practices associated with GPIO, ADC and PWM.                                  |
| Validation engine            | Verifies compatibility between pin, peripheral, parameters and selected practice.                   |
| Template engine              | Inserts user-selected parameters into predefined code templates.                                    |
| Code previewer               | Shows generated code and allows relating it to the performed configuration.                         |
| Hybrid intelligent tutor     | Provides conceptual guidance, hints, guiding questions and contextual feedback.                     |
| Evidence log                 | Stores basic data about practices, mini evaluations and student interaction.                        |

---

## Key Design Constraints for Implementation

1. **Local execution first** — must work offline; internet only needed for the AI tutor API calls if using an external LLM.
2. **Tutor is NOT a code generator** — the tutor only explains concepts; all code comes exclusively from the template engine.
3. **Template engine is deterministic** — given a pin + peripheral + parameters, output is predictable and traceable.
4. **Pin validation is mandatory** — before any code generation, the system must validate that the selected pin supports the requested peripheral (e.g., not all ESP32 pins support ADC; GPIO 34-39 are input-only; avoid GPIO 6-11 for flash).
5. **Progressive content locking** — level II content should only be accessible after level I evaluation is passed (or teacher override).
6. **Session state must persist** — current practice, selected parameters, current module/level, and generated code must be preserved within the session.
7. **Cognitive load reduction** — never show all parameters at once; reveal them progressively as the student advances.
8. **Language target** — all UI text, tutor responses and error messages must be in Spanish and at a secondary school reading level.
---

# Added Specification — UI/UX, Module Content and Agent Implementation Guide

> This section complements the previous reference. The coding agent must treat it as a product specification, not as optional inspiration. The goal is to avoid a generic AI-generated interface and build a coherent educational laboratory interface aligned with MeISE, cognitive load reduction and the ESP32 learning path.

---

## Product Experience Definition

The product must feel like a **didactic electronics laboratory**, not a generic dashboard, not a corporate SaaS panel, and not a full IDE.

The interface must always help the student connect:

```text
concept -> physical pin -> signal -> parameter -> generated code -> tutor feedback
```

The central learning object is not the code alone. The central learning object is the relationship between the ESP32 peripheral, the physical circuit, the visual signal and the generated ESP-IDF code.

### Main UX Goals

1. **Make invisible electronics visible**: digital states, analog variation and PWM duty cycle must be visually represented.
2. **Reduce extraneous cognitive load**: do not show all concepts, parameters or code at once.
3. **Preserve technical fidelity**: the tool must not hide that ESP32 pins have restrictions and that ESP-IDF has a real project structure.
4. **Guide without replacing the teacher**: the tutor helps, asks, explains and gives hints; it does not freely solve everything.
5. **Use controlled generation**: code comes from deterministic templates, never from the tutor.
6. **Support teacher and student differently**: teacher mode is for demonstration; student mode is for guided practice.

---

## Theoretical Design Basis for UI and Evaluations

The mini evaluations and interface decisions must be grounded in educational and usability principles. Use these ideas in comments, documentation and thesis alignment.

### Cognitive Load and Segmentation

Use progressive disclosure and short learning units. Each level must be divided into small segments:

```text
brief explanation -> visual representation -> guided interaction -> practice -> mini evaluation -> feedback
```

Rationale: students should process one concept at a time, especially because ESP32 learning requires relating code, electronics, physical pins and signal behavior.

### Multimedia Learning

Use words + visuals together, but avoid decorative images. Every diagram, signal or pinout element must support a learning goal.

Practical rule: do not show a signal visualization unless it directly explains the current concept or selected practice.

### Recognition Rather than Recall

The interface must keep important options visible: active module, level, selected pin, selected practice, validation state and tutor context. Avoid hiding essential navigation behind hover-only behavior.

### Formative Assessment

Mini evaluations are not exams. They are **brief formative checks** used to decide whether the student advances, reviews content, repeats a practice or asks the tutor for help.

Implementation rule:

```text
Mini evaluation result -> immediate feedback -> suggested next action
```

### Gagné-Inspired Instructional Flow

Each level should follow this instructional sequence:

1. Gain attention with a short problem or visual example.
2. State the learning objective.
3. Recall prerequisite knowledge.
4. Present the concept with visual support.
5. Guide the student through one interaction.
6. Let the student perform a practice.
7. Provide feedback.
8. Apply a mini evaluation.
9. Enable progress or suggest review.

---

## Visual Style Guide

### Theme

Use a **white, clean, didactic technical theme**.

Do not use cyberpunk, neon-dark, futuristic AI dashboard, excessive gradients, glassmorphism overload or generic SaaS visuals.

The design should look like a modern educational lab tool:

- clean white background;
- soft gray surfaces;
- technical accent colors;
- readable cards;
- clear visual hierarchy;
- code displayed as a secondary technical artifact;
- pinout and signals as primary visual learning artifacts.

### Recommended Color Palette

Use these colors as design tokens. The frontend should centralize them in Tailwind config or CSS variables.

```css
:root {
  --bg-app: #F8FAFC;
  --bg-surface: #FFFFFF;
  --bg-muted: #F1F5F9;
  --bg-subtle: #F8FAFC;

  --text-primary: #0F172A;
  --text-secondary: #475569;
  --text-muted: #64748B;

  --border-soft: #E2E8F0;
  --border-strong: #CBD5E1;

  --primary: #2563EB;
  --primary-soft: #DBEAFE;

  --gpio: #16A34A;
  --gpio-soft: #DCFCE7;

  --adc: #F97316;
  --adc-soft: #FFEDD5;

  --pwm: #7C3AED;
  --pwm-soft: #EDE9FE;

  --success: #059669;
  --success-soft: #D1FAE5;

  --warning: #D97706;
  --warning-soft: #FEF3C7;

  --danger: #DC2626;
  --danger-soft: #FEE2E2;

  --info: #0284C7;
  --info-soft: #E0F2FE;

  --code-bg: #0F172A;
  --code-text: #E2E8F0;
}
```

### Color Use by Peripheral

| Peripheral | Color | UI Meaning |
|---|---|---|
| GPIO | Green | Digital input/output, HIGH/LOW states, LED/button logic |
| ADC | Orange | Analog variation, voltage, conversion to digital value |
| PWM | Purple | Modulated digital signal, duty cycle, brightness control |
| General / Navigation | Blue | System actions, selected mode, primary buttons |
| Warning | Amber | Risk, caution, boot pin, configuration note |
| Error | Red | Invalid pin, invalid parameter, blocked generation |
| Success | Emerald | Valid configuration, completed level, passed evaluation |

### Typography

Use:

```text
Primary UI font: Inter, system-ui, sans-serif
Code font: JetBrains Mono, Fira Code, Consolas, monospace
```

Rules:

- Body text: 14–16 px.
- Section titles: 18–24 px.
- Cards: clear heading + short description.
- Avoid long paragraphs inside the UI. Prefer small blocks and expandable details.
- All visible text must be in Spanish.

### Component Style

Cards:

```text
background: white
border: 1px solid soft gray
radius: 16px
shadow: subtle
padding: 16–24px
```

Buttons:

- Primary button: blue background, white text.
- Peripheral action buttons: use peripheral color only when the action belongs to the active peripheral.
- Disabled buttons must show reason through tooltip or inline help.

Badges:

- `Compatible`
- `No compatible`
- `Solo entrada`
- `Precaución de arranque`
- `Reservado / Flash`
- `Nivel completado`
- `Requiere repaso`

---

## Main Layout Recommendation

Use this layout as the default application shell:

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ TopBar: ESP32 Lab Tutor | Modo | Módulo activo | Nivel | Progreso | Estado  │
├───────────────┬───────────────────────────────────────────────┬─────────────┤
│ LeftSidebar   │ Main Workspace                                │ TutorPanel  │
│ Navigation    │ Current learning / practice content            │ Contextual  │
│               │ Pinout + signal + practice + code              │ AI tutor    │
├───────────────┴───────────────────────────────────────────────┴─────────────┤
│ Optional Bottom Stepper: Concepto -> Visual -> Práctica -> Evaluación        │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Required Layout Zones

| Zone | Purpose | Behavior |
|---|---|---|
| TopBar | Shows mode, active module, level, progress and local execution state | Always visible |
| LeftSidebar | Main navigation | Fixed by default, collapsible but not hover-only |
| Main Workspace | Learning content, pinout, visualizations, practices and code | Changes according to active route |
| TutorPanel | Contextual AI tutor | Right side, collapsible, remembers current context |
| Bottom Stepper | Shows current instructional step | Optional but recommended in student mode |

### Do Not Use Hover-Only Main Navigation

A bottom hover dock may be visually attractive, but it should not be the main navigation because it increases recall load. If implemented, it must be secondary and all important labels must remain visible.

Preferred navigation:

```text
Left sidebar -> main navigation
Bottom stepper -> current learning process
Right panel -> tutor
```

---

## Navigation Structure

### Student Mode Navigation

```text
Inicio
Ruta de aprendizaje
Pinout ESP32
Módulos
  GPIO
    Nivel I: Entrada y salida digital
    Nivel II: Lógica directa e inversa
    Nivel III: Práctica combinada
  ADC
    Nivel I: Señal analógica
    Nivel II: Resolución y conversión
    Nivel III: Umbrales
  PWM
    Nivel I: Concepto de PWM
    Nivel II: Frecuencia, resolución y duty
    Nivel III: Control gradual
Prácticas guiadas
Mini evaluaciones
Evidencias
Ajustes
```

### Teacher Mode Navigation

```text
Inicio docente
Presentar módulo
  GPIO
  ADC
  PWM
Comparar señales
Pinout explicativo
Prácticas demostrativas
Preguntas guía
```

Teacher mode must not force level locking. The teacher can open any module, signal, practice or demonstration.

---

## Required Screen Examples as ASCII Wireframes

### 1. Mode Selection Screen

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ ESP32 Lab Tutor                                                             │
│ Herramienta didáctica interactiva para periféricos GPIO, ADC y PWM          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│        ┌─────────────────────────┐       ┌─────────────────────────┐        │
│        │ Modo estudiante         │       │ Modo docente            │        │
│        │ Aprender por niveles    │       │ Presentar y demostrar   │        │
│        │ Prácticas guiadas       │       │ Señales y ejemplos      │        │
│        │ Tutor contextual        │       │ Recursos de clase       │        │
│        │ [Entrar]                │       │ [Entrar]                │        │
│        └─────────────────────────┘       └─────────────────────────┘        │
│                                                                             │
│ Estado: ejecución local | Backend conectado | Tutor local opcional           │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2. Student Home / Learning Path

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ ESP32 Lab Tutor        Modo estudiante       Progreso general: 0%           │
├───────────────┬───────────────────────────────────────────────┬─────────────┤
│ Inicio ●      │ Ruta de aprendizaje                           │ Tutor IA    │
│ Ruta          │                                               │             │
│ Pinout        │ ┌─────────────┐ ┌─────────────┐ ┌───────────┐ │ Hola, puedo │
│ GPIO          │ │ GPIO        │ │ ADC         │ │ PWM       │ │ ayudarte con│
│ ADC           │ │ Digital     │ │ Analógico   │ │ Modulación│ │ conceptos y │
│ PWM           │ │ Disponible  │ │ Bloqueado   │ │ Bloqueado │ │ pistas.     │
│ Prácticas     │ └─────────────┘ └─────────────┘ └───────────┘ │             │
│ Evidencias    │                                               │             │
│               │ Objetivo de hoy: relacionar un pin físico     │ Preguntar...│
│               │ con una señal y una configuración simple.     │             │
└───────────────┴───────────────────────────────────────────────┴─────────────┘
```

### 3. Didactic Level Screen

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ ESP32 Lab Tutor        Estudiante > GPIO > Nivel I      Paso: Concepto      │
├───────────────┬───────────────────────────────────────────────┬─────────────┤
│ GPIO ●        │ GPIO I: Entrada y salida digital              │ Tutor IA    │
│  Nivel I ●    │                                               │ Contexto:   │
│  Nivel II 🔒  │ ┌─────────────────────┐ ┌───────────────────┐ │ GPIO Nivel I│
│  Nivel III 🔒 │ │ Idea clave          │ │ Señal digital     │ │             │
│ ADC           │ │ Un GPIO puede leer  │ │ HIGH ┌───┐ ┌───┐  │ │ Puedo dar   │
│ PWM           │ │ o enviar estados    │ │ LOW  └───┴─┘   └─ │ │ pistas sobre│
│               │ │ HIGH / LOW.         │ └───────────────────┘ │ HIGH/LOW.   │
│               │ └─────────────────────┘                       │             │
│               │ [Ver ejemplo de LED] [Ir a práctica]           │ Preguntar...│
└───────────────┴───────────────────────────────────────────────┴─────────────┘
```

### 4. Practice Configuration + Code Preview

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ ESP32 Lab Tutor        Práctica: Control de brillo con PWM                  │
├───────────────┬───────────────────────────────────────────────┬─────────────┤
│ PWM ●         │ Configuración guiada                          │ Tutor IA    │
│ Prácticas     │                                               │ Contexto:   │
│ Código        │ ┌──────────────────────┐ ┌─────────────────┐ │ PWM Nivel II│
│ Evidencias    │ │ Parámetros           │ │ Señal PWM       │ │ GPIO 18     │
│               │ │ Pin: GPIO 18         │ │ Duty: 60%       │ │ Duty 60%    │
│               │ │ Frecuencia: 5000 Hz  │ │ ┌────┐ ┌────┐   │ │             │
│               │ │ Resolución: 8 bits   │ │ └────┴─┘    └─  │ │ ¿Por qué   │
│               │ │ Duty: 60%            │ └─────────────────┘ │ cambia el  │
│               │ │ Estado: compatible ✔ │                     │ brillo?     │
│               │ └──────────────────────┘                     │             │
│               │ ┌───────────────────────────────────────────┐ │ Preguntar...│
│               │ │ Código generado                           │ │             │
│               │ │ // GPIO seleccionado: 18                  │ │             │
│               │ │ // Duty seleccionado: 60%                 │ │             │
│               │ └───────────────────────────────────────────┘ │             │
└───────────────┴───────────────────────────────────────────────┴─────────────┘
```

### 5. Mini Evaluation Screen

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ ESP32 Lab Tutor        Mini evaluación · GPIO Nivel I                       │
├───────────────┬───────────────────────────────────────────────┬─────────────┤
│ GPIO ●        │ Antes de avanzar                              │ Tutor IA    │
│ Evaluación    │                                               │             │
│               │ Pregunta 1 de 3                               │ Pista       │
│               │                                               │ disponible  │
│               │ En una conexión básica con LED hacia GND,     │ sin resolver│
│               │ ¿qué ocurre cuando el pin está en HIGH?       │ directamente│
│               │                                               │             │
│               │ ○ El LED se apaga                             │ [Dame una   │
│               │ ○ El pin se vuelve analógico                  │ pista]      │
│               │ ● El LED se enciende                          │             │
│               │                                               │             │
│               │ [Comprobar respuesta]                         │             │
└───────────────┴───────────────────────────────────────────────┴─────────────┘
```

### 6. Teacher Mode Presentation Screen

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ ESP32 Lab Tutor        Modo docente        Presentación: PWM                │
├───────────────┬───────────────────────────────────────────────┬─────────────┤
│ Docente       │ PWM: comparación de ciclo de trabajo           │ Recursos    │
│ GPIO          │                                               │             │
│ ADC           │ ┌───────────────────────────────────────────┐ │ Preguntas   │
│ PWM ●         │ │ Duty 25%     Duty 50%       Duty 75%      │ │ guía:       │
│ Comparar      │ │ ┌─┐       ┌──┐          ┌────┐            │ │ ¿PWM es una │
│ señales       │ │ └─┴────   └──┴──        └────┴─          │ │ señal       │
│               │ └───────────────────────────────────────────┘ │ analógica?  │
│               │                                               │             │
│               │ [Cambiar duty] [Comparar con señal analógica] │ [Pantalla   │
│               │                                               │ amplia]     │
└───────────────┴───────────────────────────────────────────────┴─────────────┘
```

---

## Detailed Module and Level Content

All module content must be implemented as structured data, not hardcoded inside UI components. Suggested files:

```text
frontend/src/content/modules/gpio.json
frontend/src/content/modules/adc.json
frontend/src/content/modules/pwm.json
```

Each level must include:

```ts
type LessonLevel = {
  id: string;
  module: 'GPIO' | 'ADC' | 'PWM';
  level: 1 | 2 | 3;
  title: string;
  shortTitle: string;
  learningObjective: string;
  prerequisites: string[];
  keyConcepts: string[];
  studentExplanation: string;
  visualBlocks: VisualBlock[];
  guidedInteraction: GuidedInteraction;
  associatedPracticeId: string;
  miniEvaluationId: string;
  commonMistakes: string[];
  tutorContextHints: string[];
  unlockCriteria: UnlockCriteria;
};
```

---

## GPIO Module — Full Content Specification

### GPIO Level I — Entrada y salida digital

**UI title:** `GPIO I · Entrada y salida digital`

**Learning objective:**

`Comprender que un pin GPIO puede configurarse como entrada o salida digital, y que sus estados HIGH y LOW representan niveles lógicos que se relacionan con una conexión física.`

**Prerequisites:**

- Saber qué es un LED.
- Saber que un circuito necesita conexión a GND.
- Reconocer que un pin del ESP32 puede conectarse a componentes externos.

**Key concepts:**

- GPIO.
- Entrada digital.
- Salida digital.
- Estado HIGH.
- Estado LOW.
- LED.
- Pulsador.
- GND.

**Student explanation in Spanish:**

```text
Un pin GPIO es un punto de conexión del ESP32 que puede usarse para enviar o recibir señales digitales. Cuando se usa como salida, el pin puede colocar un estado HIGH o LOW. Cuando se usa como entrada, el pin puede leer si recibe un estado alto o bajo desde el circuito.

En una práctica básica, un LED puede encenderse cuando el pin está en HIGH si la conexión está hecha hacia GND. Un pulsador puede cambiar el estado leído por el pin cuando se presiona o se suelta.
```

**Visual blocks:**

1. Digital signal card: square wave with HIGH and LOW labels.
2. LED connection diagram: ESP32 GPIO -> resistor -> LED -> GND.
3. Pinout highlight: compatible output pins in green.
4. State simulator: toggle HIGH/LOW and show LED on/off.

**Guided interaction:**

- Student chooses: output LED or input button.
- System shows only required parameters:
  - Practice type.
  - GPIO pin.
  - Output state if LED practice.
- System validates pin before enabling code generation.

**Associated practices:**

- `gpio_led_output_basic`
- `gpio_button_input_basic`

**Mini evaluation:**

3 questions:

1. Conceptual: What is a GPIO used for?
2. Signal interpretation: identify HIGH and LOW in a digital signal.
3. Connection analysis: LED connected to GND turns on with HIGH.

**Common mistakes:**

- Thinking HIGH always means “component on” in every circuit.
- Confusing GND with a signal pin.
- Choosing input-only pins for output practice.
- Believing a digital pin can read any analog value.

**Tutor context hints:**

- Explain HIGH/LOW with simple language.
- Ask about LED direction if the student is confused.
- Remind that the connection changes the observable result.

**Unlock criteria:**

- Student reads concept section.
- Student completes one guided GPIO practice.
- Student scores at least 70% in the mini evaluation or teacher unlocks.

---

### GPIO Level II — Lógica directa, lógica inversa y resistencias pull-up/pull-down

**UI title:** `GPIO II · Lógica directa e inversa`

**Learning objective:**

`Comprender que HIGH no siempre equivale a encendido y LOW no siempre equivale a apagado, porque el comportamiento depende de cómo está conectado el componente.`

**Prerequisites:**

- GPIO Level I completed.
- Basic understanding of HIGH and LOW.
- Basic LED/button practice completed.

**Key concepts:**

- Lógica directa.
- Lógica inversa.
- Pull-up.
- Pull-down.
- INPUT_PULLUP.
- Estado por defecto.
- Pulsador presionado / no presionado.

**Student explanation in Spanish:**

```text
La lógica directa ocurre cuando el resultado visible coincide con la idea intuitiva: por ejemplo, HIGH enciende un LED y LOW lo apaga. La lógica inversa ocurre cuando el circuito está conectado de otra forma y el resultado se invierte: por ejemplo, LOW puede encender un LED.

En los pulsadores también puede existir un estado por defecto. Con INPUT_PULLUP, el pin normalmente lee HIGH cuando el botón no está presionado y lee LOW cuando se presiona.
```

**Visual blocks:**

1. Two LED wiring comparison cards:
   - direct logic: HIGH -> ON.
   - inverse logic: LOW -> ON.
2. Button with INPUT_PULLUP simulator:
   - not pressed -> HIGH.
   - pressed -> LOW.
3. Small truth table visualization.
4. Pinout with allowed input/output pins.

**Guided interaction:**

- Student selects direct or inverse logic.
- Student toggles HIGH/LOW and observes LED behavior.
- Student toggles button pressed/not pressed and sees read value.

**Associated practices:**

- `gpio_led_direct_inverse_logic`
- `gpio_button_input_pullup`

**Mini evaluation:**

1. Choose what happens to LED in direct logic with HIGH.
2. Choose what happens to LED in inverse logic with LOW.
3. With INPUT_PULLUP, identify what the pin reads when button is not pressed.

**Common mistakes:**

- Assuming HIGH always turns on a component.
- Forgetting that INPUT_PULLUP inverts button behavior.
- Thinking pull-up/pull-down are software-only concepts without circuit meaning.

**Tutor context hints:**

- Use questions: “¿A dónde está conectado el otro extremo del LED?”
- Explain INPUT_PULLUP with everyday analogy: default state and action state.
- Avoid giving full answers during evaluation; provide hints.

**Unlock criteria:**

- Complete direct/inverse simulator.
- Pass mini evaluation or teacher unlock.

---

### GPIO Level III — GPIO en prácticas combinadas

**UI title:** `GPIO III · Entrada que controla una salida`

**Learning objective:**

`Aplicar GPIO en una práctica donde una entrada digital produce un comportamiento de salida, relacionando lectura, condición lógica y acción física.`

**Prerequisites:**

- GPIO I and II.
- Understand input, output, HIGH/LOW and INPUT_PULLUP.

**Key concepts:**

- Entrada digital.
- Salida digital.
- Condición lógica.
- Control por pulsador.
- Secuencia simple.

**Student explanation in Spanish:**

```text
Una práctica combinada usa una entrada para decidir una salida. Por ejemplo, el ESP32 puede leer un pulsador y encender un LED cuando se detecta cierto estado. En este caso, el código no solo escribe un valor, sino que primero lee una condición del circuito.
```

**Visual blocks:**

1. Flow diagram: button read -> condition -> LED action.
2. Button/LED circuit diagram.
3. Pinout with one input pin and one output pin selected.
4. Code trace: highlight input read and output write.

**Guided interaction:**

- Student selects input pin.
- Student selects output pin.
- Student chooses condition:
  - turn LED on when button is pressed.
  - turn LED off when button is pressed.
- System validates both pins and warns if input-only/output-incompatible.

**Associated practice:**

- `gpio_button_controls_led`

**Mini evaluation:**

1. Identify input pin vs output pin.
2. Interpret a simple condition.
3. Explain why the LED changes when the button is pressed.

**Common mistakes:**

- Selecting same pin for input and output.
- Forgetting INPUT_PULLUP inversion.
- Confusing reading a pin with writing a pin.

**Tutor context hints:**

- Ask: “¿Qué pin lee y qué pin actúa?”
- Use flow explanation instead of code-first explanation.

**Unlock criteria:**

- Complete combined practice.
- Pass mini evaluation.

---

## ADC Module — Full Content Specification

### ADC Level I — Señal analógica y lectura básica

**UI title:** `ADC I · Señal analógica y lectura básica`

**Learning objective:**

`Reconocer que una señal analógica puede variar dentro de un rango de voltaje y que el ADC permite convertir esa variación en un valor digital interpretable por el ESP32.`

**Prerequisites:**

- Basic understanding of voltage variation.
- Understand that digital signals have discrete states.
- GPIO Level I recommended.

**Key concepts:**

- Señal analógica.
- Voltaje variable.
- ADC.
- Potenciómetro.
- Valor digital.
- Pin compatible con ADC.

**Student explanation in Spanish:**

```text
Una señal analógica no se limita a HIGH o LOW. Puede variar entre valores de voltaje. El ADC del ESP32 convierte esa variación en un número para que el programa pueda interpretarla.

Un potenciómetro permite observar esta idea porque al girarlo cambia el voltaje de salida. El ESP32 lee ese cambio mediante un pin compatible con ADC.
```

**Visual blocks:**

1. Analog curve or slider showing voltage variation.
2. Potentiometer slider: 0% -> 50% -> 100%.
3. ADC reading bar: low, medium, high.
4. Pinout showing only ADC-compatible pins.

**Guided interaction:**

- Student selects ADC-compatible pin.
- Student moves a simulated potentiometer slider.
- System shows corresponding raw reading.
- System explains that reading is an approximation.

**Associated practice:**

- `adc_potentiometer_read_basic`

**Mini evaluation:**

1. Identify analog vs digital signal.
2. Select a compatible ADC pin.
3. Match potentiometer position with low/mid/high reading.

**Common mistakes:**

- Trying to read analog values from any GPIO.
- Thinking ADC returns voltage directly without conversion.
- Confusing analog input with PWM output.

**Tutor context hints:**

- Explain analog signal as gradual variation.
- Explain ADC as “traductor de voltaje a número”.
- Remind student that not every pin supports ADC.

**Unlock criteria:**

- Select compatible ADC pin correctly.
- Complete simulated potentiometer reading.
- Pass mini evaluation.

---

### ADC Level II — Resolución, rango y conversión a valor digital

**UI title:** `ADC II · Resolución y conversión`

**Learning objective:**

`Comprender que la lectura ADC depende de la resolución y que el valor obtenido representa una aproximación digital de una señal analógica.`

**Prerequisites:**

- ADC Level I completed.
- Understand analog variation and ADC-compatible pins.

**Key concepts:**

- Resolución.
- Bits.
- Rango de lectura.
- Valor máximo.
- Aproximación digital.
- Relación voltaje-valor.

**Student explanation in Spanish:**

```text
La resolución indica cuántos niveles puede usar el ADC para representar una señal. Si se usa una resolución de 12 bits, el rango típico de lectura puede representarse desde 0 hasta 4095. Esto no significa que la señal sea digital desde el inicio, sino que el microcontrolador la convierte en un número aproximado.
```

**Visual blocks:**

1. Resolution comparison: 8-bit vs 10-bit vs 12-bit levels.
2. Voltage-to-value mapping card.
3. Slider that shows how raw value changes.
4. Formula helper: `valor aproximado = (voltaje / voltaje_ref) * valor_max` as optional explanation, not always visible.

**Guided interaction:**

- Student changes resolution option.
- System updates max range.
- Student observes same potentiometer position with different digital ranges.

**Associated practice:**

- `adc_resolution_mapping`

**Mini evaluation:**

1. For 12-bit, identify the approximate max value.
2. Explain why a higher reading means higher input voltage.
3. Match low/mid/high voltage to low/mid/high ADC reading.

**Common mistakes:**

- Memorizing 4095 without understanding range.
- Believing resolution changes the physical potentiometer.
- Thinking ADC reading is perfectly exact.

**Tutor context hints:**

- Explain bits with “cantidad de escalones”.
- Avoid too much math unless student asks.
- Relate resolution to measurement detail.

**Unlock criteria:**

- Complete resolution simulator.
- Pass mini evaluation.

---

### ADC Level III — Umbrales y decisiones básicas

**UI title:** `ADC III · Umbrales y decisiones`

**Learning objective:**

`Aplicar una lectura ADC para activar una salida o modificar un comportamiento cuando el valor supera un umbral definido.`

**Prerequisites:**

- ADC I and II.
- GPIO Level I recommended.

**Key concepts:**

- Umbral.
- Comparación.
- Activación por lectura.
- Condición.
- Entrada analógica + salida digital.

**Student explanation in Spanish:**

```text
Una lectura ADC puede usarse para tomar decisiones. Por ejemplo, si el valor leído de un potenciómetro supera un umbral, el ESP32 puede encender un LED. Esto permite relacionar una entrada analógica con una acción digital.
```

**Visual blocks:**

1. ADC bar with threshold marker.
2. LED state depending on threshold.
3. Flow diagram: read ADC -> compare threshold -> LED action.
4. Pinout with ADC input and GPIO output.

**Guided interaction:**

- Student selects ADC pin.
- Student selects LED output pin.
- Student sets threshold.
- Student moves simulated ADC value.
- System shows LED state and code highlight.

**Associated practice:**

- `adc_threshold_led_output`

**Mini evaluation:**

1. Identify what a threshold does.
2. Given reading and threshold, choose LED state.
3. Explain why ADC can be used in a condition.

**Common mistakes:**

- Thinking threshold is a pin.
- Confusing ADC input pin with LED output pin.
- Choosing impossible threshold values for selected resolution.

**Tutor context hints:**

- Ask: “¿El valor leído está por encima o por debajo del umbral?”
- Use comparison language instead of code-first explanation.

**Unlock criteria:**

- Complete threshold practice.
- Pass mini evaluation.

---

## PWM Module — Full Content Specification

### PWM Level I — Concepto básico de PWM y brillo

**UI title:** `PWM I · Señal PWM y brillo`

**Learning objective:**

`Reconocer que PWM permite modificar el efecto percibido en una salida al cambiar el tiempo que la señal permanece activa dentro de cada periodo.`

**Prerequisites:**

- GPIO output concept.
- Basic understanding of LED behavior.

**Key concepts:**

- PWM.
- Señal digital rápida.
- Ciclo de trabajo.
- Brillo percibido.
- LEDC en ESP32.

**Student explanation in Spanish:**

```text
PWM no es una salida analógica continua. Es una señal digital que cambia rápidamente entre HIGH y LOW. Al modificar el tiempo que permanece en HIGH, cambia el efecto percibido, como el brillo de un LED.
```

**Visual blocks:**

1. PWM square wave.
2. LED brightness simulator.
3. Duty cycle slider.
4. Comparison: analog curve vs PWM square wave.

**Guided interaction:**

- Student selects PWM-compatible output pin.
- Student changes duty cycle slider.
- System shows brightness and signal shape.

**Associated practice:**

- `pwm_led_brightness_basic`

**Mini evaluation:**

1. Identify PWM as digital modulated signal.
2. Match higher duty with higher perceived brightness.
3. Differentiate PWM from analog signal.

**Common mistakes:**

- Believing PWM is real analog voltage.
- Thinking duty cycle and frequency are the same.
- Thinking 100% duty and 0% duty are the only possible values.

**Tutor context hints:**

- Explain PWM as “encender y apagar muy rápido”.
- Relate duty to “tiempo encendido dentro del periodo”.

**Unlock criteria:**

- Complete duty slider simulation.
- Pass mini evaluation.

---

### PWM Level II — Frecuencia, resolución y ciclo de trabajo

**UI title:** `PWM II · Frecuencia, resolución y duty`

**Learning objective:**

`Comprender cómo el ciclo de trabajo modifica el tiempo en estado alto y cómo la frecuencia y la resolución afectan el control de la señal PWM.`

**Prerequisites:**

- PWM Level I.
- Basic understanding of duty cycle.

**Key concepts:**

- Frecuencia.
- Resolución PWM.
- Duty cycle.
- Canal LEDC.
- Temporizador LEDC.
- Porcentaje.

**Student explanation in Spanish:**

```text
La frecuencia indica cuántas veces se repite la señal PWM por segundo. La resolución define cuántos niveles de ajuste tiene el ciclo de trabajo. El duty cycle indica qué porcentaje del periodo la señal permanece en HIGH.
```

**Visual blocks:**

1. Frequency comparison: low frequency vs high frequency.
2. Duty percentage visualization: 25%, 50%, 75%.
3. Resolution levels: 8-bit example with 0–255.
4. Code highlight for frequency, resolution and duty.

**Guided interaction:**

- Student selects pin.
- Student selects frequency from safe options.
- Student selects resolution.
- Student changes duty percentage.
- System computes duty raw value.

**Associated practice:**

- `pwm_ledc_configurable`

**Mini evaluation:**

1. Identify what frequency means.
2. Relate higher duty with more high-time.
3. Calculate or identify approximate raw duty for simple percentages when resolution is known.

**Common mistakes:**

- Confusing frequency with duty.
- Confusing resolution with brightness directly.
- Entering duty value outside resolution range.

**Tutor context hints:**

- If student asks math, explain step by step.
- Keep default examples simple: 8-bit -> 0 to 255.

**Unlock criteria:**

- Complete configurable PWM practice.
- Pass mini evaluation.

---

### PWM Level III — Control gradual con ADC + PWM

**UI title:** `PWM III · Control gradual con ADC`

**Learning objective:**

`Aplicar PWM en una práctica combinada donde una lectura ADC modifica el ciclo de trabajo de una salida PWM.`

**Prerequisites:**

- PWM I and II.
- ADC I recommended.

**Key concepts:**

- Entrada analógica.
- Lectura ADC.
- Mapeo de valores.
- Salida PWM.
- Control gradual.

**Student explanation in Spanish:**

```text
Una lectura ADC puede controlar una salida PWM. Por ejemplo, el valor leído desde un potenciómetro puede transformarse en un ciclo de trabajo para controlar el brillo de un LED. Así se relaciona una entrada analógica con una salida modulada.
```

**Visual blocks:**

1. Potentiometer slider -> ADC value -> PWM duty -> LED brightness.
2. Mapping visualization from ADC range to PWM duty range.
3. Pinout showing ADC input pin and PWM output pin.
4. Code trace: read ADC, map value, set duty.

**Guided interaction:**

- Student selects ADC pin.
- Student selects PWM pin.
- Student selects resolution options.
- Student simulates potentiometer movement.
- System updates duty and brightness.

**Associated practice:**

- `adc_to_pwm_led_control`

**Mini evaluation:**

1. Identify which pin reads and which pin outputs.
2. Explain why ADC value can control PWM duty.
3. Interpret a mapping example.

**Common mistakes:**

- Using the same pin for ADC and PWM.
- Assuming ADC outputs PWM automatically.
- Not understanding mapping between ranges.

**Tutor context hints:**

- Ask: “¿Qué dato entra y qué señal sale?”
- Explain mapping as converting one range into another.

**Unlock criteria:**

- Complete combined ADC/PWM practice.
- Pass mini evaluation.

---

## Practice Catalog Specification

Practices must be implemented as data-driven definitions.

```ts
type PracticeDefinition = {
  id: string;
  title: string;
  module: 'GPIO' | 'ADC' | 'PWM' | 'COMBINED';
  level: 1 | 2 | 3;
  objective: string;
  components: string[];
  parameters: PracticeParameter[];
  validations: string[];
  templateId: string;
  expectedResult: string;
  codeAnnotations: CodeAnnotation[];
};
```

### Required Practices

| Practice ID | Title | Module | Level | Purpose |
|---|---|---|---|---|
| `gpio_led_output_basic` | Encender y apagar un LED | GPIO | I | Configure one GPIO as output and set HIGH/LOW |
| `gpio_button_input_basic` | Leer un pulsador | GPIO | I | Configure one GPIO as input and read button state |
| `gpio_button_input_pullup` | Pulsador con INPUT_PULLUP | GPIO | II | Understand pull-up inverted logic |
| `gpio_led_direct_inverse_logic` | LED en lógica directa e inversa | GPIO | II | Compare wiring-dependent behavior |
| `gpio_button_controls_led` | Pulsador controla LED | GPIO | III | Combine input and output |
| `adc_potentiometer_read_basic` | Leer potenciómetro | ADC | I | Read analog variation through ADC |
| `adc_resolution_mapping` | Resolución ADC | ADC | II | Relate resolution to digital range |
| `adc_threshold_led_output` | Umbral ADC controla LED | ADC | III | Use ADC reading in decision logic |
| `pwm_led_brightness_basic` | Brillo LED con PWM | PWM | I | Understand duty cycle effect |
| `pwm_ledc_configurable` | PWM configurable con LEDC | PWM | II | Configure frequency, resolution and duty |
| `adc_to_pwm_led_control` | Potenciómetro controla brillo | COMBINED | III | Combine ADC input with PWM output |

### Parameter Disclosure Rules

Do not show all parameters immediately. Reveal based on level.

| Level | Show Parameters |
|---|---|
| I | Only essential: practice type, pin, simple state/slider |
| II | Add technical parameters: pull-up, resolution, frequency, duty |
| III | Add combined parameters: input pin, output pin, threshold/mapping |

---

## Pinout Interaction Specification

### Pin Visual States

| State | Meaning | Visual Style |
|---|---|---|
| Default | No selection | neutral gray |
| Compatible | Pin supports current practice | peripheral color border/fill |
| Selected | Current selected pin | strong border + small check icon |
| Incompatible | Cannot be used for current practice | red muted + disabled cursor |
| Warning | Can be used but has caution | amber badge |
| Reserved | Should not be used | dark muted + lock icon |
| Input only | GPIO can only be input | blue/gray badge |

### Pin Data Model

```ts
type Esp32Pin = {
  gpio: number;
  boardLabel: string;
  aliases: string[];
  capabilities: {
    digitalInput: boolean;
    digitalOutput: boolean;
    adc: boolean;
    pwm: boolean;
    touch?: boolean;
  };
  adcChannel?: string;
  restrictions: string[];
  educationalNote: string;
  safeForBeginner: boolean;
};
```

### Pinout Behavior

- When no practice is active: show general pin info.
- When GPIO practice is active: highlight digital-compatible pins.
- When ADC practice is active: highlight only ADC-compatible pins.
- When PWM practice is active: highlight output-capable pins that can be used for PWM.
- When selected pin is invalid: block code generation and show a didactic explanation.

### Example Validation Message in Spanish

```text
GPIO 34 no se puede usar como salida digital porque en el ESP32 este pin es solo de entrada. Para esta práctica de LED, selecciona un pin que permita salida, por ejemplo GPIO 2, GPIO 4 o GPIO 18.
```

---

## Code Preview and Config-to-Code Traceability

Code preview must not be a raw dump only. It must show where the student-selected parameters appear.

### Required Code Preview Features

1. Syntax highlighting.
2. Parameter chips above code:
   - `Pin seleccionado: GPIO 18`
   - `Frecuencia: 5000 Hz`
   - `Resolución: 8 bits`
   - `Duty: 60%`
3. Highlight generated lines that contain student parameters.
4. Short explanation panel: “¿Dónde aparece mi configuración?”
5. Button: `Copiar código`.
6. Button: `Exportar proyecto ESP-IDF` if implemented in current iteration.

### Example Annotation

```text
Tu selección de GPIO 18 aparece en la configuración del canal LEDC. Esto indica al ESP32 qué pin físico usará para generar la señal PWM.
```

---

## Mini Evaluation System Specification

Mini evaluations must be formative, short and contextual. They are used to support advancement, not to punish students.

### Evaluation Rules

- Each level has 3 to 5 questions.
- Questions must be linked to the current level objective.
- Feedback must appear immediately after answering.
- Student can request a hint from the tutor before answering.
- Hints must not directly reveal the answer.
- Passing threshold: recommended 70%.
- Teacher mode can unlock levels manually.
- Failed evaluation result should suggest:
  - review concept;
  - repeat visual interaction;
  - ask tutor;
  - repeat practice.

### Evaluation Item Types

```ts
type EvaluationItem = {
  id: string;
  levelId: string;
  type: 'multiple_choice' | 'signal_interpretation' | 'pin_selection' | 'connection_analysis' | 'parameter_interpretation';
  prompt: string;
  options?: string[];
  correctAnswer: string | string[];
  feedbackCorrect: string;
  feedbackIncorrect: string;
  hint: string;
  relatedConcept: string;
};
```

### Example Mini Evaluation Items in Spanish

#### GPIO I

```json
{
  "id": "eval_gpio_i_01",
  "type": "multiple_choice",
  "prompt": "¿Para qué sirve un pin GPIO configurado como salida?",
  "options": [
    "Para enviar un estado digital hacia un componente",
    "Para medir cualquier voltaje analógico",
    "Para almacenar el programa del ESP32"
  ],
  "correctAnswer": "Para enviar un estado digital hacia un componente",
  "feedbackCorrect": "Correcto. Una salida digital puede enviar HIGH o LOW hacia un componente.",
  "feedbackIncorrect": "Revisa la diferencia entre entrada, salida y lectura analógica.",
  "hint": "Piensa en el caso donde el ESP32 enciende un LED."
}
```

#### ADC I

```json
{
  "id": "eval_adc_i_01",
  "type": "pin_selection",
  "prompt": "Selecciona el tipo de pin que se necesita para leer un potenciómetro.",
  "options": [
    "Un pin compatible con ADC",
    "Cualquier pin marcado como GND",
    "Un pin reservado para memoria flash"
  ],
  "correctAnswer": "Un pin compatible con ADC",
  "feedbackCorrect": "Correcto. Una señal analógica debe leerse desde un pin compatible con ADC.",
  "feedbackIncorrect": "No todos los pines pueden leer señales analógicas. Revisa el pinout interactivo.",
  "hint": "El potenciómetro entrega una variación de voltaje, no solo HIGH o LOW."
}
```

#### PWM I

```json
{
  "id": "eval_pwm_i_01",
  "type": "signal_interpretation",
  "prompt": "¿Qué describe mejor a una señal PWM?",
  "options": [
    "Una señal digital que cambia rápidamente entre HIGH y LOW",
    "Una señal analógica continua",
    "Un pin de alimentación de 3.3V"
  ],
  "correctAnswer": "Una señal digital que cambia rápidamente entre HIGH y LOW",
  "feedbackCorrect": "Correcto. PWM modifica el efecto percibido cambiando el tiempo en HIGH.",
  "feedbackIncorrect": "Recuerda: PWM no es una señal analógica continua.",
  "hint": "Observa si la señal tiene estados HIGH y LOW o si cambia suavemente."
}
```

---

## Tutor Intelligent Panel Specification

The tutor must be a right-side contextual panel. It must never look like a generic chatbot pasted into the app.

### Tutor Panel Must Show

- Current context:
  - module;
  - level;
  - practice;
  - selected pins;
  - validation status.
- Suggested questions.
- Chat messages.
- Hint button during evaluations.
- “Explain this error” button when validation fails.

### Tutor Context Object

```ts
type TutorContext = {
  mode: 'student' | 'teacher';
  module?: 'GPIO' | 'ADC' | 'PWM';
  levelId?: string;
  practiceId?: string;
  selectedPins?: number[];
  parameters?: Record<string, unknown>;
  validationState?: 'valid' | 'invalid' | 'warning' | 'none';
  lastError?: string;
  currentStep?: 'concept' | 'visual' | 'practice' | 'code' | 'evaluation';
};
```

### Tutor Behavioral Rules

1. Respond in Spanish.
2. Use secondary-level language.
3. Stay within GPIO, ADC, PWM, ESP32 basics and active practice.
4. Do not generate full free code.
5. Do not invent pin capabilities.
6. When asked for code, redirect to the generated template and explain the visible code.
7. Prefer hints and guiding questions during mini evaluations.
8. When validation fails, explain why and suggest a compatible alternative.

### Example Tutor Responses

Invalid pin for LED output:

```text
Ese pin no es adecuado para esta práctica porque no permite salida digital. Para encender un LED necesitas un pin que pueda enviar HIGH o LOW. Prueba con GPIO 2, GPIO 4 o GPIO 18.
```

Question during PWM lesson:

```text
PWM no entrega un voltaje analógico continuo. Lo que hace es cambiar muy rápido entre HIGH y LOW. Si el tiempo en HIGH aumenta, el LED parece brillar más.
```

During evaluation:

```text
Pista: observa hacia dónde está conectado el LED. El resultado de HIGH o LOW depende de la conexión física, no solo del nombre del estado lógico.
```

---

## Evidence Log Specification

Evidence logging must be simple and local. Use SQLite or local JSON initially.

### Evidence to Save

```ts
type EvidenceRecord = {
  id: string;
  timestamp: string;
  mode: 'student' | 'teacher';
  module?: string;
  levelId?: string;
  practiceId?: string;
  selectedParameters?: Record<string, unknown>;
  validationResult?: 'valid' | 'invalid' | 'warning';
  generatedCode?: boolean;
  evaluationScore?: number;
  attempts?: number;
  difficultyTags?: string[];
};
```

### Difficulty Tags

Use these tags to identify learning problems:

```text
confuses_high_low
confuses_digital_analog
selects_invalid_pin
confuses_adc_pwm
confuses_frequency_duty
does_not_understand_threshold
needs_tutor_help
```

These tags help the thesis evaluation because they connect software use with observed learning difficulties.

---

## Iteration-Specific Implementation Instructions

The coding agent must not attempt to build everything in one pass. Work by iterations.

### Iteration 1 — Base Architecture, Layout and Pinout

Build only:

- React + Vite + TypeScript app.
- Tailwind theme with the defined palette.
- App shell layout:
  - TopBar.
  - LeftSidebar.
  - MainWorkspace.
  - TutorPanel placeholder.
  - Optional BottomStepper.
- Mode selection screen.
- Student home screen.
- Teacher home screen.
- Interactive ESP32 pinout mock/data-driven component.
- Session state for current mode and selected pin.

Do not implement code generation yet.
Do not implement real tutor yet.
Do not implement all lessons yet.

#### Iteration 1 Acceptance Criteria

- User can select student or teacher mode.
- Left navigation is visible and understandable.
- Tutor panel exists as contextual placeholder.
- Pinout displays pins with at least these states: default, compatible, selected, incompatible, warning.
- Selecting a pin shows pin information.
- UI uses white didactic technical style, not dark generic dashboard.

---

### Iteration 2 — Modules, Levels and Visualizations

Build:

- GPIO, ADC and PWM module routes.
- Three levels per module as data-driven content.
- Digital signal visualization.
- Analog signal visualization.
- PWM signal visualization.
- Basic mini evaluation components.
- Level lock/unlock state.
- Tutor suggested questions based on active lesson.

Do not implement full template engine yet.

#### Iteration 2 Acceptance Criteria

- Student can open GPIO Level I and see concept, visual and practice placeholder.
- ADC and PWM modules have visible learning paths.
- Signal visualizations react to simple sliders/toggles.
- Mini evaluation screen can show questions and immediate feedback.
- Failed evaluation suggests review or tutor consultation.

---

### Iteration 3 — Practices and Template Engine

Build:

- Practice catalog.
- Practice configuration forms.
- Pin and parameter validation.
- Jinja2 backend template generation.
- Code preview panel.
- Config-to-code traceability annotations.
- Export generated ESP-IDF project folder if feasible.

#### Iteration 3 Acceptance Criteria

- Student can configure GPIO LED output and generate code.
- Student can configure ADC potentiometer reading and preview code.
- Student can configure PWM LED brightness and preview code.
- Invalid pin blocks generation with didactic explanation.
- Generated code highlights selected parameters.

---

### Iteration 4 — Tutor, Evidence and Integration

Build:

- Real backend tutor endpoint.
- Hybrid tutor logic:
  - rules first;
  - optional local LLM;
  - context injection.
- Evidence logging.
- Final validation pass.
- Teacher override for levels.
- Integration polish.

#### Iteration 4 Acceptance Criteria

- Tutor answers according to active module/level/practice.
- Tutor does not generate free code.
- Tutor explains validation errors.
- Evidence records store completed practices and mini evaluation scores.
- Teacher can unlock levels or use presentation mode.

---

## Suggested Frontend Folder Structure

```text
frontend/
  src/
    app/
      App.tsx
      routes.tsx
    components/
      layout/
        AppShell.tsx
        TopBar.tsx
        LeftSidebar.tsx
        TutorPanel.tsx
        BottomStepper.tsx
      pinout/
        Esp32Pinout.tsx
        PinBadge.tsx
        PinInfoCard.tsx
      lessons/
        LessonPage.tsx
        LessonCard.tsx
        VisualBlockRenderer.tsx
      visuals/
        DigitalSignal.tsx
        AnalogSignal.tsx
        PwmSignal.tsx
        LedSimulator.tsx
        PotentiometerSimulator.tsx
      practices/
        PracticePage.tsx
        PracticeForm.tsx
        ValidationMessage.tsx
        CodePreview.tsx
      evaluations/
        MiniEvaluation.tsx
        EvaluationFeedback.tsx
      tutor/
        TutorContextCard.tsx
        TutorChat.tsx
        SuggestedQuestions.tsx
    content/
      modules/
        gpio.json
        adc.json
        pwm.json
      practices.json
      evaluations.json
      pins_esp32.json
    state/
      sessionStore.ts
      progressStore.ts
    styles/
      globals.css
```

---

## Suggested Backend Folder Structure

```text
backend/
  app/
    main.py
    api/
      routes_pins.py
      routes_practices.py
      routes_templates.py
      routes_tutor.py
      routes_evidence.py
    models/
      pin.py
      practice.py
      template.py
      tutor.py
      evidence.py
    services/
      pin_catalog.py
      validation_engine.py
      template_engine.py
      tutor_rules.py
      evidence_store.py
    templates/
      espidf/
        gpio_led_output_basic/
          main.c.j2
          CMakeLists.txt.j2
        adc_potentiometer_read_basic/
          main.c.j2
          CMakeLists.txt.j2
        pwm_ledc_configurable/
          main.c.j2
          CMakeLists.txt.j2
    data/
      pins_esp32.json
      practices.json
      tutor_rules.json
```

---

## UI Copywriting Rules in Spanish

Use simple, direct Spanish. Avoid overly academic text inside the app.

### Good UI Text

```text
Selecciona un pin compatible con ADC.
Este pin no puede usarse como salida.
El ciclo de trabajo indica cuánto tiempo la señal permanece en HIGH.
Revisa la conexión del LED antes de responder.
```

### Avoid

```text
El usuario deberá proceder a efectuar la parametrización correspondiente.
Error: parámetro inválido.
La configuración no satisface las restricciones del dominio.
```

### Error Message Pattern

Use:

```text
Qué pasó -> Por qué ocurre -> Qué puede hacer el estudiante
```

Example:

```text
No se puede generar esta práctica con GPIO 34. Este pin es solo de entrada y la práctica necesita una salida para controlar el LED. Selecciona un pin de salida, como GPIO 2, GPIO 4 o GPIO 18.
```

---

## Anti-Patterns to Avoid

Do not implement:

1. A generic dashboard with random cards and charts.
2. Dark cyberpunk theme.
3. Hidden hover-only navigation for core modules.
4. Tutor as floating generic chatbot without context.
5. Full code editor as the main screen.
6. All ESP32 peripherals beyond GPIO, ADC and PWM.
7. Free-form programming blocks.
8. LLM-generated code as main output.
9. Long walls of text inside lesson screens.
10. Evaluation questions without feedback.
11. Validation messages that only say “invalid”.
12. Pinout as a static image with no educational interaction.

---

## Final Product Identity

Recommended product name inside UI:

```text
ESP32 Lab Tutor
```

Recommended subtitle:

```text
Aprende GPIO, ADC y PWM conectando pines, señales, prácticas y código.
```

Design identity:

```text
White educational electronics lab.
Clean, technical, guided, visual and contextual.
```

The final app should make the student feel that they are learning with a guided lab instrument, not with a generic AI website.
