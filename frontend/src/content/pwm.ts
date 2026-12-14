import type { InstructionalModule } from "../types/learning";

export const pwmModule: InstructionalModule = {
  id: "pwm",
  title: "PWM",
  subtitle: "Duty, frecuencia e integración ADC → PWM",
  description: "Interpreta el tiempo en HIGH, diferencia los parámetros PWM y usa una lectura ADC para controlar un LED.",
  levels: [
    {
      id: "P1",
      title: "De encender y apagar a controlar el tiempo",
      shortTitle: "LOW, HIGH y alternancia",
      observableObjective: "Interpretar cómo una alternancia entre LOW y HIGH permite modificar la proporción de tiempo que el LED permanece encendido.",
      bloom: ["comprender", "aplicar", "diferenciar"],
      currentConcept: "duty_cycle",
      openingQuestion: "¿Qué observas si un LED alterna cada vez más rápido entre apagado y encendido?",
      essentialConcepts: [
        { title: "PWM sigue siendo digital", explanation: "La modulación por ancho de pulso alterna rápidamente entre HIGH y LOW. El GPIO no adopta todos los valores intermedios de una señal analógica continua." },
        { title: "Ciclo de trabajo", explanation: "El duty se expresa como porcentaje e indica qué parte de cada ciclo permanece en HIGH: 25 % es aproximadamente una cuarta parte, 50 % la mitad y 75 % tres cuartas partes." },
        { title: "50 % no es un voltaje intermedio", explanation: "Un duty del 50 % no significa que el pin permanezca de forma constante en un voltaje intermedio. La salida continúa conmutando entre LOW y HIGH." }
      ],
      observationSummary: "Al aumentar el duty, cada ciclo permanece una proporción mayor de tiempo en HIGH. La señal continúa alternando entre HIGH y LOW; por ello PWM no es una salida analógica continua. En esta práctica, un duty mayor suele producir mayor brillo percibido, sin asumir una relación perceptual exacta.",
      tutorQuestions: ["¿Por qué PWM sigue siendo una señal digital?", "¿Qué significa un duty de 75 %?", "¿Un duty de 50 % mantiene el pin a un voltaje intermedio?"],
      misconceptions: [
        { id: "P1-M1", statement: "PWM es una señal analógica.", correction: "PWM conmuta entre dos estados digitales; cambia la duración relativa de esos estados." },
        { id: "P1-M2", statement: "50 % duty significa un estado intermedio entre HIGH y LOW.", correction: "Significa que el ciclo pasa aproximadamente la mitad del tiempo en HIGH y la otra mitad en LOW." },
        { id: "P1-M3", statement: "Duty y frecuencia son lo mismo.", correction: "Duty describe una proporción dentro del ciclo; frecuencia describe cuántos ciclos ocurren por segundo." }
      ],
      physicalPractice: { required: false, practiceId: "pwm_led_brightness_basic" },
      activities: [
        { id: "P1-A1", type: "classification", mode: "label-each", title: "Reconoce los estados", prompt: "Clasifica cada representación según use estados discretos o una variación continua.", items: [{ id: "pwm", label: "Alternancia entre HIGH y LOW", visual: "digital-step", category: "digital" }, { id: "analog", label: "Magnitud que recorre valores intermedios", visual: "analog-ramp", category: "analog" }], feedbackCorrect: "Correcto: la alternancia conserva estados digitales; la rampa representa una magnitud continua.", feedbackIncorrect: "Busca si la señal solo usa HIGH/LOW o si recorre valores intermedios.", misconceptionId: "P1-M1" },
        { id: "P1-A2", type: "matching", title: "Interpreta tres proporciones", prompt: "Relaciona cada duty con el tiempo aproximado que permanece en HIGH.", pairs: [{ id: "20", label: "20%", correctOptionId: "little" }, { id: "50", label: "50%", correctOptionId: "half" }, { id: "80", label: "80%", correctOptionId: "much" }], options: [{ id: "little", label: "Poco tiempo HIGH" }, { id: "half", label: "Mitad HIGH / mitad LOW" }, { id: "much", label: "Mucho tiempo HIGH" }], feedbackCorrect: "Correcto: el porcentaje describe una proporción de tiempo dentro del ciclo.", feedbackIncorrect: "Compara cada porcentaje con una fracción del ciclo completo.", misconceptionId: "P1-M2" },
        { id: "P1-A3", type: "single_choice", title: "Predice un cambio", prompt: "Si duty pasa de 20% a 80% y lo demás permanece igual, ¿qué cambia?", options: [{ id: "high-time", label: "Aumenta la proporción de tiempo en HIGH" }, { id: "analog", label: "El GPIO adopta un voltaje analógico constante" }, { id: "states", label: "Aparecen nuevos estados además de HIGH y LOW" }], correctOptionId: "high-time", feedbackCorrect: "Bien: el pulso permanece más tiempo en HIGH, pero conserva dos estados digitales.", feedbackIncorrect: "Observa la anchura relativa de HIGH sin inventar un tercer estado.", misconceptionId: "P1-M1" },
        { id: "P1-A4", type: "controlled_correction", title: "Corrige el voltaje intermedio", prompt: "Selecciona la explicación correcta.", statement: "PWM al 50 % mantiene permanentemente el GPIO a la mitad de su tensión máxima.", options: [{ id: "switch", label: "Es incorrecto: alterna HIGH y LOW durante proporciones iguales del ciclo." }, { id: "middle", label: "Es correcto: el GPIO fija un nivel analógico intermedio." }, { id: "off", label: "Es incorrecto porque 50 % mantiene siempre LOW." }], correctOptionId: "switch", feedbackCorrect: "Exacto: 50 % describe tiempo, no un tercer nivel eléctrico constante.", feedbackIncorrect: "Recuerda que PWM continúa usando HIGH y LOW.", misconceptionId: "P1-M2" },
        { id: "P1-A5", type: "slider_target", title: "Ajusta tres cuartas partes", prompt: "Ajusta el duty cerca de tres cuartas partes del ciclo.", min: 0, max: 100, step: 5, targetMin: 70, targetMax: 80, unit: "%", feedbackCorrect: "La señal permanece aproximadamente tres cuartas partes del ciclo en HIGH.", feedbackIncorrect: "Acerca el control a 75 %.", misconceptionId: "P1-M2" }
      ]
    },
    {
      id: "P2",
      title: "Duty, frecuencia y resolución",
      shortTitle: "Parámetros PWM",
      observableObjective: "Diferenciar las funciones del ciclo de trabajo, la frecuencia y la resolución de una señal PWM, relacionando cada parámetro con su efecto sobre la representación y configuración de la señal.",
      bloom: ["comprender", "aplicar", "diferenciar"],
      currentConcept: "pwm_parameters",
      openingQuestion: "¿Qué parámetro cambia la proporción HIGH, cuál cambia los ciclos por segundo y cuál cambia los pasos disponibles?",
      essentialConcepts: [
        { title: "Duty: proporción HIGH", explanation: "El duty responde qué proporción de cada ciclo permanece en HIGH. Modificarlo cambia la anchura relativa del pulso sin definir cuántos ciclos ocurren por segundo." },
        { title: "Frecuencia: ciclos por segundo", explanation: "La frecuencia se expresa en hertz (Hz) e indica cuántos ciclos completos ocurren cada segundo. Frecuencia y duty no son lo mismo; aumentar la frecuencia no significa necesariamente aumentar el brillo." },
        { title: "Resolución: pasos de ajuste", explanation: "La resolución determina cuántos niveles permiten ajustar el duty: 8 bits ofrecen 256 pasos y 10 bits 1024. Más resolución no significa más brillo, voltaje o frecuencia. Algunas combinaciones tienen límites técnicos y el entorno las valida." }
      ],
      observationSummary: "Cambiar duty modifica la proporción HIGH; cambiar frecuencia modifica la rapidez de repetición; cambiar resolución modifica la cantidad de pasos y el raw de duty. Cada parámetro responde una pregunta diferente.",
      tutorQuestions: ["¿Qué diferencia hay entre frecuencia y duty?", "¿Qué cambia al usar 10 bits en lugar de 8?", "¿Por qué más frecuencia no garantiza más brillo?"],
      misconceptions: [
        { id: "P2-M1", statement: "Duty y frecuencia significan lo mismo.", correction: "Uno describe proporción y el otro ciclos por segundo." },
        { id: "P2-M2", statement: "Más frecuencia significa necesariamente más brillo.", correction: "La frecuencia controla principalmente la rapidez de repetición." },
        { id: "P2-M3", statement: "Más resolución significa mayor tensión.", correction: "La resolución agrega pasos de ajuste digital, no tensión." },
        { id: "P2-M4", statement: "Resolución indica cuántos ciclos por segundo produce PWM.", correction: "Eso lo indica la frecuencia; resolución indica pasos de duty." }
      ],
      physicalPractice: { required: false, practiceId: "pwm_led_brightness_basic" },
      activities: [
        { id: "P2-A1", type: "matching", title: "Reconoce la función de cada parámetro", prompt: "Relaciona cada parámetro con la pregunta que responde.", pairs: [{ id: "duty", label: "Duty", correctOptionId: "proportion" }, { id: "frequency", label: "Frecuencia", correctOptionId: "cycles" }, { id: "resolution", label: "Resolución", correctOptionId: "steps" }], options: [{ id: "proportion", label: "¿Qué proporción permanece en HIGH?" }, { id: "cycles", label: "¿Cuántos ciclos ocurren por segundo?" }, { id: "steps", label: "¿Cuántos niveles de ajuste existen?" }], feedbackCorrect: "Correcto: cada parámetro responde una pregunta distinta.", feedbackIncorrect: "Separa proporción, rapidez de repetición y cantidad de pasos.", misconceptionId: "P2-M1" },
        { id: "P2-A2", type: "single_choice", title: "Compara dos ondas", prompt: "Dos señales tienen el mismo duty, pero una muestra más ciclos en la misma ventana temporal. ¿Qué parámetro cambió?", options: [{ id: "frequency", label: "Frecuencia" }, { id: "duty", label: "Duty" }, { id: "resolution", label: "Resolución" }], correctOptionId: "frequency", feedbackCorrect: "Correcto: más ciclos en la misma ventana representan mayor frecuencia.", feedbackIncorrect: "El porcentaje HIGH se mantiene; cambió la rapidez de repetición.", misconceptionId: "P2-M1" },
        { id: "P2-A3", type: "binary_prediction", title: "Predice el efecto", prompt: "Si solo aumenta la frecuencia y el duty queda fijo, ¿debe aumentar necesariamente el brillo del LED?", expectedAnswer: "no", feedbackCorrect: "Correcto: frecuencia y brillo no tienen esa equivalencia universal.", feedbackIncorrect: "La frecuencia controla repetición; el duty conserva la proporción HIGH.", misconceptionId: "P2-M2" },
        { id: "P2-A4", type: "single_choice", title: "Igual duty, distinta frecuencia", prompt: "¿Qué característica permanece igual si dos señales tienen 50 % duty y frecuencias distintas?", options: [{ id: "proportion", label: "La proporción HIGH/LOW de cada ciclo" }, { id: "cycles", label: "Los ciclos por segundo" }, { id: "period", label: "La duración de cada ciclo" }], correctOptionId: "proportion", feedbackCorrect: "El 50 % conserva la misma proporción aunque cambie la cantidad de ciclos.", feedbackIncorrect: "Separa la forma relativa del ciclo de su rapidez.", misconceptionId: "P2-M1" },
        { id: "P2-A5", type: "controlled_correction", title: "Diagnostica una confusión de parámetros", prompt: "Evalúa esta afirmación.", statement: "Pasar de 8 a 10 bits hace que la señal complete más ciclos por segundo.", options: [{ id: "steps", label: "Es incorrecto: más bits ofrecen más pasos de duty; la frecuencia define los ciclos por segundo." }, { id: "yes", label: "Es correcto: cada bit agrega ciclos a la señal." }, { id: "voltage", label: "Es correcto porque la resolución aumenta la tensión." }], correctOptionId: "steps", feedbackCorrect: "Correcto: resolución y frecuencia cumplen funciones diferentes.", feedbackIncorrect: "Distingue cantidad de pasos de cantidad de ciclos por segundo.", misconceptionId: "P2-M4" }
      ]
    },
    {
      id: "P3",
      title: "Integración ADC → PWM",
      shortTitle: "Entrada, transformación y salida",
      observableObjective: "Aplicar la lectura de una entrada ADC para controlar proporcionalmente el ciclo de trabajo de una salida PWM e interpretar la relación entre entrada, procesamiento y salida física.",
      bloom: ["aplicar", "analizar", "interpretar"],
      currentConcept: "adc_to_pwm_mapping",
      openingQuestion: "¿Cómo puede la posición de un potenciómetro terminar modificando la señal que controla un LED?",
      essentialConcepts: [
        { title: "Entrada → transformación → salida", explanation: "El ADC lee la señal analógica del potenciómetro. El programa adapta esa lectura y usa el resultado como duty de una salida PWM que controla el LED." },
        { title: "Adaptación de escala", explanation: "Los rangos ADC y PWM pueden ser diferentes. El sistema relaciona el mínimo ADC con 0 %, el máximo con 100 % y adapta proporcionalmente los valores intermedios." },
        { title: "Periféricos con funciones distintas", explanation: "El potenciómetro no genera PWM y el ADC no controla el LED directamente. ADC produce información de entrada; el programa la transforma; PWM produce una señal digital de salida." }
      ],
      observationSummary: "Al mover la entrada, cambió la lectura ADC normalizada, luego el duty y finalmente la señal PWM del LED. La cadena no es una conversión a una señal analógica real: es entrada, adaptación de escala y salida digital modulada.",
      tutorQuestions: ["¿Por qué hay que adaptar la escala ADC al duty?", "¿El ADC genera directamente la señal PWM?", "¿Dónde se configuran los pines de entrada y salida?"],
      misconceptions: [
        { id: "P3-M1", statement: "El ADC genera PWM directamente.", correction: "El programa transforma la lectura y configura el periférico PWM." },
        { id: "P3-M2", statement: "El potenciómetro genera la señal PWM.", correction: "El potenciómetro produce una entrada analógica; PWM se genera en la salida del ESP32." },
        { id: "P3-M3", statement: "El valor ADC siempre puede copiarse directamente al duty.", correction: "Los rangos deben adaptarse cuando son diferentes." },
        { id: "P3-M4", statement: "PWM convierte la lectura ADC en una señal analógica real.", correction: "PWM continúa alternando digitalmente entre HIGH y LOW." }
      ],
      physicalPractice: { required: false, practiceId: "pwm_adc_led_control" },
      activities: [
        { id: "P3-A1", type: "sequence_order", title: "Ordena el proceso", prompt: "Ordena la cadena desde la acción física hasta el efecto de salida.", items: [{ id: "led", label: "LED" }, { id: "pwm", label: "PWM" }, { id: "pot", label: "Potenciómetro" }, { id: "map", label: "Adaptación" }, { id: "adc", label: "ADC" }], correctOrder: ["pot", "adc", "map", "pwm", "led"], feedbackCorrect: "Correcto: la entrada se convierte, se adapta y luego controla la salida PWM.", feedbackIncorrect: "Empieza por el componente de entrada y termina en el efecto de salida.", misconceptionId: "P3-M2" },
        { id: "P3-A2", type: "single_choice", title: "Predice una relación directa", prompt: "Si aumenta la lectura ADC en una relación proporcional directa, ¿qué debería ocurrir con duty?", options: [{ id: "increase", label: "Aumentar" }, { id: "same", label: "Permanecer fijo" }, { id: "reverse", label: "Disminuir obligatoriamente" }], correctOptionId: "increase", feedbackCorrect: "En una relación directa, una entrada mayor produce mayor duty.", feedbackIncorrect: "Sigue la dirección indicada por la transformación proporcional.", misconceptionId: "P3-M1" },
        { id: "P3-A3", type: "single_choice", title: "Diagnostica la transformación", prompt: "La lectura ADC cambia, pero duty permanece fijo. ¿Qué relación debes revisar?", options: [{ id: "mapping", label: "La adaptación ADC → PWM" }, { id: "led", label: "El color del LED" }, { id: "gpio", label: "El nombre impreso de la placa" }], correctOptionId: "mapping", feedbackCorrect: "La transformación debe actualizar duty a partir de la lectura.", feedbackIncorrect: "El dato de entrada ya cambia; revisa el paso que lo convierte en salida.", misconceptionId: "P3-M1" },
        { id: "P3-A4", type: "matching", title: "Interpreta las funciones de la cadena", prompt: "Relaciona cada etapa con su función principal.", pairs: [{ id: "adc", label: "ADC", correctOptionId: "read" }, { id: "map", label: "Adaptación", correctOptionId: "scale" }, { id: "pwm", label: "PWM", correctOptionId: "output" }], options: [{ id: "read", label: "Obtener una lectura digital de entrada" }, { id: "scale", label: "Relacionar dos rangos" }, { id: "output", label: "Generar la señal digital de salida" }], feedbackCorrect: "Correcto: lectura, transformación y salida tienen responsabilidades distintas.", feedbackIncorrect: "Sigue la dirección entrada → transformación → salida.", misconceptionId: "P3-M1" },
        { id: "P3-A5", type: "binary_prediction", title: "Comprueba coherencia", prompt: "¿Es coherente mostrar ADC alto y duty bajo en una relación proporcional directa?", expectedAnswer: "no", feedbackCorrect: "Correcto: esa pareja contradice la relación directa definida.", feedbackIncorrect: "Una entrada alta debería mapearse a una salida alta en esta relación.", misconceptionId: "P3-M3" }
      ]
    }
  ]
};

export function getPwmLevel(levelId: string | null | undefined) {
  return pwmModule.levels.find((level) => level.id === levelId);
}
