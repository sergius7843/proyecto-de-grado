import type { InstructionalModule } from "../types/learning";

export const gpioModule: InstructionalModule = {
  id: "gpio",
  title: "GPIO",
  subtitle: "Dirección, estados y entradas estables",
  description: "Configura entradas y salidas digitales, interpreta HIGH/LOW según la conexión y estabiliza una entrada con polarización.",
  levels: [
    {
      id: "G1",
      title: "GPIO como entrada y salida digital",
      shortTitle: "Entrada y salida digital",
      observableObjective: "Seleccionar y configurar un pin GPIO como entrada o salida digital según la función que debe cumplir dentro de un circuito básico.",
      bloom: ["comprender", "aplicar", "clasificar"],
      currentConcept: "gpio_input_output",
      openingQuestion: "¿El ESP32 necesita recibir información o enviarla hacia el componente?",
      essentialConcepts: [
        {
          title: "¿Qué es GPIO?",
          explanation: "Los pines GPIO permiten que el ESP32 interactúe con componentes externos mediante señales digitales. Según sus capacidades, un GPIO puede configurarse como entrada o como salida."
        },
        {
          title: "Dirección de la información",
          explanation: "Como entrada, el microcontrolador recibe información desde el circuito, por ejemplo el estado de un pulsador. Como salida, el ESP32 envía una señal para controlar un componente como un LED. La elección depende de la función del ESP32 respecto al circuito."
        },
        {
          title: "Estados lógicos",
          explanation: "Las señales digitales usan estados discretos representados como HIGH y LOW. En este nivel observarás cómo un GPIO puede enviarlos o leerlos. El efecto físico de esos estados según la conexión se estudiará en G2."
        }
      ],
      observationSummary: "Cuando el ESP32 controla un LED, la información sale del microcontrolador y el GPIO se configura como salida. Cuando detecta un pulsador, la información llega al ESP32 y el GPIO se configura como entrada. Entrada y salida describen la dirección lógica de la información, no simplemente el movimiento de corriente.",
      tutorQuestions: [
        "¿Por qué el LED necesita un GPIO como salida?",
        "¿Por qué el pulsador se relaciona con una entrada?",
        "¿Todos los pines físicos pueden usarse para cualquier función GPIO?"
      ],
      misconceptions: [
        {
          id: "G1-M1",
          statement: "GPIO significa que todos los pines pueden hacer cualquier función.",
          correction: "Los GPIO son de propósito general, pero los pines físicos tienen capacidades y restricciones diferentes."
        },
        {
          id: "G1-M2",
          statement: "Entrada o salida depende únicamente del componente conectado.",
          correction: "Depende de si el ESP32 debe recibir información o controlar una salida respecto al circuito."
        },
        {
          id: "G1-M3",
          statement: "Entrada significa corriente entrando y salida significa corriente saliendo.",
          correction: "Aquí entrada y salida describen la dirección lógica de la señal o información respecto al microcontrolador."
        }
      ],
      physicalPractice: { required: false, practiceId: "gpio_led_output_basic" },
      activities: [
        {
          id: "G1-A1",
          type: "matching",
          title: "Dispositivos y dirección",
          prompt: "Relaciona cada dispositivo con la función que cumple el GPIO del ESP32.",
          pairs: [
            { id: "button", label: "Pulsador que informa su estado", correctOptionId: "input" },
            { id: "led", label: "LED controlado por el ESP32", correctOptionId: "output" },
            { id: "switch", label: "Interruptor que informa una condición", correctOptionId: "input" }
          ],
          options: [
            { id: "input", label: "Entrada" },
            { id: "output", label: "Salida" }
          ],
          feedbackCorrect: "Correcto: pulsador e interruptor informan al ESP32; el LED recibe una orden desde él.",
          feedbackIncorrect: "Sigue la dirección de la información respecto al ESP32.",
          misconceptionId: "G1-M2"
        },
        {
          id: "G1-A2",
          type: "single_choice",
          title: "El sensor informa",
          prompt: "Un sensor digital informa al ESP32 cuando detecta una condición. ¿Cómo debe configurarse el GPIO que recibe esa información?",
          options: [
            { id: "input", label: "Como entrada" },
            { id: "output", label: "Como salida" }
          ],
          correctOptionId: "input",
          feedbackCorrect: "Bien: el GPIO recibe información desde el sensor y funciona como entrada.",
          feedbackIncorrect: "Pregunta primero hacia dónde viaja la información: desde el sensor hacia el ESP32.",
          misconceptionId: "G1-M2"
        },
        {
          id: "G1-A3",
          type: "pin_selection",
          title: "Selecciona en el pinout",
          prompt: "Selecciona directamente en la placa un GPIO apropiado para controlar un LED.",
          requiredCapability: "digitalOutput",
          feedbackCorrect: "El pin seleccionado admite salida digital y es compatible con esta tarea.",
          feedbackIncorrect: "Ese pin no puede controlar el LED como salida. Revisa su capacidad relevante.",
          misconceptionId: "G1-M1"
        },
        {
          id: "G1-A4",
          type: "single_choice",
          title: "Código y modo",
          prompt: "¿Qué función cumple el GPIO configurado en esta línea?",
          codeSnippet: "gpio_set_direction(GPIO_NUM_23, GPIO_MODE_OUTPUT);",
          options: [
            { id: "input", label: "Recibe información como entrada" },
            { id: "output", label: "Envía información como salida" }
          ],
          correctOptionId: "output",
          feedbackCorrect: "GPIO_MODE_OUTPUT configura el pin como salida.",
          feedbackIncorrect: "Observa el término OUTPUT y relaciónalo con la dirección desde el ESP32.",
          misconceptionId: "G1-M3"
        },
        {
          id: "G1-A5",
          type: "single_choice",
          title: "Dirección de información",
          prompt: "ESP32 → actuador. ¿Qué modo GPIO corresponde a esa dirección?",
          options: [
            { id: "output", label: "Salida" },
            { id: "input", label: "Entrada" }
          ],
          correctOptionId: "output",
          feedbackCorrect: "Correcto: el ESP32 envía la información de control hacia el actuador.",
          feedbackIncorrect: "La flecha comienza en el ESP32; interpreta dirección de información, no corriente.",
          misconceptionId: "G1-M3"
        }
      ]
    },
    {
      id: "G2",
      title: "HIGH, LOW y comportamiento del circuito",
      shortTitle: "HIGH/LOW según la conexión",
      observableObjective: "Interpretar el efecto de los estados HIGH y LOW considerando la forma en que un componente está conectado al GPIO.",
      bloom: ["aplicar", "interpretar"],
      currentConcept: "logical_state_vs_physical_effect",
      openingQuestion: "¿Un estado HIGH produce siempre el mismo efecto físico?",
      essentialConcepts: [
        {
          title: "Estado lógico y efecto físico",
          explanation: "HIGH y LOW representan estados lógicos, pero el efecto sobre un componente depende de la conexión. Un LED puede encenderse con HIGH en una conexión y con LOW en otra."
        },
        {
          title: "Activo en HIGH",
          explanation: "Una función es activa en HIGH cuando el componente se activa con nivel lógico alto. En una conexión común, el GPIO entrega HIGH hacia una resistencia y un LED conectado a GND."
        },
        {
          title: "Activo en LOW",
          explanation: "Una función es activa en LOW cuando el nivel bajo produce la activación. Por eso no conviene memorizar HIGH como encendido y LOW como apagado: hay que observar conjuntamente código, configuración y conexión."
        }
      ],
      observationSummary: "El código establece un estado lógico HIGH o LOW. La conexión determina el efecto físico: con la misma orden lógica, dos conexiones diferentes pueden producir estados distintos en el LED.",
      tutorQuestions: [
        "¿Por qué HIGH no significa siempre encendido?",
        "¿Qué significa que un circuito sea activo en LOW?",
        "¿Qué establece el código y qué determina la conexión?"
      ],
      misconceptions: [
        { id: "G2-M1", statement: "HIGH siempre significa encendido.", correction: "HIGH es un estado lógico; el efecto físico depende de la conexión." },
        { id: "G2-M2", statement: "LOW significa que el GPIO no hace nada.", correction: "LOW es un estado lógico válido y puede activar un circuito." },
        { id: "G2-M3", statement: "El comportamiento depende solo del código.", correction: "El resultado combina código, configuración GPIO y conexión física." }
      ],
      physicalPractice: { required: false, practiceId: "gpio_led_output_basic" },
      activities: [
        {
          id: "G2-A1",
          type: "single_choice",
          title: "Interpreta la conexión",
          prompt: "En un circuito activo en LOW, el GPIO cambia a LOW. ¿Qué ocurrirá con el LED?",
          options: [{ id: "on", label: "Se encenderá" }, { id: "off", label: "Se apagará" }],
          correctOptionId: "on",
          feedbackCorrect: "Correcto: en esta conexión el estado activo es LOW.",
          feedbackIncorrect: "No uses una equivalencia memorizada; identifica cuál es el estado activo de esta conexión.",
          misconceptionId: "G2-M2"
        },
        {
          id: "G2-A2",
          type: "controlled_correction",
          title: "Detecta la afirmación incorrecta",
          prompt: "Selecciona la razón que corrige la afirmación.",
          statement: "Un GPIO en HIGH siempre enciende el componente conectado.",
          options: [
            { id: "connection", label: "Es incorrecta: HIGH es un estado lógico y el efecto depende de la conexión." },
            { id: "always", label: "Es correcta para cualquier conexión digital." },
            { id: "inactive", label: "Es incorrecta porque HIGH nunca produce un efecto." }
          ],
          correctOptionId: "connection",
          feedbackCorrect: "Bien: separaste el estado lógico del efecto físico.",
          feedbackIncorrect: "Compara los dos circuitos del explorador antes de decidir.",
          misconceptionId: "G2-M1"
        },
        {
          id: "G2-A3",
          type: "single_choice",
          title: "Código más circuito",
          prompt: "La conexión es activa en LOW. ¿Qué efecto esperas de esta línea?",
          codeSnippet: "gpio_set_level(GPIO_NUM_18, 0);",
          options: [{ id: "on", label: "LED encendido" }, { id: "off", label: "LED apagado" }],
          correctOptionId: "on",
          feedbackCorrect: "El 0 establece LOW y, en esta conexión concreta, LOW activa el LED.",
          feedbackIncorrect: "Primero traduce 0 a LOW; después interpreta la conexión activa en LOW.",
          misconceptionId: "G2-M3"
        },
        {
          id: "G2-A4",
          type: "matching",
          title: "Compara dos conexiones",
          prompt: "Completa el efecto de HIGH en cada circuito.",
          pairs: [
            { id: "active-high", label: "Circuito A · activo en HIGH", correctOptionId: "on" },
            { id: "active-low", label: "Circuito B · activo en LOW", correctOptionId: "off" }
          ],
          options: [{ id: "on", label: "LED encendido" }, { id: "off", label: "LED apagado" }],
          feedbackCorrect: "Correcto: HIGH activa A, pero deja inactivo B.",
          feedbackIncorrect: "El mismo HIGH puede tener efectos distintos según cuál estado active cada conexión.",
          misconceptionId: "G2-M1"
        }
      ]
    },
    {
      id: "G3",
      title: "Entradas estables: pull-up y pull-down",
      shortTitle: "Entradas estables",
      observableObjective: "Aplicar una estrategia básica de polarización mediante pull-up o pull-down para mantener una entrada digital en un estado definido e interpretar su comportamiento con un pulsador.",
      bloom: ["comprender", "aplicar", "interpretar"],
      currentConcept: "pullup_pulldown",
      openingQuestion: "¿Qué lectura debería tener una entrada cuando el pulsador está abierto?",
      essentialConcepts: [
        {
          title: "Entrada sin referencia",
          explanation: "Un GPIO configurado como entrada necesita un estado eléctrico definido. Si queda sin una referencia adecuada, la lectura puede ser inestable o impredecible; esta situación se denomina entrada flotante."
        },
        {
          title: "Pull-up y pull-down",
          explanation: "Las resistencias de polarización establecen un estado conocido cuando ningún dispositivo actúa sobre la entrada. Pull-up mantiene normalmente HIGH y pull-down mantiene normalmente LOW; el pulsador puede cambiar ese estado."
        },
        {
          title: "INPUT_PULLUP",
          explanation: "Con la pull-up interna del ESP32, el GPIO continúa siendo una entrada: libre suele leerse HIGH y al presionar el pulsador hacia GND pasa a LOW. Esa lógica aparentemente inversa es el comportamiento esperado."
        }
      ],
      observationSummary: "Sin polarización, una entrada abierta no tiene una lectura garantizada. Pull-up y pull-down establecen referencias distintas. Con INPUT_PULLUP, el GPIO sigue siendo entrada, permanece normalmente en HIGH y cambia a LOW al presionar el pulsador hacia GND.",
      tutorQuestions: [
        "¿Por qué una entrada abierta puede ser inestable?",
        "¿INPUT_PULLUP convierte el GPIO en salida?",
        "¿Por qué un pulsador con INPUT_PULLUP se lee LOW al presionarlo?"
      ],
      misconceptions: [
        { id: "G3-M1", statement: "Una entrada que no recibe nada siempre lee LOW.", correction: "Una entrada sin referencia puede quedar flotante y no posee un estado garantizado." },
        { id: "G3-M2", statement: "Pull-up convierte el GPIO en una salida HIGH.", correction: "El GPIO sigue siendo entrada; la polarización establece su estado por defecto." },
        { id: "G3-M3", statement: "Si al presionar el pulsador se lee LOW, el circuito está mal.", correction: "Con INPUT_PULLUP, LOW al presionar es esperado cuando el pulsador conecta la entrada a GND." },
        { id: "G3-M4", statement: "Pull-up y pull-down son exactamente lo mismo.", correction: "Ambas estabilizan la entrada, pero establecen estados por defecto diferentes." }
      ],
      physicalPractice: { required: false, practiceId: "gpio_button_input_pullup" },
      activities: [
        {
          id: "G3-A1", type: "single_choice", title: "Pulsador libre", prompt: "Con INPUT_PULLUP y el pulsador sin presionar, ¿qué lectura esperas?",
          options: [{ id: "high", label: "HIGH" }, { id: "low", label: "LOW" }, { id: "unknown", label: "No garantizada" }], correctOptionId: "high",
          feedbackCorrect: "La pull-up mantiene la entrada en HIGH cuando el pulsador está libre.", feedbackIncorrect: "Observa cuál referencia establece pull-up en reposo.", misconceptionId: "G3-M3"
        },
        {
          id: "G3-A2", type: "single_choice", title: "Pulsador presionado", prompt: "El pulsador conecta a GND una entrada con INPUT_PULLUP. ¿Qué estado debería leerse?",
          options: [{ id: "low", label: "LOW" }, { id: "high", label: "HIGH" }], correctOptionId: "low",
          feedbackCorrect: "Correcto: al presionar, la conexión a GND lleva la lectura a LOW.", feedbackIncorrect: "Sigue el camino que el pulsador crea hacia GND.", misconceptionId: "G3-M3"
        },
        {
          id: "G3-A3", type: "single_choice", title: "Finalidad de la polarización", prompt: "¿Para qué se utiliza pull-up o pull-down en una entrada digital?",
          options: [
            { id: "defined", label: "Para mantener un estado definido cuando la entrada no está activada" },
            { id: "output", label: "Para convertir la entrada en una salida" },
            { id: "analog", label: "Para producir cualquier valor analógico" }
          ], correctOptionId: "defined", feedbackCorrect: "Exacto: la polarización evita dejar la entrada sin referencia.", feedbackIncorrect: "Piensa en qué ocurre cuando el pulsador queda abierto.", misconceptionId: "G3-M2"
        },
        {
          id: "G3-A4", type: "single_choice", title: "Diagnóstico de una entrada", prompt: "Una entrada sin pull-up ni pull-down cambia aunque el pulsador no se mueva. ¿Qué concepto revisarías primero?",
          options: [{ id: "floating", label: "Entrada flotante" }, { id: "pwm", label: "Frecuencia PWM" }, { id: "output", label: "Salida activa en HIGH" }], correctOptionId: "floating",
          feedbackCorrect: "Correcto: sin una referencia, la lectura no está garantizada.", feedbackIncorrect: "Revisa qué mantiene definido el estado cuando el pulsador está abierto.", misconceptionId: "G3-M1"
        },
        {
          id: "G3-A5", type: "single_choice", title: "Integra lectura y acción", prompt: "Con INPUT_PULLUP, ¿qué estado debe detectar la lógica para actuar cuando se presiona el pulsador?",
          options: [{ id: "low", label: "LOW" }, { id: "high", label: "HIGH" }], correctOptionId: "low",
          feedbackCorrect: "Bien: pulsador presionado conecta a GND y produce LOW.", feedbackIncorrect: "Compara libre → HIGH con presionado → LOW.", misconceptionId: "G3-M3"
        }
      ]
    }
  ]
};

export function getGpioLevel(levelId: string | null | undefined) {
  return gpioModule.levels.find((level) => level.id === levelId);
}
