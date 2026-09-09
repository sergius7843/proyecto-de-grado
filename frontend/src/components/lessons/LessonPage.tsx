import { AlertTriangle, ArrowRight, BookOpen, BrainCircuit, CheckCircle2, FlaskConical, Lightbulb, Lock, Target, Wrench } from "lucide-react";
import { getEvaluation } from "../../content/evaluations";
import { learningModules } from "../../content/modules";
import type { LearningModule } from "../../types/learning";
import type { AppMode, LevelId, Peripheral, SessionState } from "../../types/session";
import { MiniEvaluation } from "../evaluations/MiniEvaluation";
import { VisualBlockRenderer } from "../visuals/VisualBlockRenderer";

type LessonPageProps = {
  mode: AppMode;
  module: LearningModule;
  session: SessionState;
  onSelectLevel: (moduleId: Peripheral, levelId: LevelId) => void;
  onPassEvaluation: (moduleId: Peripheral, levelId: LevelId) => void;
  onReviewEvaluation: (moduleId: Peripheral, levelId: LevelId) => void;
  onOpenPractice: (practiceId: string, initialParameters?: Record<string, unknown>) => void;
};

const colorClasses = {
  gpio: {
    text: "text-lab-gpio",
    bg: "bg-lab-gpioSoft",
    button: "bg-lab-gpio"
  },
  adc: {
    text: "text-lab-adc",
    bg: "bg-lab-adcSoft",
    button: "bg-lab-adc"
  },
  pwm: {
    text: "text-lab-pwm",
    bg: "bg-lab-pwmSoft",
    button: "bg-lab-pwm"
  }
};

const associatedPracticeByModule: Record<Peripheral, string> = {
  gpio: "gpio_led_output_basic",
  adc: "adc_potentiometer_read_basic",
  pwm: "pwm_led_brightness_basic"
};

const associatedPracticeDefaults: Record<string, Record<string, unknown>> = {
  gpio_led_output_basic: { pin: 18, initial_state: "HIGH", delay_ms: 1000 },
  adc_potentiometer_read_basic: { pin: 34, resolution_bits: 12, attenuation: "ADC_ATTEN_DB_11" },
  pwm_led_brightness_basic: { pin: 18, frequency_hz: 5000, resolution_bits: 8, duty_percent: 50 }
};

function isLevelUnlocked(mode: AppMode, session: SessionState, moduleId: Peripheral, levelId: LevelId) {
  if (mode === "teacher") return true;
  return (session.unlockedLevels[moduleId] ?? ["I"]).includes(levelId);
}

