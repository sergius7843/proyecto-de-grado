import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  buildTutorHistory,
  expirePracticeForNavigation,
  practiceScopeIsCurrent
} from "../src/state/tutorLifecycle.ts";


const pwmPractice = {
  selectedPracticeId: "pwm_led_brightness_basic",
  practiceSessionId: "practice-1",
  module: "pwm",
  level: "P2",
  selectedPracticeParameters: { frequency_hz: 5000 },
  validationResult: { status: "error", errors: [], warnings: [], normalized_parameters: {}, can_generate: false },
  codeTrace: [{ parameter: "frequency_hz", label: "Frecuencia", value: "5000", code_reference: "freq_hz", explanation: "PWM" }]
};

test("los artefactos de práctica solo son vigentes en la misma identidad", () => {
  assert.equal(practiceScopeIsCurrent(pwmPractice, "pwm", "P2", "practice-configurator"), true);
  assert.equal(practiceScopeIsCurrent(pwmPractice, "adc", "A2", "module"), false);
  const expired = expirePracticeForNavigation(pwmPractice, "adc", "A2", "module");
  assert.deepEqual(expired, { selectedPracticeParameters: {} });
});

test("el historial conserva como máximo tres turnos completos", () => {
  const messages = Array.from({ length: 5 }, (_, index) => [
    { id: `u${index}`, role: "user", content: `pregunta ${index}` },
    { id: `a${index}`, role: "assistant", content: `respuesta ${index}` }
  ]).flat();
  assert.deepEqual(buildTutorHistory(messages), [
    { user: "pregunta 2", assistant: "respuesta 2" },
    { user: "pregunta 3", assistant: "respuesta 3" },
    { user: "pregunta 4", assistant: "respuesta 4" }
  ]);
});

test("TutorPanel implementa identidad, orden de solicitudes, reset contextual y bloqueo durante carga", async () => {
  const [panel, api, store] = await Promise.all([
    readFile(new URL("../src/components/layout/TutorPanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/services/tutorApi.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/state/sessionStore.ts", import.meta.url), "utf8")
  ]);
  assert.match(panel, /context_id:/);
  assert.match(panel, /artifact_scope:/);
  assert.match(panel, /activeRequestRef/);
  assert.match(panel, /response\.request_id === requestId/);
  assert.match(panel, /buildTutorHistory\(messages\)/);
  assert.match(panel, /\[session\.activeModule, session\.practiceSession\.practiceSessionId\]/);
  assert.match(panel, /Preparando el asistente local…/);
  assert.match(api, /history, request_id: requestId/);
  assert.match(store, /expirePracticeForNavigation/);
  assert.match(store, /practiceSessionId: newTutorId\("practice"\)/);
});
