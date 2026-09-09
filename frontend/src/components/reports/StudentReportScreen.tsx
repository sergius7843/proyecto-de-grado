import {
  AlertTriangle,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  Clipboard,
  Code2,
  MessageSquareText,
  Printer,
  RefreshCcw,
  Target
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { instructionalPath } from "../../content/instructionalPath";
import { getEvidence } from "../../services/evidenceApi";
import type { EvidenceRecord } from "../../types/evidence";
import type { Peripheral, SessionState } from "../../types/session";

type StudentReportScreenProps = {
  session: SessionState;
};

type PracticeDescriptor = {
  id: string;
  title: string;
  module: Peripheral;
  level: string;
};

const practices: PracticeDescriptor[] = [
  { id: "gpio_led_output_basic", title: "LED como salida GPIO", module: "gpio", level: "G1" },
  { id: "gpio_button_input_basic", title: "Pulsador como entrada GPIO", module: "gpio", level: "G1" },
  { id: "gpio_button_input_pullup", title: "Pulsador con INPUT_PULLUP", module: "gpio", level: "G3" },
  { id: "adc_potentiometer_read_basic", title: "Lectura de potenciómetro con ADC", module: "adc", level: "A3" },
  { id: "pwm_led_brightness_basic", title: "Control de brillo con PWM", module: "pwm", level: "P2" },
  { id: "pwm_adc_led_control", title: "Potenciómetro ADC que controla PWM", module: "pwm", level: "P3" }
];

const moduleLabels: Record<Peripheral, string> = {
  gpio: "GPIO",
  adc: "ADC",
  pwm: "PWM"
};

const evaluationLevelCount = instructionalPath
  .filter((module) => module.id === "pwm")
  .reduce((total, module) => total + module.levels.length, 0);

const difficultyLabels: Record<string, string> = {
  selects_invalid_pin: "Selección de pines compatibles",
  confuses_frequency_duty: "Diferencia entre frecuencia y duty cycle",
  confuses_digital_analog: "Diferencia entre señal digital y analógica",
  needs_tutor_help: "Necesidad frecuente de orientación",
  accepted_warning: "Configuraciones aceptadas con advertencias"
};

function isValidation(record: EvidenceRecord) {
  return record.event_type.startsWith("validation_");
}

function practiceStatus(opened: number, validations: number, generated: number) {
  if (generated > 0) return { label: "Completada", className: "bg-lab-successSoft text-lab-success" };
  if (validations > 0) return { label: "En progreso", className: "bg-lab-warningSoft text-lab-warning" };
  if (opened > 0) return { label: "Iniciada", className: "bg-lab-infoSoft text-lab-info" };
  return { label: "No iniciada", className: "bg-app-muted text-text-muted" };
}

function formatDate(value?: string) {
  if (!value) return "Sin actividad";
  return new Date(value).toLocaleString();
}

export function StudentReportScreen({ session }: StudentReportScreenProps) {
  const [records, setRecords] = useState<EvidenceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadReport() {
    try {
      setLoading(true);
      const evidence = await getEvidence();
      setRecords(evidence.filter((record) => record.mode === "student"));
      setError(null);
    } catch {
      setError("No se pudo actualizar el reporte. Intenta nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReport();
  }, []);

  const practiceReports = useMemo(() => {
    return practices.map((practice) => {
      const practiceRecords = records.filter((record) => record.practice_id === practice.id);
      const validationRecords = practiceRecords.filter(isValidation);
      const opened = practiceRecords.filter((record) => record.event_type === "practice_opened").length;
      const valid = validationRecords.filter((record) => record.validation_status === "valid").length;
      const warnings = validationRecords.filter((record) => record.validation_status === "warning").length;
      const errors = validationRecords.filter((record) => record.validation_status === "error").length;
      const generated = practiceRecords.filter((record) => record.generated_code || record.event_type === "code_generated").length;
      const tutorInteractions = practiceRecords.reduce((total, record) => total + (record.tutor_interactions ?? 0), 0);
      const activityDates = practiceRecords
        .map((record) => record.timestamp)
        .filter((timestamp): timestamp is string => Boolean(timestamp))
        .sort();
      const lastActivity = activityDates[activityDates.length - 1];
      const validationTotal = valid + warnings + errors;
      const successRate = validationTotal ? Math.round(((valid + warnings) / validationTotal) * 100) : 0;

      let recommendation = "Abre la práctica y realiza una primera configuración.";
      if (generated > 0 && errors === 0) recommendation = "Buen dominio. Explica por qué cada parámetro aparece en el código.";
      else if (generated > 0) recommendation = "Práctica completada. Conviene revisar los errores previos para consolidar el criterio.";
      else if (errors > valid + warnings) recommendation = "Revisa la compatibilidad del pin y cambia un parámetro a la vez.";
      else if (validationTotal > 0) recommendation = "La configuración avanza bien. Genera el código y revisa su trazabilidad.";
      else if (opened > 0) recommendation = "Configura los parámetros y ejecuta la validación.";

      return {
        ...practice,
        opened,
        valid,
        warnings,
        errors,
        generated,
        tutorInteractions,
        validationTotal,
        successRate,
        lastActivity,
        recommendation,
        status: practiceStatus(opened, validationTotal, generated)
      };
    });
  }, [records]);

  const summary = useMemo(() => {
    const completed = practiceReports.filter((practice) => practice.generated > 0).length;
    const started = practiceReports.filter((practice) => practice.opened > 0 || practice.validationTotal > 0 || practice.generated > 0).length;
    const validations = practiceReports.reduce((total, practice) => total + practice.validationTotal, 0);
    const successfulValidations = practiceReports.reduce((total, practice) => total + practice.valid + practice.warnings, 0);
    const tutorInteractions = practiceReports.reduce((total, practice) => total + practice.tutorInteractions, 0);
    const pwmLevelStatuses = ["P1", "P2", "P3"].map((level) => session.levelProgress[`pwm-${level}`]?.status);
    const evaluationsPassed = pwmLevelStatuses.filter((status) => status === "completed" || status === "completed_with_support").length;
    const evaluationsForReview = pwmLevelStatuses.filter((status) => status === "completed_with_support").length;

    return {
      completed,
      started,
      validations,
      validationRate: validations ? Math.round((successfulValidations / validations) * 100) : 0,
      tutorInteractions,
      evaluationsPassed,
      evaluationsForReview
    };
  }, [practiceReports, session.levelProgress]);

  const difficultySummary = useMemo(() => {
    const counts: Record<string, number> = {};
    records.forEach((record) => {
      (record.difficulty_tags ?? []).forEach((tag) => {
        counts[tag] = (counts[tag] ?? 0) + 1;
      });
    });
    return Object.entries(counts).sort(([, a], [, b]) => b - a);
  }, [records]);

  const reportText = useMemo(() => {
    const lines = [
      "REPORTE DE APRENDIZAJE - ESP32 LAB",
      `Progreso curricular: ${session.progress}%`,
      `Prácticas iniciadas: ${summary.started}/${practices.length}`,
      `Prácticas completadas: ${summary.completed}/${practices.length}`,
      `Validaciones sin bloqueo: ${summary.validationRate}%`,
      `Niveles PWM completados: ${summary.evaluationsPassed}/${evaluationLevelCount}`,
      "",
      ...practiceReports.map(
        (practice) =>
          `${moduleLabels[practice.module]} - ${practice.title}: ${practice.status.label}. Validaciones ${practice.valid} correctas, ${practice.warnings} con advertencia y ${practice.errors} con error. Código generado ${practice.generated} veces.`
      )
    ];
    return lines.join("\n");
  }, [practiceReports, session.progress, summary]);

  return (
    <div className="space-y-5 print:bg-white">
      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft print:border-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-lab-primary">
              <BarChart3 size={21} aria-hidden="true" />
              <p className="text-sm font-semibold uppercase tracking-[0.08em]">Mi reporte</p>
            </div>
            <h2 className="text-2xl font-semibold text-text-primary">Desempeño en prácticas y evaluaciones</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">
              Seguimiento de configuraciones, validaciones, código generado, evaluaciones y temas que conviene reforzar.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <button
              type="button"
              onClick={loadReport}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border-soft bg-white px-4 text-sm font-semibold text-text-secondary"
            >
              <RefreshCcw size={16} className={loading ? "animate-spin" : ""} aria-hidden="true" />
              Actualizar
            </button>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(reportText)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border-soft bg-white px-4 text-sm font-semibold text-text-secondary"
            >
              <Clipboard size={16} aria-hidden="true" />
              Copiar
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white"
            >
              <Printer size={16} aria-hidden="true" />
              Imprimir
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <section className="rounded-lg border border-lab-warningSoft bg-lab-warningSoft p-4 text-sm text-text-secondary">
          {error}
        </section>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        {[
          { label: "Progreso curricular", value: `${session.progress}%`, icon: Target, color: "text-lab-primary" },
          { label: "Prácticas completadas", value: `${summary.completed}/${practices.length}`, icon: Code2, color: "text-lab-success" },
          { label: "Validaciones sin bloqueo", value: `${summary.validationRate}%`, icon: CheckCircle2, color: "text-lab-info" },
          { label: "Niveles PWM completados", value: `${summary.evaluationsPassed}/${evaluationLevelCount}`, icon: BookOpenCheck, color: "text-lab-pwm" }
        ].map((item) => {
          const Icon = item.icon;
          return (
            <article key={item.label} className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
              <Icon size={20} className={item.color} aria-hidden="true" />
              <p className="mt-4 text-sm font-semibold text-text-muted">{item.label}</p>
              <p className="mt-1 text-3xl font-semibold text-text-primary">{item.value}</p>
            </article>
          );
        })}
      </section>

      <section className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-text-primary">Detalle por práctica</h3>
          <p className="mt-1 text-sm text-text-secondary">Cada práctica conserva sus intentos y resultados registrados.</p>
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          {practiceReports.map((practice) => (
            <article key={practice.id} className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase text-text-muted">
                    {moduleLabels[practice.module]} · Nivel {practice.level}
                  </p>
                  <h4 className="mt-1 text-lg font-semibold text-text-primary">{practice.title}</h4>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${practice.status.className}`}>
                  {practice.status.label}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Correctas", practice.valid],
                  ["Advertencias", practice.warnings],
                  ["Errores", practice.errors],
                  ["Código", practice.generated]
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-border-soft bg-app-subtle p-3">
                    <p className="text-xs font-semibold text-text-muted">{label}</p>
                    <p className="mt-1 text-xl font-semibold text-text-primary">{value}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-text-secondary">Validación sin bloqueo</span>
                  <span className="font-semibold text-text-primary">{practice.successRate}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-app-muted">
                  <div className="h-full rounded-full bg-lab-primary" style={{ width: `${practice.successRate}%` }} />
                </div>
              </div>

              <div className="mt-4 grid gap-2 text-sm text-text-secondary sm:grid-cols-2">
                <p>Consultas al Asistente: <strong className="text-text-primary">{practice.tutorInteractions}</strong></p>
                <p>Última actividad: <strong className="text-text-primary">{formatDate(practice.lastActivity)}</strong></p>
              </div>

              <div className="mt-4 rounded-lg border border-lab-infoSoft bg-lab-infoSoft p-3">
                <p className="text-xs font-semibold uppercase text-lab-info">Siguiente paso</p>
                <p className="mt-1 text-sm leading-6 text-text-secondary">{practice.recommendation}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <article className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
          <div className="flex items-center gap-2">
            <MessageSquareText size={19} className="text-lab-primary" aria-hidden="true" />
            <h3 className="font-semibold text-text-primary">Acompañamiento</h3>
          </div>
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-app-subtle p-4">
              <dt className="text-xs font-semibold text-text-muted">Consultas al Asistente</dt>
              <dd className="mt-1 text-2xl font-semibold text-text-primary">{summary.tutorInteractions}</dd>
            </div>
            <div className="rounded-lg bg-app-subtle p-4">
              <dt className="text-xs font-semibold text-text-muted">Completados con apoyo</dt>
              <dd className="mt-1 text-2xl font-semibold text-text-primary">{summary.evaluationsForReview}</dd>
            </div>
            <div className="rounded-lg bg-app-subtle p-4">
              <dt className="text-xs font-semibold text-text-muted">Prácticas iniciadas</dt>
              <dd className="mt-1 text-2xl font-semibold text-text-primary">{summary.started}</dd>
            </div>
          </dl>
        </article>

        <article className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
          <div className="flex items-center gap-2">
            <AlertTriangle size={19} className="text-lab-warning" aria-hidden="true" />
            <h3 className="font-semibold text-text-primary">Aspectos para reforzar</h3>
          </div>
          <div className="mt-4 space-y-2">
            {difficultySummary.length ? (
              difficultySummary.slice(0, 5).map(([tag, count]) => (
                <div key={tag} className="flex items-center justify-between gap-4 rounded-lg border border-border-soft bg-app-subtle px-4 py-3 text-sm">
                  <span className="text-text-secondary">{difficultyLabels[tag] ?? tag}</span>
                  <span className="font-semibold text-text-primary">{count}</span>
                </div>
              ))
            ) : (
              <p className="text-sm leading-6 text-text-secondary">
                Aún no hay dificultades recurrentes registradas. Continúa realizando prácticas y evaluaciones.
              </p>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
