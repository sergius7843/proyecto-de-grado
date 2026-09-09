import { CheckCircle2, Lock, Route } from "lucide-react";
import { instructionalPath } from "../../content/instructionalPath";
import type { AppMode, LevelId, ModuleId, SessionState } from "../../types/session";

type LearningPathScreenProps = {
  mode: AppMode;
  session: SessionState;
  onSelectLevel: (moduleId: ModuleId, levelId: LevelId) => void;
};

const palette = {
  signals: { text: "text-lab-info", bg: "bg-lab-infoSoft", border: "border-lab-infoSoft" },
  gpio: { text: "text-lab-gpio", bg: "bg-lab-gpioSoft", border: "border-lab-gpioSoft" },
  adc: { text: "text-lab-adc", bg: "bg-lab-adcSoft", border: "border-lab-adcSoft" },
  pwm: { text: "text-lab-pwm", bg: "bg-lab-pwmSoft", border: "border-lab-pwmSoft" }
};

export function LearningPathScreen({ mode, session, onSelectLevel }: LearningPathScreenProps) {
  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="mb-2 flex items-center gap-2 text-lab-primary">
          <Route size={21} aria-hidden="true" />
          <p className="text-sm font-semibold uppercase tracking-[0.08em]">Ruta de aprendizaje</p>
        </div>
        <h2 className="text-2xl font-semibold text-text-primary">Señales, GPIO, ADC y PWM por niveles</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">
          Cada módulo avanza por segmentos cortos: concepto, visual, interacción guiada, práctica y mini evaluación.
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-4">
        {instructionalPath.map((module) => {
          const colors = palette[module.color];
          return (
            <article key={module.id} className={`rounded-lg border bg-white p-5 shadow-soft ${colors.border}`}>
              <span className={`mb-4 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${colors.bg} ${colors.text}`}>
                {module.title}
              </span>
              <h3 className="text-lg font-semibold text-text-primary">{module.subtitle}</h3>
              <p className="mt-2 min-h-12 text-sm leading-6 text-text-secondary">{module.description}</p>

              <div className="mt-5 space-y-2">
                {module.levels.map((level) => {
                  const unlocked = mode === "teacher" || (session.unlockedLevels[module.id] ?? []).includes(level.id);
                  const key = `${module.id}-${level.id}`;
                  const instructionalStatus = session.levelProgress[key]?.status;
                  const completed = module.id === "signals" || module.id === "gpio" || module.id === "adc" || module.id === "pwm"
                    ? instructionalStatus === "completed" || instructionalStatus === "completed_with_support"
                    : session.evaluationResults[key] === "passed";

                  return (
                    <button
                      key={level.id}
                      type="button"
                      onClick={() => unlocked && onSelectLevel(module.id, level.id)}
                      disabled={!unlocked}
                      className={`flex min-h-16 w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                        unlocked
                          ? "border-border-soft bg-app-subtle text-text-primary hover:border-border-strong"
                          : "border-border-soft bg-app-muted text-text-muted"
                      }`}
                    >
                      <span>
                        <span className="block text-sm font-semibold">Nivel {level.id}</span>
                        <span className="mt-1 block text-sm leading-5">{level.shortTitle}</span>
                      </span>
                      {completed ? (
                        <CheckCircle2 size={18} className="shrink-0 text-lab-success" aria-hidden="true" />
                      ) : unlocked ? (
                        <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-text-secondary">
                          Abrir
                        </span>
                      ) : (
                        <Lock size={17} className="shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
