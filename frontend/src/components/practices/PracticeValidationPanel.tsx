import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import type { PracticeValidationResult } from "../../types/practice";

type PracticeValidationPanelProps = {
  validation?: PracticeValidationResult;
  loading?: boolean;
};

export function PracticeValidationPanel({ validation, loading }: PracticeValidationPanelProps) {
  if (loading) {
    return (
      <section className="rounded-lg border border-border-soft bg-white p-4">
        <p className="text-sm text-text-secondary">Validando configuración...</p>
      </section>
    );
  }

  if (!validation) {
    return (
      <section className="rounded-lg border border-border-soft bg-app-subtle p-4">
        <p className="text-sm leading-6 text-text-secondary">
          Configura los parámetros y presiona Validar. La generación se habilita cuando no hay errores bloqueantes.
        </p>
      </section>
    );
  }

  const isError = validation.status === "error";
  const isWarning = validation.status === "warning";

  return (
    <section
      className={`rounded-lg border p-4 ${
        isError ? "border-lab-dangerSoft bg-lab-dangerSoft" : isWarning ? "border-lab-warningSoft bg-lab-warningSoft" : "border-lab-successSoft bg-lab-successSoft"
      }`}
    >
      <div className={`mb-3 flex items-center gap-2 ${isError ? "text-lab-danger" : isWarning ? "text-lab-warning" : "text-lab-success"}`}>
        {isError ? <XCircle size={18} aria-hidden="true" /> : isWarning ? <AlertTriangle size={18} aria-hidden="true" /> : <CheckCircle2 size={18} aria-hidden="true" />}
        <h3 className="font-semibold text-text-primary">
          {isError ? "No se puede generar código todavía" : isWarning ? "Configuración con advertencias" : "Configuración válida"}
        </h3>
      </div>

      {!isError && !isWarning ? (
        <p className="text-sm leading-6 text-text-secondary">Ya puedes generar la vista previa del código.</p>
      ) : null}

      <div className="space-y-2">
        {validation.errors.map((issue) => (
          <div key={`${issue.code}-${issue.field}`} className="text-sm leading-6 text-text-secondary">
            <p>{issue.message}</p>
            {issue.educational_explanation ? <p className="mt-1">{issue.educational_explanation}</p> : null}
            {issue.suggested_action ? <p className="mt-1 font-medium text-text-primary">Qué hacer: {issue.suggested_action}</p> : null}
          </div>
        ))}
        {validation.warnings.map((issue) => (
          <div key={`${issue.code}-${issue.field}`} className="text-sm leading-6 text-text-secondary">
            <p>Advertencia: {issue.message}</p>
            {issue.educational_explanation ? <p className="mt-1">{issue.educational_explanation}</p> : null}
            {issue.suggested_action ? <p className="mt-1 font-medium text-text-primary">Qué hacer: {issue.suggested_action}</p> : null}
          </div>
        ))}
      </div>
    </section>
  );
}
