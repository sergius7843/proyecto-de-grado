import type { EvaluationQuestion } from "../types/learning";

export const evaluationQuestions: EvaluationQuestion[] = [
  {
    id: "gpio-I",
    moduleId: "gpio",
    levelId: "I",
    prompt: "En una conexión básica con LED hacia GND, ¿qué ocurre cuando el pin está en HIGH?",
    options: [
      { id: "off", text: "El LED se apaga." },
      { id: "analog", text: "El pin se vuelve analógico." },
      { id: "on", text: "El LED se enciende." }
    ],
    correctOptionId: "on",
    feedbackCorrect: "Correcto. Con el LED hacia GND, HIGH permite el paso de corriente y el LED se enciende.",
    feedbackIncorrect: "Revisa la dirección de la corriente. En esta conexión, HIGH entrega nivel alto al LED.",
    reviewHint: "Vuelve al visual digital y cambia entre LOW y HIGH observando el LED."
  },
  {
    id: "gpio-II",
    moduleId: "gpio",
    levelId: "II",
    prompt: "Con INPUT_PULLUP, ¿qué valor suele leerse cuando el botón no está presionado?",
    options: [
      { id: "high", text: "HIGH." },
      { id: "low", text: "LOW." },
      { id: "adc", text: "Un valor ADC." }
    ],
    correctOptionId: "high",
    feedbackCorrect: "Correcto. La resistencia interna mantiene la entrada en HIGH cuando el botón está suelto.",
    feedbackIncorrect: "Piensa en la palabra PULLUP: la entrada queda llevada hacia nivel alto mientras el botón no cierre el camino a GND.",
    reviewHint: "Revisa la idea de lógica inversa y compara botón suelto contra botón presionado."
  },
  {
    id: "gpio-III",
    moduleId: "gpio",
    levelId: "III",
    prompt: "En una práctica botón-LED, ¿qué relación debe manejar el programa?",
    options: [
      { id: "input-output", text: "Leer una entrada y cambiar una salida." },
      { id: "only-output", text: "Usar dos salidas sin lectura." },
      { id: "power", text: "Convertir GND en 3.3 V." }
    ],
    correctOptionId: "input-output",
    feedbackCorrect: "Correcto. La entrada informa el estado del botón y la salida controla el LED.",
    feedbackIncorrect: "Ubica qué componente informa al programa y qué componente recibe la acción.",
    reviewHint: "Marca mentalmente entrada = botón y salida = LED."
  },
  {
    id: "adc-I",
    moduleId: "adc",
    levelId: "I",
    prompt: "¿Qué tipo de pin necesitas para leer un potenciómetro como señal variable?",
    options: [
      { id: "adc", text: "Un pin compatible con ADC." },
      { id: "gnd", text: "Solo un pin GND." },
      { id: "uart", text: "Un pin UART0." }
    ],
    correctOptionId: "adc",
    feedbackCorrect: "Correcto. El potenciómetro entrega una señal variable y el ADC la convierte en número.",
    feedbackIncorrect: "Una señal variable necesita conversión analógica a digital.",
    reviewHint: "Abre el pinout con filtro ADC y observa qué pines aparecen compatibles."
  },
  {
    id: "adc-II",
    moduleId: "adc",
    levelId: "II",
    prompt: "Si una lectura ADC está cerca de la mitad del rango, ¿qué indica normalmente?",
    options: [
      { id: "middle", text: "La señal está en un valor intermedio." },
      { id: "digital", text: "La señal solo puede ser HIGH." },
      { id: "broken", text: "El pin siempre está dañado." }
    ],
    correctOptionId: "middle",
    feedbackCorrect: "Correcto. Una lectura media suele representar un voltaje intermedio dentro del rango.",
    feedbackIncorrect: "El ADC puede entregar muchos valores, no solo HIGH o LOW.",
    reviewHint: "Mueve el slider analógico lentamente y observa cómo cambia el número."
  },
  {
    id: "adc-III",
    moduleId: "adc",
    levelId: "III",
    prompt: "¿Para qué sirve un umbral en una lectura ADC?",
    options: [
      { id: "decision", text: "Para decidir si se activa una acción." },
      { id: "power", text: "Para alimentar el ESP32." },
      { id: "delete", text: "Para borrar la lectura." }
    ],
    correctOptionId: "decision",
    feedbackCorrect: "Correcto. El umbral permite comparar la lectura y tomar una decisión.",
    feedbackIncorrect: "Piensa en el umbral como una línea: debajo pasa una cosa, encima pasa otra.",
    reviewHint: "Compara una lectura baja y una alta frente al punto de umbral."
  },
  {
    id: "pwm-I",
    moduleId: "pwm",
    levelId: "I",
    prompt: "¿PWM entrega un voltaje analógico continuo?",
    options: [
      { id: "no", text: "No, cambia rápido entre HIGH y LOW." },
      { id: "yes", text: "Sí, siempre es una onda analógica." },
      { id: "input", text: "No, porque solo sirve como entrada." }
    ],
    correctOptionId: "no",
    feedbackCorrect: "Correcto. PWM sigue siendo digital, pero cambia el tiempo en HIGH.",
    feedbackIncorrect: "Observa la forma de la señal: sigue alternando entre dos niveles.",
    reviewHint: "Mira la visualización PWM y compara duty bajo contra duty alto."
  },
  {
    id: "pwm-II",
    moduleId: "pwm",
    levelId: "II",
    prompt: "Si el duty cycle aumenta, ¿qué pasa con el tiempo en HIGH de cada ciclo?",
    options: [
      { id: "more-high", text: "Aumenta el tiempo en HIGH." },
      { id: "less-high", text: "Disminuye el tiempo en HIGH." },
      { id: "no-signal", text: "La señal deja de existir." }
    ],
    correctOptionId: "more-high",
    feedbackCorrect: "Correcto. Un duty mayor mantiene la señal en HIGH durante más parte del ciclo.",
    feedbackIncorrect: "Duty cycle se refiere al porcentaje de tiempo que la señal está en HIGH.",
    reviewHint: "Sube y baja el duty en el visual PWM y mira el ancho del pulso."
  },
  {
    id: "pwm-III",
    moduleId: "pwm",
    levelId: "III",
    prompt: "En una práctica con potenciómetro y LED PWM, ¿qué hace el ADC?",
    options: [
      { id: "read", text: "Lee el valor variable del potenciómetro." },
      { id: "shine", text: "Enciende directamente el LED." },
      { id: "ground", text: "Reemplaza el pin GND." }
    ],
    correctOptionId: "read",
    feedbackCorrect: "Correcto. El ADC lee el valor y luego el programa puede usarlo para modificar el PWM.",
    feedbackIncorrect: "Separa las funciones: ADC lee; PWM controla una salida modulada.",
    reviewHint: "Revisa la relación entrada ADC -> cálculo -> salida PWM."
  }
];

export function getEvaluation(evaluationId: string | null | undefined) {
  return evaluationQuestions.find((question) => question.id === evaluationId);
}
