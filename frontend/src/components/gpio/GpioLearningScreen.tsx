import { AlertTriangle, ArrowRight, CheckCircle2, CircuitBoard, FlaskConical, Lock, Target } from "lucide-react";
import { useEffect, useState } from "react";
import { getGpioLevel, gpioModule } from "../../content/gpio";
import { getPins } from "../../services/practiceApi";
import type { GpioLearningState, LevelId, ModuleId, SessionState, Esp32Pin } from "../../types/session";
import { InstructionalConceptSection } from "../learning/InstructionalConceptSection";
import { FormativeActivityPanel } from "../signals/FormativeActivityPanel";
import { GpioDirectionExplorer, GpioInputExplorer, GpioLogicExplorer } from "./GpioExplorers";
import { GpioPinSelector, isPinCompatibleForGpio } from "./GpioPinSelector";

type GpioLearningScreenProps = {
  session: SessionState;
  onSelectLevel: (moduleId: ModuleId, levelId: LevelId) => void;
  onSelectPin: (pinId: string) => void;
  onUpdateGpioState: (updates: Partial<GpioLearningState>) => void;
  onStartLevel: (moduleId: ModuleId, levelId: LevelId) => void;
  onRecordAttempt: (moduleId: ModuleId, levelId: LevelId, correct: boolean, misconceptionId?: string) => void;
  onCompleteLevel: (moduleId: ModuleId, levelId: LevelId, withSupport: boolean) => void;
  onOpenPractice: (practiceId: string, initialParameters?: Record<string, unknown>) => void;
};

function requiredCapabilityFor(levelId: string, state: GpioLearningState) {
  if (levelId === "G3") return "digitalInput" as const;
  if (levelId === "G2") return "digitalOutput" as const;
  return state.selectedMode === "output" ? "digitalOutput" as const : "digitalInput" as const;
}

