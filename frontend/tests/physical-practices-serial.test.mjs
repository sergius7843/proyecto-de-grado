import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  diagramKindForPractice,
  gpioLabel,
  observationForPractice,
  practiceUsesSerialMonitor
} from "../src/components/practices/practicePhysicalConfig.ts";
import {
  SERIAL_BUFFER_LIMIT,
  appendSerialLine,
  isPracticeSerialLine,
  serialStateLabel
} from "../src/components/practices/serialMonitorLogic.ts";

test("los esquemas y el monitor se asignan únicamente a las prácticas previstas", () => {
  assert.equal(diagramKindForPractice("gpio_led_output_basic"), "led");
  assert.equal(diagramKindForPractice("pwm_led_brightness_basic"), "led");
  assert.equal(diagramKindForPractice("pwm_adc_led_control"), "adc-pwm");
  for (const practiceId of [
    "gpio_button_input_basic",
    "gpio_button_input_pullup",
    "adc_potentiometer_read_basic",
    "pwm_adc_led_control"
  ]) assert.equal(practiceUsesSerialMonitor(practiceId), true);
  assert.equal(practiceUsesSerialMonitor("gpio_led_output_basic"), false);
  assert.equal(practiceUsesSerialMonitor("pwm_led_brightness_basic"), false);
  assert.match(observationForPractice("pwm_adc_led_control"), /ADC.*duty.*brillo/i);
});

test("los GPIO dinámicos se presentan con la etiqueta esperada", () => {
  assert.equal(gpioLabel(18), "GPIO18");
  assert.equal(gpioLabel("34"), "GPIO34");
  assert.equal(gpioLabel(undefined), "GPIO —");
});

test("el buffer serial conserva como máximo 750 líneas y elimina las más antiguas", () => {
  let lines = [];
  for (let index = 0; index < SERIAL_BUFFER_LIMIT + 25; index += 1) {
    lines = appendSerialLine(lines, `línea-${index}`);
  }
  assert.equal(lines.length, 750);
  assert.equal(lines[0], "línea-25");
  assert.equal(lines.at(-1), "línea-774");
});

test("los eventos de línea simulados se actualizan en tiempo real y resaltan PRACTICA", () => {
  const events = ["I (20) boot: ESP-IDF", "[PRACTICA] ADC: 1532"];
  const rendered = events.reduce((lines, line) => appendSerialLine(lines, line), []);
  assert.deepEqual(rendered, events);
  assert.equal(isPracticeSerialLine(rendered[0]), false);
  assert.equal(isPracticeSerialLine(rendered[1]), true);
  assert.equal(serialStateLabel("disconnected"), "Desconectado");
  assert.equal(serialStateLabel("listening"), "Escuchando");
  assert.equal(serialStateLabel("error"), "Error");
});

test("los componentes SVG reutilizan LED y potenciómetro y muestran conexiones seguras", async () => {
  const source = await readFile(new URL("../src/components/practices/CircuitDiagrams.tsx", import.meta.url), "utf8");
  assert.match(source, /export function LedCircuitDiagram/);
  assert.match(source, /export function ButtonCircuitDiagram/);
  assert.match(source, /export function PullupButtonCircuitDiagram/);
  assert.match(source, /export function PotentiometerCircuitDiagram/);
  assert.match(source, /export function AdcPwmCircuitDiagram/);
  assert.match(source, /<PotentiometerCircuitDiagram adcPin=\{adcPin\} compact \/>/);
  assert.match(source, /<LedCircuitDiagram gpio=\{pwmPin\} compact \/>/);
  assert.match(source, /220 Ω/);
  assert.match(source, /Ánodo \(\+\).*Cátodo \(−\).*GND/s);
  assert.match(source, /3\.3 V/);
  assert.match(source, /No uses 5 V en la entrada ADC/);
  assert.match(source, /no conectes un cable entre ambos GPIO/i);

  const pullupSection = source.slice(
    source.indexOf("export function PullupButtonCircuitDiagram"),
    source.indexOf("export function PotentiometerCircuitDiagram")
  );
  assert.doesNotMatch(pullupSection, /10 kΩ|resistencia externa/i);
  assert.match(pullupSection, /libre → HIGH · presionado → LOW/);
});

test("la UI serial ofrece solo lectura, start stop clear, auto-scroll y WebSocket", async () => {
  const [panel, api, configurator, espPanel, vite] = await Promise.all([
    readFile(new URL("../src/components/practices/SerialMonitorPanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/services/serialApi.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/components/practices/PracticeConfigurator.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/components/practices/EspIdfBuildFlashPanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../vite.config.ts", import.meta.url), "utf8")
  ]);
  assert.match(panel, /\n\s+Iniciar\n/);
  assert.match(panel, /\n\s+Detener\n/);
  assert.match(panel, /\n\s+Limpiar\n/);
  assert.match(panel, /Auto-scroll/);
  assert.match(panel, /115200 baudios/);
  assert.match(panel, /mensajes internos del ESP32/);
  assert.match(panel, /isPracticeSerialLine/);
  assert.doesNotMatch(panel, /<textarea|type="text"/);
  assert.match(api, /\/serial\/start/);
  assert.match(api, /\/serial\/stop/);
  assert.match(api, /\/serial\/status/);
  assert.match(api, /\/serial\/ws/);
  assert.match(configurator, /PracticeCircuitDiagram/);
  assert.match(espPanel, /SerialMonitorPanel selectedPort=\{selectedPort\}/);
  assert.match(vite, /ws: true/);
});