export function LessonPage({ mode, module, session, onSelectLevel, onPassEvaluation, onReviewEvaluation, onOpenPractice }: LessonPageProps) {
  const activeLevel = module.levels.find((level) => level.id === session.activeLevel) ?? module.levels[0];
  const unlocked = isLevelUnlocked(mode, session, module.id, activeLevel.id);
  const evaluation = getEvaluation(activeLevel.evaluationId);
  const palette = colorClasses[module.color];
  const evaluationResult = session.evaluationResults[`${module.id}-${activeLevel.id}`];

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className={`mb-2 flex items-center gap-2 ${palette.text}`}>
              <BookOpen size={21} aria-hidden="true" />
              <p className="text-sm font-semibold uppercase tracking-[0.08em]">{module.title}</p>
            </div>
            <h2 className="text-2xl font-semibold text-text-primary">{activeLevel.title}</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">{module.description}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${palette.bg} ${palette.text}`}>
            {mode === "teacher" ? "Acceso docente" : unlocked ? "Disponible" : "Bloqueado"}
          </span>
        </div>

        <div className="mt-5 grid gap-2 md:grid-cols-3">
          {module.levels.map((level) => {
            const levelUnlocked = isLevelUnlocked(mode, session, module.id, level.id);
            const passed = session.evaluationResults[`${module.id}-${level.id}`] === "passed";
            const active = level.id === activeLevel.id;

            return (
              <button
                key={level.id}
                type="button"
                onClick={() => levelUnlocked && onSelectLevel(module.id, level.id)}
                disabled={!levelUnlocked}
                className={`min-h-20 rounded-xl border p-3 text-left transition ${
                  active
                    ? `border-current ${palette.bg} ${palette.text}`
                    : levelUnlocked
                      ? "border-border-soft bg-app-subtle text-text-secondary hover:border-border-strong"
                      : "border-border-soft bg-app-muted text-text-muted"
                }`}
              >
                <span className="mb-1 flex items-center gap-2 text-sm font-semibold">
                  {passed ? <CheckCircle2 size={16} aria-hidden="true" /> : levelUnlocked ? null : <Lock size={16} aria-hidden="true" />}
                  Nivel {level.id}
                </span>
                <span className="block text-sm leading-5">{level.shortTitle}</span>
              </button>
            );
          })}
        </div>
      </section>

      {!unlocked ? (
        <section className="rounded-lg border border-lab-warningSoft bg-lab-warningSoft p-5">
          <div className="mb-2 flex items-center gap-2 text-lab-warning">
            <Lock size={19} aria-hidden="true" />
            <h3 className="font-semibold text-text-primary">Nivel bloqueado</h3>
          </div>
          <p className="text-sm leading-6 text-text-secondary">
            Completa la mini evaluación del nivel anterior para avanzar. Puedes volver al nivel disponible y repasar con el Asistente.
          </p>
        </section>
      ) : (
        <>
          <section className="grid gap-4 lg:grid-cols-[1fr_1fr]">
            <article className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
              <div className="mb-3 flex items-center gap-2 text-lab-primary">
                <Target size={19} aria-hidden="true" />
                <h3 className="font-semibold text-text-primary">Concepto</h3>
              </div>
              <p className="rounded-xl border border-border-soft bg-app-subtle p-4 text-sm leading-6 text-text-secondary">
                {activeLevel.attention}
              </p>
              <dl className="mt-4 space-y-3 text-sm leading-6">
                <div>
                  <dt className="font-semibold text-text-primary">Objetivo</dt>
                  <dd className="text-text-secondary">{activeLevel.objective}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-text-primary">Recuerda</dt>
                  <dd className="text-text-secondary">{activeLevel.prerequisite}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-text-primary">Idea clave</dt>
                  <dd className="text-text-secondary">{activeLevel.keyIdea}</dd>
                </div>
              </dl>
            </article>

            <article className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
              <h3 className="font-semibold text-text-primary">Ejemplo guiado</h3>
              <p className="mt-2 text-sm leading-6 text-text-secondary">{activeLevel.example}</p>
              <div className={`mt-4 rounded-xl border border-transparent p-4 ${palette.bg}`}>
                <p className="text-sm font-semibold text-text-primary">Paso actual</p>
                <p className="mt-1 text-sm leading-6 text-text-secondary">
                  Observa el visual, cambia un control y explica qué cambia físicamente en el circuito.
                </p>
              </div>
            </article>
          </section>

          <section className="space-y-4">
            <div>
              <div className="flex items-center gap-2 text-lab-primary">
                <BrainCircuit size={19} aria-hidden="true" />
                <h3 className="text-lg font-semibold text-text-primary">Desarrollo del concepto</h3>
              </div>
              <p className="mt-1 text-sm leading-6 text-text-secondary">
                Recorre las ideas en orden y relaciónalas con el comportamiento físico del circuito.
              </p>
            </div>

            <div className="grid gap-4 xl:grid-cols-3">
              {activeLevel.conceptBlocks.map((block, index) => (
                <article key={block.title} className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-semibold ${palette.bg} ${palette.text}`}>
                    {index + 1}
                  </span>
                  <h4 className="mt-4 font-semibold text-text-primary">{block.title}</h4>
                  <p className="mt-2 text-sm leading-6 text-text-secondary">{block.explanation}</p>
                </article>
              ))}
            </div>

            <article className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
              <div className="flex items-center gap-2 text-lab-success">
                <Lightbulb size={18} aria-hidden="true" />
                <h4 className="font-semibold text-text-primary">Claves del nivel</h4>
              </div>
              <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {activeLevel.keyPoints.map((point) => (
                  <li key={point} className="flex items-start gap-2 text-sm leading-6 text-text-secondary">
                    <CheckCircle2 size={17} className="mt-1 shrink-0 text-lab-success" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </article>

            <div className="grid gap-4 xl:grid-cols-2">
              <article className="rounded-lg border border-lab-warningSoft bg-lab-warningSoft p-5">
                <div className="flex items-center gap-2 text-lab-warning">
                  <AlertTriangle size={18} aria-hidden="true" />
                  <h4 className="font-semibold text-text-primary">Errores frecuentes</h4>
                </div>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-text-secondary">
                  {activeLevel.commonMistakes.map((mistake) => (
                    <li key={mistake}>• {mistake}</li>
                  ))}
                </ul>
              </article>

              <article className="rounded-lg border border-lab-infoSoft bg-lab-infoSoft p-5">
                <div className="flex items-center gap-2 text-lab-info">
                  <Wrench size={18} aria-hidden="true" />
                  <h4 className="font-semibold text-text-primary">Aplicación técnica</h4>
                </div>
                <p className="mt-3 text-sm leading-6 text-text-secondary">{activeLevel.application}</p>
              </article>
            </div>
          </section>

          <VisualBlockRenderer type={activeLevel.visualType} />

          <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
            <div className="mb-3 flex items-center gap-2 text-lab-primary">
              <FlaskConical size={19} aria-hidden="true" />
              <h3 className="font-semibold text-text-primary">Práctica guiada</h3>
            </div>
            <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
              <div>
                <h4 className="text-lg font-semibold text-text-primary">{activeLevel.practiceTitle}</h4>
                <p className="mt-2 text-sm leading-6 text-text-secondary">{activeLevel.practiceDescription}</p>
              </div>
              <div className="rounded-xl border border-border-soft bg-app-subtle p-4">
                <p className="text-sm leading-6 text-text-secondary">
                  Abre una práctica asociada para configurar parámetros, validar pines y generar código desde plantilla.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const practiceId = associatedPracticeByModule[module.id];
                    onOpenPractice(practiceId, associatedPracticeDefaults[practiceId]);
                  }}
                  className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white"
                >
                  Abrir práctica guiada
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>

          {evaluation ? (
            <MiniEvaluation
              question={evaluation}
              result={evaluationResult}
              onPass={onPassEvaluation}
              onReview={onReviewEvaluation}
            />
          ) : null}

          {evaluationResult === "passed" ? (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const currentIndex = module.levels.findIndex((level) => level.id === activeLevel.id);
                  const nextLevel = module.levels[currentIndex + 1];
                  if (nextLevel) onSelectLevel(module.id, nextLevel.id);
                }}
                disabled={!module.levels[module.levels.findIndex((level) => level.id === activeLevel.id) + 1]}
                className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:bg-slate-300 ${palette.button}`}
              >
                Ir al siguiente nivel
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

export function getDefaultModule() {
  return learningModules[0];
}
