import { ArrowRight, Gauge, Lightbulb, Repeat2, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import type { AdcLearningState, PwmLearningState } from "../../types/session";
import { InputMagnitudeBar, PotentiometerVisual } from "../adc/AdcExplorers";
import { adcMaximum, adcRawValue } from "../adc/adcLogic";
import { PWM_RESOLUTIONS, adcInputToDuty, buildPwmPath, pwmLevelCount, pwmMaximum, pwmRawDuty, visibleCycleCount } from "./pwmLogic";

type PwmExplorerProps = {
  state: PwmLearningState;
  onUpdate: (updates: Partial<PwmLearningState>) => void;
  onIntroductionComplete?: () => void;
};

export function PwmWaveform({
  dutyPercent,
  frequencyHz,
  showFrequency = false,
  label = "Señal digital PWM"
}: {
  dutyPercent: number;
  frequencyHz: number;
  showFrequency?: boolean;
  label?: string;
}) {
  const cycles = showFrequency ? visibleCycleCount(frequencyHz) : 4;
  const path = buildPwmPath(dutyPercent, cycles);
  return (
    <div className="rounded-xl border border-border-soft bg-app-subtle p-4" data-duty-percent={dutyPercent} data-frequency-hz={frequencyHz} data-visible-cycles={cycles}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="font-semibold text-text-primary">{label}</span><span className="font-mono text-lab-pwm">{dutyPercent}% HIGH{showFrequency ? ` · ${frequencyHz} Hz` : ""}</span></div>
      <svg viewBox="0 0 300 112" className="mt-3 h-40 w-full" role="img" aria-label={`${label} con duty ${dutyPercent}%${showFrequency ? ` y frecuencia ${frequencyHz} Hz` : ""}`}>
        <line x1="10" y1="24" x2="290" y2="24" stroke="#CBD5E1" strokeDasharray="4 4" />
        <line x1="10" y1="88" x2="290" y2="88" stroke="#CBD5E1" strokeDasharray="4 4" />
        <text x="12" y="18" className="fill-text-muted text-[10px] font-semibold">HIGH</text>
        <text x="12" y="106" className="fill-text-muted text-[10px] font-semibold">LOW</text>
        <path d={path} fill="none" stroke="#A78BFA" strokeWidth="5" strokeLinejoin="round" />
        <path className="pwm-wave-trace" d={path} fill="none" stroke="#6D28D9" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {showFrequency ? <p className="text-xs leading-5 text-text-muted">Ventana temporal didáctica común: más ciclos visibles representan mayor frecuencia; la proporción HIGH permanece en {dutyPercent}%.</p> : null}
      <p className="mt-2 text-xs font-medium text-text-muted">Representación didáctica simplificada</p>
    </div>
  );
}

export function VirtualLed({ dutyPercent, caption = true }: { dutyPercent: number; caption?: boolean }) {
  const opacity = 0.15 + (dutyPercent / 100) * 0.85;
  const glow = 4 + (dutyPercent / 100) * 24;
  return (
    <div className="rounded-xl border border-lab-pwmSoft bg-lab-pwmSoft p-4 text-center" data-led-duty={dutyPercent}>
      <div className="virtual-led mx-auto flex h-24 w-24 items-center justify-center rounded-full border-4 border-violet-300 bg-violet-500 text-sm font-bold text-white" style={{ opacity, boxShadow: `0 0 ${glow}px rgba(124, 58, 237, ${opacity})` }} role="img" aria-label={`LED virtual con brillo aproximado correspondiente a ${dutyPercent}% de duty`}>LED</div>
      {caption ? <p className="mt-3 text-sm leading-6 text-text-secondary">En esta práctica, un duty mayor suele producir un mayor brillo percibido.</p> : null}
    </div>
  );
}

export function PwmDutyExplorer({ state, onUpdate, onIntroductionComplete }: PwmExplorerProps) {
  const [pwmIntroduced, setPwmIntroduced] = useState(false);
  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft" data-learning-sequence="low-high-alternation-fast-pwm-duty">
      <div className="flex items-center gap-2 text-lab-pwm"><Gauge size={20} aria-hidden="true" /><h3 className="font-semibold text-text-primary">Empieza con dos estados conocidos</h3></div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border-soft bg-app-subtle p-4"><p className="font-mono text-lg font-bold text-text-primary">LOW</p><p className="mt-2 text-sm text-text-secondary">El LED está apagado.</p><div className="mt-3 h-12 w-12 rounded-full border-4 border-slate-300 bg-slate-400 opacity-30" aria-hidden="true" /></div>
        <div className="rounded-xl border border-lab-pwmSoft bg-lab-pwmSoft p-4"><p className="font-mono text-lg font-bold text-text-primary">HIGH</p><p className="mt-2 text-sm text-text-secondary">El LED está encendido.</p><div className="mt-3 h-12 w-12 rounded-full border-4 border-violet-300 bg-violet-500 shadow-lg" aria-hidden="true" /></div>
      </div>

      <div className="mt-5 rounded-xl border border-border-soft bg-app-subtle p-4">
        <p className="text-sm font-semibold text-text-primary">Después, alterna: encender → apagar → encender → apagar</p>
        <div className="digital-alternation mt-4 grid grid-cols-6 gap-2" role="img" aria-label="Alternancia didáctica entre HIGH y LOW">
          {["HIGH", "LOW", "HIGH", "LOW", "HIGH", "LOW"].map((value, index) => <span key={`${value}-${index}`} className={`rounded-lg px-2 py-3 text-center font-mono text-xs font-bold ${value === "HIGH" ? "bg-violet-500 text-white" : "bg-slate-200 text-slate-600"}`} style={{ animationDelay: `${index * 160}ms` }}>{value}</span>)}
        </div>
        <p className="mt-3 text-sm leading-6 text-text-secondary">¿Qué ocurre si el ESP32 hace este cambio muchas veces por segundo?</p>
        {!pwmIntroduced ? <button type="button" onClick={() => { setPwmIntroduced(true); onIntroductionComplete?.(); }} className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white">Observar la alternancia rápida <ArrowRight size={16} aria-hidden="true" /></button> : null}
      </div>

      {pwmIntroduced ? (
        <div className="mt-5" aria-live="polite">
          <div className="rounded-xl border border-lab-pwmSoft bg-lab-pwmSoft p-4">
            <p className="font-semibold text-text-primary">Esta alternancia rápida se usa para producir PWM.</p>
            <p className="mt-2 text-sm leading-6 text-text-secondary">PWM sigue siendo digital: el pin solo cambia entre LOW y HIGH. Podemos controlar cuánto tiempo permanece en HIGH dentro de cada ciclo.</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2" aria-label="Ejemplos de ciclo de trabajo">
            {[20, 50, 80].map((duty) => <button key={duty} type="button" onClick={() => onUpdate({ dutyPercent: duty })} aria-pressed={state.dutyPercent === duty} className={`rounded-lg border px-4 py-3 text-sm font-semibold ${state.dutyPercent === duty ? "border-lab-pwm bg-lab-pwmSoft text-lab-pwm" : "border-border-soft bg-white text-text-secondary"}`}>{duty}% · {duty === 20 ? "poco" : duty === 50 ? "mitad" : "mucho"} tiempo HIGH</button>)}
          </div>
          <label htmlFor="pwm-p1-duty" className="mt-5 flex items-center justify-between gap-3 text-sm font-semibold text-text-primary"><span>Ajusta la proporción de tiempo en HIGH</span><span className="font-mono text-lab-pwm">{state.dutyPercent}%</span></label>
          <input id="pwm-p1-duty" type="range" min="0" max="100" step="1" value={state.dutyPercent} onChange={(event) => onUpdate({ dutyPercent: Number(event.target.value) })} className="mt-3 w-full accent-violet-600" />
          <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]"><PwmWaveform dutyPercent={state.dutyPercent} frequencyHz={state.frequencyHz} /><VirtualLed dutyPercent={state.dutyPercent} /></div>
          <p className="mt-4 rounded-lg bg-lab-infoSoft p-3 text-sm leading-6 text-text-secondary"><strong className="text-text-primary">Un 50% no es un voltaje intermedio constante.</strong> Es aproximadamente la mitad del tiempo en HIGH y la mitad en LOW.</p>
        </div>
      ) : null}
    </section>
  );
}

