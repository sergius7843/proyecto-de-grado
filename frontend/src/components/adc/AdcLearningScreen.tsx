import { AlertTriangle, ArrowRight, CheckCircle2, Cpu, FlaskConical, Lock, SlidersHorizontal, Target } from "lucide-react";
import { useEffect, useState } from "react";
import { adcModule, getAdcLevel } from "../../content/adc";
import { getPins } from "../../services/practiceApi";
import type { AdcLearningState, Esp32Pin, LevelId, ModuleId, SessionState } from "../../types/session";
import { InstructionalConceptSection } from "../learning/InstructionalConceptSection";
import { FormativeActivityPanel } from "../signals/FormativeActivityPanel";
import { AdcConversionExplorer, AdcResolutionExplorer } from "./AdcExplorers";
import { AdcPinSelector, getAdcPinMetadata, isAdc1PracticePin } from "./AdcPinSelector";

type AdcLearningScreenProps = {
  session: SessionState;
  onSelectLevel: (moduleId: ModuleId, levelId: LevelId) => void;
  onSelectPin: (pinId: string) => void;
  onUpdateAdcState: (updates: Partial<AdcLearningState>) => void;
  onStartLevel: (moduleId: ModuleId, levelId: LevelId) => void;
  onRecordAttempt: (moduleId: ModuleId, levelId: LevelId, correct: boolean, misconceptionId?: string) => void;
  onCompleteLevel: (moduleId: ModuleId, levelId: LevelId, withSupport: boolean) => void;
  onOpenPractice: (practiceId: string, initialParameters?: Record<string, unknown>) => void;
};

