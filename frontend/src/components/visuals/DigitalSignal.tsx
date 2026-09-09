import { Lightbulb, ToggleLeft, ToggleRight } from "lucide-react";
import { useState } from "react";

type DigitalSignalProps = {
  state?: "LOW" | "HIGH";
  connectionType?: "active_high" | "active_low";
  onStateChange?: (state: "LOW" | "HIGH") => void;
};

export function DigitalSignal({ state, connectionType, onStateChange }: DigitalSignalProps) {
  const [localIsHigh, setLocalIsHigh] = useState(true);
  const isHigh = state === undefined ? localIsHigh : state === "HIGH";
  const ledOn = connectionType === "active_low" ? !isHigh : isHigh;
  const path = isHigh ? "M 16 74 L 54 74 L 54 24 L 140 24 L 140 74 L 224 74" : "M 16 74 L 224 74";

  function toggleState() {
    const nextState = isHigh ? "LOW" : "HIGH";
    if (onStateChange) onStateChange(nextState);
    else setLocalIsHigh(!isHigh);
  }

  return (
    <div className="rounded-lg border border-border-soft bg-white p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-text-primary">Señal digital</h3>
          <p className="mt-1 text-sm text-text-secondary">Alterna entre LOW y HIGH.</p>
        </div>
        <button
          type="button"
          onClick={toggleState}
          className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white ${
            isHigh ? "bg-lab-gpio" : "bg-text-muted"
          }`}
        >
          {isHigh ? <ToggleRight size={18} aria-hidden="true" /> : <ToggleLeft size={18} aria-hidden="true" />}
          {isHigh ? "HIGH" : "LOW"}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_180px]">
        <div className="rounded-xl border border-border-soft bg-app-subtle p-3">
          <svg viewBox="0 0 240 100" className="h-40 w-full" role="img" aria-label="Representación de señal digital">
            <line x1="16" y1="24" x2="224" y2="24" stroke="#CBD5E1" strokeDasharray="4 4" />
            <line x1="16" y1="74" x2="224" y2="74" stroke="#CBD5E1" strokeDasharray="4 4" />
            <text x="18" y="18" className="fill-text-muted text-[10px] font-semibold">
              HIGH
            </text>
            <text x="18" y="92" className="fill-text-muted text-[10px] font-semibold">
              LOW
            </text>
            <path d={path} fill="none" stroke="#16A34A" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <div className={`rounded-xl border p-4 ${ledOn ? "border-lab-gpioSoft bg-lab-gpioSoft" : "border-border-soft bg-app-subtle"}`}>
          <div className={`mb-3 flex h-12 w-12 items-center justify-center rounded-xl ${ledOn ? "bg-white text-lab-gpio" : "bg-white text-text-muted"}`}>
            <Lightbulb size={24} aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-text-primary">LED de ejemplo</p>
          <p className="mt-1 text-sm leading-6 text-text-secondary">
            {connectionType === "active_low"
              ? `${isHigh ? "HIGH" : "LOW"} ${ledOn ? "activa" : "no activa"} esta conexión activa en LOW.`
              : `${isHigh ? "HIGH" : "LOW"} ${ledOn ? "activa" : "no activa"} este ejemplo con LED hacia GND.`}
          </p>
        </div>
      </div>
    </div>
  );
}
