import { AlertTriangle, ArrowRight, CheckCircle2, FlaskConical, Lock, Target, Waves } from "lucide-react";
import { useEffect, useState } from "react";
import { getPwmLevel, pwmModule } from "../../content/pwm";
import { getPins } from "../../services/practiceApi";
import type { AdcLearningState, Esp32Pin, LevelId, ModuleId, PwmLearningState, SessionState } from "../../types/session";
import { getAdcPinMetadata, isAdc1PracticePin, AdcPinSelector } from "../adc/AdcPinSelector";
import { InstructionalConceptSection } from "../learning/InstructionalConceptSection";
import { FormativeActivityPanel } from "../signals/FormativeActivityPanel";
import { PwmDutyExplorer, PwmIntegrationExplorer, PwmParametersExplorer } from "./PwmExplorers";
import { isPwmPracticePin, PwmPinSelector } from "./PwmPinSelector";
import { adcInputToDuty } from "./pwmLogic";

type PwmLearningScreenProps = {
  session: SessionState;
  onSelectLevel: (moduleId: ModuleId, levelId: LevelId) => void;
  onSelectPin: (pinId: string) => void;
  onUpdatePwmState: (updates: Partial<PwmLearningState>) => void;
  onUpdateAdcState: (updates: Partial<AdcLearningState>) => void;
  onStartLevel: (moduleId: ModuleId, levelId: LevelId) => void;
  onRecordAttempt: (moduleId: ModuleId, levelId: LevelId, correct: boolean, misconceptionId?: string) => void;
  onCompleteLevel: (moduleId: ModuleId, levelId: LevelId, withSupport: boolean) => void;
  onOpenPractice: (practiceId: string, initialParameters?: Record<string, unknown>) => void;
};

