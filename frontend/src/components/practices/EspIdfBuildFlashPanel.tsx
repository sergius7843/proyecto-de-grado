import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Circle,
  Cpu,
  LoaderCircle,
  RefreshCw,
  Upload,
  XCircle
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  buildEspIdfProject,
  flashEspIdfProject,
  getEspIdfPorts,
  getEspIdfStatus
} from "../../services/espIdfApi";
import type {
  EspIdfOperationResponse,
  EspIdfPortsResponse,
  EspIdfStatus,
  EspIdfStep,
  EspIdfWorkflowState
} from "../../types/espidf";
import type { PracticeValidationResult } from "../../types/practice";
import { SerialMonitorPanel } from "./SerialMonitorPanel";

type EspIdfBuildFlashPanelProps = {
  practiceId?: string;
  parameters: Record<string, unknown>;
  validation?: PracticeValidationResult;
  showSerialMonitor?: boolean;
  observationText?: string;
};

const defaultSteps: EspIdfStep[] = [
  { id: "project_prepared", label: "Proyecto preparado", status: "pending" },
  { id: "espidf_detected", label: "ESP-IDF detectado", status: "pending" },
  { id: "code_generated", label: "Código generado", status: "pending" },
  { id: "compilation_finished", label: "Compilación finalizada", status: "pending" }
];

