import { ArrowRight, Binary, Gauge } from "lucide-react";
import { useState } from "react";
import type { AdcLearningState, AdcResolutionBits } from "../../types/session";
import { ADC_RESOLUTIONS, adcLevelCount, adcMaximum, adcRawValue } from "./adcLogic";

type AdcExplorerProps = {
  state: AdcLearningState;
  onUpdate: (updates: Partial<AdcLearningState>) => void;
  onIntroductionComplete?: () => void;
};

export function PotentiometerVisual({ value, compact = false }: { value: number; compact?: boolean }) {
  const angle = -130 + (value / 100) * 260;
  return (
    <div className={`text-center ${compact ? "max-w-[150px]" : "max-w-[190px]"}`} data-potentiometer-value={value}>
      <svg viewBox="0 0 160 132" className="mx-auto w-full" role="img" aria-label={`Potenciómetro virtual en ${value}%`}>
        <path d="M28 108 C42 122 118 122 132 108" fill="#FFEDD5" stroke="#FDBA74" strokeWidth="3" />
        <circle cx="80" cy="63" r="47" fill="#FFF7ED" stroke="#F97316" strokeWidth="4" />
        <circle cx="80" cy="63" r="34" fill="#FED7AA" stroke="#FB923C" strokeWidth="3" />
        <g className="potentiometer-pointer" style={{ transform: `rotate(${angle}deg)`, transformOrigin: "80px 63px" }}>
          <line x1="80" y1="63" x2="80" y2="34" stroke="#9A3412" strokeWidth="6" strokeLinecap="round" />
          <circle cx="80" cy="63" r="6" fill="#9A3412" />
        </g>
        <text x="80" y="128" textAnchor="middle" className="fill-text-secondary text-[12px] font-semibold">posición {value}%</text>
      </svg>
    </div>
  );
}

