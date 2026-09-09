import { Activity, Lightbulb, Pause, Play } from "lucide-react";
import { useMemo, useState } from "react";

function frequencyVisuals(frequency: number) {
  const ratio = Math.log(frequency / 100) / Math.log(5000 / 100);
  return {
    cycleWidth: Math.round(76 - ratio * 52),
    duration: (1.6 - ratio * 1.3).toFixed(2)
  };
}

function buildPwmPath(duty: number, cycleWidth: number) {
  if (duty === 0) return `M ${-cycleWidth} 82 L 300 82`;
  if (duty === 100) return `M ${-cycleWidth} 26 L 300 26`;

  const highWidth = (cycleWidth * duty) / 100;
  const lowWidth = cycleWidth - highWidth;
  let x = -cycleWidth;
  const parts = [`M ${x} 82`];
  const cycles = Math.ceil(340 / cycleWidth) + 1;

  for (let cycle = 0; cycle < cycles; cycle += 1) {
    parts.push(`L ${x} 26`);
    parts.push(`L ${x + highWidth} 26`);
    x += highWidth;
    parts.push(`L ${x} 82`);
    parts.push(`L ${x + lowWidth} 82`);
    x += lowWidth;
  }

  return parts.join(" ");
}

export function PwmSignal() {
  const [duty, setDuty] = useState(60);
  const [frequency, setFrequency] = useState(1000);
  const [isRunning, setIsRunning] = useState(true);
  const { cycleWidth, duration } = useMemo(() => frequencyVisuals(frequency), [frequency]);
  const path = useMemo(() => buildPwmPath(duty, cycleWidth), [cycleWidth, duty]);
  const visibleCycles = Math.max(1, Math.round(210 / cycleWidth));

  return (
    <div className="rounded-lg border border-border-soft bg-white p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-lab-pwm">
          <Activity size={19} aria-hidden="true" />
          <div>
            <h3 className="font-semibold text-text-primary">Señal PWM</h3>
            <p className="mt-1 text-sm font-normal text-text-secondary">Duty cambia el ancho del pulso; frecuencia cambia densidad y velocidad.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsRunning((current) => !current)}
          aria-pressed={!isRunning}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-lab-pwmSoft bg-lab-pwmSoft px-4 text-sm font-semibold text-lab-pwm"
        >
          {isRunning ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
          {isRunning ? "Pausar" : "Reanudar"}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_280px]">
        <div className="rounded-xl border border-border-soft bg-app-subtle p-3">
          <svg viewBox="0 0 240 110" className="h-40 w-full" role="img" aria-label={`Señal PWM animada con duty de ${duty} por ciento y frecuencia de ${frequency} hercios`}>
            <defs>
              <clipPath id="pwm-wave-clip">
                <rect x="14" y="20" width="210" height="68" rx="3" />
              </clipPath>
            </defs>
            <line x1="14" y1="26" x2="224" y2="26" stroke="#CBD5E1" strokeDasharray="4 4" />
            <line x1="14" y1="82" x2="224" y2="82" stroke="#CBD5E1" strokeDasharray="4 4" />
            <text x="16" y="20" className="fill-text-muted text-[10px] font-semibold">HIGH</text>
            <text x="16" y="101" className="fill-text-muted text-[10px] font-semibold">LOW</text>
            <g clipPath="url(#pwm-wave-clip)">
              <path d={path} fill="none" stroke="#7C3AED" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              {isRunning ? (
                <animateTransform
                  key={`${cycleWidth}-${duration}`}
                  attributeName="transform"
                  type="translate"
                  from="0 0"
                  to={`${cycleWidth} 0`}
                  dur={`${duration}s`}
                  repeatCount="indefinite"
                />
              ) : null}
            </g>
          </svg>
          <p className="mt-2 text-center text-xs text-text-muted">Escala visual adaptada: ≈ {visibleCycles} ciclos visibles</p>
        </div>

        <div className="rounded-xl border border-lab-pwmSoft bg-lab-pwmSoft p-4">
          <div className="mb-3 flex items-center gap-2 text-lab-pwm">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white transition-opacity" style={{ opacity: 0.25 + duty * 0.0075 }}>
              <Lightbulb size={19} aria-hidden="true" />
            </span>
            <p className="font-semibold text-text-primary">Brillo percibido</p>
          </div>
          <div className="h-4 rounded-full bg-white">
            <div className="h-4 rounded-full bg-lab-pwm transition-all" style={{ width: `${duty}%` }} />
          </div>
          <p className="mt-3 text-sm text-text-secondary" aria-live="polite">Duty: {duty}% · Frecuencia: {frequency} Hz</p>

          <label className="mt-4 block text-sm font-medium text-text-secondary" htmlFor="pwm-duty">Ciclo de trabajo</label>
          <input id="pwm-duty" type="range" min="0" max="100" value={duty} onChange={(event) => setDuty(Number(event.target.value))} className="mt-2 w-full accent-violet-600" />

          <label className="mt-4 block text-sm font-medium text-text-secondary" htmlFor="pwm-frequency">Frecuencia</label>
          <input id="pwm-frequency" type="range" min="100" max="5000" step="100" value={frequency} onChange={(event) => setFrequency(Number(event.target.value))} className="mt-2 w-full accent-violet-600" />
        </div>
      </div>
    </div>
  );
}
