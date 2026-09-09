import { ArrowRight, Cpu } from "lucide-react";
import type { PracticeDefinition } from "../../types/practice";

type PracticeCardProps = {
  practice: PracticeDefinition;
  onSelect: (practice: PracticeDefinition) => void;
};

const palette = {
  gpio: "bg-lab-gpioSoft text-lab-gpio",
  adc: "bg-lab-adcSoft text-lab-adc",
  pwm: "bg-lab-pwmSoft text-lab-pwm"
};

export function PracticeCard({ practice, onSelect }: PracticeCardProps) {
  return (
    <article className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${palette[practice.peripheral]}`}>
          {practice.peripheral.toUpperCase()} · Nivel {practice.level}
        </span>
        <span className="rounded-full bg-app-muted px-3 py-1 text-xs font-semibold text-text-muted">
          {practice.parameters.filter((parameter) => !parameter.hidden).length} parámetros
        </span>
      </div>
      <h3 className="text-lg font-semibold text-text-primary">{practice.short_title}</h3>
      <p className="mt-2 min-h-20 text-sm leading-6 text-text-secondary">{practice.objective}</p>
      <div className="mt-4 rounded-xl border border-border-soft bg-app-subtle p-3">
        <div className="mb-2 flex items-center gap-2 text-text-muted">
          <Cpu size={16} aria-hidden="true" />
          <p className="text-sm font-semibold text-text-primary">Componentes</p>
        </div>
        <p className="text-sm leading-6 text-text-secondary">{practice.required_components.slice(0, 4).join(", ")}</p>
      </div>
      <button
        type="button"
        onClick={() => onSelect(practice)}
        className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white transition hover:brightness-95"
      >
        Configurar práctica
        <ArrowRight size={16} aria-hidden="true" />
      </button>
    </article>
  );
}
