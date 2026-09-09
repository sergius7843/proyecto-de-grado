import { AlertTriangle, CheckCircle2, Cpu, Info, XCircle } from "lucide-react";
import { useState } from "react";
import type { Esp32Pin } from "../../types/session";

const esp32SvgUrl = new URL("../../../../ESP32_svg/gemini-svg.svg", import.meta.url).href;

type PwmPinSelectorProps = {
  pins: Esp32Pin[];
  selectedPinId?: string | null;
  onSelectPin: (pin: Esp32Pin) => void;
  compact?: boolean;
};

export function isPwmPracticePin(pin: Esp32Pin | undefined) {
  return Boolean(pin?.gpio !== undefined && pin.type === "gpio" && pin.capabilities.includes("pwm") && pin.capabilities.includes("digitalOutput") && !pin.inputOnly);
}

export function PwmPinSelector({ pins, selectedPinId, onSelectPin, compact = false }: PwmPinSelectorProps) {
  const [inspected, setInspected] = useState<Esp32Pin>();
  const selected = pins.find((pin) => pin.id === selectedPinId);
  const displayPin = inspected ?? selected;
  const compatible = isPwmPracticePin(displayPin);
  const warning = compatible && Boolean(displayPin?.bootSensitive || displayPin?.warning);

  return (
    <section className="rounded-xl border border-border-soft bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-lab-pwm"><Cpu size={18} aria-hidden="true" /><h4 className="font-semibold text-text-primary">Selecciona una salida PWM</h4></div>
          <p className="mt-1 text-sm leading-6 text-text-secondary">El pin debe admitir salida digital y PWM. Los pines de solo entrada quedan deshabilitados.</p>
        </div>
        <span className="rounded-full bg-lab-pwmSoft px-3 py-1 text-xs font-semibold text-lab-pwm">PWM de salida</span>
      </div>

      {!pins.length ? <p className="mt-4 rounded-lg bg-app-subtle p-4 text-sm text-text-secondary">Cargando el catálogo técnico…</p> : (
        <div className={`mt-4 grid items-center gap-4 ${compact ? "" : "2xl:grid-cols-[300px_1fr]"}`}>
          <div className={`relative mx-auto aspect-[4/7] w-full ${compact ? "max-w-[220px]" : "max-w-[300px]"}`}>
            <img src={esp32SvgUrl} alt="Placa ESP32 de 30 pines" className="h-full w-full object-contain" />
            <svg viewBox="0 0 400 700" className="absolute inset-0 h-full w-full" aria-label="Selector de pines para salida PWM">
              {pins.map((pin) => {
                const isCompatible = isPwmPracticePin(pin);
                const hasWarning = isCompatible && Boolean(pin.bootSensitive || pin.warning);
                const isSelected = isCompatible && pin.id === selectedPinId;
                const statusClass = isSelected ? "pin-node-selected" : hasWarning ? "pin-node-warning" : isCompatible ? "pin-node-compatible" : "pin-node-incompatible";
                const reason = isCompatible ? hasWarning ? "compatible con PWM, con precaución" : "compatible con PWM" : "no compatible como salida PWM";
                return (
                  <g key={pin.id} role="button" tabIndex={0} aria-label={`${pin.label}, ${reason}`} className={`pin-node ${statusClass}`} onMouseEnter={() => setInspected(pin)} onFocus={() => setInspected(pin)} onClick={() => { setInspected(pin); if (isCompatible) onSelectPin(pin); }} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setInspected(pin); if (isCompatible) onSelectPin(pin); } }}>
                    <ellipse cx={pin.x} cy={pin.y} rx="24" ry="18" className="pin-node-hitarea" /><circle cx={pin.x} cy={pin.y} r="16" className="pin-node-ring" /><circle cx={pin.x} cy={pin.y} r="6" className="pin-node-core" />
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="rounded-xl border border-border-soft bg-app-subtle p-4" aria-live="polite">
            {displayPin ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-text-muted">Pin consultado</p>
                <p className="mt-1 text-2xl font-semibold text-text-primary">{displayPin.label}</p>
                <div className="mt-3 flex items-start gap-2 text-sm leading-6">
                  {!compatible ? <XCircle size={18} className="mt-1 shrink-0 text-lab-danger" aria-hidden="true" /> : warning ? <AlertTriangle size={18} className="mt-1 shrink-0 text-lab-warning" aria-hidden="true" /> : <CheckCircle2 size={18} className="mt-1 shrink-0 text-lab-success" aria-hidden="true" />}
                  <p className="text-text-secondary">{!compatible ? "No puede utilizarse como salida PWM en esta práctica." : warning ? "Puede generar PWM, pero el catálogo indica una precaución técnica que debes revisar." : "Admite salida PWM y es compatible con esta práctica."}</p>
                </div>
                {displayPin.warning ? <p className="mt-3 text-xs leading-5 text-lab-warning">{displayPin.warning}</p> : null}
              </>
            ) : <div className="flex items-start gap-2 text-sm leading-6 text-text-secondary"><Info size={18} className="mt-1 shrink-0 text-lab-info" aria-hidden="true" /><p>Consulta un punto para comprobar su capacidad de salida PWM.</p></div>}
          </div>
        </div>
      )}
    </section>
  );
}
