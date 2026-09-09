import { Activity, Gauge, ToggleLeft, ToggleRight } from "lucide-react";

type DigitalAnalogExplorerProps = {
  digitalState: "LOW" | "HIGH";
  analogVoltage: number;
  onDigitalStateChange: (value: "LOW" | "HIGH") => void;
  onAnalogVoltageChange: (value: number) => void;
};

export function DigitalAnalogExplorer({
  digitalState,
  analogVoltage,
  onDigitalStateChange,
  onAnalogVoltageChange
}: DigitalAnalogExplorerProps) {
  const analogY = 72 - (analogVoltage / 3.3) * 46;
  return (
    <section className="grid gap-4 xl:grid-cols-2">
      <article className="rounded-lg border border-lab-primarySoft bg-white p-5 shadow-soft">
        <div className="flex items-center gap-2 text-lab-primary">
          {digitalState === "HIGH" ? <ToggleRight size={20} aria-hidden="true" /> : <ToggleLeft size={20} aria-hidden="true" />}
          <h3 className="font-semibold text-text-primary">Señal A — digital</h3>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2" role="group" aria-label="Estado de la señal digital">
          {(["LOW", "HIGH"] as const).map((state) => (
            <button
              key={state}
              type="button"
              onClick={() => onDigitalStateChange(state)}
              aria-pressed={digitalState === state}
              className={`h-11 rounded-lg border text-sm font-semibold transition ${
                digitalState === state ? "border-lab-primary bg-lab-primary text-white" : "border-border-soft bg-app-subtle text-text-secondary"
              }`}
            >
              {state}
            </button>
          ))}
        </div>
        <svg viewBox="0 0 260 100" className="mt-4 h-40 w-full rounded-xl bg-app-subtle p-3" role="img" aria-label={`Señal digital en ${digitalState}`}>
          <line x1="14" y1="25" x2="246" y2="25" stroke="#cbd5e1" strokeDasharray="4 4" />
          <line x1="14" y1="76" x2="246" y2="76" stroke="#cbd5e1" strokeDasharray="4 4" />
          <path d={digitalState === "HIGH" ? "M 14 76 L 54 76 L 54 25 L 246 25" : "M 14 76 L 246 76"} fill="none" stroke="#2563eb" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <text x="16" y="19" className="fill-text-muted text-[10px] font-semibold">HIGH</text>
          <text x="16" y="93" className="fill-text-muted text-[10px] font-semibold">LOW</text>
        </svg>
        <p className="mt-4 text-sm leading-6 text-text-secondary">
          Una señal digital utiliza estados discretos. Puede permanecer en HIGH o LOW durante un intervalo y seguir siendo digital.
        </p>
      </article>

      <article className="rounded-lg border border-lab-adcSoft bg-white p-5 shadow-soft">
        <div className="flex items-center gap-2 text-lab-adc">
          <Activity size={20} aria-hidden="true" />
          <h3 className="font-semibold text-text-primary">Señal B — analógica</h3>
        </div>
        <label className="mt-4 block text-sm font-semibold text-text-primary" htmlFor="s1-analog-voltage">
          Voltaje simulado: <span className="font-mono text-lab-adc">{analogVoltage.toFixed(1)} V</span>
        </label>
        <input
          id="s1-analog-voltage"
          type="range"
          min="0"
          max="3.3"
          step="0.1"
          value={analogVoltage}
          onChange={(event) => onAnalogVoltageChange(Number(event.target.value))}
          className="mt-4 w-full accent-orange-500"
        />
        <div className="mt-1 flex justify-between text-xs text-text-muted"><span>0.0 V</span><span>3.3 V</span></div>
        <svg viewBox="0 0 260 100" className="mt-4 h-40 w-full rounded-xl bg-app-subtle p-3" role="img" aria-label={`Señal analógica en ${analogVoltage.toFixed(1)} voltios`}>
          <line x1="14" y1="20" x2="246" y2="20" stroke="#cbd5e1" strokeDasharray="4 4" />
          <line x1="14" y1="76" x2="246" y2="76" stroke="#cbd5e1" strokeDasharray="4 4" />
          <path d={`M 14 76 C 52 72, 76 ${analogY + 9}, 112 ${analogY} S 184 ${analogY - 8}, 246 ${analogY}`} fill="none" stroke="#f97316" strokeWidth="6" strokeLinecap="round" />
        </svg>
        <p className="mt-4 text-sm leading-6 text-text-secondary">
          Una señal analógica puede variar progresivamente y tomar valores intermedios dentro de un rango.
        </p>
      </article>
    </section>
  );
}

type PhysicalToDigitalDemoProps = {
  voltage: number;
  onVoltageChange: (value: number) => void;
};

export function PhysicalToDigitalDemo({ voltage, onVoltageChange }: PhysicalToDigitalDemoProps) {
  const digitalValue = Math.round((voltage / 3.3) * 4095);
  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="flex items-center gap-2 text-lab-adc">
        <Gauge size={20} aria-hidden="true" />
        <h3 className="font-semibold text-text-primary">Potenciómetro virtual</h3>
      </div>
      <label htmlFor="s2-potentiometer" className="mt-4 block text-sm font-semibold text-text-primary">
        Modifica la magnitud física simulada
      </label>
      <input
        id="s2-potentiometer"
        type="range"
        min="0"
        max="3.3"
        step="0.1"
        value={voltage}
        onChange={(event) => onVoltageChange(Number(event.target.value))}
        className="mt-4 w-full accent-orange-500"
      />
      <div className="mt-5 grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <div className="rounded-xl border border-lab-adcSoft bg-lab-adcSoft p-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-text-muted">Magnitud física</p>
          <p className="mt-2 text-3xl font-semibold text-lab-adc">{voltage.toFixed(1)} V</p>
          <p className="mt-1 text-sm text-text-secondary">Voltaje simulado</p>
        </div>
        <div className="flex items-center justify-center text-2xl text-text-muted" aria-hidden="true">→</div>
        <div className="flex flex-col items-center justify-center rounded-xl border border-lab-primarySoft bg-lab-primarySoft p-4 text-center">
          <span className="rounded-lg bg-white px-4 py-2 text-lg font-semibold text-lab-primary">ADC</span>
          <p className="mt-2 text-sm text-text-secondary">medición y conversión</p>
        </div>
        <div className="flex items-center justify-center text-2xl text-text-muted" aria-hidden="true">→</div>
        <div className="rounded-xl border border-lab-infoSoft bg-lab-infoSoft p-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-text-muted">Representación digital</p>
          <p className="mt-2 text-3xl font-semibold text-lab-info">{digitalValue}</p>
          <p className="mt-1 text-sm text-text-secondary">Número asociado</p>
        </div>
      </div>
      <p className="mt-4 rounded-xl border border-border-soft bg-app-subtle p-4 text-sm leading-6 text-text-secondary">
        En este ejemplo se usa una resolución fija de 12 bits (0–4095). Más adelante verás cómo la resolución cambia el rango de valores digitales.
      </p>
    </section>
  );
}
