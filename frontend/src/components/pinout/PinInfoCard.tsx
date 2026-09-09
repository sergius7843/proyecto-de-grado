import { AlertTriangle, Info, Zap } from "lucide-react";
import type { Esp32Pin, PinFilter, PinState } from "../../types/session";
import { PinBadge } from "./PinBadge";

type PinInfoCardProps = {
  pin?: Esp32Pin;
  state: PinState;
  filter: PinFilter;
};

const filterCopy = {
  gpio: "GPIO",
  adc: "ADC",
  pwm: "PWM",
  restrictions: "Restricciones"
};

const capabilityLabels = {
  digitalInput: "Entrada digital",
  digitalOutput: "Salida digital",
  adc: "ADC",
  pwm: "PWM",
  uart: "UART",
  i2c: "I2C",
  spi: "SPI",
  power: "Alimentación",
  ground: "GND",
  enable: "EN"
};

export function PinInfoCard({ pin, state, filter }: PinInfoCardProps) {
  if (!pin) {
    return (
      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="mb-3 flex items-center gap-2 text-lab-primary">
          <Info size={19} aria-hidden="true" />
          <h2 className="text-lg font-semibold text-text-primary">Consulta de pines</h2>
        </div>
        <p className="text-sm leading-6 text-text-secondary">
          Selecciona un punto del ESP32 para ver su función, compatibilidad y cuidado principal.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <PinBadge state="default" />
          <PinBadge state="compatible" />
          <PinBadge state="selected" />
          <PinBadge state="warning" />
          <PinBadge state="incompatible" />
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-text-muted">Pin seleccionado</p>
          <h2 className="mt-1 text-2xl font-semibold text-text-primary">{pin.label}</h2>
        </div>
        <PinBadge state={state} />
      </div>

      <div className="grid gap-4">
        <div className="rounded-xl border border-border-soft bg-app-subtle p-4">
          <p className="mb-2 text-sm font-semibold text-text-primary">Filtro activo: {filterCopy[filter]}</p>
          <div className="flex flex-wrap gap-2">
            {pin.capabilities.map((capability) => (
              <span key={capability} className="rounded-full border border-border-soft bg-white px-2.5 py-1 text-xs text-text-secondary">
                {capabilityLabels[capability]}
              </span>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center gap-2 text-lab-success">
            <Zap size={17} aria-hidden="true" />
            <h3 className="font-semibold text-text-primary">Uso recomendado</h3>
          </div>
          <ul className="space-y-1 text-sm leading-6 text-text-secondary">
            {pin.recommendedFor.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        {pin.restrictions.length || pin.warning ? (
          <div className="rounded-xl border border-lab-warningSoft bg-lab-warningSoft p-4">
            <div className="mb-2 flex items-center gap-2 text-lab-warning">
              <AlertTriangle size={17} aria-hidden="true" />
              <h3 className="font-semibold text-text-primary">Cuidado técnico</h3>
            </div>
            <ul className="space-y-1 text-sm leading-6 text-text-secondary">
              {pin.warning ? <li>{pin.warning}</li> : null}
              {pin.restrictions.map((restriction) => (
                <li key={restriction}>{restriction}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="rounded-xl border border-lab-successSoft bg-lab-successSoft p-4 text-sm text-text-secondary">
            Este pin no tiene una advertencia principal para la consulta actual.
          </div>
        )}
      </div>
    </section>
  );
}
