import { Gauge, Pause, Play, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";

const WAVE_PERIOD = 56;

export function AnalogSignal() {
  const [value, setValue] = useState(2048);
  const [amplitude, setAmplitude] = useState(14);
  const [animationSpeed, setAnimationSpeed] = useState(1);
  const [isRunning, setIsRunning] = useState(true);
  const voltage = useMemo(() => ((value / 4095) * 3.3).toFixed(2), [value]);
  const animationDuration = useMemo(() => (1 / animationSpeed).toFixed(2), [animationSpeed]);
  const points = useMemo(() => {
    const center = 82 - (value / 4095) * 50;

    return Array.from({ length: 177 }, (_, index) => {
      const x = -WAVE_PERIOD + index * 2;
      const wave = Math.sin((x / WAVE_PERIOD) * Math.PI * 2) * amplitude;
      return `${x},${Math.max(14, Math.min(92, center + wave))}`;
    }).join(" ");
  }, [amplitude, value]);

  return (
    <div className="rounded-lg border border-border-soft bg-white p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-lab-adc">
          <SlidersHorizontal size={19} aria-hidden="true" />
          <div>
            <h3 className="font-semibold text-text-primary">Señal analógica</h3>
            <p className="mt-1 text-sm font-normal text-text-secondary">Observa cómo cambia nivel, amplitud y desplazamiento.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsRunning((current) => !current)}
          aria-pressed={!isRunning}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-lab-adcSoft bg-lab-adcSoft px-4 text-sm font-semibold text-lab-adc"
        >
          {isRunning ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
          {isRunning ? "Pausar" : "Reanudar"}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_280px]">
        <div className="rounded-xl border border-border-soft bg-app-subtle p-3">
          <svg viewBox="0 0 240 110" className="h-40 w-full" role="img" aria-label={`Señal analógica animada a ${voltage} voltios`}>
            <defs>
              <clipPath id="analog-wave-clip">
                <rect x="12" y="10" width="212" height="86" rx="3" />
              </clipPath>
            </defs>
            <line x1="12" y1="18" x2="224" y2="18" stroke="#CBD5E1" strokeDasharray="4 4" />
            <line x1="12" y1="88" x2="224" y2="88" stroke="#CBD5E1" strokeDasharray="4 4" />
            <text x="14" y="14" className="fill-text-muted text-[10px] font-semibold">3.3 V</text>
            <text x="14" y="104" className="fill-text-muted text-[10px] font-semibold">0 V</text>
            <g clipPath="url(#analog-wave-clip)">
              <polyline points={points} fill="none" stroke="#F97316" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              {isRunning ? (
                <animateTransform
                  key={animationDuration}
                  attributeName="transform"
                  type="translate"
                  from="0 0"
                  to={`${WAVE_PERIOD} 0`}
                  dur={`${animationDuration}s`}
                  repeatCount="indefinite"
                />
              ) : null}
            </g>
          </svg>
        </div>

        <div className="rounded-xl border border-lab-adcSoft bg-lab-adcSoft p-4">
          <div className="mb-3 flex items-center gap-2 text-lab-adc">
            <Gauge size={18} aria-hidden="true" />
            <p className="font-semibold text-text-primary">Lectura estimada</p>
          </div>
          <p className="text-3xl font-semibold text-text-primary" aria-live="polite">{value}</p>
          <p className="mt-1 text-sm text-text-secondary">{voltage} V aproximados</p>

          <label className="mt-4 block text-sm font-medium text-text-secondary" htmlFor="analog-level">Nivel del potenciómetro</label>
          <input id="analog-level" type="range" min="0" max="4095" value={value} onChange={(event) => setValue(Number(event.target.value))} className="mt-2 w-full accent-orange-500" />

          <label className="mt-3 flex justify-between gap-3 text-sm font-medium text-text-secondary" htmlFor="analog-amplitude">
            <span>Amplitud visual</span><span>{amplitude}</span>
          </label>
          <input id="analog-amplitude" type="range" min="4" max="20" value={amplitude} onChange={(event) => setAmplitude(Number(event.target.value))} className="mt-2 w-full accent-orange-500" />

          <label className="mt-3 flex justify-between gap-3 text-sm font-medium text-text-secondary" htmlFor="analog-speed">
            <span>Velocidad</span><span>{animationSpeed.toFixed(1)}×</span>
          </label>
          <input id="analog-speed" type="range" min="0.2" max="2" step="0.1" value={animationSpeed} onChange={(event) => setAnimationSpeed(Number(event.target.value))} className="mt-2 w-full accent-orange-500" />
        </div>
      </div>
    </div>
  );
}
