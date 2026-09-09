import { AlertTriangle, CheckCircle2, Cpu, Info, XCircle } from "lucide-react";
import { useState } from "react";
import type { Esp32Pin } from "../../types/session";

const esp32SvgUrl = new URL("../../../../ESP32_svg/gemini-svg.svg", import.meta.url).href;

type GpioPinSelectorProps = {
  pins: Esp32Pin[];
  requiredCapability: "digitalInput" | "digitalOutput";
  requireInternalPullup?: boolean;
  selectedPinId?: string | null;
  onSelectPin: (pin: Esp32Pin) => void;
  compact?: boolean;
};

function pinStatus(pin: Esp32Pin, requiredCapability: "digitalInput" | "digitalOutput", requireInternalPullup = false) {
  const compatible = pin.type === "gpio"
    && pin.gpio !== undefined
    && pin.capabilities.includes(requiredCapability)
    && !(requiredCapability === "digitalOutput" && pin.inputOnly)
    && !(requireInternalPullup && pin.inputOnly);
  const restricted = compatible && Boolean(pin.bootSensitive || pin.warning);
  return { compatible, restricted };
}

export function GpioPinSelector({ pins, requiredCapability, requireInternalPullup = false, selectedPinId, onSelectPin, compact = false }: GpioPinSelectorProps) {
  const [inspected, setInspected] = useState<Esp32Pin | undefined>();
  const selected = pins.find((pin) => pin.id === selectedPinId);
  const displayPin = inspected ?? selected;
  const displayStatus = displayPin ? pinStatus(displayPin, requiredCapability, requireInternalPullup) : undefined;
  const requiredLabel = requiredCapability === "digitalOutput" ? "salida digital" : requireInternalPullup ? "entrada con pull-up interna" : "entrada digital";

  return (
    <section className="rounded-xl border border-border-soft bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-lab-gpio">
            <Cpu size={18} aria-hidden="true" />
            <h4 className="font-semibold text-text-primary">Selecciona el pin en la placa</h4>
          </div>
          <p className="mt-1 text-sm text-text-secondary">Se resaltan únicamente pines útiles como {requiredLabel}.</p>
        </div>
        <span className="rounded-full bg-lab-gpioSoft px-3 py-1 text-xs font-semibold text-lab-gpio">{requiredLabel}</span>
      </div>

      {!pins.length ? (
        <p className="mt-4 rounded-lg bg-app-subtle p-4 text-sm text-text-secondary">Cargando el pinout técnico…</p>
      ) : (
        <div className={`mt-4 grid items-center gap-4 ${compact ? "" : "2xl:grid-cols-[300px_1fr]"}`}>
          <div className={`relative mx-auto aspect-[4/7] w-full ${compact ? "max-w-[230px]" : "max-w-[300px]"}`}>
            <img src={esp32SvgUrl} alt="Placa ESP32 de 30 pines" className="h-full w-full object-contain" />
            <svg viewBox="0 0 400 700" className="absolute inset-0 h-full w-full" aria-label={`Selector de pines para ${requiredLabel}`}>
              {pins.map((pin) => {
                const status = pinStatus(pin, requiredCapability, requireInternalPullup);
                const isSelected = pin.id === selectedPinId && status.compatible && !status.restricted;
                const className = isSelected
                  ? "pin-node-selected"
                  : status.restricted
                    ? "pin-node-warning"
                    : status.compatible
                      ? "pin-node-compatible"
                      : "pin-node-incompatible";
                const reason = status.restricted
                  ? "restringido para esta selección guiada"
                  : status.compatible
                    ? `compatible como ${requiredLabel}`
                    : `no compatible como ${requiredLabel}`;
                return (
                  <g
                    key={pin.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${pin.label}, ${reason}`}
                    className={`pin-node ${className}`}
                    onMouseEnter={() => setInspected(pin)}
                    onFocus={() => setInspected(pin)}
                    onClick={() => {
                      setInspected(pin);
                      if (status.compatible && !status.restricted) onSelectPin(pin);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setInspected(pin);
                        if (status.compatible && !status.restricted) onSelectPin(pin);
                      }
                    }}
                  >
                    <ellipse cx={pin.x} cy={pin.y} rx="24" ry="18" className="pin-node-hitarea" />
                    <circle cx={pin.x} cy={pin.y} r="16" className="pin-node-ring" />
                    <circle cx={pin.x} cy={pin.y} r="6" className="pin-node-core" />
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="rounded-xl border border-border-soft bg-app-subtle p-4" aria-live="polite">
            {displayPin && displayStatus ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-text-muted">Pin consultado</p>
                <p className="mt-1 text-2xl font-semibold text-text-primary">{displayPin.label}</p>
                <div className="mt-3 flex items-start gap-2 text-sm leading-6">
                  {displayStatus.restricted ? (
                    <AlertTriangle size={18} className="mt-1 shrink-0 text-lab-warning" aria-hidden="true" />
                  ) : displayStatus.compatible ? (
                    <CheckCircle2 size={18} className="mt-1 shrink-0 text-lab-success" aria-hidden="true" />
                  ) : (
                    <XCircle size={18} className="mt-1 shrink-0 text-lab-danger" aria-hidden="true" />
                  )}
                  <p className="text-text-secondary">
                    {displayStatus.restricted
                      ? "Tiene una precaución técnica y queda deshabilitado en esta selección guiada."
                      : displayStatus.compatible
                        ? `Admite ${requiredLabel} y es compatible con esta experiencia.`
                        : `No admite la función de ${requiredLabel} requerida aquí.`}
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  {displayPin.capabilities.includes("digitalInput") ? <span className="rounded-full bg-white px-2.5 py-1 text-text-secondary">✓ Entrada digital</span> : null}
                  {displayPin.capabilities.includes("digitalOutput") && !displayPin.inputOnly ? <span className="rounded-full bg-white px-2.5 py-1 text-text-secondary">✓ Salida digital</span> : null}
                </div>
              </>
            ) : (
              <div className="flex items-start gap-2 text-sm leading-6 text-text-secondary">
                <Info size={18} className="mt-1 shrink-0 text-lab-info" aria-hidden="true" />
                <p>Pasa el cursor o selecciona un punto para comprobar únicamente su compatibilidad con esta tarea.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function isPinCompatibleForGpio(pin: Esp32Pin | undefined, capability: "digitalInput" | "digitalOutput", requireInternalPullup = false) {
  if (!pin) return false;
  const status = pinStatus(pin, capability, requireInternalPullup);
  return status.compatible && !status.restricted;
}
