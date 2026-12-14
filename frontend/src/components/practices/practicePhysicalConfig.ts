export type PracticeDiagramKind = "led" | "button" | "pullup-button" | "potentiometer" | "adc-pwm";

const diagramKinds: Record<string, PracticeDiagramKind> = {
  gpio_led_output_basic: "led",
  gpio_button_input_basic: "button",
  gpio_button_input_pullup: "pullup-button",
  adc_potentiometer_read_basic: "potentiometer",
  pwm_led_brightness_basic: "led",
  pwm_adc_led_control: "adc-pwm"
};

const serialPracticeIds = new Set([
  "gpio_button_input_basic",
  "gpio_button_input_pullup",
  "adc_potentiometer_read_basic",
  "pwm_adc_led_control"
]);

const observationCopy: Record<string, string> = {
  gpio_led_output_basic: "Observa el estado físico del LED.",
  gpio_button_input_basic: "Presiona y suelta el pulsador. Observa cómo cambia el estado en el monitor serial.",
  gpio_button_input_pullup: "Sin presionar debe leerse HIGH; al presionar debe cambiar a LOW.",
  adc_potentiometer_read_basic: "Gira lentamente el potenciómetro y observa cómo cambia la lectura ADC.",
  pwm_led_brightness_basic: "Observa cómo cambia el brillo del LED según el duty configurado.",
  pwm_adc_led_control: "Gira el potenciómetro. Observa el valor ADC, el duty calculado y el cambio de brillo del LED."
};

export function diagramKindForPractice(practiceId: string): PracticeDiagramKind | undefined {
  return diagramKinds[practiceId];
}

export function practiceUsesSerialMonitor(practiceId?: string): boolean {
  return Boolean(practiceId && serialPracticeIds.has(practiceId));
}

export function observationForPractice(practiceId?: string): string {
  return practiceId ? observationCopy[practiceId] ?? "Observa el resultado físico de la práctica." : "";
}

export function gpioLabel(value: unknown): string {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? `GPIO${numericValue}` : "GPIO —";
}

