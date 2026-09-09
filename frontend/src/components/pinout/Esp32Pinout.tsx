import { Cpu, Filter } from "lucide-react";
import pinsData from "../../content/pins_esp32.json";
import type { Esp32Pin, PinFilter, PinState } from "../../types/session";
import { PinBadge } from "./PinBadge";
import { PinInfoCard } from "./PinInfoCard";

const esp32SvgUrl = new URL("../../../../ESP32_svg/gemini-svg.svg", import.meta.url).href;
const pins = pinsData as Esp32Pin[];

type Esp32PinoutProps = {
  selectedPinId: string | null;
  filter: PinFilter;
  onSelectPin: (pinId: string) => void;
  onSetFilter: (filter: PinFilter) => void;
};

const filters: Array<{ id: PinFilter; label: string; description: string }> = [
  { id: "gpio", label: "GPIO", description: "Entrada y salida digital" },
  { id: "adc", label: "ADC", description: "Lectura analógica" },
  { id: "pwm", label: "PWM", description: "Modulación por ancho de pulso" },
  { id: "restrictions", label: "Cuidados", description: "Pines con restricciones" }
];

function pinSupportsFilter(pin: Esp32Pin, filter: PinFilter) {
  if (filter === "gpio") {
    return pin.capabilities.includes("digitalInput") || pin.capabilities.includes("digitalOutput");
  }
  if (filter === "adc") return pin.capabilities.includes("adc");
  if (filter === "pwm") return pin.capabilities.includes("pwm") && !pin.inputOnly;
  return Boolean(pin.warning || pin.inputOnly || pin.restrictions.length);
}

export function getPinState(pin: Esp32Pin, filter: PinFilter, selectedPinId: string | null): PinState {
  if (pin.id === selectedPinId) return "selected";

  const isSignalPin = pin.type === "gpio";
  if (!isSignalPin && filter !== "restrictions") return "incompatible";

  const supports = pinSupportsFilter(pin, filter);
  if (!supports) return filter === "restrictions" ? "default" : "incompatible";

  if (filter === "restrictions") return "warning";
  if (pin.warning || (filter === "gpio" && pin.inputOnly)) return "warning";

  return "compatible";
}

function stateClass(state: PinState) {
  switch (state) {
    case "selected":
      return "pin-node-selected";
    case "compatible":
      return "pin-node-compatible";
    case "incompatible":
      return "pin-node-incompatible";
    case "warning":
      return "pin-node-warning";
    default:
      return "pin-node-default";
  }
}

function stateLabel(state: PinState) {
  const labels: Record<PinState, string> = {
    default: "sin filtro",
    compatible: "compatible",
    selected: "seleccionado",
    incompatible: "no compatible",
    warning: "con precaución"
  };
  return labels[state];
}

export function Esp32Pinout({ selectedPinId, filter, onSelectPin, onSetFilter }: Esp32PinoutProps) {
  const selectedPin = pins.find((pin) => pin.id === selectedPinId);
  const selectedState = selectedPin ? getPinState(selectedPin, filter, selectedPinId) : "default";
  const activeFilter = filters.find((item) => item.id === filter) ?? filters[0];

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-lab-primary">
              <Cpu size={21} aria-hidden="true" />
              <p className="text-sm font-semibold uppercase tracking-[0.08em]">Pinout ESP32</p>
            </div>
            <h2 className="text-2xl font-semibold text-text-primary">Mapa interactivo de 30 pines</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">
              Filtra por función y selecciona un pin para consultar sus capacidades y cuidados.
            </p>
          </div>

          <div className="flex max-w-full overflow-x-auto rounded-lg border border-border-soft bg-app-subtle p-1" aria-label="Filtrar pines">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSetFilter(item.id)}
                className={`shrink-0 rounded-md px-3 py-2 text-sm font-semibold transition ${
                  filter === item.id ? "bg-white text-lab-primary shadow-sm" : "text-text-secondary hover:text-text-primary"
                }`}
                title={item.description}
                aria-pressed={filter === item.id}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="grid min-w-0 gap-5 2xl:grid-cols-[minmax(520px,1fr)_340px]">
        <section className="min-w-0 rounded-lg border border-border-soft bg-white p-4 shadow-soft sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-soft pb-4">
            <div className="flex min-w-0 items-center gap-2">
              <Filter size={17} className="shrink-0 text-text-muted" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text-primary">{activeFilter.label}</p>
                <p className="truncate text-xs text-text-muted">{activeFilter.description}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <PinBadge state="compatible" />
              <PinBadge state="warning" />
              <PinBadge state="incompatible" />
            </div>
          </div>

          <div className="flex items-center justify-center overflow-hidden py-5 sm:min-h-[620px]">
            <div className="relative aspect-[4/7] w-full max-w-[430px]">
              <img src={esp32SvgUrl} alt="Placa ESP32 de 30 pines" className="h-full w-full object-contain" />
              <svg
                viewBox="0 0 400 700"
                className="absolute inset-0 h-full w-full"
                aria-label="Pines interactivos del ESP32"
              >
                {pins.map((pin) => {
                  const state = getPinState(pin, filter, selectedPinId);
                  const textAnchor = pin.side === "left" ? "start" : "end";
                  const labelX = pin.side === "left" ? pin.x + 22 : pin.x - 22;

                  return (
                    <g
                      key={pin.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${pin.label}, ${stateLabel(state)}`}
                      className={`pin-node ${stateClass(state)}`}
                      onClick={() => onSelectPin(pin.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          onSelectPin(pin.id);
                        }
                      }}
                    >
                      <ellipse cx={pin.x} cy={pin.y} rx="24" ry="18" className="pin-node-hitarea" />
                      <circle cx={pin.x} cy={pin.y} r="16" className="pin-node-ring" />
                      <circle cx={pin.x} cy={pin.y} r="6" className="pin-node-core" />
                      <text x={labelX} y={pin.y + 4} textAnchor={textAnchor}>
                        {pin.gpio !== undefined ? `G${pin.gpio}` : pin.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </section>

        <div className="2xl:sticky 2xl:top-20 2xl:self-start">
          <PinInfoCard pin={selectedPin} state={selectedState} filter={filter} />
        </div>
      </div>
    </div>
  );
}

export { pins as esp32Pins };
