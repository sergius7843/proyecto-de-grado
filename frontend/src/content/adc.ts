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
      shortTitle: "Potenciómetro y lectura",
      observableObjective: "Interpretar cómo una variación en una entrada física produce una variación en el número obtenido por el ESP32.",
      bloom: ["comprender", "aplicar", "interpretar"],
      currentConcept: "analog_to_digital_conversion",
      openingQuestion: "¿Qué cambios puedes observar en el ESP32 cuando giras un potenciómetro?",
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
          id: "A1-A1", type: "matching", title: "Reconoce señal y representación", prompt: "Relaciona cada dato con lo que realmente describe.",
          pairs: [{ id: "physical", label: "Nivel eléctrico en el pin", correctOptionId: "signal" }, { id: "raw", label: "Lectura raw 2435", correctOptionId: "number" }],
          options: [{ id: "signal", label: "Señal física" }, { id: "number", label: "Representación digital" }],
          feedbackCorrect: "Correcto: el nivel está físicamente en el pin y el entero es la representación que obtiene el programa.", feedbackIncorrect: "Distingue aquello que existe en el circuito del número que procesa el software.", misconceptionId: "A1-M1"
        },
        {
          id: "A1-A2", type: "single_choice", title: "Interpreta un cambio observado", prompt: "La lectura pasa de 300 a 3500 al girar el potenciómetro hacia una entrada mayor. ¿Qué puedes concluir?",
          options: [{ id: "related", label: "La representación digital aumentó junto con la entrada" }, { id: "volts", label: "La entrada ahora tiene exactamente 3500 voltios" }, { id: "unrelated", label: "El número no guarda relación con la entrada" }], correctOptionId: "related",
          feedbackCorrect: "Bien: ambas variaciones tienen la misma dirección, sin afirmar una equivalencia directa en voltios.", feedbackIncorrect: "Compara la dirección del cambio y evita interpretar el entero raw como voltios.", misconceptionId: "A1-M1"
        },
        {
          id: "A1-A3", type: "sequence_order", title: "Relaciona el recorrido", prompt: "Ordena el proceso desde el fenómeno físico hasta el dato del programa.",
          items: [{ id: "raw", label: "Representación digital" }, { id: "pot", label: "Señal física del potenciómetro" }, { id: "adc", label: "Conversión mediante ADC" }],
          correctOrder: ["pot", "adc", "raw"], feedbackCorrect: "Correcto: señal física → ADC → representación digital.", feedbackIncorrect: "Empieza por el circuito físico y termina en el número que usa el programa.", misconceptionId: "A1-M3"
        },
        {
          id: "A1-A4", type: "controlled_correction", title: "Corrige una lectura imposible", prompt: "Selecciona la explicación correcta.",
          statement: "Una lectura raw de 4095 significa que el ESP32 está leyendo 4095 voltios.",
          options: [
            { id: "representation", label: "Es incorrecto: 4095 es un valor digital de la escala, no una cantidad de voltios." },
            { id: "voltage", label: "Es correcto: toda lectura raw se expresa directamente en voltios." },
            { id: "binary", label: "Es incorrecto porque el ADC solo puede devolver LOW o HIGH." }
          ], correctOptionId: "representation", feedbackCorrect: "Exacto: raw y voltios no son la misma magnitud.", feedbackIncorrect: "Revisa qué representa el número y qué unidad tendría una señal física.", misconceptionId: "A1-M1"
        },
        {
          id: "A1-A5", type: "single_choice", title: "Diagnostica una lectura fija", prompt: "El potenciómetro gira físicamente, pero la lectura permanece casi fija. ¿Qué revisarías primero?",
          options: [{ id: "input-path", label: "La conexión del potenciómetro y la entrada usada por el ADC" }, { id: "pwm", label: "La frecuencia de una salida PWM que no participa" }, { id: "label", label: "El texto del botón de la interfaz" }], correctOptionId: "input-path",
          feedbackCorrect: "Correcto: si el fenómeno cambia pero la lectura no, conviene revisar el recorrido de entrada y su conexión.", feedbackIncorrect: "Sigue la cadena desde el componente físico hasta la entrada de medición.", misconceptionId: "A1-M3"
        }
      ]
    },
    {
      id: "A2",
      title: "Una misma entrada con pocos o muchos niveles",
      shortTitle: "Pocos y muchos niveles",
      observableObjective: "Comparar escalas con pocas y muchas divisiones e interpretar cómo cambia la representación numérica de una misma entrada.",
      bloom: ["comprender", "aplicar", "interpretar"],
      currentConcept: "adc_resolution",
      openingQuestion: "¿Qué cambia cuando una escala tiene pocas divisiones y otra tiene muchas?",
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
          id: "A2-A1", type: "matching", title: "Reconoce pocas y muchas divisiones", prompt: "Relaciona cada escala visual con su capacidad de representación.",
          pairs: [{ id: "few", label: "Escala con 4 divisiones", correctOptionId: "coarse" }, { id: "many", label: "Escala con 16 divisiones", correctOptionId: "fine" }],
          options: [{ id: "coarse", label: "Menos posiciones disponibles" }, { id: "fine", label: "Más posiciones disponibles" }], feedbackCorrect: "Correcto: más divisiones ofrecen más niveles para representar el mismo recorrido.", feedbackIncorrect: "Compara la cantidad de posiciones posibles en cada escala.", misconceptionId: "A2-M2"
        },
        {
          id: "A2-A2", type: "binary_prediction", title: "Predice antes de cambiar la escala", prompt: "Mantienes la misma entrada y cambias de 10 a 12 bits. ¿Esperas obtener exactamente el mismo número raw?",
          expectedAnswer: "no", feedbackCorrect: "Correcto: la entrada física se conserva, pero cambia la escala numérica que la representa.", feedbackIncorrect: "La posición relativa puede mantenerse aunque el máximo digital cambie.", misconceptionId: "A2-M3"
        },
        {
          id: "A2-A3", type: "single_choice", title: "Interpreta la misma entrada", prompt: "La entrada permanece al 50 %, pero cambia de 9 a 12 bits. ¿Por qué cambia la lectura raw?",
          options: [{ id: "scale", label: "Porque cambia la escala digital usada para representarla" }, { id: "voltage", label: "Porque el potenciómetro produce más voltaje" }, { id: "sensor", label: "Porque se reemplazó el sensor" }], correctOptionId: "scale",
          feedbackCorrect: "Bien: cambió la escala digital, no la entrada física.", feedbackIncorrect: "Observa que la posición relativa del potenciómetro se mantuvo.", misconceptionId: "A2-M3"
        },
        {
          id: "A2-A4", type: "matching", title: "Aplica bits y rango", prompt: "Relaciona cada resolución con el rango digital correspondiente.",
          pairs: [{ id: "9", label: "9 bits", correctOptionId: "511" }, { id: "10", label: "10 bits", correctOptionId: "1023" }, { id: "12", label: "12 bits", correctOptionId: "4095" }],
          options: [{ id: "511", label: "0–511" }, { id: "1023", label: "0–1023" }, { id: "4095", label: "0–4095" }], feedbackCorrect: "Correcto: el máximo de cada escala es 2ⁿ−1.", feedbackIncorrect: "Calcula 2ⁿ niveles y recuerda que la numeración comienza en cero.", misconceptionId: "A2-M4"
        },
        {
          id: "A2-A5", type: "controlled_correction", title: "Diagnostica una conclusión equivocada", prompt: "Selecciona la corrección adecuada.",
          statement: "La lectura raw aumentó al pasar de 10 a 12 bits; por tanto, el potenciómetro produjo más voltaje.",
          options: [{ id: "scale", label: "Es incorrecto: cambió la escala digital; la entrada puede seguir exactamente en la misma posición." }, { id: "true", label: "Es correcto: cada bit agrega voltaje al potenciómetro." }, { id: "frequency", label: "Es incorrecto porque los bits solo cambian la frecuencia." }],
          correctOptionId: "scale", feedbackCorrect: "Correcto: el número cambió por la representación, no porque aumentara la señal física.", feedbackIncorrect: "Separa la magnitud de entrada de la escala usada para expresarla.", misconceptionId: "A2-M1"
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
          id: "A3-A2", type: "matching", title: "Interpreta GPIO y canal", prompt: "Relaciona cada identificador de GPIO34 → ADC1_CHANNEL_6 con su función.",
          pairs: [{ id: "gpio", label: "GPIO34", correctOptionId: "physical" }, { id: "channel", label: "ADC1_CHANNEL_6", correctOptionId: "internal" }],
          options: [{ id: "physical", label: "Pin físico/lógico de la placa" }, { id: "internal", label: "Canal interno del convertidor" }], feedbackCorrect: "Correcto: el catálogo relaciona dos identificadores con funciones distintas.", feedbackIncorrect: "Uno nombra el GPIO de la placa y el otro la entrada interna de ADC1.", misconceptionId: "A3-M2"
        },
        {
          id: "A3-A3", type: "single_choice", title: "Aplica la dirección del pin", prompt: "GPIO34 es solo entrada. ¿Eso impide usarlo para leer un potenciómetro?",
          options: [{ id: "no", label: "No; para medir se necesita una entrada y GPIO34 dispone de ADC1" }, { id: "yes", label: "Sí; toda medición requiere que el mismo pin también sea salida" }], correctOptionId: "no",
          feedbackCorrect: "Correcto: ser solo entrada es compatible con recibir una señal para medirla.", feedbackIncorrect: "Piensa en la dirección de la información: el ESP32 recibe la señal.", misconceptionId: "A3-M3"
        },
        {
          id: "A3-A4", type: "controlled_correction", title: "Reconoce el alcance de ADC2", prompt: "Selecciona la interpretación correcta.", statement: "Un pin ADC2 debe poder seleccionarse porque también tiene capacidad analógica.",
          options: [{ id: "scope", label: "No en estas prácticas: el pin existe, pero el alcance formal está limitado a ADC1." }, { id: "same", label: "Sí: ADC1 y ADC2 se aceptan siempre sin restricciones." }, { id: "none", label: "No: ADC2 no existe físicamente en el ESP32." }], correctOptionId: "scope", feedbackCorrect: "Correcto: el catálogo muestra la capacidad real y la práctica aplica su alcance ADC1.", feedbackIncorrect: "Distingue la capacidad real del pin de las reglas definidas para esta práctica.", misconceptionId: "A3-M4"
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
