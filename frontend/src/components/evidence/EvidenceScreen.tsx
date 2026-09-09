import { BookOpen, Clipboard, RefreshCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getEvidence, getEvidenceSummary } from "../../services/evidenceApi";
import type { EvidenceRecord, EvidenceSummary } from "../../types/evidence";

function emptySummary(): EvidenceSummary {
  return {
    total_records: 0,
    practices_opened: 0,
    validations: { valid: 0, warning: 0, error: 0 },
    generated_code_events: 0,
    tutor_interactions: 0,
    tutor_llm_interactions: 0,
    difficulty_tags: {},
    evaluation_results: { passed: 0, review: 0 }
  };
}

export function EvidenceScreen() {
  const [records, setRecords] = useState<EvidenceRecord[]>([]);
  const [summary, setSummary] = useState<EvidenceSummary>(emptySummary());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadEvidence() {
    try {
      setLoading(true);
      const [evidenceRecords, evidenceSummary] = await Promise.all([getEvidence(), getEvidenceSummary()]);
      setRecords(evidenceRecords.slice().reverse());
      setSummary(evidenceSummary);
      setError(null);
    } catch {
      setError("No se pudo cargar la evidencia en este momento. Intenta nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEvidence();
  }, []);

  const summaryText = useMemo(() => {
    return [
      `Registros: ${summary.total_records}`,
      `Prácticas abiertas: ${summary.practices_opened}`,
      `Validaciones válidas: ${summary.validations.valid}`,
      `Validaciones con advertencia: ${summary.validations.warning}`,
      `Validaciones con error: ${summary.validations.error}`,
      `Códigos generados: ${summary.generated_code_events}`,
      `Consultas al Asistente: ${summary.tutor_interactions}`
    ].join("\n");
  }, [summary]);

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-lab-primary">
              <BookOpen size={21} aria-hidden="true" />
              <p className="text-sm font-semibold uppercase tracking-[0.08em]">Evidencias</p>
            </div>
            <h2 className="text-2xl font-semibold text-text-primary">Registro local de uso didáctico</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">
              Resume prácticas, validaciones, código generado, consultas al Asistente y dificultades frecuentes. No guarda datos personales.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadEvidence}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border-soft bg-white px-4 text-sm font-semibold text-text-secondary"
            >
              <RefreshCcw size={16} aria-hidden="true" />
              {loading ? "Actualizando..." : "Actualizar"}
            </button>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(summaryText)}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white"
            >
              <Clipboard size={16} aria-hidden="true" />
              Copiar resumen
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <section className="rounded-lg border border-lab-warningSoft bg-lab-warningSoft p-4 text-sm text-text-secondary">
          {error}
        </section>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-4">
        {[
          ["Registros", summary.total_records],
          ["Validaciones correctas", summary.validations.valid],
          ["Código generado", summary.generated_code_events],
          ["Consultas Asistente", summary.tutor_interactions]
        ].map(([label, value]) => (
          <article key={label} className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
            <p className="text-sm font-semibold text-text-muted">{label}</p>
            <p className="mt-2 text-3xl font-semibold text-text-primary">{value}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <article className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
          <h3 className="font-semibold text-text-primary">Validaciones</h3>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl bg-lab-successSoft p-4 text-lab-success">Válidas: {summary.validations.valid}</div>
            <div className="rounded-xl bg-lab-warningSoft p-4 text-lab-warning">Advertencias: {summary.validations.warning}</div>
            <div className="rounded-xl bg-lab-dangerSoft p-4 text-lab-danger">Errores: {summary.validations.error}</div>
          </div>
        </article>

        <article className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
          <h3 className="font-semibold text-text-primary">Dificultades frecuentes</h3>
          <div className="mt-4 space-y-2">
            {Object.keys(summary.difficulty_tags).length ? (
              Object.entries(summary.difficulty_tags).map(([tag, count]) => (
                <div key={tag} className="flex items-center justify-between rounded-xl border border-border-soft bg-app-subtle px-4 py-3 text-sm">
                  <span className="text-text-secondary">{tag}</span>
                  <span className="font-semibold text-text-primary">{count}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-text-secondary">Aún no hay dificultades registradas.</p>
            )}
          </div>
        </article>
      </section>

      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <h3 className="font-semibold text-text-primary">Últimos registros</h3>
        <div className="mt-4 space-y-3">
          {records.length ? (
            records.slice(0, 10).map((record) => (
              <article key={record.id ?? `${record.timestamp}-${record.event_type}`} className="rounded-xl border border-border-soft bg-app-subtle p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-text-primary">{record.event_type}</p>
                  <p className="text-xs text-text-muted">{record.timestamp ? new Date(record.timestamp).toLocaleString() : "sin fecha"}</p>
                </div>
                <p className="mt-2 text-sm leading-6 text-text-secondary">
                  {record.module?.toUpperCase() ?? "Sin módulo"} · {record.practice_id ?? "sin práctica"} · Validación: {record.validation_status ?? "sin dato"}
                </p>
              </article>
            ))
          ) : (
            <p className="text-sm text-text-secondary">Aún no hay evidencias registradas.</p>
          )}
        </div>
      </section>
    </div>
  );
}
