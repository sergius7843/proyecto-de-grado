import { ArrowRight, Binary, Gauge, SlidersHorizontal } from "lucide-react";
import type { AdcLearningState, AdcResolutionBits } from "../../types/session";
import { ADC_RESOLUTIONS, adcLevelCount, adcMaximum, adcRawValue } from "./adcLogic";

type AdcExplorerProps = {
  state: AdcLearningState;
  onUpdate: (updates: Partial<AdcLearningState>) => void;
};

export function AdcConversionExplorer({ state, onUpdate }: AdcExplorerProps) {
  const rawValue = adcRawValue(state.normalizedInput, 12);
  const predictionCorrect = state.prediction === "increase";

  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="flex items-center gap-2 text-lab-adc">
        <Gauge size={20} aria-hidden="true" />
        <h3 className="font-semibold text-text-primary">Predice y explora la conversión</h3>
      </div>
      <div className="mt-4 grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
        <div>
          <p className="text-sm font-semibold text-text-primary">1. Predice antes de manipular</p>
          <p className="mt-1 text-sm leading-6 text-text-secondary">Si aumentamos la entrada, ¿qué esperas que ocurra con la lectura ADC?</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
            {(["increase", "decrease", "same"] as const).map((prediction) => (
              <button key={prediction} type="button" onClick={() => onUpdate({ prediction, predictionRevealed: false })} aria-pressed={state.prediction === prediction} className={`rounded-lg border p-3 text-sm font-semibold ${state.prediction === prediction ? "border-lab-adc bg-lab-adcSoft text-lab-adc" : "border-border-soft bg-app-subtle text-text-secondary"}`}>
                {prediction === "increase" ? "Aumentará" : prediction === "decrease" ? "Disminuirá" : "Seguirá igual"}
              </button>
            ))}
          </div>
          <button type="button" disabled={!state.prediction} onClick={() => onUpdate({ predictionRevealed: true })} className="mt-3 h-10 w-full rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">
            Comprobar y habilitar exploración
          </button>
          {state.predictionRevealed ? (
            <p className={`mt-3 rounded-lg p-3 text-sm font-semibold ${predictionCorrect ? "bg-lab-successSoft text-lab-success" : "bg-lab-warningSoft text-text-primary"}`}>
              {predictionCorrect ? "La predicción es coherente: compruébala moviendo el potenciómetro." : "Manipula el control y compara la dirección del cambio en entrada y lectura."}
            </p>
          ) : null}
        </div>

        <div className="rounded-xl border border-border-soft bg-app-subtle p-5">
          <label htmlFor="adc-a1-input" className="flex items-center justify-between gap-3 text-sm font-semibold text-text-primary">
            <span>2. Potenciómetro virtual</span>
            <span className="rounded-lg bg-white px-3 py-1 font-mono text-lab-adc">{state.normalizedInput}%</span>
          </label>
          <input id="adc-a1-input" type="range" min="0" max="100" step="1" value={state.normalizedInput} disabled={!state.predictionRevealed} onChange={(event) => onUpdate({ normalizedInput: Number(event.target.value) })} className="mt-4 w-full accent-orange-500 disabled:cursor-not-allowed disabled:opacity-50" />
          <div className="mt-5 h-12 overflow-hidden rounded-xl border border-border-soft bg-white">
            <div className="h-full bg-gradient-to-r from-orange-200 to-orange-500 transition-[width]" style={{ width: `${state.normalizedInput}%` }} />
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-center font-semibold text-text-primary">
            <span className="rounded-lg bg-white px-4 py-3">Entrada {state.normalizedInput}%</span>
            <ArrowRight className="text-lab-adc" aria-hidden="true" />
            <span className="rounded-lg bg-white px-4 py-3">ADC</span>
            <ArrowRight className="text-lab-adc" aria-hidden="true" />
            <span className="rounded-lg bg-lab-adcSoft px-4 py-3 text-lab-adc">Lectura raw {rawValue}</span>
          </div>
          <p className="mt-4 text-sm leading-6 text-text-secondary">La barra representa una magnitud, no una onda temporal. La lectura raw es su representación digital didáctica.</p>
        </div>
      </div>
    </section>
  );
}

