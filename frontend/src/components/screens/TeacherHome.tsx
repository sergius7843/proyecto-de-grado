import { ArrowRight, CircuitBoard, FileUp, MonitorPlay, Presentation, SlidersHorizontal, Zap } from "lucide-react";
import type { AppView, Peripheral } from "../../types/session";

type TeacherHomeProps = {
  onNavigate: (view: AppView, activeModule?: Peripheral | null) => void;
};

const demos = [
  {
    id: "gpio" as Peripheral,
    title: "GPIO",
    description: "Estados HIGH y LOW, lectura de botón y salida para LED.",
    icon: CircuitBoard,
    color: "text-lab-gpio",
    bg: "bg-lab-gpioSoft"
  },
  {
    id: "adc" as Peripheral,
    title: "ADC",
    description: "Variación analógica y conversión a un valor digital.",
    icon: SlidersHorizontal,
    color: "text-lab-adc",
    bg: "bg-lab-adcSoft"
  },
  {
    id: "pwm" as Peripheral,
    title: "PWM",
    description: "Comparación visual de duty cycle y brillo percibido.",
    icon: Zap,
    color: "text-lab-pwm",
    bg: "bg-lab-pwmSoft"
  }
];

export function TeacherHome({ onNavigate }: TeacherHomeProps) {
  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-lab-info">
              <Presentation size={21} aria-hidden="true" />
              <p className="text-sm font-semibold uppercase tracking-[0.08em]">Inicio docente</p>
            </div>
            <h2 className="text-2xl font-semibold text-text-primary">Recursos de demostración para clase</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">
              Accede al pinout, abre un módulo y usa preguntas guía sin bloqueo por niveles.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("presentations")}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-lab-info px-4 text-sm font-semibold text-white transition hover:brightness-95"
          >
            <FileUp size={17} aria-hidden="true" />
            Preparar presentación
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        {demos.map((demo) => {
          const Icon = demo.icon;
          return (
            <article key={demo.id} className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
              <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${demo.bg} ${demo.color}`}>
                <Icon size={22} aria-hidden="true" />
              </div>
              <h3 className="text-lg font-semibold text-text-primary">{demo.title}</h3>
              <p className="mt-2 text-sm leading-6 text-text-secondary">{demo.description}</p>
              <button
                type="button"
                onClick={() => onNavigate("module", demo.id)}
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg border border-border-soft bg-white px-4 text-sm font-semibold text-text-primary transition hover:border-lab-info hover:text-lab-info"
              >
                Presentar
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </article>
          );
        })}
      </section>

      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="mb-4 flex items-center gap-2 text-lab-primary">
          <MonitorPlay size={20} aria-hidden="true" />
          <h3 className="text-lg font-semibold text-text-primary">Comparación rápida</h3>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {["Digital: cambia entre LOW y HIGH.", "Analógica: varía dentro de un rango.", "PWM: cambia rápido entre LOW y HIGH."].map((text) => (
            <div key={text} className="rounded-xl border border-border-soft bg-app-subtle p-4 text-sm leading-6 text-text-secondary">
              {text}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