export function InputMagnitudeBar({ value, label = "Nivel de entrada" }: { value: number; label?: string }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs font-semibold text-text-secondary">
        <span>{label}</span><span className="font-mono text-lab-adc">{value}%</span>
      </div>
      <div className="h-12 overflow-hidden rounded-xl border border-border-soft bg-white" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
        <div className="adc-input-level h-full bg-gradient-to-r from-orange-200 to-orange-500" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function QuantizedScale({ divisions, value, title }: { divisions: number; value: number; title: string }) {
  const selected = Math.min(divisions - 1, Math.floor((value / 100) * divisions));
  return (
    <div className="rounded-xl border border-border-soft bg-white p-4" data-scale-divisions={divisions}>
      <div className="flex items-center justify-between gap-2 text-sm">
        <p className="font-semibold text-text-primary">{title}</p>
        <span className="text-xs text-text-muted">{divisions} divisiones visibles</span>
      </div>
      <div className="mt-4 grid h-24 items-end gap-1" style={{ gridTemplateColumns: `repeat(${divisions}, minmax(0, 1fr))` }} aria-label={`${title}: ${divisions} niveles de representación`}>
        {Array.from({ length: divisions }, (_, index) => (
          <span key={index} className={`adc-level-cell rounded-sm ${index <= selected ? "bg-orange-400" : "bg-orange-100"}`} style={{ height: `${35 + ((index + 1) / divisions) * 65}%` }} />
        ))}
      </div>
      <p className="mt-3 text-xs leading-5 text-text-muted">La marca de entrada está en la misma posición relativa: {value}%.</p>
    </div>
  );
}

export function AdcConversionExplorer({ state, onUpdate, onIntroductionComplete }: AdcExplorerProps) {
  const [hasInteracted, setHasInteracted] = useState(false);
  const rawValue = adcRawValue(state.normalizedInput, 12);

  function changeInput(value: number) {
    setHasInteracted(true);
    onIntroductionComplete?.();
    onUpdate({ normalizedInput: value });
  }

  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft" data-learning-sequence="phenomenon-interaction-term-application">
      <div className="flex items-center gap-2 text-lab-adc">
        <Gauge size={20} aria-hidden="true" />
        <h3 className="font-semibold text-text-primary">Primero observa una situación concreta</h3>
      </div>
      <p className="mt-2 max-w-4xl text-sm leading-6 text-text-secondary">Un potenciómetro es un control físico que puedes girar. Su posición modifica el nivel eléctrico que llega al ESP32.</p>

      <div className="mt-5 grid gap-5 xl:grid-cols-[260px_1fr] xl:items-center">
        <PotentiometerVisual value={state.normalizedInput} />
        <div className="rounded-xl border border-border-soft bg-app-subtle p-5">
          <label htmlFor="adc-a1-input" className="flex items-center justify-between gap-3 text-sm font-semibold text-text-primary">
            <span>Ahora gíralo y observa qué cambia</span>
            <span className="rounded-lg bg-white px-3 py-1 font-mono text-lab-adc">{state.normalizedInput}%</span>
          </label>
          <input id="adc-a1-input" type="range" min="0" max="100" step="1" value={state.normalizedInput} onChange={(event) => changeInput(Number(event.target.value))} className="mt-4 w-full accent-orange-500" />
          <div className="mt-5"><InputMagnitudeBar value={state.normalizedInput} /></div>
          {!hasInteracted ? <p className="mt-4 rounded-lg bg-lab-infoSoft p-3 text-sm leading-6 text-text-secondary">Mueve el control al menos una vez. La explicación técnica aparecerá después de tu observación.</p> : null}
        </div>
      </div>

      {hasInteracted ? (
        <div className="mt-5 rounded-xl border border-lab-adcSoft bg-lab-adcSoft p-5" aria-live="polite" data-adc-raw={rawValue}>
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-lab-adc">Lo que acabas de observar tiene un nombre</p>
          <p className="mt-2 text-sm leading-6 text-text-secondary"><strong className="text-text-primary">ADC</strong> significa convertidor analógico-digital. El ESP32 lo usa para obtener un número que representa el nivel de entrada.</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-center font-semibold text-text-primary">
            <span className="rounded-lg bg-white px-4 py-3">Señal física</span>
            <ArrowRight className="pedagogical-flow-arrow text-lab-adc" aria-hidden="true" />
            <span className="rounded-lg bg-white px-4 py-3">ADC</span>
            <ArrowRight className="pedagogical-flow-arrow text-lab-adc" aria-hidden="true" />
            <span className="rounded-lg bg-white px-4 py-3">Lectura digital {rawValue}</span>
          </div>
          <p className="mt-4 rounded-lg border border-orange-200 bg-white p-3 text-sm leading-6 text-text-secondary"><strong className="text-text-primary">Señal física ≠ número.</strong> La lectura raw representa la entrada, pero no está expresada directamente en voltios.</p>
          <p className="mt-3 text-xs text-text-muted">Representación didáctica simplificada</p>
        </div>
      ) : null}
    </section>
  );
}

