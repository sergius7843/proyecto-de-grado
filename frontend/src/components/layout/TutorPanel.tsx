import { BookOpenCheck, Code2, HelpCircle, Lightbulb, Loader2, MessageSquareText, Send, Wrench } from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { getLesson } from "../../content/modules";
import { getSignalsLevel } from "../../content/signals";
import { getGpioLevel } from "../../content/gpio";
import { getAdcLevel } from "../../content/adc";
import { getPwmLevel } from "../../content/pwm";
import { askTutor, askTutorHint, explainCode, explainValidation } from "../../services/tutorApi";
import type { Esp32Pin, SessionState } from "../../types/session";
import type { TutorChatMessage, TutorContext, TutorResponse } from "../../types/tutor";
import { buildTutorHistory, newTutorId, practiceScopeIsCurrent } from "../../state/tutorLifecycle";
import { getAdcPinMetadata } from "../adc/AdcPinSelector";
import { adcLevelCount, adcMaximum, adcRawValue, clampNormalizedInput } from "../adc/adcLogic";
import { adcInputToDuty, clampDuty, clampFrequency, pwmLevelCount, pwmRawDuty } from "../pwm/pwmLogic";

type TutorPanelProps = {
  session: SessionState;
  selectedPin?: Esp32Pin;
};

const moduleNames = {
  signals: "Señales",
  gpio: "GPIO",
  adc: "ADC",
  pwm: "PWM"
};

const practiceNames: Record<string, string> = {
  gpio_led_output_basic: "LED con GPIO",
  gpio_button_input_basic: "Pulsador con GPIO",
  gpio_button_input_pullup: "Pulsador con INPUT_PULLUP",
  adc_potentiometer_read_basic: "Potenciómetro con ADC",
  pwm_led_brightness_basic: "Brillo LED con PWM",
  pwm_adc_led_control: "ADC → PWM → LED"
};

function gpioFromPinId(pinId: string | null) {
  const match = pinId?.match(/(\d+)$/);
  return match ? Number(match[1]) : undefined;
}

