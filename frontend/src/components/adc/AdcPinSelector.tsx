import { AlertTriangle, CheckCircle2, Cpu, Info, XCircle } from "lucide-react";
import { useState } from "react";
import type { Esp32Pin } from "../../types/session";

const esp32SvgUrl = new URL("../../../../ESP32_svg/gemini-svg.svg", import.meta.url).href;

type AdcPinSelectorProps = {
  pins: Esp32Pin[];
  selectedPinId?: string | null;
  onSelectPin: (pin: Esp32Pin) => void;
  compact?: boolean;
};

export function getAdcPinMetadata(pin: Esp32Pin | undefined) {
  if (!pin) return undefined;
  if (pin.adcUnit && pin.adcChannel !== undefined && pin.adcChannelMacro) {
    return { unit: pin.adcUnit, channel: pin.adcChannel, macro: pin.adcChannelMacro };
  }
  const alias = pin.aliases.find((item) => /^ADC[12]_CH\d+$/.test(item));
  const match = alias?.match(/^ADC([12])_CH(\d+)$/);
  if (!match) return undefined;
  return { unit: `ADC${match[1]}` as "ADC1" | "ADC2", channel: Number(match[2]), macro: `ADC${match[1]}_CHANNEL_${match[2]}` };
}

export function isAdc1PracticePin(pin: Esp32Pin | undefined) {
  return getAdcPinMetadata(pin)?.unit === "ADC1";
}

export function AdcPinSelector({ pins, selectedPinId, onSelectPin, compact = false }: AdcPinSelectorProps) {
  const [inspected, setInspected] = useState<Esp32Pin>();
  const selected = pins.find((pin) => pin.id === selectedPinId);
  const displayPin = inspected ?? selected;
  const metadata = getAdcPinMetadata(displayPin);
  const compatible = metadata?.unit === "ADC1";
  const adc2 = metadata?.unit === "ADC2";

  return (
    <section className="rounded-xl border border-border-soft bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-lab-adc"><Cpu size={18} aria-hidden="true" /><h4 className="font-semibold text-text-primary">Selecciona un pin ADC1 en la placa</h4></div>
          <p className="mt-1 text-sm leading-6 text-text-secondary">ADC1 es seleccionable; ADC2 permanece visible como capacidad real, pero fuera del alcance de esta práctica.</p>
        </div>
        <span className="rounded-full bg-lab-adcSoft px-3 py-1 text-xs font-semibold text-lab-adc">ADC1 requerido</span>
      </div>

      {!pins.length ? <p className="mt-4 rounded-lg bg-app-subtle p-4 text-sm text-text-secondary">Cargando el catálogo técnico…</p> : (
        <div className={`mt-4 grid items-center gap-4 ${compact ? "" : "2xl:grid-cols-[300px_1fr]"}`}>
          <div className={`relative mx-auto aspect-[4/7] w-full ${compact ? "max-w-[210px]" : "max-w-[300px]"}`}>
            <img src={esp32SvgUrl} alt="Placa ESP32 de 30 pines" className="h-full w-full object-contain" />
            <svg viewBox="0 0 400 700" className="absolute inset-0 h-full w-full" aria-label="Selector de pines para ADC1">
              {pins.map((pin) => {
                const pinMetadata = getAdcPinMetadata(pin);
                const isCompatible = pinMetadata?.unit === "ADC1";
                const isAdc2 = pinMetadata?.unit === "ADC2";
                const isSelected = isCompatible && pin.id === selectedPinId;
                const statusClass = isSelected ? "pin-node-selected" : isCompatible ? "pin-node-compatible" : isAdc2 ? "pin-node-warning" : "pin-node-incompatible";
                const reason = isCompatible ? "compatible con ADC1" : isAdc2 ? "ADC2 fuera del alcance" : "sin capacidad ADC1";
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
                  {compatible ? <CheckCircle2 size={18} className="mt-1 shrink-0 text-lab-success" aria-hidden="true" /> : adc2 ? <AlertTriangle size={18} className="mt-1 shrink-0 text-lab-warning" aria-hidden="true" /> : <XCircle size={18} className="mt-1 shrink-0 text-lab-danger" aria-hidden="true" />}
                  <p className="text-text-secondary">{compatible ? "Dispone de ADC1 y es compatible con esta práctica." : adc2 ? "Este pin dispone de ADC, pero ADC2 no forma parte de las prácticas definidas. Selecciona un pin ADC1." : "Este pin no dispone de la capacidad ADC requerida. Busca un GPIO asociado a ADC1."}</p>
                </div>
                {metadata ? <dl className="mt-3 grid grid-cols-2 gap-2 text-xs"><div className="rounded-lg bg-white p-2"><dt className="text-text-muted">Unidad</dt><dd className="mt-1 font-semibold text-text-primary">{metadata.unit}</dd></div><div className="rounded-lg bg-white p-2"><dt className="text-text-muted">Canal</dt><dd className="mt-1 font-mono font-semibold text-text-primary">{metadata.macro}</dd></div></dl> : null}
                {displayPin.capabilities.includes("digitalInput") ? <p className="mt-3 text-xs font-semibold text-text-secondary">✓ Entrada {displayPin.inputOnly ? "· Pin solo entrada válido para medir" : "digital"}</p> : null}
              </>
            ) : <div className="flex items-start gap-2 text-sm leading-6 text-text-secondary"><Info size={18} className="mt-1 shrink-0 text-lab-info" aria-hidden="true" /><p>Consulta un punto para comprobar su unidad y canal. Solo los ADC1 pueden seleccionarse.</p></div>}
          </div>
        </div>
      )}
    </section>
  );
}