export function AdcLearningScreen({ session, onSelectLevel, onSelectPin, onUpdateAdcState, onStartLevel, onRecordAttempt, onCompleteLevel, onOpenPractice }: AdcLearningScreenProps) {
  const level = getAdcLevel(session.activeLevel) ?? adcModule.levels[0];
  const [pins, setPins] = useState<Esp32Pin[]>([]);
  const [pinError, setPinError] = useState(false);
  const [introducedLevels, setIntroducedLevels] = useState<Record<string, boolean>>({});
  const progress = session.levelProgress[`adc-${level.id}`];
  const completed = progress?.status === "completed" || progress?.status === "completed_with_support";
  const selectedPin = pins.find((pin) => pin.id === session.selectedPinId);
  const selectedMetadata = getAdcPinMetadata(selectedPin);
  const adc1Selected = isAdc1PracticePin(selectedPin);
  const introductionComplete = level.id === "A3" || Boolean(introducedLevels[level.id]);

  useEffect(() => {
    onStartLevel("adc", level.id);
  }, [level.id, onStartLevel]);

  useEffect(() => {
    let ignore = false;
    getPins().then((items) => {
      if (!ignore) { setPins(items); setPinError(false); }
    }).catch(() => {
      if (!ignore) setPinError(true);
    });
    return () => { ignore = true; };
  }, []);

  function selectPin(pin: Esp32Pin) {
    onSelectPin(pin.id);
  }

  function openPractice() {
    const pin = level.id === "A3" ? selectedPin?.gpio : 34;
    if (pin === undefined || (level.id === "A3" && !adc1Selected)) return;
    onOpenPractice("adc_potentiometer_read_basic", {
      pin,
      resolution_bits: level.id === "A1" ? 12 : session.adcLearning.resolutionBits,
      attenuation: "ADC_ATTEN_DB_11",
      normalized_input: session.adcLearning.normalizedInput,
      ...(level.id === "A3" && selectedMetadata ? { adc_unit: selectedMetadata.unit, adc_channel: selectedMetadata.channel } : {})
    });
  }

  const nextLevel = level.id === "A1" ? "A2" : level.id === "A2" ? "A3" : "P1";
  const nextModule: ModuleId = level.id === "A3" ? "pwm" : "adc";

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-lab-adcSoft bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-lab-adc"><SlidersHorizontal size={21} aria-hidden="true" /><p className="text-sm font-semibold uppercase tracking-[0.08em]">ADC · {level.id}</p></div>
            <h2 className="mt-2 text-2xl font-semibold text-text-primary">{level.title}</h2>
            <div className="mt-3 flex max-w-4xl items-start gap-2 text-sm leading-6 text-text-secondary"><Target size={17} className="mt-1 shrink-0 text-lab-adc" aria-hidden="true" /><p>{level.observableObjective}</p></div>
          </div>
          {completed ? <span className="inline-flex items-center gap-2 rounded-full bg-lab-successSoft px-3 py-1 text-xs font-semibold text-lab-success"><CheckCircle2 size={15} aria-hidden="true" />{progress.status === "completed_with_support" ? "Completado con apoyo" : "Completado"}</span> : null}
        </div>
        <div className="mt-5 grid gap-2 md:grid-cols-3">
          {adcModule.levels.map((item) => {
            const unlocked = session.mode === "teacher" || (session.unlockedLevels.adc ?? ["A1"]).includes(item.id);
            return <button key={item.id} type="button" onClick={() => unlocked && onSelectLevel("adc", item.id)} disabled={!unlocked} className={`rounded-xl border p-3 text-left text-sm transition ${item.id === level.id ? "border-lab-adc bg-lab-adcSoft" : unlocked ? "border-border-soft bg-app-subtle" : "border-border-soft bg-app-muted text-text-muted"}`}><span className="flex items-center gap-2 font-semibold">{!unlocked ? <Lock size={15} aria-hidden="true" /> : null}{item.id} · {item.shortTitle}</span></button>;
          })}
        </div>
      </section>

      <section className="rounded-lg border border-border-soft bg-app-subtle p-4"><p className="text-sm font-semibold text-text-primary">Qué aprenderás</p><p className="mt-1 text-sm text-text-secondary">{level.openingQuestion}</p></section>

      {level.id === "A1" ? <AdcConversionExplorer state={session.adcLearning} onUpdate={onUpdateAdcState} onIntroductionComplete={() => setIntroducedLevels((current) => ({ ...current, A1: true }))} /> : null}
      {level.id === "A2" ? <AdcResolutionExplorer state={session.adcLearning} onUpdate={onUpdateAdcState} onIntroductionComplete={() => setIntroducedLevels((current) => ({ ...current, A2: true }))} /> : null}
      {level.id === "A3" ? (
        <div className="space-y-4">
          <AdcPinSelector pins={pins} selectedPinId={session.selectedPinId} onSelectPin={selectPin} />
          <section className="rounded-lg border border-lab-adcSoft bg-lab-adcSoft p-5">
            <div className="flex items-center gap-2 text-lab-adc"><Cpu size={19} aria-hidden="true" /><h3 className="font-semibold text-text-primary">Relación obtenida del catálogo</h3></div>
            {adc1Selected && selectedPin && selectedMetadata ? (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-center font-semibold text-text-primary"><span className="rounded-lg bg-white px-4 py-3">GPIO{selectedPin.gpio}</span><ArrowRight className="text-lab-adc" aria-hidden="true" /><span className="rounded-lg bg-white px-4 py-3">{selectedMetadata.unit}</span><ArrowRight className="text-lab-adc" aria-hidden="true" /><span className="rounded-lg bg-white px-4 py-3 font-mono">{selectedMetadata.macro}</span></div>
            ) : <p className="mt-3 text-sm leading-6 text-text-secondary">Selecciona un punto ADC1 para visualizar GPIO, unidad y canal interno sin confundir sus identificadores.</p>}
          </section>
        </div>
      ) : null}

      {introductionComplete ? (
        <>
          {pinError ? <div className="flex items-start gap-2 rounded-lg border border-lab-warningSoft bg-lab-warningSoft p-4 text-sm text-text-secondary"><AlertTriangle size={18} className="mt-1 shrink-0 text-lab-warning" aria-hidden="true" /><p>No se pudo cargar el catálogo de pines. El contenido sigue disponible, pero A3 y la práctica requieren recuperar `/api/pins`.</p></div> : null}

          <InstructionalConceptSection levelId={level.id} concepts={level.essentialConcepts} />
          <InstructionalConceptSection levelId={level.id} concepts={level.essentialConcepts} observationSummary={level.observationSummary} showObservation />

          <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
            <div className="flex items-center gap-2 text-lab-adc"><FlaskConical size={19} aria-hidden="true" /><h3 className="font-semibold text-text-primary">Aplicación y práctica de potenciómetro</h3></div>
            <p className="mt-2 text-sm leading-6 text-text-secondary">
              {level.id === "A1" ? "La configuración técnica permanece preestablecida para centrarte en entrada → conversión → lectura." : level.id === "A2" ? `La resolución seleccionada (${session.adcLearning.resolutionBits} bits) se transfiere al visual, la validación, el código y el Asistente.` : "El pin ADC1, su canal, la resolución y la entrada se transfieren al configurador y a la trazabilidad."}
            </p>
            {level.id === "A3" && !adc1Selected ? <p className="mt-3 rounded-lg bg-lab-warningSoft p-3 text-sm text-text-secondary">Selecciona primero un pin ADC1 compatible en el pinout.</p> : null}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="button" disabled={level.id === "A3" && !adc1Selected} onClick={openPractice} className="inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">Abrir práctica ADC <ArrowRight size={16} aria-hidden="true" /></button>
              {level.id === "A1" ? <span className="text-xs text-text-muted">Configuración técnica preestablecida</span> : level.id === "A2" ? <span className="text-xs text-text-muted">Pin técnico preconfigurado: GPIO34</span> : null}
            </div>
            <p className="mt-3 text-xs leading-5 text-text-muted">La ejecución física y el flashing continúan siendo manuales. La lectura mostrada es representativa, no una calibración exacta en voltios.</p>
          </section>

          <FormativeActivityPanel key={level.id} activities={level.activities} conceptSectionId={`concept-${level.id}`} pins={pins} selectedPinId={session.selectedPinId} onSelectPin={selectPin} onAttempt={(correct, misconceptionId) => onRecordAttempt("adc", level.id, correct, misconceptionId)} onComplete={(withSupport) => onCompleteLevel("adc", level.id, withSupport)} />

          {completed ? <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-lab-successSoft bg-lab-successSoft p-5"><div><p className="font-semibold text-text-primary">Nivel {level.id} completado</p><p className="mt-1 text-sm text-text-secondary">{level.id === "A3" ? "Siguiente bloque de la ruta: PWM P1." : `Ya puedes continuar a ${nextLevel}.`}</p></div><button type="button" onClick={() => onSelectLevel(nextModule, nextLevel)} className="inline-flex h-10 items-center gap-2 rounded-lg bg-lab-success px-4 text-sm font-semibold text-white">{level.id === "A3" ? "Continuar a PWM P1" : `Continuar a ${nextLevel}`}<ArrowRight size={16} aria-hidden="true" /></button></section> : null}
        </>
      ) : (
        <section className="rounded-lg border border-lab-infoSoft bg-lab-infoSoft p-4 text-sm leading-6 text-text-secondary">Completa la interacción introductoria de arriba para continuar con la explicación y las actividades.</section>
      )}
    </div>
  );
}
