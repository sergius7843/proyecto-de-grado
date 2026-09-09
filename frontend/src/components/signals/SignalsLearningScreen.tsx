import { ArrowRight, CheckCircle2, Lock, Radio, Target } from "lucide-react";
import { useEffect, useState } from "react";
import { getSignalsLevel, signalsModule } from "../../content/signals";
import type { LevelId, ModuleId, SessionState } from "../../types/session";
import { InstructionalConceptSection } from "../learning/InstructionalConceptSection";
import { FormativeActivityPanel } from "./FormativeActivityPanel";
import { DigitalAnalogExplorer, PhysicalToDigitalDemo } from "./SignalExplorers";

type SignalsLearningScreenProps = {
  session: SessionState;
  onSelectLevel: (moduleId: ModuleId, levelId: LevelId) => void;
  onStartLevel: (moduleId: ModuleId, levelId: LevelId) => void;
  onRecordAttempt: (moduleId: ModuleId, levelId: LevelId, correct: boolean, misconceptionId?: string) => void;
  onCompleteLevel: (moduleId: ModuleId, levelId: LevelId, withSupport: boolean) => void;
};

export function SignalsLearningScreen({ session, onSelectLevel, onStartLevel, onRecordAttempt, onCompleteLevel }: SignalsLearningScreenProps) {
  const level = getSignalsLevel(session.activeLevel) ?? signalsModule.levels[0];
  const [digitalState, setDigitalState] = useState<"LOW" | "HIGH">("LOW");
  const [analogVoltage, setAnalogVoltage] = useState(1.7);
  const [physicalVoltage, setPhysicalVoltage] = useState(2.2);
  const progress = session.levelProgress[`signals-${level.id}`];
  const completed = progress?.status === "completed" || progress?.status === "completed_with_support";

  useEffect(() => {
    onStartLevel("signals", level.id);
  }, [level.id, onStartLevel]);

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-lab-infoSoft bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-lab-info">
              <Radio size={21} aria-hidden="true" />
              <p className="text-sm font-semibold uppercase tracking-[0.08em]">Bloque introductorio · {level.id}</p>
            </div>
            <h2 className="mt-2 text-2xl font-semibold text-text-primary">{level.title}</h2>
            <div className="mt-3 flex items-start gap-2 text-sm leading-6 text-text-secondary">
              <Target size={17} className="mt-1 shrink-0 text-lab-info" aria-hidden="true" />
              <p>{level.observableObjective}</p>
            </div>
          </div>
          {completed ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-lab-successSoft px-3 py-1 text-xs font-semibold text-lab-success">
              <CheckCircle2 size={15} aria-hidden="true" />
              {progress.status === "completed_with_support" ? "Completado con apoyo" : "Completado"}
            </span>
          ) : null}
        </div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {signalsModule.levels.map((item) => {
            const unlocked = session.mode === "teacher" || (session.unlockedLevels.signals ?? ["S1"]).includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => unlocked && onSelectLevel("signals", item.id)}
                disabled={!unlocked}
                className={`rounded-xl border p-3 text-left text-sm transition ${item.id === level.id ? "border-lab-info bg-lab-infoSoft" : unlocked ? "border-border-soft bg-app-subtle" : "border-border-soft bg-app-muted text-text-muted"}`}
              >
                <span className="flex items-center gap-2 font-semibold">{!unlocked ? <Lock size={15} aria-hidden="true" /> : null}{item.id} · {item.shortTitle}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg border border-border-soft bg-app-subtle p-4">
        <p className="text-sm font-semibold text-text-primary">Antes de leer una explicación, prueba los controles.</p>
        <p className="mt-1 text-sm text-text-secondary">{level.openingQuestion}</p>
      </section>

      <InstructionalConceptSection levelId={level.id} concepts={level.essentialConcepts} />

      {level.id === "S1" ? (
        <DigitalAnalogExplorer digitalState={digitalState} analogVoltage={analogVoltage} onDigitalStateChange={setDigitalState} onAnalogVoltageChange={setAnalogVoltage} />
      ) : (
        <PhysicalToDigitalDemo voltage={physicalVoltage} onVoltageChange={setPhysicalVoltage} />
      )}

      <InstructionalConceptSection
        levelId={level.id}
        concepts={level.essentialConcepts}
        observationSummary={level.observationSummary}
        showObservation
      />

      <FormativeActivityPanel
        key={level.id}
        activities={level.activities}
        conceptSectionId={`concept-${level.id}`}
        onAttempt={(correct, misconceptionId) => onRecordAttempt("signals", level.id, correct, misconceptionId)}
        onComplete={(withSupport) => onCompleteLevel("signals", level.id, withSupport)}
      />

      {completed ? (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-lab-successSoft bg-lab-successSoft p-5">
          <div>
            <p className="font-semibold text-text-primary">Nivel {level.id} completado</p>
            <p className="mt-1 text-sm text-text-secondary">{level.id === "S1" ? "Ya puedes interpretar la relación entre una señal física y su representación." : "Siguiente bloque de la ruta: GPIO."}</p>
          </div>
          <button
            type="button"
            onClick={() => level.id === "S1" ? onSelectLevel("signals", "S2") : onSelectLevel("gpio", "G1")}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-lab-success px-4 text-sm font-semibold text-white"
          >
            {level.id === "S1" ? "Continuar a S2" : "Continuar a GPIO"}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </section>
      ) : null}
    </div>
  );
}