export function AdcResolutionExplorer({ state, onUpdate, onIntroductionComplete }: AdcExplorerProps) {
  const [resolutionIntroduced, setResolutionIntroduced] = useState(false);
  const levels = adcLevelCount(state.resolutionBits);
  const maximum = adcMaximum(state.resolutionBits);
  const rawValue = adcRawValue(state.normalizedInput, state.resolutionBits);
  const visualDivisions = 8 + (state.resolutionBits - 9) * 5;

  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft" data-learning-sequence="few-many-resolution-bits-application">
      <div className="flex items-center gap-2 text-lab-adc">
        <Binary size={20} aria-hidden="true" />
        <h3 className="font-semibold text-text-primary">Primero compara pocas y muchas divisiones</h3>
      </div>
      <p className="mt-2 text-sm leading-6 text-text-secondary">Las dos escalas reciben exactamente la misma entrada. Solo cambia cuántas divisiones tienen para representarla.</p>

      <label htmlFor="adc-a2-input" className="mt-5 flex items-center justify-between gap-3 text-sm font-semibold text-text-primary">
        <span>Mueve la misma entrada para ambas escalas</span><span className="font-mono text-lab-adc">{state.normalizedInput}%</span>
      </label>
      <input id="adc-a2-input" type="range" min="0" max="100" step="1" value={state.normalizedInput} onChange={(event) => onUpdate({ normalizedInput: Number(event.target.value) })} className="mt-3 w-full accent-orange-500" />
      <div className="mt-5 grid gap-4 lg:grid-cols-2" data-normalized-input={state.normalizedInput}>
        <QuantizedScale divisions={4} value={state.normalizedInput} title="Pocos niveles" />
        <QuantizedScale divisions={16} value={state.normalizedInput} title="Muchos niveles" />
      </div>

      {!resolutionIntroduced ? (
        <div className="mt-5 rounded-xl bg-lab-infoSoft p-4">
          <p className="text-sm leading-6 text-text-secondary">¿Notaste que la escala con más divisiones ofrece más posiciones posibles para representar la misma entrada?</p>
          <button type="button" onClick={() => { setResolutionIntroduced(true); onIntroductionComplete?.(); }} className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white">Sí, conocer el término técnico <ArrowRight size={16} aria-hidden="true" /></button>
        </div>
      ) : (
        <div className="mt-5" aria-live="polite">
          <div className="rounded-xl border border-lab-adcSoft bg-lab-adcSoft p-4">
            <p className="font-semibold text-text-primary">A la cantidad de niveles disponibles la llamamos resolución.</p>
            <p className="mt-2 text-sm leading-6 text-text-secondary">En el ADC se expresa en bits. Con n bits hay 2ⁿ niveles y el rango numérico va desde 0 hasta 2ⁿ−1.</p>
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-sm font-semibold text-text-primary">Ahora compara 9, 10, 11 y 12 bits</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {ADC_RESOLUTIONS.map((bits) => (
                  <button key={bits} type="button" onClick={() => onUpdate({ resolutionBits: bits })} aria-pressed={state.resolutionBits === bits} className={`h-11 rounded-lg border text-sm font-semibold ${state.resolutionBits === bits ? "border-lab-adc bg-lab-adcSoft text-lab-adc" : "border-border-soft bg-app-subtle text-text-secondary"}`}>
                    {bits} bits
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs leading-5 text-text-muted">La entrada permanece fija en {state.normalizedInput}% mientras cambias únicamente la escala digital.</p>
            </div>

            <div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-app-subtle p-4 text-center"><p className="text-xs text-text-muted">Niveles</p><p className="mt-1 text-xl font-semibold text-text-primary">{levels}</p></div>
                <div className="rounded-xl bg-app-subtle p-4 text-center"><p className="text-xs text-text-muted">Rango</p><p className="mt-1 text-xl font-semibold text-text-primary">0–{maximum}</p></div>
                <div className="rounded-xl bg-lab-adcSoft p-4 text-center"><p className="text-xs text-text-muted">Lectura</p><p className="mt-1 text-xl font-semibold text-lab-adc">≈ {rawValue}</p></div>
              </div>
              <div className="mt-4"><QuantizedScale divisions={visualDivisions} value={state.normalizedInput} title={`${state.resolutionBits} bits (vista simplificada)`} /></div>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto rounded-xl border border-border-soft">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-app-muted text-text-secondary"><tr><th className="px-4 py-3">Resolución</th><th className="px-4 py-3">Niveles</th><th className="px-4 py-3">Rango digital</th></tr></thead>
              <tbody className="divide-y divide-border-soft bg-white">
                {ADC_RESOLUTIONS.map((bits: AdcResolutionBits) => <tr key={bits} className={state.resolutionBits === bits ? "bg-lab-adcSoft" : ""}><td className="px-4 py-3 font-semibold">{bits} bits</td><td className="px-4 py-3">{adcLevelCount(bits)}</td><td className="px-4 py-3">0–{adcMaximum(bits)}</td></tr>)}
              </tbody>
            </table>
          </div>
          <p className="mt-4 rounded-lg border border-lab-infoSoft bg-lab-infoSoft p-3 text-sm leading-6 text-text-secondary"><strong className="text-text-primary">Más resolución no produce más voltaje.</strong> Ofrece más niveles digitales para representar el mismo intervalo de entrada.</p>
        </div>
      )}
    </section>
  );
}
