import { ArrowRight, Gauge, Lightbulb, Repeat2, SlidersHorizontal } from "lucide-react";
import type { AdcLearningState, PwmLearningState } from "../../types/session";
import { adcMaximum, adcRawValue } from "../adc/adcLogic";
import { PWM_RESOLUTIONS, adcInputToDuty, buildPwmPath, pwmLevelCount, pwmMaximum, pwmRawDuty, visibleCycleCount } from "./pwmLogic";

type PwmExplorerProps = {
  state: PwmLearningState;
  onUpdate: (updates: Partial<PwmLearningState>) => void;
};

export function PwmWaveform({ dutyPercent, frequencyHz, showFrequency = false }: { dutyPercent: number; frequencyHz: number; showFrequency?: boolean }) {
  const cycles = showFrequency ? visibleCycleCount(frequencyHz) : 4;
  return (
    <div className="rounded-xl border border-border-soft bg-app-subtle p-4">
      <div className="flex items-center justify-between gap-3 text-sm"><span className="font-semibold text-text-primary">Señal digital PWM</span><span className="font-mono text-lab-pwm">{dutyPercent}% HIGH{showFrequency ? ` · ${frequencyHz} Hz` : ""}</span></div>
      <svg viewBox="0 0 300 112" className="mt-3 h-40 w-full" role="img" aria-label={`PWM con duty ${dutyPercent}%${showFrequency ? ` y frecuencia ${frequencyHz} Hz` : ""}`}>
        <line x1="10" y1="24" x2="290" y2="24" stroke="#CBD5E1" strokeDasharray="4 4" /><line x1="10" y1="88" x2="290" y2="88" stroke="#CBD5E1" strokeDasharray="4 4" />
        <text x="12" y="18" className="fill-text-muted text-[10px] font-semibold">HIGH</text><text x="12" y="106" className="fill-text-muted text-[10px] font-semibold">LOW</text>
        <path d={buildPwmPath(dutyPercent, cycles)} fill="none" stroke="#7C3AED" strokeWidth="5" strokeLinejoin="round" />
      </svg>
      {showFrequency ? <p className="text-xs leading-5 text-text-muted">Ventana temporal didáctica común: una frecuencia mayor muestra más ciclos, mientras el porcentaje HIGH de cada ciclo permanece en {dutyPercent}%.</p> : null}
    </div>
  );
}

function VirtualLed({ dutyPercent }: { dutyPercent: number }) {
  const opacity = 0.15 + (dutyPercent / 100) * 0.85;
  return (
    <div className="rounded-xl border border-lab-pwmSoft bg-lab-pwmSoft p-4 text-center">
      <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-4 border-violet-300 bg-violet-500 text-sm font-bold text-white shadow-lg transition-opacity" style={{ opacity }}>LED</div>
      <p className="mt-3 text-sm leading-6 text-text-secondary">En esta práctica, un duty mayor suele producir un mayor brillo percibido.</p>
    </div>
  );
}

