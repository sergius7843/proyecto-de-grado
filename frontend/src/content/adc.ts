import type { InstructionalModule } from "../types/learning";

export const adcModule: InstructionalModule = {
  id: "adc",
  title: "ADC",
  subtitle: "Conversión, resolución y selección ADC1",
  description: "Relaciona una entrada analógica con su representación digital, interpreta la resolución y selecciona un pin ADC1 compatible.",
  levels: [
    {
      id: "A1",
      title: "De una señal analógica a un valor digital",
      shortTitle: "Conversión analógico-digital",
      observableObjective: "Interpretar cómo una variación en una señal analógica de entrada produce una variación en el valor digital obtenido mediante el ADC.",
      bloom: ["comprender", "aplicar", "interpretar"],
      currentConcept: "analog_to_digital_conversion",
      openingQuestion: "Si aumenta la señal de entrada, ¿qué esperas que ocurra con la lectura ADC?",
      essentialConcepts: [
        {
          title: "Del mundo físico al programa",
          explanation: "En Señales vimos que una magnitud analógica puede variar dentro de un intervalo. Muchos sensores y componentes producen este tipo de señal, mientras que el microcontrolador procesa información digital."
        },
        {
          title: "¿Qué hace el ADC?",
          explanation: "El convertidor analógico-digital mide una señal analógica y la representa mediante un valor digital. Un potenciómetro permite observarlo: al cambiar su posición cambia el nivel de entrada y normalmente también cambia la lectura obtenida."
        },
        {
          title: "Señal física ≠ lectura digital",
          explanation: "La señal física presente en el pin y el número obtenido por el ADC no son lo mismo. El número es una representación digital de la señal medida; no debe interpretarse directamente como si ya estuviera expresado en voltios."
        }
      ],
      observationSummary: "Modificaste la entrada analógica del potenciómetro y la lectura digital cambió en la misma dirección. El ADC hizo posible representar esa entrada mediante un número que el programa puede procesar. Ese número está relacionado con la señal física, pero no es la señal física misma.",
      tutorQuestions: [
        "¿Qué función cumple el ADC entre el potenciómetro y el programa?",
        "¿Por qué la lectura raw no es directamente el voltaje?",
        "¿Qué ocurre normalmente con la lectura cuando aumenta la entrada?"
      ],
      misconceptions: [
        { id: "A1-M1", statement: "El ADC devuelve directamente el voltaje.", correction: "El ADC entrega una lectura digital; convertirla en voltaje requiere información adicional de configuración y calibración." },
        { id: "A1-M2", statement: "0–4095 es la señal analógica.", correction: "Ese intervalo es una escala digital posible; la señal física es la magnitud presente en el pin." },
        { id: "A1-M3", statement: "La señal analógica se guarda directamente como un número fijo sin conversión.", correction: "El ADC realiza una conversión para obtener una representación digital procesable." }
      ],
      physicalPractice: { required: false, practiceId: "adc_potentiometer_read_basic" },
      activities: [
        {
          id: "A1-A1",
          type: "sequence_order",
          title: "Ordena la conversión",
          prompt: "Ordena el recorrido desde el componente físico hasta el dato que recibe el programa.",
          items: [
            { id: "raw", label: "Valor digital" },
            { id: "pot", label: "Potenciómetro / señal analógica" },
            { id: "adc", label: "ADC" }
          ],
          correctOrder: ["pot", "adc", "raw"],
          feedbackCorrect: "Correcto: la señal del potenciómetro llega al ADC y se obtiene una representación digital.",
          feedbackIncorrect: "Comienza por el componente físico y termina en el número que puede procesar el programa.",
          misconceptionId: "A1-M3"
        },
        {
          id: "A1-A2", type: "single_choice", title: "Predice el cambio", prompt: "Si la señal de entrada aumenta, ¿qué ocurre normalmente con la lectura ADC?",
          options: [{ id: "increase", label: "Aumenta" }, { id: "decrease", label: "Disminuye" }, { id: "same", label: "Permanece igual" }], correctOptionId: "increase",
          feedbackCorrect: "Bien: al aumentar la entrada, la lectura normalmente aumenta.", feedbackIncorrect: "Compara la dirección del cambio en la barra de entrada y en la lectura.", misconceptionId: "A1-M3"
        },
        {
          id: "A1-A3", type: "matching", title: "Señal y representación", prompt: "Distingue la magnitud física de la representación digital sin asumir una calibración exacta.",
          pairs: [{ id: "voltage", label: "1.8 V aproximados", correctOptionId: "physical" }, { id: "raw", label: "Lectura raw 2435", correctOptionId: "digital" }],
          options: [{ id: "physical", label: "Magnitud física" }, { id: "digital", label: "Representación digital" }],
          feedbackCorrect: "Correcto: los voltios describen la magnitud; la lectura raw es una representación digital.", feedbackIncorrect: "Observa la unidad: V corresponde a la magnitud física y el entero a la lectura digital.", misconceptionId: "A1-M1"
        },
        {
          id: "A1-A4", type: "controlled_correction", title: "Detecta el error conceptual", prompt: "Selecciona la explicación correcta.",
          statement: "El ADC almacena directamente una señal analógica dentro del programa.",
          options: [
            { id: "conversion", label: "Es incorrecto: el ADC convierte la señal en una representación digital." },
            { id: "direct", label: "Es correcto: el programa guarda físicamente la señal analógica." },
            { id: "binary", label: "Es incorrecto porque toda señal analógica se convierte únicamente en HIGH o LOW." }
          ], correctOptionId: "conversion", feedbackCorrect: "Exacto: el programa recibe la representación producida por la conversión.", feedbackIncorrect: "Diferencia la señal física del dato que puede almacenar el programa.", misconceptionId: "A1-M3"
        },
        {
          id: "A1-A5", type: "slider_target", title: "Busca una zona media", prompt: "Coloca la entrada cerca de la mitad de su recorrido.",
          min: 0, max: 100, step: 5, targetMin: 45, targetMax: 55, unit: "%",
          feedbackCorrect: "La entrada quedó aproximadamente en la mitad y la lectura se ubicaría en una zona media de la escala usada.", feedbackIncorrect: "Acerca el control a 50 %. No necesitas obtener un valor único exacto.", misconceptionId: "A1-M2"
        }
      ]
    },
    {
      id: "A2",
      title: "Resolución: cuántos niveles puede representar el ADC",
      shortTitle: "Resolución y representación",
      observableObjective: "Relacionar la resolución del ADC con la cantidad de niveles digitales disponibles e interpretar cómo cambia la representación numérica de una misma señal.",
      bloom: ["comprender", "aplicar", "interpretar"],
      currentConcept: "adc_resolution",
      openingQuestion: "¿Qué cambia al representar la misma entrada con 9 bits o con 12 bits?",
      essentialConcepts: [
        {
          title: "Bits y niveles",
          explanation: "La resolución se expresa en bits. Con n bits existen 2ⁿ niveles posibles y los valores se numeran desde 0 hasta 2ⁿ−1. Por ejemplo, 10 bits ofrecen 1024 niveles: 0–1023."
        },
        {
          title: "Una misma entrada, otra escala",
          explanation: "Si la posición relativa del potenciómetro se mantiene, cambiar la resolución modifica el número que la representa porque cambia la escala digital. La señal física no necesita aumentar para que cambie la lectura numérica."
        },
        {
          title: "Más resolución no es más voltaje",
          explanation: "Aumentar la resolución no hace que el sensor entregue más voltaje ni amplía automáticamente el intervalo físico de entrada. Aumenta la cantidad de niveles digitales disponibles para representar el intervalo utilizado."
        }
      ],
      observationSummary: "Mantuviste la misma entrada relativa y cambiaste la resolución. La magnitud representada permaneció igual, pero la cantidad de niveles, el rango y la lectura aproximada cambiaron. Más bits permiten disponer de más divisiones digitales; no producen más voltaje.",
      tutorQuestions: [
        "¿Por qué 10 bits producen un rango de 0 a 1023?",
        "¿Cambiar la resolución modifica el voltaje del potenciómetro?",
        "¿Por qué la misma entrada tiene otro número con 12 bits?"
      ],
      misconceptions: [
        { id: "A2-M1", statement: "Más resolución significa mayor voltaje.", correction: "La resolución cambia la cantidad de niveles digitales, no el voltaje entregado por el sensor." },
        { id: "A2-M2", statement: "12 bits significa 12 valores posibles.", correction: "Doce bits permiten 2¹², es decir, 4096 niveles posibles." },
        { id: "A2-M3", statement: "Una misma entrada siempre produce exactamente el mismo número aunque cambie la resolución.", correction: "Al cambiar la escala digital cambia el número representativo de la misma entrada relativa." },
        { id: "A2-M4", statement: "0–4095 es el rango universal de cualquier ADC.", correction: "Ese rango corresponde a 12 bits; otras resoluciones poseen otros rangos." }
      ],
      physicalPractice: { required: false, practiceId: "adc_potentiometer_read_basic" },
      activities: [
        {
          id: "A2-A1", type: "single_choice", title: "Rango de 10 bits", prompt: "¿Cuál es el rango digital de una resolución de 10 bits?",
          options: [{ id: "1023", label: "0–1023" }, { id: "1024", label: "0–1024" }, { id: "4095", label: "0–4095" }], correctOptionId: "1023",
          feedbackCorrect: "Correcto: 2¹⁰ son 1024 niveles, numerados de 0 a 1023.", feedbackIncorrect: "Calcula 2¹⁰ niveles y recuerda que la numeración comienza en cero.", misconceptionId: "A2-M4"
        },
        {
          id: "A2-A2", type: "single_choice", title: "Compara resoluciones", prompt: "¿Cuál configuración dispone de más niveles digitales?",
          options: [{ id: "12", label: "12 bits" }, { id: "9", label: "9 bits" }, { id: "same", label: "Ambas tienen los mismos niveles" }], correctOptionId: "12",
          feedbackCorrect: "Doce bits ofrecen más niveles que nueve bits.", feedbackIncorrect: "Compara 2¹² con 2⁹.", misconceptionId: "A2-M2"
        },
        {
          id: "A2-A3", type: "single_choice", title: "Misma entrada, otro número", prompt: "La entrada permanece al 50 %, pero cambia de 9 a 12 bits. ¿Por qué cambia la lectura?",
          options: [{ id: "scale", label: "Porque cambia la escala digital usada para representarla" }, { id: "voltage", label: "Porque el potenciómetro produce más voltaje" }, { id: "sensor", label: "Porque se reemplazó el sensor" }], correctOptionId: "scale",
          feedbackCorrect: "Bien: cambió la escala digital, no la entrada física.", feedbackIncorrect: "Observa que la posición relativa del potenciómetro se mantuvo.", misconceptionId: "A2-M3"
        },
        {
          id: "A2-A4", type: "controlled_correction", title: "Resolución y voltaje", prompt: "Selecciona la corrección adecuada.",
          statement: "Aumentar de 10 a 12 bits hace que el potenciómetro produzca más voltaje.",
          options: [{ id: "levels", label: "Es incorrecto: aumentan los niveles digitales disponibles, no el voltaje del potenciómetro." }, { id: "true", label: "Es correcto: cada bit agrega voltaje a la entrada." }, { id: "zero", label: "Es incorrecto porque 12 bits siempre producen 0 V." }],
          correctOptionId: "levels", feedbackCorrect: "Correcto: resolución y voltaje son propiedades diferentes.", feedbackIncorrect: "Compara qué controla el potenciómetro y qué configura el ADC.", misconceptionId: "A2-M1"
        },
        {
          id: "A2-A5", type: "matching", title: "Relaciona bits y rango", prompt: "Asocia cada resolución con su rango digital.",
          pairs: [{ id: "9", label: "9 bits", correctOptionId: "511" }, { id: "10", label: "10 bits", correctOptionId: "1023" }, { id: "12", label: "12 bits", correctOptionId: "4095" }],
          options: [{ id: "511", label: "0–511" }, { id: "1023", label: "0–1023" }, { id: "4095", label: "0–4095" }],
          feedbackCorrect: "Correcto: cada máximo corresponde a 2ⁿ−1.", feedbackIncorrect: "Calcula la cantidad de niveles y resta uno para obtener el máximo.", misconceptionId: "A2-M4"
        }
      ]
    },
    {
      id: "A3",
      title: "Elegir el pin correcto para una lectura ADC",
      shortTitle: "Pin ADC1 y canal",
      observableObjective: "Seleccionar un pin compatible con ADC para una práctica de lectura analógica e interpretar la relación entre el GPIO físico y el canal ADC utilizado internamente.",
      bloom: ["aplicar", "interpretar"],
      currentConcept: "adc1_pin_and_channel",
      openingQuestion: "¿Cualquier GPIO puede conectarse al potenciómetro para realizar una lectura ADC?",
      essentialConcepts: [
        {
          title: "Capacidades del pin",
          explanation: "En GPIO vimos que los pines pueden tener capacidades y restricciones diferentes. Para leer una señal analógica no basta con elegir cualquier GPIO: el pin debe estar asociado a una entrada ADC compatible."
        },
        {
          title: "GPIO ≠ canal ADC",
          explanation: "El número GPIO identifica el pin físico/lógico de la placa. El canal ADC identifica internamente la entrada del convertidor asociada a ese pin. Por eso sus números pueden ser diferentes, por ejemplo GPIO34 → ADC1_CHANNEL_6."
        },
        {
          title: "Alcance ADC1",
          explanation: "Las prácticas formales de este entorno utilizan ADC1. Los pines ADC2 conservan su capacidad real visible, pero quedan fuera del alcance y no pueden seleccionarse. Un pin solo entrada, como GPIO34, sí puede ser apropiado porque medir con ADC requiere una entrada."
        }
      ],
      observationSummary: "Consultaste el catálogo técnico de la placa y seleccionaste un pin ADC1. Observaste que el GPIO identifica el pin y que ADC1_CHANNEL_n identifica el canal utilizado por el código. Los pines ADC2 existen, pero esta práctica los mantiene fuera de alcance.",
      tutorQuestions: [
        "¿Por qué GPIO34 puede usarse aunque sea solo entrada?",
        "¿Qué diferencia existe entre GPIO34 y ADC1_CHANNEL_6?",
        "¿Por qué un pin ADC2 aparece pero no puede seleccionarse?"
      ],
      misconceptions: [
        { id: "A3-M1", statement: "Cualquier GPIO puede leer una señal analógica.", correction: "El pin debe incluir capacidad ADC y, en estas prácticas, pertenecer a ADC1." },
        { id: "A3-M2", statement: "El número GPIO es el mismo número del canal ADC.", correction: "Son identificadores distintos relacionados mediante el catálogo del microcontrolador." },
        { id: "A3-M3", statement: "Un pin solo entrada es inútil.", correction: "Para una medición ADC se necesita precisamente una entrada; GPIO34 puede ser adecuado." },
        { id: "A3-M4", statement: "Si un pin es ADC2 debe poder usarse igual en estas prácticas.", correction: "ADC2 existe, pero está fuera del alcance formal definido para este entorno." }
      ],
      physicalPractice: { required: false, practiceId: "adc_potentiometer_read_basic" },
      activities: [
        {
          id: "A3-A1", type: "pin_selection", title: "Selecciona en el pinout", prompt: "Selecciona directamente en la placa un GPIO válido para una práctica ADC1.", requiredCapability: "adc1",
          feedbackCorrect: "El pin seleccionado pertenece a ADC1 y puede utilizarse en la práctica formal.", feedbackIncorrect: "Busca un GPIO cuya unidad sea ADC1; ADC2 no forma parte de esta práctica.", misconceptionId: "A3-M4"
        },
        {
          id: "A3-A2", type: "single_choice", title: "Capacidad ADC", prompt: "GPIO23 no aparece con capacidad ADC en el catálogo. ¿Sirve para esta lectura analógica?",
          options: [{ id: "no", label: "No, debe elegirse un GPIO asociado a ADC1" }, { id: "yes", label: "Sí, cualquier GPIO puede medir una señal analógica" }], correctOptionId: "no",
          feedbackCorrect: "Correcto: la lectura analógica requiere capacidad ADC1.", feedbackIncorrect: "La función GPIO general no implica automáticamente capacidad ADC.", misconceptionId: "A3-M1"
        },
        {
          id: "A3-A3", type: "single_choice", title: "GPIO y canal", prompt: "En GPIO34 → ADC1_CHANNEL_6, ¿ambos identificadores representan lo mismo?",
          options: [{ id: "no", label: "No: uno identifica el GPIO y el otro el canal interno ADC1" }, { id: "yes", label: "Sí: GPIO34 también es el canal 34" }], correctOptionId: "no",
          feedbackCorrect: "Bien: el catálogo relaciona dos identificadores diferentes.", feedbackIncorrect: "Compara el número físico/lógico del pin con el canal interno del convertidor.", misconceptionId: "A3-M2"
        },
        {
          id: "A3-A4", type: "single_choice", title: "Pin solo entrada", prompt: "GPIO34 es solo entrada. ¿Eso impide usarlo para leer un potenciómetro?",
          options: [{ id: "no", label: "No; para ADC se requiere una entrada y GPIO34 dispone de ADC1" }, { id: "yes", label: "Sí; solo pueden medir los pines que también sean salida" }], correctOptionId: "no",
          feedbackCorrect: "Correcto: ser solo entrada no impide una medición ADC.", feedbackIncorrect: "Piensa en la dirección de la información: el ESP32 recibe la señal.", misconceptionId: "A3-M3"
        },
        {
          id: "A3-A5", type: "single_choice", title: "Diagnostica la selección", prompt: "La validación indica que el pin no soporta ADC. ¿Qué debes revisar primero?",
          options: [{ id: "capability", label: "La capacidad ADC1 del pin en el pinout" }, { id: "threshold", label: "Un umbral para encender un LED" }, { id: "pwm", label: "La frecuencia PWM del pin" }], correctOptionId: "capability",
          feedbackCorrect: "Exacto: la compatibilidad comienza por la capacidad técnica del pin.", feedbackIncorrect: "La práctica todavía no puede medir; revisa primero el pin seleccionado.", misconceptionId: "A3-M1"
        }
      ]
    }
  ]
};

export function getAdcLevel(levelId: string | null | undefined) {
  return adcModule.levels.find((level) => level.id === levelId);
}