export function buildTutorContext(session: SessionState, selectedPin?: Esp32Pin): TutorContext {
  const contextIdentity = {
    context_id: `context-${session.sessionId}-${session.contextVersion}`,
    context_version: session.contextVersion,
    captured_at: new Date().toISOString()
  };
  const practiceIsCurrent = practiceScopeIsCurrent(
    session.practiceSession,
    session.activeModule,
    session.activeLevel,
    session.view
  );
  const activePractice = practiceIsCurrent ? session.practiceSession.selectedPracticeId : undefined;
  const practiceSession = practiceIsCurrent ? session.practiceSession : { selectedPracticeParameters: {} };
  const artifactIdentity = activePractice && practiceSession.practiceSessionId && session.activeModule
    ? {
        active_practice_id: activePractice,
        practice_session_id: practiceSession.practiceSessionId,
        artifact_scope: {
          module: session.activeModule,
          level: session.activeLevel,
          practice_id: activePractice,
          practice_session_id: practiceSession.practiceSessionId
        }
      }
    : {};
  if (session.activeModule === "signals") {
    const level = getSignalsLevel(session.activeLevel);
    return {
      ...contextIdentity,
      mode: session.mode ?? "student",
      active_module: "signals",
      active_level: level?.id ?? "S1",
      objective: level?.id === "S2"
        ? "interpret_physical_vs_digital_representation"
        : "distinguish_digital_analog",
      current_concept: level?.currentConcept,
      recent_error: session.levelProgress[`signals-${level?.id ?? "S1"}`]?.recentError,
      last_user_action: session.view
    };
  }

  const parameterPin = activePractice ? practiceSession.selectedPracticeParameters.pin : undefined;
  const selectedPracticePin = parameterPin === undefined || parameterPin === null || parameterPin === "" ? undefined : Number(parameterPin);
  const practiceParameters = practiceSession.selectedPracticeParameters;
  const adcLevel = session.activeModule === "adc" ? getAdcLevel(session.activeLevel) : undefined;
  if (adcLevel) {
    const practiceInput = Number(practiceParameters.normalized_input);
    const normalizedInput = activePractice && Number.isFinite(practiceInput)
      ? clampNormalizedInput(practiceInput)
      : session.adcLearning.normalizedInput;
    const practiceResolution = Number(practiceParameters.resolution_bits);
    const resolutionBits = (activePractice && [9, 10, 11, 12].includes(practiceResolution)
      ? practiceResolution
      : session.adcLearning.resolutionBits) as 9 | 10 | 11 | 12;
    const selectedMetadata = !activePractice || selectedPin?.gpio === selectedPracticePin ? getAdcPinMetadata(selectedPin) : undefined;
    const validationParameters = activePractice ? practiceSession.validationResult?.normalized_parameters ?? {} : {};
    const practiceUnit = activePractice ? practiceParameters.adc_unit ?? validationParameters.adc_unit : undefined;
    const practiceChannel = activePractice ? practiceParameters.adc_channel ?? validationParameters.adc_channel : undefined;
    const adcUnit = practiceUnit === "ADC1" || practiceUnit === "ADC2" ? practiceUnit : selectedMetadata?.unit;
    const adcChannel = practiceChannel !== undefined && practiceChannel !== null
      ? `${adcUnit ?? "ADC1"}_CHANNEL_${String(practiceChannel)}`
      : selectedMetadata?.macro;
    const common = {
      ...contextIdentity,
      ...artifactIdentity,
      mode: session.mode ?? "student",
      active_module: "adc" as const,
      active_level: adcLevel.id,
      validation_status: practiceSession.validationResult?.status,
      validation_issues: [
        ...(practiceSession.validationResult?.errors ?? []),
        ...(practiceSession.validationResult?.warnings ?? [])
      ],
      generated_files: practiceSession.generatedFiles ?? [],
      code_trace: practiceSession.codeTrace ?? [],
      last_user_action: session.view,
      objective: adcLevel.id === "A1" ? "understand_analog_to_digital_conversion" : adcLevel.id === "A2" ? "interpret_adc_resolution" : "select_adc1_pin_and_channel",
      current_concept: adcLevel.currentConcept,
      recent_error: session.levelProgress[`adc-${adcLevel.id}`]?.recentError
    };

    if (adcLevel.id === "A1") {
      return {
        ...common,
        selected_parameters: activePractice ? { normalized_input: normalizedInput } : {},
        normalized_input: normalizedInput,
        raw_value: adcRawValue(normalizedInput, 12)
      };
    }
    if (adcLevel.id === "A2") {
      return {
        ...common,
        selected_parameters: activePractice ? { normalized_input: normalizedInput, resolution_bits: resolutionBits } : {},
        normalized_input: normalizedInput,
        raw_value: adcRawValue(normalizedInput, resolutionBits),
        resolution_bits: resolutionBits,
        adc_levels: adcLevelCount(resolutionBits),
        digital_min: 0,
        digital_max: adcMaximum(resolutionBits)
      };
    }
    return {
      ...common,
      selected_parameters: activePractice ? { pin: selectedPracticePin, adc_unit: adcUnit, adc_channel: adcChannel, resolution_bits: resolutionBits } : {},
      selected_pin: selectedPracticePin ?? selectedPin?.gpio,
      adc_unit: adcUnit,
      adc_channel: adcChannel,
      resolution_bits: resolutionBits
    };
  }
  const pwmLevel = session.activeModule === "pwm" ? getPwmLevel(session.activeLevel) : undefined;
  if (pwmLevel) {
    const isPractice = Boolean(activePractice);
    const validationParameters = isPractice ? practiceSession.validationResult?.normalized_parameters ?? {} : {};
    const dutyCandidate = Number(practiceParameters.duty_percent);
    const frequencyCandidate = Number(practiceParameters.frequency_hz);
    const pwmResolutionCandidate = Number(activePractice === "pwm_adc_led_control" ? practiceParameters.pwm_resolution_bits : practiceParameters.resolution_bits);
    const dutyPercent = isPractice && Number.isFinite(dutyCandidate) ? clampDuty(dutyCandidate) : session.pwmLearning.dutyPercent;
    const frequencyHz = isPractice && Number.isFinite(frequencyCandidate) ? clampFrequency(frequencyCandidate) : session.pwmLearning.frequencyHz;
    const pwmResolutionBits = (isPractice && [8, 10, 12].includes(pwmResolutionCandidate) ? pwmResolutionCandidate : session.pwmLearning.resolutionBits) as 8 | 10 | 12;
    const pwmPinCandidate = Number(activePractice === "pwm_adc_led_control" ? practiceParameters.pwm_pin : practiceParameters.pin);
    const pwmPin = isPractice && Number.isFinite(pwmPinCandidate) ? pwmPinCandidate : gpioFromPinId(session.pwmLearning.pwmPinId);
    const common = {
      ...contextIdentity,
      ...artifactIdentity,
      mode: session.mode ?? "student",
      active_module: "pwm" as const,
      active_level: pwmLevel.id,
      validation_status: practiceSession.validationResult?.status,
      validation_issues: [
        ...(practiceSession.validationResult?.errors ?? []),
        ...(practiceSession.validationResult?.warnings ?? [])
      ],
      generated_files: pwmLevel.id === "P1" ? [] : practiceSession.generatedFiles ?? [],
      code_trace: pwmLevel.id === "P1" ? (practiceSession.codeTrace ?? []).filter((item) => item.parameter === "duty_percent") : practiceSession.codeTrace ?? [],
      last_user_action: session.view,
      objective: pwmLevel.id === "P1" ? "interpret_pwm_duty_cycle" : pwmLevel.id === "P2" ? "distinguish_pwm_parameters" : "integrate_adc_mapping_pwm",
      current_concept: pwmLevel.currentConcept,
      recent_error: session.levelProgress[`pwm-${pwmLevel.id}`]?.recentError,
      duty_percent: dutyPercent
    };
    if (pwmLevel.id === "P1") {
      return { ...common, selected_parameters: isPractice ? { duty_percent: dutyPercent } : {} };
    }
    if (pwmLevel.id === "P2") {
      return {
        ...common,
        selected_parameters: isPractice ? { pin: pwmPin, duty_percent: dutyPercent, frequency_hz: frequencyHz, resolution_bits: pwmResolutionBits } : {},
        selected_pin: pwmPin,
        pwm_pin: pwmPin,
        pwm_frequency_hz: frequencyHz,
        pwm_resolution_bits: pwmResolutionBits,
        pwm_levels: pwmLevelCount(pwmResolutionBits),
        pwm_raw_duty: pwmRawDuty(dutyPercent, pwmResolutionBits)
      };
    }
    const inputCandidate = Number(practiceParameters.normalized_input);
    const normalizedInput = isPractice && Number.isFinite(inputCandidate) ? clampNormalizedInput(inputCandidate) : session.adcLearning.normalizedInput;
    const adcResolutionCandidate = Number(practiceParameters.adc_resolution_bits);
    const adcResolutionBits = (isPractice && [9, 10, 11, 12].includes(adcResolutionCandidate) ? adcResolutionCandidate : session.adcLearning.resolutionBits) as 9 | 10 | 11 | 12;
    const adcPinCandidate = Number(practiceParameters.adc_pin);
    const adcPin = isPractice && Number.isFinite(adcPinCandidate) ? adcPinCandidate : gpioFromPinId(session.pwmLearning.adcPinId);
    const validationUnit = practiceParameters.adc_unit ?? validationParameters.adc_unit;
    const validationChannel = practiceParameters.adc_channel ?? validationParameters.adc_channel;
    const adcUnit = validationUnit === "ADC1" || validationUnit === "ADC2" ? validationUnit : undefined;
    const adcChannel = validationChannel !== undefined && validationChannel !== null ? `${adcUnit ?? "ADC1"}_CHANNEL_${String(validationChannel)}` : undefined;
    const mappedDuty = adcInputToDuty(normalizedInput);
    return {
      ...common,
      selected_parameters: isPractice ? {
        adc_pin: adcPin,
        pwm_pin: pwmPin,
        adc_resolution_bits: adcResolutionBits,
        frequency_hz: frequencyHz,
        pwm_resolution_bits: pwmResolutionBits,
        normalized_input: normalizedInput,
        duty_percent: mappedDuty,
        adc_unit: adcUnit,
        adc_channel: adcChannel
      } : {},
      selected_pin: pwmPin,
      adc_pin: adcPin,
      pwm_pin: pwmPin,
      adc_unit: adcUnit,
      adc_channel: adcChannel,
      normalized_input: normalizedInput,
      adc_resolution_bits: adcResolutionBits,
      adc_raw_value: adcRawValue(normalizedInput, adcResolutionBits),
      duty_percent: mappedDuty,
      pwm_frequency_hz: frequencyHz,
      pwm_resolution_bits: pwmResolutionBits,
      pwm_levels: pwmLevelCount(pwmResolutionBits),
      pwm_raw_duty: pwmRawDuty(mappedDuty, pwmResolutionBits)
    };
  }
  const gpioLevel = session.activeModule === "gpio" ? getGpioLevel(session.activeLevel) : undefined;
  const gpioState = session.gpioLearning;
  const practiceConnection = activePractice ? session.practiceSession.selectedPracticeParameters.connection_type : undefined;
  const connectionType = practiceConnection === "active_high" || practiceConnection === "active_low" ? practiceConnection : gpioState.connectionType;
  const practiceGpioState = activePractice ? session.practiceSession.selectedPracticeParameters.initial_state : undefined;
  const currentGpioState = practiceGpioState === "HIGH" || practiceGpioState === "LOW" ? practiceGpioState : gpioState.gpioState;
  const practiceButtonState = activePractice ? session.practiceSession.selectedPracticeParameters.button_state : undefined;
  const buttonState = practiceButtonState === "free" || practiceButtonState === "pressed" ? practiceButtonState : gpioState.buttonState;
  const practiceInputMode = activePractice ? session.practiceSession.selectedPracticeParameters.input_mode : undefined;
  const inputMode = activePractice
    ? practiceInputMode === "INPUT_PULLUP" ? "pullup" : "none"
    : gpioState.inputMode;
  const expectedComponentState = connectionType === "active_high"
    ? currentGpioState === "HIGH" ? "on" : "off"
    : currentGpioState === "LOW" ? "on" : "off";
  const expectedReading = inputMode === "none"
    ? "not_guaranteed"
    : inputMode === "pullup"
      ? buttonState === "free" ? "HIGH" : "LOW"
      : buttonState === "free" ? "LOW" : "HIGH";
  const selectedMode = activePractice === "gpio_led_output_basic"
    ? "output"
    : activePractice?.startsWith("gpio_button_input")
      ? "input"
      : gpioState.selectedMode;

  return {
    ...contextIdentity,
    ...artifactIdentity,
    mode: session.mode ?? "student",
    active_module: session.activeModule,
    active_level: session.activeLevel,
    selected_pin: selectedPracticePin ?? selectedPin?.gpio,
    selected_parameters: practiceSession.selectedPracticeParameters,
    validation_status: practiceSession.validationResult?.status,
    validation_issues: [
      ...(practiceSession.validationResult?.errors ?? []),
      ...(practiceSession.validationResult?.warnings ?? [])
    ],
    generated_files: practiceSession.generatedFiles ?? [],
    code_trace: practiceSession.codeTrace ?? [],
    evaluation_result: session.evaluationResults[`${session.activeModule}-${session.activeLevel}`],
    last_user_action: session.view,
    objective: gpioLevel?.id === "G1" ? "select_gpio_input_or_output" : gpioLevel?.id === "G2" ? "interpret_high_low_by_connection" : gpioLevel?.id === "G3" ? "stable_gpio_input" : undefined,
    current_concept: gpioLevel?.currentConcept,
    recent_error: gpioLevel ? session.levelProgress[`gpio-${gpioLevel.id}`]?.recentError : undefined,
    selected_mode: gpioLevel ? selectedMode : undefined,
    connection_type: gpioLevel?.id === "G2" ? connectionType : undefined,
    gpio_state: gpioLevel?.id === "G2" ? currentGpioState : undefined,
    expected_component_state: gpioLevel?.id === "G2" ? expectedComponentState : undefined,
    student_prediction: gpioLevel?.id === "G2" ? gpioState.studentPrediction : undefined,
    input_mode: gpioLevel?.id === "G3" ? (activePractice ? inputMode === "pullup" ? "input_pullup" : "input" : inputMode === "pullup" ? "input_pullup" : inputMode === "pulldown" ? "input_pulldown" : "none") : undefined,
    button_state: gpioLevel?.id === "G3" ? buttonState : undefined,
    expected_reading: gpioLevel?.id === "G3" ? expectedReading : undefined
  };
}