export function PwmDutyExplorer({ state, onUpdate }: PwmExplorerProps) {
  const correct = state.prediction === "increase";
  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="flex items-center gap-2 text-lab-pwm"><Gauge size={20} aria-hidden="true" /><h3 className="font-semibold text-text-primary">Predice y modifica el duty</h3></div>
      <div className="mt-4 grid gap-5 xl:grid-cols-[0.75fr_1.25fr]">
        <div>
          <p className="text-sm font-semibold text-text-primary">1. Predice antes de observar</p>
          <p className="mt-1 text-sm leading-6 text-text-secondary">Al pasar de 20 % a 80 %, ¿qué ocurrirá con la proporción de tiempo en HIGH?</p>
          <div className="mt-3 grid gap-2">
            {(["increase", "decrease", "same"] as const).map((prediction) => <button key={prediction} type="button" onClick={() => onUpdate({ prediction, predictionRevealed: false })} aria-pressed={state.prediction === prediction} className={`rounded-lg border p-3 text-sm font-semibold ${state.prediction === prediction ? "border-lab-pwm bg-lab-pwmSoft text-lab-pwm" : "border-border-soft bg-app-subtle text-text-secondary"}`}>{prediction === "increase" ? "Aumentará" : prediction === "decrease" ? "Disminuirá" : "Permanecerá igual"}</button>)}
          </div>
          <button type="button" disabled={!state.prediction} onClick={() => onUpdate({ predictionRevealed: true })} className="mt-3 h-10 w-full rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">Comprobar y habilitar exploración</button>
          {state.predictionRevealed ? <p className={`mt-3 rounded-lg p-3 text-sm font-semibold ${correct ? "bg-lab-successSoft text-lab-success" : "bg-lab-warningSoft text-text-primary"}`}>{correct ? "La predicción es coherente: compruébala cambiando el duty." : "Compara la anchura de HIGH antes y después de mover el control."}</p> : null}
        </div>
        <div>
          <label htmlFor="pwm-p1-duty" className="flex items-center justify-between gap-3 text-sm font-semibold text-text-primary"><span>2. Ciclo de trabajo</span><span className="font-mono text-lab-pwm">{state.dutyPercent}%</span></label>
          <input id="pwm-p1-duty" type="range" min="0" max="100" step="1" value={state.dutyPercent} disabled={!state.predictionRevealed} onChange={(event) => onUpdate({ dutyPercent: Number(event.target.value) })} className="mt-3 w-full accent-violet-600 disabled:cursor-not-allowed disabled:opacity-50" />
          <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]"><PwmWaveform dutyPercent={state.dutyPercent} frequencyHz={state.frequencyHz} /><VirtualLed dutyPercent={state.dutyPercent} /></div>
          <p className="mt-4 rounded-lg bg-lab-infoSoft p-3 text-sm leading-6 text-text-secondary"><strong className="text-text-primary">PWM no fija un voltaje intermedio.</strong> Modifica cuánto tiempo permanece en HIGH dentro de cada ciclo.</p>
        </div>
      </div>
    </section>
  );
}

export function PwmParametersExplorer({ state, onUpdate }: PwmExplorerProps) {
  const levels = pwmLevelCount(state.resolutionBits);
  const rawDuty = pwmRawDuty(state.dutyPercent, state.resolutionBits);
  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="flex items-center gap-2 text-lab-pwm"><SlidersHorizontal size={20} aria-hidden="true" /><h3 className="font-semibold text-text-primary">Compara duty, frecuencia y resolución</h3></div>
      <div className="mt-4 grid gap-5 xl:grid-cols-[360px_1fr]">
        <div className="space-y-5 rounded-xl border border-border-soft bg-app-subtle p-4">
          <label htmlFor="pwm-p2-duty" className="block text-sm font-semibold text-text-primary"><span className="flex justify-between"><span>Duty</span><span className="font-mono text-lab-pwm">{state.dutyPercent}%</span></span><input id="pwm-p2-duty" type="range" min="0" max="100" step="1" value={state.dutyPercent} onChange={(event) => onUpdate({ dutyPercent: Number(event.target.value) })} className="mt-3 w-full accent-violet-600" /></label>
          <label htmlFor="pwm-p2-frequency" className="block text-sm font-semibold text-text-primary"><span className="flex justify-between"><span>Frecuencia</span><span className="font-mono text-lab-pwm">{state.frequencyHz} Hz</span></span><input id="pwm-p2-frequency" type="range" min="100" max="20000" step="100" value={state.frequencyHz} onChange={(event) => onUpdate({ frequencyHz: Number(event.target.value) })} className="mt-3 w-full accent-violet-600" /></label>
          <div><p className="text-sm font-semibold text-text-primary">Resolución</p><div className="mt-2 grid grid-cols-3 gap-2">{PWM_RESOLUTIONS.map((bits) => <button key={bits} type="button" onClick={() => onUpdate({ resolutionBits: bits })} aria-pressed={state.resolutionBits === bits} className={`h-10 rounded-lg border text-sm font-semibold ${state.resolutionBits === bits ? "border-lab-pwm bg-lab-pwmSoft text-lab-pwm" : "border-border-soft bg-white text-text-secondary"}`}>{bits} bits</button>)}</div></div>
        </div>
        <div>
          <PwmWaveform dutyPercent={state.dutyPercent} frequencyHz={state.frequencyHz} showFrequency />
          <div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-app-subtle p-4 text-center"><p className="text-xs text-text-muted">Pasos</p><p className="mt-1 text-xl font-semibold text-text-primary">{levels}</p></div><div className="rounded-xl bg-app-subtle p-4 text-center"><p className="text-xs text-text-muted">Rango raw</p><p className="mt-1 text-xl font-semibold text-text-primary">0–{pwmMaximum(state.resolutionBits)}</p></div><div className="rounded-xl bg-lab-pwmSoft p-4 text-center"><p className="text-xs text-text-muted">Raw duty</p><p className="mt-1 text-xl font-semibold text-lab-pwm">{rawDuty}</p></div></div>
        </div>
      </div>
      <div className="mt-5 grid gap-2 md:grid-cols-3 text-sm"><p className="rounded-lg bg-app-subtle p-3"><strong>Duty:</strong> proporción HIGH.</p><p className="rounded-lg bg-app-subtle p-3"><strong>Frecuencia:</strong> ciclos por segundo.</p><p className="rounded-lg bg-app-subtle p-3"><strong>Resolución:</strong> pasos para duty.</p></div>
    </section>
  );
}

