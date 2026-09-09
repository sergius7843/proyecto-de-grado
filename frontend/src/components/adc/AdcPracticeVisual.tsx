import { ArrowRight, Gauge } from "lucide-react";
import type { AdcResolutionBits } from "../../types/session";
import { adcLevelCount, adcMaximum, adcRawValue } from "./adcLogic";

type AdcPracticeVisualProps = {
  normalizedInput: number;
  resolutionBits: AdcResolutionBits;
  onNormalizedInputChange: (value: number) => void;
  showScale?: boolean;
};

export function AdcPracticeVisual({ normalizedInput, resolutionBits, onNormalizedInputChange, showScale = true }: AdcPracticeVisualProps) {
  const raw = adcRawValue(normalizedInput, resolutionBits);
  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="flex items-center gap-2 text-lab-adc"><Gauge size={20} aria-hidden="true" /><h3 className="font-semibold text-text-primary">Entrada y lectura sincronizadas</h3></div>
      <p className="mt-2 text-sm leading-6 text-text-secondary">La posición relativa gobierna la magnitud visual y la lectura representativa con la resolución configurada.</p>
      <label htmlFor="practice-adc-input" className="mt-5 flex items-center justify-between gap-3 text-sm font-semibold text-text-primary"><span>Potenciómetro virtual</span><span className="font-mono text-lab-adc">{normalizedInput}%</span></label>
      <input id="practice-adc-input" type="range" min="0" max="100" step="1" value={normalizedInput} onChange={(event) => onNormalizedInputChange(Number(event.target.value))} className="mt-3 w-full accent-orange-500" />
      <div className="mt-4 h-14 overflow-hidden rounded-xl border border-border-soft bg-app-subtle"><div className="h-full bg-gradient-to-r from-orange-200 to-orange-500 transition-[width]" style={{ width: `${normalizedInput}%` }} /></div>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-center font-semibold text-text-primary"><span className="rounded-lg bg-app-subtle px-4 py-3">Entrada {normalizedInput}%</span><ArrowRight className="text-lab-adc" aria-hidden="true" /><span className="rounded-lg bg-app-subtle px-4 py-3">ADC{showScale ? ` · ${resolutionBits} bits` : ""}</span><ArrowRight className="text-lab-adc" aria-hidden="true" /><span className="rounded-lg bg-lab-adcSoft px-4 py-3 text-lab-adc">raw ≈ {raw}</span></div>
      {showScale ? <div className="mt-5 grid grid-cols-2 gap-3 text-center text-sm"><div className="rounded-lg bg-app-subtle p-3"><p className="text-xs text-text-muted">Niveles</p><p className="mt-1 font-semibold text-text-primary">{adcLevelCount(resolutionBits)}</p></div><div className="rounded-lg bg-app-subtle p-3"><p className="text-xs text-text-muted">Rango</p><p className="mt-1 font-semibold text-text-primary">0–{adcMaximum(resolutionBits)}</p></div></div> : null}
      <p className="mt-4 text-sm leading-6 text-text-secondary">La lectura es una representación digital; no es una conversión calibrada a voltios.</p>
    </section>
  );
}
