import { ArrowRight, CheckCircle2, ClipboardCheck } from "lucide-react";
import { pwmModule } from "../../content/pwm";
import type { LevelId, Peripheral, SessionState } from "../../types/session";

type EvaluationScreenProps = {
  session: SessionState;
  onSelectLevel: (moduleId: Peripheral, levelId: LevelId, view?: "module" | "evaluations") => void;
  onPassEvaluation: (moduleId: Peripheral, levelId: LevelId) => void;
  onReviewEvaluation: (moduleId: Peripheral, levelId: LevelId) => void;
};

export function EvaluationScreen({ session, onSelectLevel }: EvaluationScreenProps) {
  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="mb-2 flex items-center gap-2 text-lab-primary"><ClipboardCheck size={21} aria-hidden="true" /><p className="text-sm font-semibold uppercase tracking-[0.08em]">Comprobaciones formativas</p></div>
        <h2 className="text-2xl font-semibold text-text-primary">Las actividades están integradas en cada nivel</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">La ruta nueva utiliza comprobaciones breves con feedback, segundo intento y continuación con apoyo. Las mini evaluaciones PWM I–III anteriores se conservan internamente, pero no compiten con P1–P3.</p>
      </section>
      <section className="grid gap-4 md:grid-cols-3">
        {pwmModule.levels.map((level) => {
          const status = session.levelProgress[`pwm-${level.id}`]?.status;
          const completed = status === "completed" || status === "completed_with_support";
          const unlocked = session.mode === "teacher" || session.unlockedLevels.pwm.includes(level.id);
          return (
            <article key={level.id} className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
              <div className="flex items-center justify-between gap-3"><span className="rounded-full bg-lab-pwmSoft px-3 py-1 text-xs font-semibold text-lab-pwm">PWM · {level.id}</span>{completed ? <CheckCircle2 size={18} className="text-lab-success" aria-hidden="true" /> : null}</div>
              <h3 className="mt-4 font-semibold text-text-primary">{level.shortTitle}</h3>
              <p className="mt-2 text-sm leading-6 text-text-secondary">{completed ? status === "completed_with_support" ? "Completado con apoyo." : "Completado." : unlocked ? "Disponible para trabajar." : "Completa primero el nivel anterior."}</p>
              <button type="button" disabled={!unlocked} onClick={() => onSelectLevel("pwm", level.id, "module")} className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">Abrir nivel<ArrowRight size={16} aria-hidden="true" /></button>
            </article>
          );
        })}
      </section>
    </div>
  );
}