export function TutorPanel({ session, selectedPin }: TutorPanelProps) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<TutorChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const activeRequestRef = useRef(0);
  const lesson = getLesson(session.activeModule, session.activeLevel);
  const signalsLevel = session.activeModule === "signals" ? getSignalsLevel(session.activeLevel) : undefined;
  const gpioLevel = session.activeModule === "gpio" ? getGpioLevel(session.activeLevel) : undefined;
  const adcLevel = session.activeModule === "adc" ? getAdcLevel(session.activeLevel) : undefined;
  const pwmLevel = session.activeModule === "pwm" ? getPwmLevel(session.activeLevel) : undefined;
  const isSignalsContext = Boolean(signalsLevel);
  const isConceptualContext = Boolean(signalsLevel || gpioLevel || adcLevel || pwmLevel);
  const tutorContext = useMemo(() => buildTutorContext(session, selectedPin), [session, selectedPin]);
  const practiceId = tutorContext.active_practice_id;
  const practiceParameters = tutorContext.selected_parameters ?? {};
  const validationStatus = tutorContext.validation_status;
  const suggestedQuestions = signalsLevel?.tutorQuestions ?? gpioLevel?.tutorQuestions ?? adcLevel?.tutorQuestions ?? pwmLevel?.tutorQuestions ?? lesson?.tutorQuestions ?? [
    "¿Este pin sirve para una salida digital?",
    "¿Qué significa que un pin sea solo entrada?",
    "¿Qué cuidado debo tener con este pin?"
  ];

  useEffect(() => {
    activeRequestRef.current += 1;
    setLoading(false);
    setMessages([]);
  }, [session.activeModule, session.practiceSession.practiceSessionId]);

  function pushAssistant(response: TutorResponse) {
    setMessages((current) => [
      ...current.slice(-5),
      {
        id: crypto.randomUUID(),
        role: "assistant",
        content: response.answer,
        source: response.source,
        usedLlm: response.used_llm
      }
    ]);
  }

  async function runTutorAction(kind: "ask" | "hint" | "validation" | "code" | "review", message: string) {
    const sequence = activeRequestRef.current + 1;
    activeRequestRef.current = sequence;
    const requestId = newTutorId("request");
    const history = buildTutorHistory(messages);
    try {
      setLoading(true);
      setMessages((current) => [...current.slice(-5), { id: crypto.randomUUID(), role: "user", content: message }]);

      const firstIssue = tutorContext.validation_issues?.[0];
      const response =
        kind === "hint"
          ? await askTutorHint(message, tutorContext, history, requestId)
          : kind === "validation" && firstIssue
            ? await explainValidation(firstIssue.code, tutorContext, history, requestId)
            : kind === "code"
              ? await explainCode(message, tutorContext, history, requestId)
              : await askTutor(message, tutorContext, history, requestId);

      if (sequence === activeRequestRef.current && response.request_id === requestId) pushAssistant(response);
    } catch {
      if (sequence !== activeRequestRef.current) return;
      setMessages((current) => [
        ...current.slice(-5),
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: isConceptualContext && !practiceId
            ? "No pude responder en este momento. Puedes continuar con la explicación y el feedback visible de la actividad."
            : "No pude responder en este momento. Puedes continuar con las pistas y validaciones visibles de la práctica.",
          source: "fallback",
          usedLlm: false
        }
      ]);
    } finally {
      if (sequence === activeRequestRef.current) setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const message = input.trim();
    if (!message) return;
    setInput("");
    runTutorAction("ask", message);
  }

  return (
    <aside className="tutor-sidebar border-l border-border-soft bg-white">
      <div className="tutor-scroll">
        <header className="border-b border-border-soft pb-4">
          <div className="flex items-center gap-2 text-lab-primary">
            <MessageSquareText size={19} aria-hidden="true" />
            <h2 className="text-base font-semibold text-text-primary">Asistente</h2>
          </div>
          <p className="mt-1 text-sm leading-5 text-text-secondary">
            {isConceptualContext && !practiceId ? "Pregunta sobre el concepto, el pin o la actividad actual." : "Pregunta sobre el concepto, el pin o la práctica actual."}
          </p>
        </header>

        <section className="pt-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            <label htmlFor="tutor-question" className="sr-only">
              Preguntar al Asistente
            </label>
            <textarea
              id="tutor-question"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              disabled={loading}
              rows={3}
              placeholder="Escribe tu pregunta..."
              className="w-full resize-none rounded-lg border border-border-soft bg-app-subtle px-3 py-2.5 text-sm leading-5 text-text-primary outline-none transition focus:border-lab-primary focus:bg-white"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {loading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
              {loading ? "Preparando el asistente local…" : "Enviar pregunta"}
            </button>
          </form>
        </section>

        {messages.length ? (
          <section className="mt-4 border-t border-border-soft pt-4" aria-live="polite">
            <div className="space-y-3">
              {messages.slice(-6).map((message) => (
                <article
                  key={message.id}
                  className={`rounded-lg border p-3 text-sm leading-6 ${
                    message.role === "user"
                      ? "ml-5 border-lab-primarySoft bg-lab-primarySoft text-text-primary"
                      : "mr-3 border-border-soft bg-app-subtle text-text-secondary"
                  }`}
                >
                  {message.content}
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <section className="mt-5 border-t border-border-soft pt-4">
          <h3 className="mb-3 text-sm font-semibold text-text-primary">Ayuda rápida</h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => runTutorAction("hint", isConceptualContext && !practiceId ? "Dame una pista sobre la actividad actual." : "Dame una pista sobre la práctica actual.")}
              className="tutor-action"
            >
              <Lightbulb size={17} aria-hidden="true" />
              <span>Pista</span>
            </button>
            {practiceId ? (
              <>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => runTutorAction("validation", "Explica este error de validación.")}
                  className="tutor-action"
                >
                  <Wrench size={17} aria-hidden="true" />
                  <span>Explicar error</span>
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => runTutorAction("code", "Explica el código generado usando la trazabilidad.")}
                  className="tutor-action"
                >
                  <Code2 size={17} aria-hidden="true" />
                  <span>Explicar código</span>
                </button>
              </>
            ) : null}
            <button
              type="button"
              disabled={loading}
              onClick={() => runTutorAction("review", "¿Qué debo repasar?")}
              className="tutor-action"
            >
              <BookOpenCheck size={17} aria-hidden="true" />
              <span>Qué repasar</span>
            </button>
          </div>
        </section>

        <section className="mt-5 border-t border-border-soft pt-4">
          <div className="mb-3 flex items-center gap-2">
            <HelpCircle size={17} className="text-lab-info" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-text-primary">Preguntas sugeridas</h3>
          </div>
          <div className="space-y-2">
            {suggestedQuestions.slice(0, 3).map((question) => (
              <button
                key={question}
                type="button"
                disabled={loading}
                onClick={() => runTutorAction("ask", question)}
                className="w-full rounded-lg border border-border-soft bg-white px-3 py-2.5 text-left text-sm leading-5 text-text-secondary transition hover:border-lab-info hover:bg-app-subtle hover:text-text-primary"
              >
                {question}
              </button>
            ))}
          </div>
        </section>

        <section className="mt-5 border-t border-border-soft pt-4">
          <p className="text-xs font-semibold uppercase text-text-muted">Contexto actual</p>
          <p className="mt-1 text-sm font-semibold text-text-primary">
            {session.activeModule ? `${moduleNames[session.activeModule]} · Nivel ${session.activeLevel}` : "Actividad general"}
          </p>
          {isSignalsContext ? (
            <dl className="mt-3 space-y-2 text-xs leading-5">
              <div>
                <dt className="text-text-muted">Objetivo</dt>
                <dd className="font-medium text-text-primary">{signalsLevel?.observableObjective}</dd>
              </div>
              {tutorContext.recent_error ? (
                <div>
                  <dt className="text-text-muted">Apoyo actual</dt>
                  <dd className="font-medium text-text-primary">Revisar {tutorContext.recent_error}</dd>
                </div>
              ) : null}
            </dl>
          ) : adcLevel ? (
            <dl className="mt-3 space-y-2 text-xs leading-5">
              <div>
                <dt className="text-text-muted">Concepto</dt>
                <dd className="font-medium text-text-primary">{adcLevel.title}</dd>
              </div>
              {adcLevel.id === "A1" ? (
                <div><dt className="text-text-muted">Entrada y lectura</dt><dd className="font-medium text-text-primary">{tutorContext.normalized_input}% → raw ≈ {tutorContext.raw_value}</dd></div>
              ) : adcLevel.id === "A2" ? (
                <div><dt className="text-text-muted">Escala actual</dt><dd className="font-medium text-text-primary">{tutorContext.resolution_bits} bits · 0–{tutorContext.digital_max} · raw ≈ {tutorContext.raw_value}</dd></div>
              ) : (
                <>
                  <div><dt className="text-text-muted">Pin ADC</dt><dd className="font-medium text-text-primary">{tutorContext.selected_pin !== undefined ? `GPIO ${tutorContext.selected_pin}` : "Sin seleccionar"}</dd></div>
                  {tutorContext.adc_unit && tutorContext.adc_channel ? <div><dt className="text-text-muted">Unidad y canal</dt><dd className="font-medium text-text-primary">{tutorContext.adc_unit} · {tutorContext.adc_channel}</dd></div> : null}
                </>
              )}
              {practiceId ? <div><dt className="text-text-muted">Práctica</dt><dd className="font-medium text-text-primary">{practiceNames[practiceId] ?? practiceId}</dd></div> : null}
              {validationStatus ? <div><dt className="text-text-muted">Validación</dt><dd className="font-medium text-text-primary">{validationStatus === "error" ? "Requiere cambios" : validationStatus === "warning" ? "Con cuidados" : "Correcta"}</dd></div> : null}
              {tutorContext.recent_error ? <div><dt className="text-text-muted">Apoyo actual</dt><dd className="font-medium text-text-primary">Revisar {tutorContext.recent_error}</dd></div> : null}
            </dl>
          ) : pwmLevel ? (
            <dl className="mt-3 space-y-2 text-xs leading-5">
              <div><dt className="text-text-muted">Concepto</dt><dd className="font-medium text-text-primary">{pwmLevel.title}</dd></div>
              {pwmLevel.id === "P1" ? (
                <div><dt className="text-text-muted">Duty actual</dt><dd className="font-medium text-text-primary">{tutorContext.duty_percent}% del ciclo en HIGH</dd></div>
              ) : pwmLevel.id === "P2" ? (
                <>
                  <div><dt className="text-text-muted">Configuración</dt><dd className="font-medium text-text-primary">{tutorContext.duty_percent}% · {tutorContext.pwm_frequency_hz} Hz · {tutorContext.pwm_resolution_bits} bits</dd></div>
                  <div><dt className="text-text-muted">Duty raw</dt><dd className="font-medium text-text-primary">{tutorContext.pwm_raw_duty} / {(tutorContext.pwm_levels ?? 1) - 1}</dd></div>
                </>
              ) : (
                <>
                  <div><dt className="text-text-muted">Cadena</dt><dd className="font-medium text-text-primary">GPIO {tutorContext.adc_pin ?? "?"} → ADC → adaptación → PWM → GPIO {tutorContext.pwm_pin ?? "?"}</dd></div>
                  <div><dt className="text-text-muted">Valores</dt><dd className="font-medium text-text-primary">ADC {tutorContext.adc_raw_value ?? "?"} → duty {tutorContext.duty_percent}% → PWM raw {tutorContext.pwm_raw_duty ?? "?"}</dd></div>
                </>
              )}
              {practiceId ? <div><dt className="text-text-muted">Práctica</dt><dd className="font-medium text-text-primary">{practiceNames[practiceId] ?? practiceId}</dd></div> : null}
              {validationStatus ? <div><dt className="text-text-muted">Validación</dt><dd className="font-medium text-text-primary">{validationStatus === "error" ? "Requiere cambios" : validationStatus === "warning" ? "Con cuidados" : "Correcta"}</dd></div> : null}
              {tutorContext.recent_error ? <div><dt className="text-text-muted">Apoyo actual</dt><dd className="font-medium text-text-primary">Revisar {tutorContext.recent_error}</dd></div> : null}
            </dl>
          ) : gpioLevel && !practiceId ? (
            <dl className="mt-3 space-y-2 text-xs leading-5">
              <div>
                <dt className="text-text-muted">Concepto</dt>
                <dd className="font-medium text-text-primary">{gpioLevel.title}</dd>
              </div>
              {tutorContext.recent_error ? (
                <div>
                  <dt className="text-text-muted">Apoyo actual</dt>
                  <dd className="font-medium text-text-primary">Revisar {tutorContext.recent_error}</dd>
                </div>
              ) : null}
            </dl>
          ) : practiceId ? (
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs leading-5">
              <div className="col-span-2">
                <dt className="text-text-muted">Práctica</dt>
                <dd className="font-medium text-text-primary">{practiceNames[practiceId] ?? practiceId}</dd>
              </div>
              {practiceParameters.pin ? (
                <div>
                  <dt className="text-text-muted">Pin</dt>
                  <dd className="font-medium text-text-primary">GPIO {String(practiceParameters.pin)}</dd>
                </div>
              ) : null}
              {validationStatus ? (
                <div>
                  <dt className="text-text-muted">Validación</dt>
                  <dd className="font-medium text-text-primary">
                    {validationStatus === "error" ? "Requiere cambios" : validationStatus === "warning" ? "Con cuidados" : "Correcta"}
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : (
            <p className="mt-2 text-sm leading-5 text-text-secondary">
              {selectedPin ? `${selectedPin.label}: ${selectedPin.restrictions[0] ?? "sin restricción principal"}` : "Selecciona una práctica o un pin para recibir ayuda más precisa."}
            </p>
          )}
        </section>
      </div>
    </aside>
  );
}