export function AdcResolutionExplorer({ state, onUpdate }: AdcExplorerProps) {
  const levels = adcLevelCount(state.resolutionBits);
  const maximum = adcMaximum(state.resolutionBits);
  const rawValue = adcRawValue(state.normalizedInput, state.resolutionBits);
  const visualDivisions = 8 + (state.resolutionBits - 9) * 5;

  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="flex items-center gap-2 text-lab-adc">
        <Binary size={20} aria-hidden="true" />
        <h3 className="font-semibold text-text-primary">Compara la misma entrada con distintas resoluciones</h3>
      </div>
      <div className="mt-4 grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
        <div>
          <p className="text-sm font-semibold text-text-primary">Resolución didáctica</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {ADC_RESOLUTIONS.map((bits) => (
              <button key={bits} type="button" onClick={() => onUpdate({ resolutionBits: bits })} aria-pressed={state.resolutionBits === bits} className={`h-11 rounded-lg border text-sm font-semibold ${state.resolutionBits === bits ? "border-lab-adc bg-lab-adcSoft text-lab-adc" : "border-border-soft bg-app-subtle text-text-secondary"}`}>
                {bits} bits
              </button>
            ))}
          </div>
          <label htmlFor="adc-a2-input" className="mt-5 flex items-center justify-between gap-3 text-sm font-semibold text-text-primary">
            <span>Misma entrada relativa</span><span className="font-mono text-lab-adc">{state.normalizedInput}%</span>
          </label>
          <input id="adc-a2-input" type="range" min="0" max="100" step="1" value={state.normalizedInput} onChange={(event) => onUpdate({ normalizedInput: Number(event.target.value) })} className="mt-3 w-full accent-orange-500" />
        </div>

        <div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-app-subtle p-4 text-center"><p className="text-xs text-text-muted">Niveles</p><p className="mt-1 text-xl font-semibold text-text-primary">{levels}</p></div>
            <div className="rounded-xl bg-app-subtle p-4 text-center"><p className="text-xs text-text-muted">Rango</p><p className="mt-1 text-xl font-semibold text-text-primary">0–{maximum}</p></div>
            <div className="rounded-xl bg-lab-adcSoft p-4 text-center"><p className="text-xs text-text-muted">Lectura</p><p className="mt-1 text-xl font-semibold text-lab-adc">≈ {rawValue}</p></div>
          </div>
          <div className="mt-4 rounded-xl border border-border-soft bg-app-subtle p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-text-muted">Discretización visual simplificada</p>
            <div className="relative mt-5 h-20 overflow-hidden rounded-lg border border-border-soft bg-white">
              <div className="grid h-full" style={{ gridTemplateColumns: `repeat(${visualDivisions}, minmax(0, 1fr))` }}>
                {Array.from({ length: visualDivisions }, (_, index) => <span key={index} className="border-r border-orange-100 last:border-r-0" />)}
              </div>
              <div className="absolute inset-y-0 w-1 bg-lab-adc transition-[left]" style={{ left: `calc(${state.normalizedInput}% - 2px)` }} />
            </div>
            <p className="mt-3 text-sm leading-6 text-text-secondary">Más bits muestran más divisiones disponibles. La posición de entrada permanece en {state.normalizedInput}%.</p>
          </div>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto rounded-xl border border-border-soft">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="bg-app-muted text-text-secondary"><tr><th className="px-4 py-3">Resolución</th><th className="px-4 py-3">Niveles</th><th className="px-4 py-3">Rango digital</th></tr></thead>
          <tbody className="divide-y divide-border-soft bg-white">
            {ADC_RESOLUTIONS.map((bits) => <tr key={bits} className={state.resolutionBits === bits ? "bg-lab-adcSoft" : ""}><td className="px-4 py-3 font-semibold">{bits} bits</td><td className="px-4 py-3">{adcLevelCount(bits)}</td><td className="px-4 py-3">0–{adcMaximum(bits)}</td></tr>)}
          </tbody>
        </table>
      </div>
      <p className="mt-4 rounded-lg border border-lab-infoSoft bg-lab-infoSoft p-3 text-sm leading-6 text-text-secondary"><strong className="text-text-primary">La resolución cambia la representación.</strong> No hace que el potenciómetro entregue más voltaje.</p>
    </section>
  );
}
