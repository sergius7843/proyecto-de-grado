import type { InstructionalModule } from "../types/learning";

export const signalsModule: InstructionalModule = {
  id: "signals",
  title: "Señales",
  subtitle: "Antes de trabajar con los periféricos",
  description: "Diferencia señales digitales y analógicas, y relaciona una magnitud física con su representación digital.",
  levels: [
    {
      id: "S1",
      title: "Señales digitales y analógicas",
      shortTitle: "Digital y analógica",
      observableObjective: "Diferenciar una señal digital de una señal analógica a partir de su comportamiento y representación.",
      bloom: ["comprender", "diferenciar", "clasificar"],
      currentConcept: "digital_vs_analog",
      openingQuestion: "¿Qué diferencia notas entre ambas señales?",
      essentialConcepts: [
        {
          title: "Señal digital",
          explanation: "Una señal digital trabaja con estados discretos. En una representación básica pueden observarse niveles como LOW y HIGH. No necesita cambiar constantemente: puede permanecer en HIGH o LOW durante un intervalo y continuar siendo digital."
        },
        {
          title: "Señal analógica",
          explanation: "Una señal analógica puede variar progresivamente dentro de un rango y adoptar valores intermedios. Así puede representar magnitudes físicas o eléctricas que no se reducen únicamente a dos estados."
        },
        {
          title: "Diferencia principal",
          explanation: "La diferencia no está en si la señal se mueve mucho o poco, sino en la forma en que puede tomar sus valores: discretos en una señal digital y progresivos dentro de un rango en una señal analógica."
        }
      ],
      observationSummary: "Al cambiar entre LOW y HIGH observaste que la señal digital trabaja con estados definidos. En la señal analógica, el valor pudo variar de forma progresiva y adoptar valores intermedios. Esta diferencia será importante cuando trabajemos con GPIO y ADC.",
      tutorQuestions: [
        "¿Una señal digital deja de ser digital si permanece en HIGH?",
        "¿Por qué analógico no significa cualquier valor numérico?",
        "¿Cómo distingo una variación progresiva de estados discretos?"
      ],
      misconceptions: [
        {
          id: "S1-M1",
          statement: "Una señal digital siempre tiene que estar cambiando entre HIGH y LOW.",
          correction: "Una señal sigue siendo digital aunque permanezca en HIGH o LOW durante un periodo; la caracterizan sus estados discretos."
        },
        {
          id: "S1-M2",
          statement: "Analógico significa cualquier valor numérico.",
          correction: "Un número mostrado por un programa puede ser digital. Una señal analógica es una magnitud física o eléctrica que varía dentro de un rango continuo."
        }
      ],
      physicalPractice: { required: false },
      activities: [
        {
          id: "S1-A1",
          type: "classification",
          mode: "select-digital",
          title: "Clasificación visual",
          prompt: "Selecciona las representaciones que correspondan a señales digitales.",
          items: [
            { id: "stable-high", label: "HIGH estable", visual: "flat-high", category: "digital" },
            { id: "steps", label: "Cambios por estados", visual: "digital-step", category: "digital" },
            { id: "ramp", label: "Cambio progresivo", visual: "analog-ramp", category: "analog" },
            { id: "wave", label: "Variación suave", visual: "analog-wave", category: "analog" }
          ],
          feedbackCorrect: "Correcto: ambas señales digitales usan estados discretos, aunque una permanezca estable.",
          feedbackIncorrect: "Observa si la representación solo usa estados definidos o si toma valores intermedios.",
          misconceptionId: "S1-M2"
        },
        {
          id: "S1-A2",
          type: "binary_prediction",
          title: "Predicción conceptual",
          prompt: "Una señal permanece en HIGH durante 5 segundos. ¿Deja de ser digital porque no está cambiando?",
          expectedAnswer: "no",
          feedbackCorrect: "No. Sigue siendo digital: HIGH es uno de sus estados discretos.",
          feedbackIncorrect: "Que permanezca estable no cambia su naturaleza digital; importan los estados discretos HIGH y LOW.",
          misconceptionId: "S1-M1"
        },
        {
          id: "S1-A3",
          type: "slider_target",
          title: "Representa una magnitud",
          prompt: "Ajusta el control para representar una señal analógica de aproximadamente 2 V.",
          min: 0,
          max: 3.3,
          step: 0.1,
          targetMin: 1.8,
          targetMax: 2.2,
          unit: "V",
          feedbackCorrect: "Bien: el valor está dentro del intervalo aproximado de 2 V.",
          feedbackIncorrect: "Acerca el control a 2 V. No hace falta obtener un punto exacto."
        }
      ]
    },
    {
      id: "S2",
      title: "Señal física y representación digital",
      shortTitle: "Magnitud y representación",
      observableObjective: "Interpretar representaciones gráficas de señales y distinguir una señal física de su representación digital.",
      bloom: ["comprender", "interpretar", "clasificar"],
      currentConcept: "physical_signal_vs_digital_value",
      openingQuestion: "¿Qué cambia físicamente y qué número usa el sistema para representarlo?",
      essentialConcepts: [
        {
          title: "Magnitud física",
          explanation: "Una señal analógica puede existir físicamente como una variación de voltaje. Para que el microcontrolador trabaje con esa información, necesita medirla y obtener una representación digital."
        },
        {
          title: "Dos valores relacionados",
          explanation: "El potenciómetro puede producir 2.2 V y el sistema representar esa medición mediante un número digital. Están relacionados, pero no significan lo mismo: el voltaje es la magnitud física y el número es una representación obtenida mediante conversión."
        },
        {
          title: "Configuración de ejemplo",
          explanation: "En este nivel utilizamos una configuración fija para observar la relación. Más adelante, en ADC, veremos cómo la resolución y la configuración influyen en el rango de valores digitales disponibles."
        }
      ],
      observationSummary: "Al mover el potenciómetro modificaste una magnitud física simulada y observaste cómo cambió su representación digital. El número obtenido no es la señal analógica en sí misma; es una representación que el microcontrolador puede procesar.",
      tutorQuestions: [
        "¿El número leído es la señal analógica en sí misma?",
        "¿Por qué una señal analógica no tiene siempre un rango de 0 a 4095?",
        "¿Qué representa el bloque ADC en este ejemplo?"
      ],
      misconceptions: [
        {
          id: "S2-M1",
          statement: "Una señal analógica siempre tiene valores de 0 a 1023 o de 0 a 4095.",
          correction: "La señal física se expresa como una magnitud. El rango numérico depende de cómo se realiza la conversión digital y de su resolución."
        },
        {
          id: "S2-M2",
          statement: "El número que muestra el microcontrolador es la señal analógica en sí misma.",
          correction: "El número es una representación digital obtenida a partir de la medición de la señal física."
        }
      ],
      physicalPractice: { required: false },
      activities: [
        {
          id: "S2-A1",
          type: "classification",
          mode: "label-each",
          title: "Clasifica las representaciones",
          prompt: "Clasifica cada representación como digital o analógica.",
          items: [
            { id: "s2-step", label: "Dos niveles definidos", visual: "digital-step", category: "digital" },
            { id: "s2-wave", label: "Cambio suave", visual: "analog-wave", category: "analog" },
            { id: "s2-high", label: "Nivel estable HIGH", visual: "flat-high", category: "digital" }
          ],
          feedbackCorrect: "Correcto: reconociste estados discretos y variaciones progresivas.",
          feedbackIncorrect: "Revisa la forma: los saltos entre estados son digitales; los valores intermedios forman una variación analógica."
        },
        {
          id: "S2-A2",
          type: "matching",
          title: "Relaciona señal y lectura",
          prompt: "En Potenciómetro → 2.4 V → ADC → 2978, identifica qué representa cada valor.",
          pairs: [
            { id: "voltage", label: "2.4 V", correctOptionId: "physical" },
            { id: "reading", label: "2978", correctOptionId: "digital" }
          ],
          options: [
            { id: "physical", label: "Magnitud física" },
            { id: "digital", label: "Representación digital" }
          ],
          feedbackCorrect: "Exacto: 2.4 V expresa la magnitud física y 2978 es una representación digital asociada.",
          feedbackIncorrect: "El valor con voltios describe la magnitud física; el entero es el resultado digital de la medición.",
          misconceptionId: "S2-M2"
        },
        {
          id: "S2-A3",
          type: "controlled_correction",
          title: "Corrige la afirmación",
          prompt: "Elige la corrección conceptualmente adecuada.",
          statement: "La señal del potenciómetro está entre 0 y 4095.",
          options: [
            { id: "same", label: "Es correcta: 0–4095 es siempre el rango de una señal analógica." },
            { id: "physical", label: "La señal física se expresa como voltaje; 0–4095 es un rango digital bajo una configuración concreta." },
            { id: "binary", label: "Debe decir que la señal solo puede estar en 0 o en 4095." }
          ],
          correctOptionId: "physical",
          feedbackCorrect: "Correcto: no confundiste la magnitud física con el rango de su representación digital.",
          feedbackIncorrect: "La señal física y el número digital relacionado no son la misma cosa.",
          misconceptionId: "S2-M1"
        }
      ]
    }
  ]
};

export function getSignalsLevel(levelId: string | null | undefined) {
  return signalsModule.levels.find((level) => level.id === levelId);
}
