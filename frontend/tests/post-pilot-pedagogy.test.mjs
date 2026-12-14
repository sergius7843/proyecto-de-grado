import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { shuffleOptions } from "../src/app/shuffleOptions.ts";
import { evaluateFormativeActivity, initialAnswerFor } from "../src/components/signals/activityLogic.ts";
import { adcRawValue } from "../src/components/adc/adcLogic.ts";
import { adcInputToDuty, pwmRawDuty, visibleCycleCount } from "../src/components/pwm/pwmLogic.ts";
import { adcModule } from "../src/content/adc.ts";
import { pwmModule } from "../src/content/pwm.ts";

function activity(module, id) {
  return module.levels.flatMap((level) => level.activities).find((item) => item.id === id);
}

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (1664525 * value + 1013904223) >>> 0;
    return value / 2 ** 32;
  };
}

test("las actividades ADC son variadas y A3 conserva una sola selección significativa de pin", () => {
  for (const level of adcModule.levels) {
    assert.equal(level.activities.length, 5);
    assert.ok(new Set(level.activities.map((item) => item.type)).size >= 3, `${level.id} debe combinar al menos tres tipos`);
  }
  const pinActivities = adcModule.levels.flatMap((level) => level.activities).filter((item) => item.type === "pin_selection");
  assert.equal(pinActivities.length, 1);
  assert.equal(pinActivities[0].id, "A3-A1");
});

test("las actividades PWM cubren interpretación, predicción, aplicación y diagnóstico", () => {
  for (const level of pwmModule.levels) {
    assert.equal(level.activities.length, 5);
    assert.ok(new Set(level.activities.map((item) => item.type)).size >= 3, `${level.id} debe combinar al menos tres tipos`);
  }
  assert.equal(activity(pwmModule, "P2-A2").correctOptionId, "frequency");
  assert.equal(activity(pwmModule, "P2-A3").expectedAnswer, "no");
  assert.equal(activity(pwmModule, "P3-A3").correctOptionId, "mapping");
});

test("la opción correcta cambia de posición sin perder evaluación ni feedback", () => {
  const item = activity(adcModule, "A1-A2");
  const positions = new Set();
  for (let seed = 1; seed <= 60; seed += 1) {
    const shuffled = shuffleOptions(item.options, seededRandom(seed * 1000003));
    assert.deepEqual(new Set(shuffled.map((option) => option.id)), new Set(item.options.map((option) => option.id)));
    positions.add(shuffled.findIndex((option) => option.id === item.correctOptionId));
  }
  assert.ok(positions.size > 1, "la respuesta correcta no debe quedar anclada a una posición");
  assert.equal(evaluateFormativeActivity(item, item.correctOptionId), true);
  assert.equal(evaluateFormativeActivity(item, item.options.find((option) => option.id !== item.correctOptionId).id), false);
  assert.match(item.feedbackCorrect, /variaciones|dirección/i);
  assert.match(item.feedbackIncorrect, /cambio|voltios/i);
});

test("la aleatorización de opciones no altera las actividades de orden", () => {
  const sequence = activity(pwmModule, "P3-A1");
  const initial = initialAnswerFor(sequence);
  assert.deepEqual(initial, sequence.items.map((item) => item.id));
  assert.equal(evaluateFormativeActivity(sequence, sequence.correctOrder), true);
  assert.equal(evaluateFormativeActivity(sequence, [...sequence.correctOrder].reverse()), false);
});

test("los estados didácticos permanecen sincronizados con raw, duty, PWM y frecuencia", () => {
  const normalizedInput = 50;
  assert.equal(adcRawValue(normalizedInput, 12), 2048);
  assert.equal(adcInputToDuty(normalizedInput), 50);
  assert.equal(pwmRawDuty(adcInputToDuty(normalizedInput), 8), 128);
  assert.ok(visibleCycleCount(5000) > visibleCycleCount(500));
});

test("los componentes conservan la secuencia gradual, la cadena P3 y movimiento reducido", async () => {
  const [adcSource, pwmSource, adcScreen, pwmScreen, practiceSource, styles] = await Promise.all([
    readFile(new URL("../src/components/adc/AdcExplorers.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/components/pwm/PwmExplorers.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/components/adc/AdcLearningScreen.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/components/pwm/PwmLearningScreen.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/components/practices/PracticeConfigurator.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/styles/globals.css", import.meta.url), "utf8")
  ]);
  assert.match(adcSource, /phenomenon-interaction-term-application/);
  assert.match(adcSource, /few-many-resolution-bits-application/);
  assert.ok(adcSource.indexOf("Pocos niveles") < adcSource.indexOf("la llamamos resolución"));
  assert.match(pwmSource, /low-high-alternation-fast-pwm-duty/);
  assert.match(pwmSource, /data-frequency-comparison="same-window-same-duty"/);
  assert.match(pwmSource, /potentiometer-input-adc-raw-adaptation-pwm-led/);
  assert.match(pwmSource, /onUpdateAdc\(\{ normalizedInput: value \}\).*onUpdatePwm\(\{ dutyPercent: adcInputToDuty\(value\) \}\)/s);
  assert.match(adcScreen, /introductionComplete \? \(/);
  assert.match(pwmScreen, /introductionComplete \? \(/);
  assert.match(practiceSource, /practice\.required_components\.map/);
  assert.match(styles, /prefers-reduced-motion: reduce/);
});