export function PwmIntegrationExplorer({ adcState, pwmState, onUpdateAdc, onUpdatePwm }: { adcState: AdcLearningState; pwmState: PwmLearningState; onUpdateAdc: (updates: Partial<AdcLearningState>) => void; onUpdatePwm: (updates: Partial<PwmLearningState>) => void }) {
  const adcRaw = adcRawValue(adcState.normalizedInput, adcState.resolutionBits);
  const duty = adcInputToDuty(adcState.normalizedInput);
  const rawDuty = pwmRawDuty(duty, pwmState.resolutionBits);
  function changeInput(value: number) { onUpdateAdc({ normalizedInput: value }); onUpdatePwm({ dutyPercent: adcInputToDuty(value) }); }
  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="flex items-center gap-2 text-lab-pwm"><Repeat2 size={20} aria-hidden="true" /><h3 className="font-semibold text-text-primary">Cadena ADC → adaptación → PWM</h3></div>
      <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr_auto_1fr] lg:items-center text-center">
        {[["Potenciómetro", `${adcState.normalizedInput}%`], ["ADC", `${adcRaw} / ${adcMaximum(adcState.resolutionBits)}`], ["Adaptación", `≈ ${duty}%`], ["PWM", `duty ${duty}%`], ["LED", "Salida física"]].map(([title, value], index) => <div key={title} className="contents"><div className={`rounded-xl border p-4 ${index === 2 ? "border-lab-infoSoft bg-lab-infoSoft" : index >= 3 ? "border-lab-pwmSoft bg-lab-pwmSoft" : "border-lab-adcSoft bg-lab-adcSoft"}`}><p className="font-semibold text-text-primary">{title}</p><p className="mt-1 text-sm text-text-secondary">{value}</p></div>{index < 4 ? <ArrowRight className="mx-auto hidden text-text-muted lg:block" aria-hidden="true" /> : null}</div>)}
      </div>
      <label htmlFor="pwm-p3-input" className="mt-6 flex items-center justify-between gap-3 text-sm font-semibold text-text-primary"><span>Entrada del potenciómetro</span><span className="font-mono text-lab-adc">{adcState.normalizedInput}%</span></label>
      <input id="pwm-p3-input" type="range" min="0" max="100" step="1" value={adcState.normalizedInput} onChange={(event) => changeInput(Number(event.target.value))} className="mt-3 w-full accent-orange-500" />
      <div className="mt-5 grid gap-4 xl:grid-cols-[1.2fr_0.8fr]"><PwmWaveform dutyPercent={duty} frequencyHz={pwmState.frequencyHz} showFrequency /><div className="rounded-xl border border-border-soft bg-app-subtle p-4"><div className="flex items-center gap-2 text-lab-info"><Lightbulb size={18} aria-hidden="true" /><p className="font-semibold text-text-primary">Rangos adaptados</p></div><dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between"><dt>ADC raw</dt><dd className="font-mono font-semibold">{adcRaw}</dd></div><div className="flex justify-between"><dt>Duty normalizado</dt><dd className="font-mono font-semibold">{duty}%</dd></div><div className="flex justify-between"><dt>PWM raw</dt><dd className="font-mono font-semibold">{rawDuty} / {pwmMaximum(pwmState.resolutionBits)}</dd></div></dl><p className="mt-4 text-xs leading-5 text-text-muted">El programa adapta un rango al otro; no copia necesariamente el entero ADC como duty.</p></div></div>
    </section>
  );
}