type ParameterStage = "duty" | "frequency" | "resolution";

export function PwmParametersExplorer({ state, onUpdate }: PwmExplorerProps) {
  const [stage, setStage] = useState<ParameterStage>("duty");
  const fixedDuty = 50;
  const referenceFrequency = state.frequencyHz >= 1000 ? 500 : 5000;
  const levels = pwmLevelCount(state.resolutionBits);
  const rawDuty = pwmRawDuty(fixedDuty, state.resolutionBits);
  const stageOrder: ParameterStage[] = ["duty", "frequency", "resolution"];
  const stageIndex = stageOrder.indexOf(stage);

  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft" data-parameter-stage={stage}>
      <div className="flex items-center gap-2 text-lab-pwm"><SlidersHorizontal size={20} aria-hidden="true" /><h3 className="font-semibold text-text-primary">Tres parámetros, uno por vez</h3></div>
      <div className="mt-4 grid gap-2 sm:grid-cols-3" aria-label="Etapas de parámetros PWM">
        {stageOrder.map((item, index) => <button key={item} type="button" onClick={() => setStage(item)} aria-current={stage === item ? "step" : undefined} className={`rounded-lg border p-3 text-left text-sm font-semibold ${stage === item ? "border-lab-pwm bg-lab-pwmSoft text-lab-pwm" : "border-border-soft bg-app-subtle text-text-secondary"}`}>{index + 1}. {item === "duty" ? "Duty" : item === "frequency" ? "Frecuencia" : "Resolución"}</button>)}
      </div>

      {stage === "duty" ? (
        <div className="mt-5">
          <h4 className="font-semibold text-text-primary">Parte A — Duty: cambia solo el tiempo en HIGH</h4>
          <p className="mt-2 text-sm leading-6 text-text-secondary">La rapidez de repetición se mantiene fija. Mueve únicamente el duty y observa el tiempo HIGH, el tiempo LOW y el efecto aproximado en el LED.</p>
          <label htmlFor="pwm-p2-duty" className="mt-5 flex justify-between text-sm font-semibold"><span>Duty</span><span className="font-mono text-lab-pwm">{state.dutyPercent}%</span></label>
          <input id="pwm-p2-duty" type="range" min="0" max="100" step="1" value={state.dutyPercent} onChange={(event) => onUpdate({ dutyPercent: Number(event.target.value) })} className="mt-3 w-full accent-violet-600" />
          <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]"><PwmWaveform dutyPercent={state.dutyPercent} frequencyHz={1000} /><VirtualLed dutyPercent={state.dutyPercent} /></div>
        </div>
      ) : null}

      {stage === "frequency" ? (
        <div className="mt-5">
          <h4 className="font-semibold text-text-primary">Parte B — Frecuencia: cambia solo los ciclos por segundo</h4>
          <p className="mt-2 text-sm leading-6 text-text-secondary">Ambas señales mantienen el mismo duty de 50% y usan la misma ventana temporal. Solo cambia cuántos ciclos se representan.</p>
          <label htmlFor="pwm-p2-frequency" className="mt-5 flex justify-between text-sm font-semibold"><span>Frecuencia seleccionada</span><span className="font-mono text-lab-pwm">{state.frequencyHz} Hz</span></label>
          <input id="pwm-p2-frequency" type="range" min="100" max="20000" step="100" value={state.frequencyHz} onChange={(event) => onUpdate({ frequencyHz: Number(event.target.value) })} className="mt-3 w-full accent-violet-600" />
          <div className="mt-4 grid gap-4 xl:grid-cols-2" data-frequency-comparison="same-window-same-duty">
            <PwmWaveform label="Señal de referencia" dutyPercent={fixedDuty} frequencyHz={referenceFrequency} showFrequency />
            <PwmWaveform label="Señal seleccionada" dutyPercent={fixedDuty} frequencyHz={state.frequencyHz} showFrequency />
          </div>
          <p className="mt-4 rounded-lg bg-lab-infoSoft p-3 text-sm leading-6 text-text-secondary"><strong className="text-text-primary">Más frecuencia no significa automáticamente más brillo.</strong> Aquí frecuencia solo describe la rapidez de repetición.</p>
        </div>
      ) : null}

      {stage === "resolution" ? (
        <div className="mt-5">
          <h4 className="font-semibold text-text-primary">Parte C — Resolución: cambia solo los pasos de ajuste</h4>
          <p className="mt-2 text-sm leading-6 text-text-secondary">El duty de ejemplo permanece fijo en 50%. Compara cuántos valores digitales existen para ajustarlo; no cambia la frecuencia ni agrega voltaje.</p>
          <div className="mt-4 grid grid-cols-3 gap-2">{PWM_RESOLUTIONS.map((bits) => <button key={bits} type="button" onClick={() => onUpdate({ resolutionBits: bits })} aria-pressed={state.resolutionBits === bits} className={`h-11 rounded-lg border text-sm font-semibold ${state.resolutionBits === bits ? "border-lab-pwm bg-lab-pwmSoft text-lab-pwm" : "border-border-soft bg-app-subtle text-text-secondary"}`}>{bits} bits</button>)}</div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-app-subtle p-4 text-center"><p className="text-xs text-text-muted">Pasos disponibles</p><p className="mt-1 text-xl font-semibold text-text-primary">{levels}</p></div><div className="rounded-xl bg-app-subtle p-4 text-center"><p className="text-xs text-text-muted">Rango raw</p><p className="mt-1 text-xl font-semibold text-text-primary">0–{pwmMaximum(state.resolutionBits)}</p></div><div className="rounded-xl bg-lab-pwmSoft p-4 text-center"><p className="text-xs text-text-muted">50% representado</p><p className="mt-1 text-xl font-semibold text-lab-pwm">≈ {rawDuty}</p></div></div>
        </div>
      ) : null}

      {stageIndex < stageOrder.length - 1 ? <button type="button" onClick={() => setStage(stageOrder[stageIndex + 1])} className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white">Continuar a {stageIndex === 0 ? "frecuencia" : "resolución"}<ArrowRight size={16} aria-hidden="true" /></button> : null}
    </section>
  );
}