export function GpioLearningScreen({
  session,
  onSelectLevel,
  onSelectPin,
  onUpdateGpioState,
  onStartLevel,
  onRecordAttempt,
  onCompleteLevel,
  onOpenPractice
}: GpioLearningScreenProps) {
  const level = getGpioLevel(session.activeLevel) ?? gpioModule.levels[0];
  const [pins, setPins] = useState<Esp32Pin[]>([]);
  const [pinError, setPinError] = useState(false);
  const progress = session.levelProgress[`gpio-${level.id}`];
  const completed = progress?.status === "completed" || progress?.status === "completed_with_support";
  const requiredCapability = requiredCapabilityFor(level.id, session.gpioLearning);
  const selectedPin = pins.find((pin) => pin.id === session.selectedPinId);
  const compatiblePin = isPinCompatibleForGpio(selectedPin, requiredCapability, level.id === "G3") ? selectedPin : undefined;

  useEffect(() => {
    onStartLevel("gpio", level.id);
  }, [level.id, onStartLevel]);

  useEffect(() => {
    let ignore = false;
    getPins()
      .then((items) => {
        if (!ignore) {
          setPins(items);
          setPinError(false);
        }
      })
      .catch(() => {
        if (!ignore) setPinError(true);
      });
    return () => { ignore = true; };
  }, []);

  function selectPin(pin: Esp32Pin) {
    onSelectPin(pin.id);
  }

  function openPractice(kind: "led" | "button" | "pullup") {
    if (selectedPin?.gpio === undefined) return;
    if (kind === "led") {
      onOpenPractice("gpio_led_output_basic", {
        pin: selectedPin.gpio,
        initial_state: session.gpioLearning.gpioState,
        delay_ms: 1000,
        ...(level.id === "G2" ? { connection_type: session.gpioLearning.connectionType } : {})
      });
      return;
    }
    onOpenPractice(kind === "pullup" ? "gpio_button_input_pullup" : "gpio_button_input_basic", {
      pin: selectedPin.gpio,
      input_mode: kind === "pullup" ? "INPUT_PULLUP" : "INPUT",
      button_state: session.gpioLearning.buttonState
    });
  }

  const nextLevel = level.id === "G1" ? "G2" : level.id === "G2" ? "G3" : "A1";
  const nextModule: ModuleId = level.id === "G3" ? "adc" : "gpio";

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-lab-gpioSoft bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-lab-gpio">
              <CircuitBoard size={21} aria-hidden="true" />
              <p className="text-sm font-semibold uppercase tracking-[0.08em]">GPIO · {level.id}</p>
            </div>
            <h2 className="mt-2 text-2xl font-semibold text-text-primary">{level.title}</h2>
            <div className="mt-3 flex max-w-4xl items-start gap-2 text-sm leading-6 text-text-secondary">
              <Target size={17} className="mt-1 shrink-0 text-lab-gpio" aria-hidden="true" />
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
        <div className="mt-5 grid gap-2 md:grid-cols-3">
          {gpioModule.levels.map((item) => {
            const unlocked = session.mode === "teacher" || (session.unlockedLevels.gpio ?? ["G1"]).includes(item.id);
            return (
              <button key={item.id} type="button" onClick={() => unlocked && onSelectLevel("gpio", item.id)} disabled={!unlocked} className={`rounded-xl border p-3 text-left text-sm transition ${item.id === level.id ? "border-lab-gpio bg-lab-gpioSoft" : unlocked ? "border-border-soft bg-app-subtle" : "border-border-soft bg-app-muted text-text-muted"}`}>
                <span className="flex items-center gap-2 font-semibold">{!unlocked ? <Lock size={15} aria-hidden="true" /> : null}{item.id} · {item.shortTitle}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg border border-border-soft bg-app-subtle p-4">
        <p className="text-sm font-semibold text-text-primary">Qué aprenderás</p>
        <p className="mt-1 text-sm text-text-secondary">{level.openingQuestion}</p>
      </section>

      <InstructionalConceptSection levelId={level.id} concepts={level.essentialConcepts} />

      {level.id === "G1" ? (
        <GpioDirectionExplorer state={session.gpioLearning} pinNumber={compatiblePin?.gpio} onUpdate={onUpdateGpioState} />
      ) : null}

      <GpioPinSelector
        pins={pins}
        requiredCapability={requiredCapability}
        requireInternalPullup={level.id === "G3"}
        selectedPinId={session.selectedPinId}
        onSelectPin={selectPin}
      />
      {pinError ? (
        <div className="flex items-start gap-2 rounded-lg border border-lab-warningSoft bg-lab-warningSoft p-4 text-sm text-text-secondary">
          <AlertTriangle size={18} className="mt-1 shrink-0 text-lab-warning" aria-hidden="true" />
          <p>No se pudo cargar el catálogo técnico de pines. El contenido y las actividades siguen disponibles; intenta nuevamente antes de abrir una práctica.</p>
        </div>
      ) : null}

      {level.id === "G2" ? (
        <GpioLogicExplorer state={session.gpioLearning} pinNumber={compatiblePin?.gpio} onUpdate={onUpdateGpioState} />
      ) : level.id === "G3" ? (
        <GpioInputExplorer state={session.gpioLearning} pinNumber={compatiblePin?.gpio} onUpdate={onUpdateGpioState} />
      ) : null}

      <InstructionalConceptSection levelId={level.id} concepts={level.essentialConcepts} observationSummary={level.observationSummary} showObservation />

      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="flex items-center gap-2 text-lab-gpio">
          <FlaskConical size={19} aria-hidden="true" />
          <h3 className="font-semibold text-text-primary">Aplicación y práctica configurable</h3>
        </div>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          La selección del pin y los controles del nivel se transfieren al configurador y a la vista previa de código. La ejecución física continúa siendo manual porque el proyecto no incluye flashing automatizado.
        </p>
        {!compatiblePin ? <p className="mt-3 rounded-lg bg-lab-warningSoft p-3 text-sm text-text-secondary">Selecciona primero un pin compatible y sin restricciones en el pinout.</p> : null}
        <div className="mt-4 flex flex-wrap gap-2">
          {level.id === "G1" ? (
            <>
              <button type="button" disabled={!isPinCompatibleForGpio(selectedPin, "digitalOutput")} onClick={() => openPractice("led")} className="inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">LED como salida <ArrowRight size={16} aria-hidden="true" /></button>
              <button type="button" disabled={!isPinCompatibleForGpio(selectedPin, "digitalInput")} onClick={() => openPractice("button")} className="inline-flex h-10 items-center gap-2 rounded-lg border border-lab-primary bg-white px-4 text-sm font-semibold text-lab-primary disabled:cursor-not-allowed disabled:border-border-soft disabled:text-text-muted">Pulsador como entrada <ArrowRight size={16} aria-hidden="true" /></button>
            </>
          ) : level.id === "G2" ? (
            <button type="button" disabled={!compatiblePin} onClick={() => openPractice("led")} className="inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">Abrir práctica LED <ArrowRight size={16} aria-hidden="true" /></button>
          ) : (
            <button type="button" disabled={!compatiblePin} onClick={() => openPractice("pullup")} className="inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">Pulsador con INPUT_PULLUP <ArrowRight size={16} aria-hidden="true" /></button>
          )}
        </div>
      </section>

      <FormativeActivityPanel
        key={level.id}
        activities={level.activities}
        conceptSectionId={`concept-${level.id}`}
        pins={pins}
        selectedPinId={session.selectedPinId}
        onSelectPin={selectPin}
        onAttempt={(correct, misconceptionId) => onRecordAttempt("gpio", level.id, correct, misconceptionId)}
        onComplete={(withSupport) => onCompleteLevel("gpio", level.id, withSupport)}
      />

      {completed ? (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-lab-successSoft bg-lab-successSoft p-5">
          <div>
            <p className="font-semibold text-text-primary">Nivel {level.id} completado</p>
            <p className="mt-1 text-sm text-text-secondary">{level.id === "G3" ? "Siguiente bloque de la ruta: conversión ADC." : `Ya puedes continuar a ${nextLevel}.`}</p>
          </div>
          <button type="button" onClick={() => onSelectLevel(nextModule, nextLevel)} className="inline-flex h-10 items-center gap-2 rounded-lg bg-lab-success px-4 text-sm font-semibold text-white">
            {level.id === "G3" ? "Continuar a ADC" : `Continuar a ${nextLevel}`}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </section>
      ) : null}
    </div>
  );
}
