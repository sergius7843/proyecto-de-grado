import { MonitorPlay } from "lucide-react";
import { AnalogSignal } from "./AnalogSignal";
import { DigitalSignal } from "./DigitalSignal";
import { PwmSignal } from "./PwmSignal";

export function SignalComparisonScreen() {
  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="mb-2 flex items-center gap-2 text-lab-primary">
          <MonitorPlay size={21} aria-hidden="true" />
          <p className="text-sm font-semibold uppercase tracking-[0.08em]">Comparar señales</p>
        </div>
        <h2 className="text-2xl font-semibold text-text-primary">Digital, analógica y PWM</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">
          Usa los controles para comparar estados, variación continua y tiempo en HIGH. Las señales analógica y PWM pueden pausarse para examinarlas con detalle.
        </p>
      </section>

      <DigitalSignal />
      <AnalogSignal />
      <PwmSignal />
    </div>
  );
}
