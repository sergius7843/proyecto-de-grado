import { AlertTriangle, ArrowLeft, Boxes, Code2, FlaskConical, RotateCcw, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { previewCode } from "../../services/codegenApi";
import { logEvidence } from "../../services/evidenceApi";
import { getPins, getPractice, validatePractice } from "../../services/practiceApi";
import type { CodeTraceItem, GeneratedFile, PracticeDefinition, PracticeValidationResult } from "../../types/practice";
import type { AdcResolutionBits, Esp32Pin, LevelId, PwmResolutionBits } from "../../types/session";
import { AdcPinSelector, getAdcPinMetadata } from "../adc/AdcPinSelector";
import { AdcPracticeVisual } from "../adc/AdcPracticeVisual";
import { clampNormalizedInput } from "../adc/adcLogic";
import { GpioPinSelector } from "../gpio/GpioPinSelector";
import { GpioInputPracticeVisual } from "../visuals/GpioInputPracticeVisual";
import { VisualBlockRenderer } from "../visuals/VisualBlockRenderer";
import { PwmPinSelector } from "../pwm/PwmPinSelector";
import { PwmIntegratedPracticeVisual, PwmPracticeVisual } from "../pwm/PwmPracticeVisual";
import { adcInputToDuty, clampDuty, clampFrequency } from "../pwm/pwmLogic";
import { CodePreviewer } from "./CodePreviewer";
import { ConfigToCodeTrace } from "./ConfigToCodeTrace";
import { PracticeCircuitDiagram } from "./CircuitDiagrams";
import { EspIdfBuildFlashPanel } from "./EspIdfBuildFlashPanel";
import { ParameterField } from "./ParameterField";
import { PracticeValidationPanel } from "./PracticeValidationPanel";
import { observationForPractice, practiceUsesSerialMonitor } from "./practicePhysicalConfig";

type PracticeConfiguratorProps = {
  selectedPracticeId?: string;
  instructionalLevel: LevelId;
  parameters: Record<string, unknown>;
  validationResult?: PracticeValidationResult;
  generatedFiles?: GeneratedFile[];
  codeTrace?: CodeTraceItem[];
  lastGeneratedAt?: string;
  onBack: () => void;
  onUpdateParameter: (key: string, value: unknown) => void;
  onSetValidation: (validation: PracticeValidationResult) => void;
  onSetGeneratedCode: (files: GeneratedFile[], trace: CodeTraceItem[], validation: PracticeValidationResult) => void;
};

function visualTypeFor(practice?: PracticeDefinition) {
  if (!practice) return "digital";
  if (practice.peripheral === "adc") return "analog";
  if (practice.peripheral === "pwm") return "pwm";
  return "digital";
}

function defaultParametersFor(practice: PracticeDefinition) {
  return Object.fromEntries(
    practice.parameters
      .filter((parameter) => parameter.default !== undefined)
      .map((parameter) => [parameter.id, parameter.default])
  );
}

export function PracticeConfigurator({
  selectedPracticeId,
  instructionalLevel,
  parameters,
  validationResult,
  generatedFiles,
  codeTrace,
  lastGeneratedAt,
  onBack,
  onUpdateParameter,
  onSetValidation,
  onSetGeneratedCode
}: PracticeConfiguratorProps) {
  const [practice, setPractice] = useState<PracticeDefinition | null>(null);
  const [pins, setPins] = useState<Esp32Pin[]>([]);
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedPracticeId) return;
    let ignore = false;

    async function loadPractice() {
      try {
        setLoading(true);
        const [practiceDetail, backendPins] = await Promise.all([getPractice(selectedPracticeId!), getPins()]);
        if (ignore) return;
        setPractice(practiceDetail);
        setPins(backendPins);
        setError(null);

        const defaults = defaultParametersFor(practiceDetail);
        Object.entries(defaults).forEach(([key, value]) => {
          if (parameters[key] === undefined) onUpdateParameter(key, value);
        });
        if (practiceDetail.peripheral === "adc" || practiceDetail.id === "pwm_adc_led_control") {
          const adcParameter = practiceDetail.id === "pwm_adc_led_control" ? "adc_pin" : "pin";
          const configuredPin = backendPins.find((pin) => pin.gpio === Number(parameters[adcParameter] ?? defaults[adcParameter]));
          const metadata = getAdcPinMetadata(configuredPin);
          if (metadata) {
            onUpdateParameter("adc_unit", metadata.unit);
            onUpdateParameter("adc_channel", metadata.channel);
          }
        }
      } catch {
        if (ignore) return;
        setError("No se pudo cargar la práctica. Intenta nuevamente en unos momentos.");
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadPractice();
    return () => {
      ignore = true;
    };
  }, [selectedPracticeId]);

  const completedParameters = useMemo(() => {
    if (!practice) return parameters;
    return { ...defaultParametersFor(practice), ...parameters };
  }, [parameters, practice]);

  async function handleValidate() {
    if (!practice) return;
    try {
      setValidating(true);
      const result = await validatePractice(practice.id, completedParameters);
      onSetValidation(result);
      logEvidence({
        event_type: result.status === "error" ? "validation_error" : result.status === "warning" ? "validation_warning" : "validation_valid",
        mode: "student",
        module: practice.peripheral,
        level: practice.peripheral === "adc" || practice.peripheral === "pwm" ? instructionalLevel : practice.level,
        practice_id: practice.id,
        selected_parameters: result.normalized_parameters,
        validation_status: result.status,
        difficulty_tags: result.status === "error" ? ["selects_invalid_pin"] : []
      }).catch(() => undefined);
      setError(null);
    } catch {
      setError("No se pudo validar la configuración. Intenta nuevamente.");
    } finally {
      setValidating(false);
    }
  }

  async function handleGenerate() {
    if (!practice) return;
    try {
      setGenerating(true);
      const response = await previewCode(practice.id, completedParameters);
      onSetValidation(response.validation);
      if (response.validation.can_generate) {
        onSetGeneratedCode(response.files, response.trace, response.validation);
        logEvidence({
          event_type: "code_generated",
          mode: "student",
          module: practice.peripheral,
          level: practice.peripheral === "adc" || practice.peripheral === "pwm" ? instructionalLevel : practice.level,
          practice_id: practice.id,
          selected_parameters: response.validation.normalized_parameters,
          validation_status: response.validation.status,
          generated_code: true,
          difficulty_tags: response.validation.status === "warning" ? ["accepted_warning"] : []
        }).catch(() => undefined);
      }
      setError(null);
    } catch {
      setError("No se pudo generar la vista previa. Intenta nuevamente.");
    } finally {
      setGenerating(false);
    }
  }

  if (!selectedPracticeId) {
    return (
      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <h2 className="text-xl font-semibold text-text-primary">Sin práctica seleccionada</h2>
        <p className="mt-2 text-sm text-text-secondary">Vuelve al catálogo y selecciona una práctica guiada.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Volver al catálogo
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-lab-primary">
              <FlaskConical size={21} aria-hidden="true" />
              <p className="text-sm font-semibold uppercase tracking-[0.08em]">Configuración guiada</p>
            </div>
            <h2 className="text-2xl font-semibold text-text-primary">{practice?.title ?? "Cargando práctica..."}</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">
              {practice?.description ?? "Preparando parámetros de la práctica seleccionada."}
            </p>
            {practice ? (
              <div className="mt-4 rounded-xl border border-border-soft bg-app-subtle p-4">
                <div className="flex items-center gap-2 text-lab-primary"><Boxes size={18} aria-hidden="true" /><h3 className="text-sm font-semibold text-text-primary">Materiales necesarios</h3></div>
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Materiales necesarios para la práctica">
                  {practice.required_components.map((component) => <li key={component} className="rounded-full border border-border-soft bg-white px-3 py-1 text-xs font-medium text-text-secondary">{component}</li>)}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {error ? (
        <section className="rounded-lg border border-lab-warningSoft bg-lab-warningSoft p-4">
          <div className="mb-2 flex items-center gap-2 text-lab-warning">
            <AlertTriangle size={18} aria-hidden="true" />
            <h3 className="font-semibold text-text-primary">Atención</h3>
          </div>
          <p className="text-sm leading-6 text-text-secondary">{error}</p>
        </section>
      ) : null}

      {practice ? (
        <PracticeCircuitDiagram practiceId={practice.id} parameters={completedParameters} />
      ) : null}

      <div className="grid min-w-0 gap-5 2xl:grid-cols-[360px_minmax(0,1fr)]">
        <section className="space-y-4">
          <div className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-semibold text-text-primary">Parámetros</h3>
              <button
                type="button"
                onClick={onBack}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-border-soft bg-white px-3 text-sm font-semibold text-text-secondary"
              >
                <ArrowLeft size={15} aria-hidden="true" />
                Catálogo
              </button>
            </div>

            {loading || !practice ? (
              <p className="text-sm text-text-secondary">Cargando parámetros...</p>
            ) : (
              <div className="space-y-4">
                {practice.peripheral === "adc" && instructionalLevel === "A1" ? (
                  <div className="rounded-lg border border-lab-adcSoft bg-lab-adcSoft p-3 text-sm leading-6 text-text-secondary">
                    La configuración técnica está preestablecida para centrar la actividad en la conversión.
                  </div>
                ) : null}
                {practice.id === "pwm_led_brightness_basic" && instructionalLevel === "P1" ? (
                  <div className="rounded-lg border border-lab-pwmSoft bg-lab-pwmSoft p-3 text-sm leading-6 text-text-secondary">
                    GPIO 18, 5000 Hz y 8 bits están preestablecidos. En P1 el único parámetro protagonista es el duty cycle.
                  </div>
                ) : null}
                {practice.parameters.map((parameter) => {
                  if (parameter.hidden) return null;
                  if (practice.peripheral === "adc" && instructionalLevel === "A1" && (parameter.id === "pin" || parameter.id === "resolution_bits")) return null;
                  if (practice.peripheral === "adc" && instructionalLevel === "A2" && parameter.id === "pin") return null;
                  if (practice.id === "pwm_led_brightness_basic" && instructionalLevel === "P1" && parameter.id !== "duty_percent") return null;
                  if (parameter.type === "adc_pin") {
                    const selectedPracticePin = pins.find((pin) => pin.gpio === Number(completedParameters[parameter.id]));
                    return (
                      <div key={parameter.id} className="space-y-2">
                        <AdcPinSelector
                          pins={pins}
                          selectedPinId={selectedPracticePin?.id}
                          onSelectPin={(pin) => {
                            const metadata = getAdcPinMetadata(pin);
                            onUpdateParameter(parameter.id, pin.gpio);
                            if (metadata) {
                              onUpdateParameter("adc_unit", metadata.unit);
                              onUpdateParameter("adc_channel", metadata.channel);
                            }
                          }}
                          compact
                        />
                        {parameter.help_text ? <p className="text-xs leading-5 text-text-muted">{parameter.help_text}</p> : null}
                      </div>
                    );
                  }
                  if (parameter.type === "pwm_pin") {
                    const selectedPracticePin = pins.find((pin) => pin.gpio === Number(completedParameters[parameter.id]));
                    return (
                      <div key={parameter.id} className="space-y-2">
                        <PwmPinSelector pins={pins} selectedPinId={selectedPracticePin?.id} onSelectPin={(pin) => onUpdateParameter(parameter.id, pin.gpio)} compact />
                        {parameter.help_text ? <p className="text-xs leading-5 text-text-muted">{parameter.help_text}</p> : null}
                      </div>
                    );
                  }
                  if (parameter.type === "gpio_input_pin" || parameter.type === "gpio_output_pin") {
                    const selectedPracticePin = pins.find((pin) => pin.gpio === Number(completedParameters[parameter.id]));
                    return (
                      <div key={parameter.id} className="space-y-2">
                        <GpioPinSelector
                          pins={pins}
                          requiredCapability={parameter.type === "gpio_output_pin" ? "digitalOutput" : "digitalInput"}
                          requireInternalPullup={practice.id === "gpio_button_input_pullup"}
                          selectedPinId={selectedPracticePin?.id}
                          onSelectPin={(pin) => onUpdateParameter(parameter.id, pin.gpio)}
                          compact
                        />
                        {parameter.help_text ? <p className="text-xs leading-5 text-text-muted">{parameter.help_text}</p> : null}
                      </div>
                    );
                  }
                  return (
                    <ParameterField
                      key={parameter.id}
                      parameter={parameter}
                      value={completedParameters[parameter.id]}
                      pins={pins}
                      onChange={onUpdateParameter}
                    />
                  );
                })}
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleValidate}
                disabled={!practice || validating}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-lab-primary bg-white px-4 text-sm font-semibold text-lab-primary disabled:cursor-not-allowed disabled:border-border-soft disabled:text-text-muted"
              >
                <ShieldCheck size={16} aria-hidden="true" />
                {validating ? "Validando..." : "Validar"}
              </button>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={!practice || generating || validationResult?.can_generate === false}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <Code2 size={16} aria-hidden="true" />
                {generating ? "Generando..." : "Generar vista previa"}
              </button>
              <button
                type="button"
                onClick={() => practice && Object.entries(defaultParametersFor(practice)).forEach(([key, value]) => onUpdateParameter(key, value))}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-border-soft bg-white px-4 text-sm font-semibold text-text-secondary"
              >
                <RotateCcw size={16} aria-hidden="true" />
                Restaurar
              </button>
            </div>
          </div>

          <PracticeValidationPanel validation={validationResult} loading={validating} />
        </section>

        <section className="min-w-0">
          {practice?.id === "pwm_adc_led_control" ? (
            <PwmIntegratedPracticeVisual
              normalizedInput={clampNormalizedInput(Number(completedParameters.normalized_input ?? 50))}
              adcResolutionBits={([9, 10, 11, 12].includes(Number(completedParameters.adc_resolution_bits)) ? Number(completedParameters.adc_resolution_bits) : 12) as AdcResolutionBits}
              pwmResolutionBits={([8, 10, 12].includes(Number(completedParameters.pwm_resolution_bits)) ? Number(completedParameters.pwm_resolution_bits) : 8) as PwmResolutionBits}
              frequencyHz={clampFrequency(Number(completedParameters.frequency_hz ?? 5000))}
              onInputChange={(value) => {
                onUpdateParameter("normalized_input", value);
                onUpdateParameter("duty_percent", adcInputToDuty(value));
              }}
            />
          ) : practice?.peripheral === "adc" ? (
            <AdcPracticeVisual
              normalizedInput={clampNormalizedInput(Number(completedParameters.normalized_input ?? 50))}
              resolutionBits={([9, 10, 11, 12].includes(Number(completedParameters.resolution_bits)) ? Number(completedParameters.resolution_bits) : 12) as AdcResolutionBits}
              onNormalizedInputChange={(value) => onUpdateParameter("normalized_input", value)}
              showScale={instructionalLevel !== "A1"}
            />
          ) : practice?.id === "pwm_led_brightness_basic" ? (
            <PwmPracticeVisual
              dutyPercent={clampDuty(Number(completedParameters.duty_percent ?? 50))}
              frequencyHz={clampFrequency(Number(completedParameters.frequency_hz ?? 5000))}
              resolutionBits={([8, 10, 12].includes(Number(completedParameters.resolution_bits)) ? Number(completedParameters.resolution_bits) : 8) as PwmResolutionBits}
              onDutyChange={(value) => onUpdateParameter("duty_percent", value)}
              showAdvanced={instructionalLevel !== "P1"}
            />
          ) : practice?.id === "gpio_button_input_basic" || practice?.id === "gpio_button_input_pullup" ? (
            <GpioInputPracticeVisual
              pinNumber={completedParameters.pin === undefined ? undefined : Number(completedParameters.pin)}
              useInternalPullup={practice.id === "gpio_button_input_pullup"}
              buttonState={completedParameters.button_state === "pressed" ? "pressed" : "free"}
              onButtonStateChange={(buttonState) => onUpdateParameter("button_state", buttonState)}
            />
          ) : (
            <VisualBlockRenderer
              type={visualTypeFor(practice ?? undefined)}
              digitalState={completedParameters.initial_state === "LOW" ? "LOW" : completedParameters.initial_state === "HIGH" ? "HIGH" : undefined}
              connectionType={completedParameters.connection_type === "active_low" ? "active_low" : completedParameters.connection_type === "active_high" ? "active_high" : undefined}
              onDigitalStateChange={(state) => onUpdateParameter("initial_state", state)}
            />
          )}
        </section>
      </div>

      <EspIdfBuildFlashPanel
        practiceId={practice?.id}
        parameters={completedParameters}
        validation={validationResult}
        showSerialMonitor={practiceUsesSerialMonitor(practice?.id)}
        observationText={observationForPractice(practice?.id)}
      />

      <CodePreviewer files={generatedFiles} />
      <ConfigToCodeTrace trace={practice?.id === "pwm_led_brightness_basic" && instructionalLevel === "P1" ? codeTrace?.filter((item) => item.parameter === "duty_percent") : codeTrace} />
      {lastGeneratedAt ? (
        <p className="text-right text-xs text-text-muted">Última generación: {new Date(lastGeneratedAt).toLocaleString()}</p>
      ) : null}
    </div>
  );
}