export function PwmLearningScreen({ session, onSelectLevel, onSelectPin, onUpdatePwmState, onUpdateAdcState, onStartLevel, onRecordAttempt, onCompleteLevel, onOpenPractice }: PwmLearningScreenProps) {
  const level = getPwmLevel(session.activeLevel) ?? pwmModule.levels[0];
  const [pins, setPins] = useState<Esp32Pin[]>([]);
  const [pinError, setPinError] = useState(false);
  const [introducedLevels, setIntroducedLevels] = useState<Record<string, boolean>>({});
  const progress = session.levelProgress[`pwm-${level.id}`];
  const completed = progress?.status === "completed" || progress?.status === "completed_with_support";
  const pwmPin = pins.find((pin) => pin.id === session.pwmLearning.pwmPinId);
  const adcPin = pins.find((pin) => pin.id === session.pwmLearning.adcPinId);
  const adcMetadata = getAdcPinMetadata(adcPin);
  const validPwmPin = isPwmPracticePin(pwmPin);
  const validAdcPin = isAdc1PracticePin(adcPin);
  const introductionComplete = level.id !== "P1" || Boolean(introducedLevels.P1);

  useEffect(() => { onStartLevel("pwm", level.id); }, [level.id, onStartLevel]);
  useEffect(() => {
    if (level.id !== "P3") return;
    const mappedDuty = adcInputToDuty(session.adcLearning.normalizedInput);
    if (mappedDuty !== session.pwmLearning.dutyPercent) onUpdatePwmState({ dutyPercent: mappedDuty });
  }, [level.id, onUpdatePwmState, session.adcLearning.normalizedInput, session.pwmLearning.dutyPercent]);
  useEffect(() => {
    let ignore = false;
    getPins().then((items) => { if (!ignore) { setPins(items); setPinError(false); } }).catch(() => { if (!ignore) setPinError(true); });
    return () => { ignore = true; };
  }, []);

  function selectPwmPin(pin: Esp32Pin) { onUpdatePwmState({ pwmPinId: pin.id }); onSelectPin(pin.id); }
  function selectAdcPin(pin: Esp32Pin) { onUpdatePwmState({ adcPinId: pin.id }); onSelectPin(pin.id); }

  function openPractice() {
    if (level.id === "P3") {
      if (!validAdcPin || !validPwmPin || adcPin?.gpio === undefined || pwmPin?.gpio === undefined || !adcMetadata) return;
      onOpenPractice("pwm_adc_led_control", {
        adc_pin: adcPin.gpio,
        pwm_pin: pwmPin.gpio,
        adc_resolution_bits: session.adcLearning.resolutionBits,
        frequency_hz: session.pwmLearning.frequencyHz,
        pwm_resolution_bits: session.pwmLearning.resolutionBits,
        normalized_input: session.adcLearning.normalizedInput,
        duty_percent: adcInputToDuty(session.adcLearning.normalizedInput),
        adc_unit: adcMetadata.unit,
        adc_channel: adcMetadata.channel
      });
      return;
    }
    const pin = level.id === "P1" ? 18 : pwmPin?.gpio;
    if (pin === undefined || (level.id === "P2" && !validPwmPin)) return;
    onOpenPractice("pwm_led_brightness_basic", {
      pin,
      frequency_hz: level.id === "P1" ? 5000 : session.pwmLearning.frequencyHz,
      resolution_bits: level.id === "P1" ? 8 : session.pwmLearning.resolutionBits,
      duty_percent: session.pwmLearning.dutyPercent
    });
  }

  const nextLevel = level.id === "P1" ? "P2" : "P3";
  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-lab-pwmSoft bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-lab-pwm"><Waves size={21} aria-hidden="true" /><p className="text-sm font-semibold uppercase tracking-[0.08em]">PWM · {level.id}</p></div><h2 className="mt-2 text-2xl font-semibold text-text-primary">{level.title}</h2><div className="mt-3 flex max-w-4xl items-start gap-2 text-sm leading-6 text-text-secondary"><Target size={17} className="mt-1 shrink-0 text-lab-pwm" aria-hidden="true" /><p>{level.observableObjective}</p></div></div>{completed ? <span className="inline-flex items-center gap-2 rounded-full bg-lab-successSoft px-3 py-1 text-xs font-semibold text-lab-success"><CheckCircle2 size={15} aria-hidden="true" />{progress.status === "completed_with_support" ? "Completado con apoyo" : "Completado"}</span> : null}</div>
        <div className="mt-5 grid gap-2 md:grid-cols-3">{pwmModule.levels.map((item) => { const unlocked = session.mode === "teacher" || (session.unlockedLevels.pwm ?? ["P1"]).includes(item.id); return <button key={item.id} type="button" onClick={() => unlocked && onSelectLevel("pwm", item.id)} disabled={!unlocked} className={`rounded-xl border p-3 text-left text-sm transition ${item.id === level.id ? "border-lab-pwm bg-lab-pwmSoft" : unlocked ? "border-border-soft bg-app-subtle" : "border-border-soft bg-app-muted text-text-muted"}`}><span className="flex items-center gap-2 font-semibold">{!unlocked ? <Lock size={15} aria-hidden="true" /> : null}{item.id} · {item.shortTitle}</span></button>; })}</div>
      </section>

      <section className="rounded-lg border border-border-soft bg-app-subtle p-4"><p className="text-sm font-semibold text-text-primary">Qué aprenderás</p><p className="mt-1 text-sm text-text-secondary">{level.openingQuestion}</p></section>

      {level.id === "P1" ? <PwmDutyExplorer state={session.pwmLearning} onUpdate={onUpdatePwmState} onIntroductionComplete={() => setIntroducedLevels((current) => ({ ...current, P1: true }))} /> : level.id === "P2" ? <PwmParametersExplorer state={session.pwmLearning} onUpdate={onUpdatePwmState} /> : <PwmIntegrationExplorer adcState={session.adcLearning} pwmState={session.pwmLearning} onUpdateAdc={onUpdateAdcState} onUpdatePwm={onUpdatePwmState} />}

      {introductionComplete ? (
        <>
          {level.id === "P2" ? <PwmPinSelector pins={pins} selectedPinId={session.pwmLearning.pwmPinId} onSelectPin={selectPwmPin} /> : null}
          {level.id === "P3" ? <div className="grid gap-4 2xl:grid-cols-2"><AdcPinSelector pins={pins} selectedPinId={session.pwmLearning.adcPinId} onSelectPin={selectAdcPin} compact /><PwmPinSelector pins={pins} selectedPinId={session.pwmLearning.pwmPinId} onSelectPin={selectPwmPin} compact /></div> : null}
          {pinError ? <div className="flex items-start gap-2 rounded-lg border border-lab-warningSoft bg-lab-warningSoft p-4 text-sm text-text-secondary"><AlertTriangle size={18} className="mt-1 shrink-0 text-lab-warning" aria-hidden="true" /><p>No se pudo cargar `/api/pins`. El contenido permanece visible, pero la selección y la práctica necesitan el catálogo técnico.</p></div> : null}

          <InstructionalConceptSection levelId={level.id} concepts={level.essentialConcepts} />
          <InstructionalConceptSection levelId={level.id} concepts={level.essentialConcepts} observationSummary={level.observationSummary} showObservation />

          <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
            <div className="flex items-center gap-2 text-lab-pwm"><FlaskConical size={19} aria-hidden="true" /><h3 className="font-semibold text-text-primary">{level.id === "P3" ? "Práctica integradora: potenciómetro y LED" : "Práctica: LED controlado mediante PWM"}</h3></div>
            <p className="mt-2 text-sm leading-6 text-text-secondary">{level.id === "P1" ? "El pin, la frecuencia y la resolución permanecen preconfigurados; duty es el parámetro protagonista." : level.id === "P2" ? "El mismo pin, frecuencia, resolución y duty alimentan visualización, validación, código, trazabilidad y Asistente." : "La entrada ADC1 se adapta proporcionalmente al duty de la salida PWM. Ambos pines y todos los parámetros se validan antes de generar código."}</p>
            {level.id === "P2" && !validPwmPin ? <p className="mt-3 rounded-lg bg-lab-warningSoft p-3 text-sm text-text-secondary">Selecciona una salida PWM compatible.</p> : null}
            {level.id === "P3" && (!validAdcPin || !validPwmPin) ? <p className="mt-3 rounded-lg bg-lab-warningSoft p-3 text-sm text-text-secondary">Selecciona un pin ADC1 de entrada y un pin PWM de salida compatibles.</p> : null}
            <button type="button" disabled={(level.id === "P2" && !validPwmPin) || (level.id === "P3" && (!validAdcPin || !validPwmPin))} onClick={openPractice} className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">Abrir práctica {level.id}<ArrowRight size={16} aria-hidden="true" /></button>
            <p className="mt-3 text-xs leading-5 text-text-muted">La ejecución y el flashing continúan siendo manuales; la vista previa utiliza las plantillas ESP-IDF existentes.</p>
          </section>

          <FormativeActivityPanel key={level.id} activities={level.activities} conceptSectionId={`concept-${level.id}`} onAttempt={(correct, misconceptionId) => onRecordAttempt("pwm", level.id, correct, misconceptionId)} onComplete={(withSupport) => onCompleteLevel("pwm", level.id, withSupport)} />

          {completed ? level.id === "P3" ? <section className="rounded-lg border border-lab-successSoft bg-lab-successSoft p-5"><div className="flex items-center gap-2 text-lab-success"><CheckCircle2 size={20} aria-hidden="true" /><p className="font-semibold text-text-primary">Ruta principal completada</p></div><p className="mt-2 text-sm leading-6 text-text-secondary">Completaste Señales → GPIO → ADC → PWM. P3 cierra el contenido instruccional principal de esta versión.</p></section> : <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-lab-successSoft bg-lab-successSoft p-5"><div><p className="font-semibold text-text-primary">Nivel {level.id} completado</p><p className="mt-1 text-sm text-text-secondary">Ya puedes continuar a {nextLevel}.</p></div><button type="button" onClick={() => onSelectLevel("pwm", nextLevel)} className="inline-flex h-10 items-center gap-2 rounded-lg bg-lab-success px-4 text-sm font-semibold text-white">Continuar a {nextLevel}<ArrowRight size={16} aria-hidden="true" /></button></section> : null}
        </>
      ) : (
        <section className="rounded-lg border border-lab-infoSoft bg-lab-infoSoft p-4 text-sm leading-6 text-text-secondary">Completa la alternancia introductoria de arriba para continuar con PWM y las actividades.</section>
      )}
    </div>
  );
}
