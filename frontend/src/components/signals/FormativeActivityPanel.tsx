import { ArrowDown, ArrowUp, CheckCircle2, ChevronRight, HelpCircle, RotateCcw, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { shuffleOptions } from "../../app/shuffleOptions";
import type { FormativeActivity } from "../../types/learning";
import type { Esp32Pin } from "../../types/session";
import { AdcPinSelector } from "../adc/AdcPinSelector";
import { GpioPinSelector } from "../gpio/GpioPinSelector";
import { evaluateFormativeActivity, initialAnswerFor, isAnswerComplete, type FormativeAnswer } from "./activityLogic";
import { SignalThumbnail } from "./SignalThumbnail";

type FormativeActivityPanelProps = {
  activities: FormativeActivity[];
  onAttempt: (correct: boolean, misconceptionId?: string) => void;
  onComplete: (usedSupport: boolean) => void;
  conceptSectionId?: string;
  pins?: Esp32Pin[];
  selectedPinId?: string | null;
  onSelectPin?: (pin: Esp32Pin) => void;
};

function ActivityInput({
  activity,
  answer,
  onChange,
  pins = [],
  selectedPinId,
  onSelectPin
}: {
  activity: FormativeActivity;
  answer: FormativeAnswer;
  onChange: (answer: FormativeAnswer) => void;
  pins?: Esp32Pin[];
  selectedPinId?: string | null;
  onSelectPin?: (pin: Esp32Pin) => void;
}) {
  const shuffledOptions = useMemo(
    () => ("options" in activity ? shuffleOptions(activity.options) : []),
    [activity]
  );

  if (activity.type === "classification") {
    if (activity.mode === "select-digital") {
      const selected = Array.isArray(answer) ? answer : [];
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          {activity.items.map((item) => {
            const active = selected.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange(active ? selected.filter((id) => id !== item.id) : [...selected, item.id])}
                aria-pressed={active}
                className={`rounded-xl border p-3 text-left transition ${active ? "border-lab-primary bg-lab-primarySoft" : "border-border-soft bg-app-subtle"}`}
              >
                <SignalThumbnail kind={item.visual} />
                <span className="mt-2 block text-sm font-semibold text-text-primary">{item.label}</span>
              </button>
            );
          })}
        </div>
      );
    }

    const labels = !Array.isArray(answer) && typeof answer === "object" && answer !== null ? answer : {};
    return (
      <div className="grid gap-3 sm:grid-cols-3">
        {activity.items.map((item) => (
          <div key={item.id} className="rounded-xl border border-border-soft bg-app-subtle p-3">
            <SignalThumbnail kind={item.visual} />
            <label className="mt-2 block text-sm font-semibold text-text-primary" htmlFor={`category-${item.id}`}>
              {item.label}
            </label>
            <select
              id={`category-${item.id}`}
              value={labels[item.id] ?? ""}
              onChange={(event) => onChange({ ...labels, [item.id]: event.target.value })}
              className="mt-2 h-10 w-full rounded-lg border border-border-soft bg-white px-2 text-sm"
            >
              <option value="">Selecciona</option>
              <option value="digital">Digital</option>
              <option value="analog">Analógica</option>
            </select>
          </div>
        ))}
      </div>
    );
  }

  if (activity.type === "binary_prediction") {
    return (
      <div className="grid gap-2 sm:grid-cols-2">
        {(["yes", "no"] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => onChange(value)}
            aria-pressed={answer === value}
            className={`h-11 rounded-lg border text-sm font-semibold ${answer === value ? "border-lab-primary bg-lab-primary text-white" : "border-border-soft bg-app-subtle text-text-secondary"}`}
          >
            {value === "yes" ? "Sí" : "No"}
          </button>
        ))}
      </div>
    );
  }

  if (activity.type === "slider_target") {
    const value = typeof answer === "number" ? answer : activity.min;
    return (
      <div className="rounded-xl border border-lab-adcSoft bg-lab-adcSoft p-4">
        <div className="flex items-center justify-between gap-3 text-sm font-semibold text-text-primary">
          <span>{activity.min.toFixed(1)} {activity.unit}</span>
          <span className="rounded-lg bg-white px-3 py-1 font-mono text-lab-adc">{value.toFixed(1)} {activity.unit}</span>
          <span>{activity.max.toFixed(1)} {activity.unit}</span>
        </div>
        <input
          type="range"
          min={activity.min}
          max={activity.max}
          step={activity.step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className="mt-4 w-full accent-orange-500"
          aria-label={activity.prompt}
        />
      </div>
    );
  }

  if (activity.type === "matching") {
    const matches = !Array.isArray(answer) && typeof answer === "object" && answer !== null ? answer : {};
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {activity.pairs.map((pair) => (
          <label key={pair.id} className="rounded-xl border border-border-soft bg-app-subtle p-4 text-sm font-semibold text-text-primary">
            <span className="block text-2xl text-lab-primary">{pair.label}</span>
            <select
              value={matches[pair.id] ?? ""}
              onChange={(event) => onChange({ ...matches, [pair.id]: event.target.value })}
              className="mt-3 h-11 w-full rounded-lg border border-border-soft bg-white px-3 text-sm font-normal"
            >
              <option value="">Selecciona qué representa</option>
              {shuffledOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </label>
        ))}
      </div>
    );
  }

  if (activity.type === "sequence_order") {
    const order = Array.isArray(answer) ? answer : activity.items.map((item) => item.id);
    const labels = Object.fromEntries(activity.items.map((item) => [item.id, item.label]));
    function move(index: number, offset: -1 | 1) {
      const target = index + offset;
      if (target < 0 || target >= order.length) return;
      const next = [...order];
      [next[index], next[target]] = [next[target], next[index]];
      onChange(next);
    }
    return (
      <ol className="space-y-2">
        {order.map((itemId, index) => (
          <li key={itemId} className="flex items-center gap-3 rounded-xl border border-border-soft bg-app-subtle p-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-sm font-semibold text-lab-primary">{index + 1}</span>
            <span className="min-w-0 flex-1 text-sm font-semibold text-text-primary">{labels[itemId]}</span>
            <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Subir ${labels[itemId]}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-soft bg-white text-text-secondary disabled:opacity-30"><ArrowUp size={16} aria-hidden="true" /></button>
            <button type="button" onClick={() => move(index, 1)} disabled={index === order.length - 1} aria-label={`Bajar ${labels[itemId]}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-soft bg-white text-text-secondary disabled:opacity-30"><ArrowDown size={16} aria-hidden="true" /></button>
          </li>
        ))}
      </ol>
    );
  }

  if (activity.type === "pin_selection") {
    if (activity.requiredCapability === "adc1") {
      return (
        <AdcPinSelector
          pins={pins}
          selectedPinId={selectedPinId}
          compact
          onSelectPin={(pin) => {
            onSelectPin?.(pin);
            onChange("adc1");
          }}
        />
      );
    }
    return (
      <GpioPinSelector
        pins={pins}
        requiredCapability={activity.requiredCapability}
        selectedPinId={selectedPinId}
        compact
        onSelectPin={(pin) => {
          onSelectPin?.(pin);
          onChange(activity.requiredCapability);
        }}
      />
    );
  }

  if (activity.type === "single_choice") {
    return (
      <div>
        {activity.codeSnippet ? (
          <pre className="mb-3 overflow-x-auto rounded-xl bg-slate-950 p-4 text-sm text-slate-100"><code>{activity.codeSnippet}</code></pre>
        ) : null}
        <div className="space-y-2">
          {shuffledOptions.map((option) => (
            <label key={option.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm leading-6 ${answer === option.id ? "border-lab-primary bg-lab-primarySoft" : "border-border-soft bg-app-subtle"}`}>
              <input type="radio" name={activity.id} checked={answer === option.id} onChange={() => onChange(option.id)} className="mt-1 accent-blue-600" />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="rounded-xl border border-lab-warningSoft bg-lab-warningSoft p-4 text-sm font-semibold text-text-primary">
        “{activity.statement}”
      </p>
      <div className="mt-3 space-y-2">
        {shuffledOptions.map((option) => (
          <label key={option.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm leading-6 ${answer === option.id ? "border-lab-primary bg-lab-primarySoft" : "border-border-soft bg-app-subtle"}`}>
            <input type="radio" name={activity.id} checked={answer === option.id} onChange={() => onChange(option.id)} className="mt-1 accent-blue-600" />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export function FormativeActivityPanel({
  activities,
  onAttempt,
  onComplete,
  conceptSectionId,
  pins,
  selectedPinId,
  onSelectPin
}: FormativeActivityPanelProps) {
  const [activityIndex, setActivityIndex] = useState(0);
  const activity = activities[activityIndex];
  const [answer, setAnswer] = useState<FormativeAnswer>(() => initialAnswerFor(activity));
  const [checked, setChecked] = useState(false);
  const [correct, setCorrect] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [usedSupport, setUsedSupport] = useState(false);

  useEffect(() => {
    setActivityIndex(0);
    setAnswer(initialAnswerFor(activities[0]));
    setChecked(false);
    setCorrect(false);
    setAttempts(0);
    setUsedSupport(false);
  }, [activities]);

  function checkAnswer() {
    const result = evaluateFormativeActivity(activity, answer);
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setCorrect(result);
    setChecked(true);
    if (!result && nextAttempts >= 2) setUsedSupport(true);
    onAttempt(result, result ? undefined : activity.misconceptionId);
  }

  function moveNext() {
    const next = activities[activityIndex + 1];
    if (!next) {
      onComplete(usedSupport || !correct);
      return;
    }
    setActivityIndex((current) => current + 1);
    setAnswer(initialAnswerFor(next));
    setChecked(false);
    setCorrect(false);
    setAttempts(0);
  }

  function retry() {
    setAnswer(initialAnswerFor(activity));
    setChecked(false);
    setCorrect(false);
  }

  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-lab-primary">
            <HelpCircle size={19} aria-hidden="true" />
            <p className="text-sm font-semibold uppercase tracking-[0.08em]">Comprobemos lo aprendido</p>
          </div>
          <h3 className="mt-2 text-lg font-semibold text-text-primary">{activity.title}</h3>
          <p className="mt-2 text-sm leading-6 text-text-secondary">{activity.prompt}</p>
        </div>
        <span className="rounded-full bg-app-muted px-3 py-1 text-xs font-semibold text-text-muted">
          {activityIndex + 1}/{activities.length}
        </span>
      </div>

      <div className="mt-5">
        <ActivityInput
          activity={activity}
          answer={answer}
          pins={pins}
          selectedPinId={selectedPinId}
          onSelectPin={onSelectPin}
          onChange={(value) => { setAnswer(value); setChecked(false); }}
        />
      </div>

      {checked ? (
        <div className={`mt-4 rounded-xl border p-4 ${correct ? "border-lab-successSoft bg-lab-successSoft" : "border-lab-warningSoft bg-lab-warningSoft"}`} aria-live="polite">
          <div className="flex items-center gap-2">
            {correct ? <CheckCircle2 size={18} className="text-lab-success" aria-hidden="true" /> : <XCircle size={18} className="text-lab-warning" aria-hidden="true" />}
            <p className="font-semibold text-text-primary">{correct ? "Bien observado" : "Revisa la idea"}</p>
          </div>
          <p className="mt-2 text-sm leading-6 text-text-secondary">{correct ? activity.feedbackCorrect : activity.feedbackIncorrect}</p>
          {!correct && attempts >= 2 ? (
            <div className="mt-2 text-sm font-medium text-text-primary">
              <p>Puedes revisar el concepto, manipular nuevamente el visual o pedir una pista al Asistente. Esta actividad no te bloqueará.</p>
              {conceptSectionId ? <a href={`#${conceptSectionId}`} className="mt-2 inline-flex font-semibold text-lab-primary hover:underline">Revisar concepto esencial</a> : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        {!checked ? (
          <button type="button" onClick={checkAnswer} disabled={!isAnswerComplete(activity, answer)} className="inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">
            <CheckCircle2 size={16} aria-hidden="true" /> Comprobar
          </button>
        ) : correct || attempts >= 2 ? (
          <button type="button" onClick={moveNext} className="inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white">
            {activityIndex + 1 === activities.length ? "Completar nivel" : attempts >= 2 && !correct ? "Continuar con apoyo" : "Siguiente actividad"}
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        ) : (
          <button type="button" onClick={retry} className="inline-flex h-10 items-center gap-2 rounded-lg border border-lab-primary bg-white px-4 text-sm font-semibold text-lab-primary">
            <RotateCcw size={16} aria-hidden="true" /> Intentar de nuevo
          </button>
        )}
      </div>
    </section>
  );
}
