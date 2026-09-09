import { BookOpen, Lock, Presentation } from "lucide-react";
import type { AppMode, AppView, ModuleId } from "../../types/session";

type PlaceholderScreenProps = {
  mode: AppMode;
  view: AppView;
  activeModule: ModuleId | null;
};

const moduleTitles = {
  signals: {
    title: "Señales",
    description: "Diferencias entre una señal física y su representación digital o analógica."
  },
  gpio: {
    title: "GPIO",
    description: "Dirección de información, interpretación de HIGH/LOW y entradas digitales estables."
  },
  adc: {
    title: "ADC",
    description: "Conversión de una señal física, resolución digital y selección de canales ADC1."
  },
  pwm: {
    title: "PWM",
    description: "Duty cycle, frecuencia, resolución e integración de una entrada ADC con una salida modulada."
  }
};

const viewTitles: Record<AppView, string> = {
  home: "Inicio",
  "learning-path": "Ruta de aprendizaje",
  pinout: "Pinout ESP32",
  module: "Módulo didáctico",
  practices: "Prácticas guiadas",
  "practice-configurator": "Configuración de práctica",
  evaluations: "Mini evaluaciones",
  evidence: "Evidencias",
  "student-report": "Mi reporte",
  presentations: "Presentaciones",
  settings: "Ajustes",
  signals: "Comparar señales",
  questions: "Preguntas guía"
};

export function PlaceholderScreen({ mode, view, activeModule }: PlaceholderScreenProps) {
  const module = activeModule ? moduleTitles[activeModule] : null;

  if (view === "module" && module) {
    return (
      <div className="space-y-5">
        <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
          <div className="mb-2 flex items-center gap-2 text-lab-primary">
            {mode === "teacher" ? <Presentation size={20} aria-hidden="true" /> : <BookOpen size={20} aria-hidden="true" />}
            <p className="text-sm font-semibold uppercase tracking-[0.08em]">
              {mode === "teacher" ? "Presentación" : "Unidad de aprendizaje"}
            </p>
          </div>
          <h2 className="text-2xl font-semibold text-text-primary">{module.title}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">{module.description}</p>
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          {["Concepto", "Pin físico", "Asistente contextual"].map((step, index) => (
            <article key={step} className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
              <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg bg-lab-primarySoft text-sm font-semibold text-lab-primary">
                {index + 1}
              </span>
              <h3 className="font-semibold text-text-primary">{step}</h3>
              <p className="mt-2 text-sm leading-6 text-text-secondary">
                {index === 0 && "Idea breve y objetivo del nivel."}
                {index === 1 && "Relación entre función del pin y uso en la práctica."}
                {index === 2 && "Pistas vinculadas al contexto actual."}
              </p>
            </article>
          ))}
        </section>
      </div>
    );
  }

  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-app-muted text-text-muted">
        <Lock size={21} aria-hidden="true" />
      </div>
      <h2 className="text-2xl font-semibold text-text-primary">{viewTitles[view]}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary">
        La base de navegación ya conserva el contexto de esta sección para continuar el desarrollo por niveles.
      </p>
    </section>
  );
}