export function PwmIntegrationExplorer({ adcState, pwmState, onUpdateAdc, onUpdatePwm }: { adcState: AdcLearningState; pwmState: PwmLearningState; onUpdateAdc: (updates: Partial<AdcLearningState>) => void; onUpdatePwm: (updates: Partial<PwmLearningState>) => void }) {
  const adcRaw = adcRawValue(adcState.normalizedInput, adcState.resolutionBits);
  const duty = adcInputToDuty(adcState.normalizedInput);
  const rawDuty = pwmRawDuty(duty, pwmState.resolutionBits);
  const stages = [
    ["Potenciómetro", `${adcState.normalizedInput}%`, "adc"],
    ["Entrada analógica", `${adcState.normalizedInput}%`, "adc"],
    ["ADC", `${adcState.resolutionBits} bits`, "adc"],
    ["Lectura digital", `${adcRaw}`, "adc"],
    ["Adaptación", `${adcRaw} → ${duty}%`, "map"],
    ["Duty PWM", `${duty}%`, "pwm"],
    ["LED", "salida física", "pwm"]
  ];
  function changeInput(value: number) { onUpdateAdc({ normalizedInput: value }); onUpdatePwm({ dutyPercent: adcInputToDuty(value) }); }
  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft" data-chain="potentiometer-input-adc-raw-adaptation-pwm-led" data-adc-raw={adcRaw} data-duty-percent={duty}>
      <div className="flex items-center gap-2 text-lab-pwm"><Repeat2 size={20} aria-hidden="true" /><h3 className="font-semibold text-text-primary">Entrada → transformación → salida</h3></div>
      <p className="mt-2 text-sm leading-6 text-text-secondary">Mueve el potenciómetro y sigue el cambio, paso a paso, hasta el LED. Cada etapa consume el resultado de la anterior.</p>

      <div className="mt-5 grid gap-5 xl:grid-cols-[180px_1fr] xl:items-center">
        <PotentiometerVisual value={adcState.normalizedInput} compact />
        <div>
          <label htmlFor="pwm-p3-input" className="flex items-center justify-between gap-3 text-sm font-semibold text-text-primary"><span>Entrada del potenciómetro</span><span className="font-mono text-lab-adc">{adcState.normalizedInput}%</span></label>
          <input id="pwm-p3-input" type="range" min="0" max="100" step="1" value={adcState.normalizedInput} onChange={(event) => changeInput(Number(event.target.value))} className="mt-3 w-full accent-orange-500" />
          <div className="mt-4"><InputMagnitudeBar value={adcState.normalizedInput} label="Entrada analógica representada" /></div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-stretch justify-center gap-2 text-center">
        {stages.map(([title, value, tone], index) => (
          <div className="contents" key={title}>
            <div className={`signal-chain-stage min-w-[132px] flex-1 rounded-xl border p-4 ${tone === "adc" ? "border-lab-adcSoft bg-lab-adcSoft" : tone === "map" ? "border-lab-infoSoft bg-lab-infoSoft" : "border-lab-pwmSoft bg-lab-pwmSoft"}`} style={{ animationDelay: `${index * 180}ms` }}><p className="font-semibold text-text-primary">{title}</p><p className="mt-1 text-sm text-text-secondary">{value}</p></div>
            {index < stages.length - 1 ? <ArrowRight className="pedagogical-flow-arrow self-center text-text-muted" aria-hidden="true" /> : null}
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.2fr_0.55fr_0.7fr]">
        <PwmWaveform dutyPercent={duty} frequencyHz={pwmState.frequencyHz} showFrequency />
        <VirtualLed dutyPercent={duty} />
        <div className="rounded-xl border border-border-soft bg-app-subtle p-4"><div className="flex items-center gap-2 text-lab-info"><Lightbulb size={18} aria-hidden="true" /><p className="font-semibold text-text-primary">Rangos adaptados</p></div><dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between"><dt>ADC raw</dt><dd className="font-mono font-semibold">{adcRaw}</dd></div><div className="flex justify-between"><dt>Duty</dt><dd className="font-mono font-semibold">{duty}%</dd></div><div className="flex justify-between"><dt>PWM raw</dt><dd className="font-mono font-semibold">{rawDuty} / {pwmMaximum(pwmState.resolutionBits)}</dd></div></dl><p className="mt-4 text-xs leading-5 text-text-muted">El programa adapta un rango al otro; no copia necesariamente el entero ADC como duty.</p></div>
      </div>
      <p className="mt-3 text-xs text-text-muted">Representación didáctica simplificada. No representa un osciloscopio ni añade teoría de control.</p>
    </section>
  );
}