function messageFromUnknown(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function activeSteps(state: EspIdfWorkflowState, result?: EspIdfOperationResponse | null) {
  if (result?.steps.length) return result.steps;
  if (state === "generating") {
    return defaultSteps;
  }
  if (state === "building") {
    return defaultSteps.map((step) => ({
      ...step,
      status: step.id === "compilation_finished" ? "pending" as const : "success" as const
    }));
  }
  return defaultSteps;
}

function StepIcon({ status, active }: { status: EspIdfStep["status"]; active: boolean }) {
  if (status === "success") return <CheckCircle2 size={17} className="text-lab-success" aria-hidden="true" />;
  if (status === "failed") return <XCircle size={17} className="text-lab-danger" aria-hidden="true" />;
  if (active) return <LoaderCircle size={17} className="animate-spin text-lab-primary" aria-hidden="true" />;
  return <Circle size={17} className="text-text-muted" aria-hidden="true" />;
}

export function EspIdfBuildFlashPanel({
  practiceId,
  parameters,
  validation,
  showSerialMonitor = false,
  observationText
}: EspIdfBuildFlashPanelProps) {
  const [environment, setEnvironment] = useState<EspIdfStatus | null>(null);
  const [environmentLoading, setEnvironmentLoading] = useState(true);
  const [portsResult, setPortsResult] = useState<EspIdfPortsResponse | null>(null);
  const [portsLoading, setPortsLoading] = useState(false);
  const [selectedPort, setSelectedPort] = useState("");
  const [state, setState] = useState<EspIdfWorkflowState>("idle");
  const [buildResult, setBuildResult] = useState<EspIdfOperationResponse | null>(null);
  const [flashResult, setFlashResult] = useState<EspIdfOperationResponse | null>(null);
  const [reusableJobId, setReusableJobId] = useState<string | undefined>();
  const [requestError, setRequestError] = useState<string | null>(null);

  const configurationSignature = useMemo(
    () => JSON.stringify([practiceId, parameters]),
    [parameters, practiceId]
  );

  async function refreshEnvironment() {
    try {
      setEnvironmentLoading(true);
      const result = await getEspIdfStatus();
      setEnvironment(result);
      setRequestError(null);
      return result;
    } catch (error) {
      setEnvironment(null);
      setRequestError(messageFromUnknown(error, "No se pudo consultar ESP-IDF."));
      return null;
    } finally {
      setEnvironmentLoading(false);
    }
  }

  async function refreshPorts() {
    try {
      setPortsLoading(true);
      const result = await getEspIdfPorts();
      setPortsResult(result);
      setSelectedPort((current) => {
        if (result.ports.some((port) => port.device === current)) return current;
        return result.ports[0]?.device ?? "";
      });
      setRequestError(null);
    } catch (error) {
      setPortsResult(null);
      setSelectedPort("");
      setRequestError(messageFromUnknown(error, "No se pudieron consultar los puertos serie."));
    } finally {
      setPortsLoading(false);
    }
  }

  useEffect(() => {
    refreshEnvironment();
  }, []);

  useEffect(() => {
    setState("idle");
    setBuildResult(null);
    setFlashResult(null);
    setPortsResult(null);
    setSelectedPort("");
    setRequestError(null);
  }, [configurationSignature]);

  useEffect(() => {
    setReusableJobId(undefined);
  }, [practiceId]);

  async function handleBuild() {
    if (!practiceId || !validation?.can_generate) return;
    setRequestError(null);
    setBuildResult(null);
    setFlashResult(null);
    setState("generating");

    const currentEnvironment = await refreshEnvironment();
    if (!currentEnvironment?.ready) {
      setState("build_failed");
      return;
    }

    try {
      setState("building");
      const result = await buildEspIdfProject(practiceId, parameters, reusableJobId);
      setBuildResult(result);
      if (result.job_id) setReusableJobId(result.job_id);
      if (result.success) {
        setState("build_success");
        await refreshPorts();
      } else {
        setState("build_failed");
      }
    } catch (error) {
      setState("build_failed");
      setRequestError(messageFromUnknown(error, "No se pudo iniciar la compilación."));
    }
  }

  async function handleFlash() {
    const jobId = buildResult?.job_id;
    if (!jobId || !selectedPort || !buildResult.success) return;
    try {
      setRequestError(null);
      setFlashResult(null);
      setState("flashing");
      const result = await flashEspIdfProject(jobId, selectedPort);
      setFlashResult(result);
      setState(result.success ? "flash_success" : "flash_failed");
    } catch (error) {
      setState("flash_failed");
      setRequestError(messageFromUnknown(error, "No se pudo iniciar la carga al ESP32."));
    }
  }

  const busy = state === "generating" || state === "building" || state === "flashing";
  const canBuild = Boolean(practiceId && validation?.can_generate && environment?.ready && !busy);
  const steps = activeSteps(state, buildResult);
  const visibleResult = requestError || state === "flashing" ? null : flashResult ?? buildResult;
  const technicalLogs = flashResult?.logs || buildResult?.logs;
  const resultIsFailure = state === "build_failed" || state === "flash_failed";

  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-lab-primary">
            <Cpu size={20} aria-hidden="true" />
            <h3 className="font-semibold text-text-primary">ESP-IDF: compilar y cargar</h3>
          </div>
          <p className="max-w-3xl text-sm leading-6 text-text-secondary">
            Genera un proyecto ESP-IDF completo, compila para ESP32 y permite cargarlo por un puerto COM detectado.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-border-soft bg-app-subtle px-3 py-1.5 text-xs font-semibold text-text-secondary">
          {environmentLoading ? (
            <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
          ) : environment?.ready ? (
            <CheckCircle2 size={14} className="text-lab-success" aria-hidden="true" />
          ) : (
            <AlertTriangle size={14} className="text-lab-warning" aria-hidden="true" />
          )}
          {environmentLoading
            ? "Comprobando ESP-IDF..."
            : environment?.ready
              ? `ESP-IDF ${environment.version} · ${environment.target}`
              : "ESP-IDF no disponible"}
        </div>
      </div>

      {environment && !environment.ready ? (
        <div className="mt-4 rounded-lg border border-lab-warningSoft bg-lab-warningSoft p-4 text-sm leading-6 text-text-secondary">
          <p className="font-semibold text-text-primary">No se puede compilar todavía.</p>
          <p>{environment.message}</p>
          <button
            type="button"
            onClick={refreshEnvironment}
            disabled={environmentLoading}
            className="mt-3 inline-flex h-9 items-center gap-2 rounded-lg border border-lab-warning bg-white px-3 font-semibold text-lab-warning disabled:opacity-60"
          >
            <RefreshCw size={15} className={environmentLoading ? "animate-spin" : ""} aria-hidden="true" />
            Volver a comprobar
          </button>
        </div>
      ) : null}

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.75fr)]">
        <div>
          <div className="grid gap-2 sm:grid-cols-2">
            {steps.map((step) => (
              <div key={step.id} className="flex items-center gap-2 rounded-lg border border-border-soft bg-app-subtle px-3 py-2.5 text-sm text-text-secondary">
                <StepIcon
                  status={step.status}
                  active={busy && step.status === "pending" && (state !== "generating" || step.id === "project_prepared")}
                />
                <span>{step.label}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleBuild}
            disabled={!canBuild}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {state === "generating" || state === "building" ? (
              <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <Cpu size={16} aria-hidden="true" />
            )}
            {state === "generating" ? "Generando proyecto..." : state === "building" ? "Compilando..." : buildResult?.success ? "Recompilar" : "Generar / Compilar"}
          </button>
          {!validation?.can_generate ? (
            <p className="mt-2 text-xs leading-5 text-text-muted">Valida primero la configuración para habilitar la compilación.</p>
          ) : null}
        </div>

        <div className="rounded-lg border border-border-soft p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <label htmlFor="espidf-port" className="text-sm font-semibold text-text-primary">ESP32 / Puerto</label>
            <button
              type="button"
              onClick={refreshPorts}
              disabled={portsLoading || !buildResult?.success || busy}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-lab-primary disabled:cursor-not-allowed disabled:text-text-muted"
            >
              <RefreshCw size={14} className={portsLoading ? "animate-spin" : ""} aria-hidden="true" />
              Actualizar
            </button>
          </div>
          <select
            id="espidf-port"
            value={selectedPort}
            onChange={(event) => setSelectedPort(event.target.value)}
            disabled={!buildResult?.success || portsLoading || !portsResult?.ports.length || busy}
            className="h-10 w-full rounded-lg border border-border-soft bg-white px-3 text-sm text-text-primary disabled:bg-app-muted disabled:text-text-muted"
          >
            {!portsResult?.ports.length ? <option value="">Sin puertos detectados</option> : null}
            {portsResult?.ports.map((port) => (
              <option key={port.device} value={port.device}>
                {port.device}{port.description ? ` — ${port.description}` : ""}
              </option>
            ))}
          </select>
          {portsResult ? <p className="mt-2 text-xs leading-5 text-text-muted">{portsResult.message}</p> : null}
          <button
            type="button"
            onClick={handleFlash}
            disabled={!buildResult?.success || !selectedPort || busy}
            className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-lab-success px-4 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {state === "flashing" ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Upload size={16} aria-hidden="true" />}
            {state === "flashing" ? "Cargando..." : "Cargar al ESP32"}
          </button>
        </div>
      </div>

      {visibleResult || requestError ? (
        <div className={`mt-4 rounded-lg border p-4 ${resultIsFailure || requestError ? "border-lab-dangerSoft bg-lab-dangerSoft" : "border-lab-successSoft bg-lab-successSoft"}`}>
          <div className="flex items-start gap-2">
            {resultIsFailure || requestError ? (
              <XCircle size={18} className="mt-0.5 shrink-0 text-lab-danger" aria-hidden="true" />
            ) : (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-lab-success" aria-hidden="true" />
            )}
            <div>
              <p className="font-semibold text-text-primary">
                {requestError
                  ? "No se pudo completar la solicitud."
                  : state === "build_success"
                    ? "Compilación correcta"
                    : state === "flash_success"
                      ? "Firmware cargado correctamente"
                      : visibleResult?.message}
              </p>
              <p className="mt-1 text-sm leading-6 text-text-secondary">{requestError ?? visibleResult?.message}</p>
              {visibleResult ? (
                <p className="mt-1 text-xs text-text-muted">
                  Duración: {(visibleResult.duration_ms / 1000).toFixed(1)} s
                  {visibleResult.error_category ? ` · ${visibleResult.error_category}` : ""}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {state === "flash_success" ? (
        <p className="mt-3 rounded-lg border border-lab-infoSoft bg-lab-infoSoft p-3 text-sm leading-6 text-text-secondary">
          La carga confirma que el firmware llegó al ESP32; la conexión física del LED, pulsador o potenciómetro debe verificarse por separado.
        </p>
      ) : null}

      {technicalLogs ? (
        <details className="mt-4 rounded-lg border border-border-soft bg-app-subtle">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-text-secondary">
            <ChevronDown size={16} aria-hidden="true" />
            Ver detalles técnicos
          </summary>
          <pre className="m-0 max-h-[420px] overflow-auto border-t border-border-soft bg-lab-codeBg p-4 font-code text-xs leading-5 text-lab-codeText">
            <code>{technicalLogs}</code>
          </pre>
        </details>
      ) : null}

      {observationText ? (
        <div className="mt-5 rounded-lg border border-lab-infoSoft bg-lab-infoSoft p-4">
          <h3 className="font-semibold text-text-primary">Observar resultado</h3>
          <p className="mt-1 text-sm leading-6 text-text-secondary">{observationText}</p>
          {showSerialMonitor ? (
            <SerialMonitorPanel selectedPort={selectedPort} ports={portsResult?.ports ?? []} />
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
