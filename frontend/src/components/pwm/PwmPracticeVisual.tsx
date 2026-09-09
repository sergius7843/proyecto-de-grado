import { ArrowRight, Lightbulb } from "lucide-react";
import type { AdcResolutionBits, PwmResolutionBits } from "../../types/session";
import { adcMaximum, adcRawValue } from "../adc/adcLogic";
import { PwmWaveform } from "./PwmExplorers";
import { adcInputToDuty, pwmMaximum, pwmRawDuty } from "./pwmLogic";

export function PwmPracticeVisual({
  dutyPercent,
  frequencyHz,
  resolutionBits,
  onDutyChange,
  showAdvanced
}: {
  dutyPercent: number;
  frequencyHz: number;
  resolutionBits: PwmResolutionBits;
  onDutyChange: (value: number) => void;
  showAdvanced: boolean;
}) {
  const rawDuty = pwmRawDuty(dutyPercent, resolutionBits);
  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <h3 className="font-semibold text-text-primary">Respuesta PWM de la práctica</h3>
      <label htmlFor="practice-pwm-duty" className="mt-4 flex items-center justify-between gap-3 text-sm font-semibold text-text-primary">
        <span>Duty cycle</span><span className="font-mono text-lab-pwm">{dutyPercent}%</span>
      </label>
      <input id="practice-pwm-duty" type="range" min="0" max="100" step="1" value={dutyPercent} onChange={(event) => onDutyChange(Number(event.target.value))} className="mt-3 w-full accent-violet-600" />
      <div className="mt-4"><PwmWaveform dutyPercent={dutyPercent} frequencyHz={frequencyHz} showFrequency={showAdvanced} /></div>
      {showAdvanced ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-3 text-center">
          <div className="rounded-lg bg-app-subtle p-3"><p className="text-xs text-text-muted">Frecuencia</p><p className="font-semibold">{frequencyHz} Hz</p></div>
          <div className="rounded-lg bg-app-subtle p-3"><p className="text-xs text-text-muted">Resolución</p><p className="font-semibold">{resolutionBits} bits</p></div>
          <div className="rounded-lg bg-lab-pwmSoft p-3"><p className="text-xs text-text-muted">Duty raw</p><p className="font-semibold text-lab-pwm">{rawDuty} / {pwmMaximum(resolutionBits)}</p></div>
        </div>
      ) : (
        <p className="mt-4 rounded-lg bg-lab-infoSoft p-3 text-sm leading-6 text-text-secondary">En P1 la práctica mantiene pin, frecuencia y resolución preestablecidos. Solo se modifica la proporción de tiempo en HIGH.</p>
      )}
    </section>
  );
}

export function PwmIntegratedPracticeVisual({
  normalizedInput,
  adcResolutionBits,
  pwmResolutionBits,
  frequencyHz,
  onInputChange
}: {
  normalizedInput: number;
  adcResolutionBits: AdcResolutionBits;
  pwmResolutionBits: PwmResolutionBits;
  frequencyHz: number;
  onInputChange: (value: number) => void;
}) {
  const adcRaw = adcRawValue(normalizedInput, adcResolutionBits);
  const duty = adcInputToDuty(normalizedInput);
  const pwmRaw = pwmRawDuty(duty, pwmResolutionBits);
  const stages = [
    ["Potenciómetro", `${normalizedInput}%`],
    ["ADC1", `${adcRaw} / ${adcMaximum(adcResolutionBits)}`],
    ["Adaptación", `${duty}%`],
    ["PWM", `${pwmRaw} / ${pwmMaximum(pwmResolutionBits)}`],
    ["LED", "salida"]
  ];
  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <h3 className="font-semibold text-text-primary">Cadena activa de la práctica</h3>
      <div className="mt-4 grid gap-2 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr_auto_1fr] lg:items-center">
        {stages.map(([title, value], index) => (
          <div className="contents" key={title}>
            <div className={`rounded-lg border p-3 text-center ${index < 2 ? "border-lab-adcSoft bg-lab-adcSoft" : index === 2 ? "border-lab-infoSoft bg-lab-infoSoft" : "border-lab-pwmSoft bg-lab-pwmSoft"}`}><p className="font-semibold text-text-primary">{title}</p><p className="mt-1 text-xs text-text-secondary">{value}</p></div>
            {index < stages.length - 1 ? <ArrowRight size={18} className="mx-auto hidden text-text-muted lg:block" aria-hidden="true" /> : null}
          </div>
        ))}
      </div>
      <label htmlFor="practice-pwm-adc-input" className="mt-5 flex justify-between text-sm font-semibold text-text-primary"><span>Entrada simulada</span><span className="font-mono text-lab-adc">{normalizedInput}%</span></label>
      <input id="practice-pwm-adc-input" type="range" min="0" max="100" step="1" value={normalizedInput} onChange={(event) => onInputChange(Number(event.target.value))} className="mt-3 w-full accent-orange-500" />
      <div className="mt-4"><PwmWaveform dutyPercent={duty} frequencyHz={frequencyHz} showFrequency /></div>
      <p className="mt-4 flex items-start gap-2 rounded-lg bg-lab-infoSoft p-3 text-sm leading-6 text-text-secondary"><Lightbulb size={17} className="mt-1 shrink-0 text-lab-info" aria-hidden="true" />El programa conserva la posición relativa al adaptar el rango ADC al rango PWM; no copia sin más un entero en otro.</p>
    </section>
  );
}
