import { AlertTriangle, FlaskConical } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { PracticeDefinition } from "../../types/practice";
import type { Peripheral } from "../../types/session";
import { getPractices } from "../../services/practiceApi";
import { logEvidence } from "../../services/evidenceApi";
import { PracticeCard } from "./PracticeCard";

type PracticeCatalogScreenProps = {
  onSelectPractice: (practiceId: string, initialParameters: Record<string, unknown>) => void;
};

function defaultParametersFor(practice: PracticeDefinition) {
  return Object.fromEntries(
    practice.parameters
      .filter((parameter) => parameter.default !== undefined)
      .map((parameter) => [parameter.id, parameter.default])
  );
}

export function PracticeCatalogScreen({ onSelectPractice }: PracticeCatalogScreenProps) {
  const [practices, setPractices] = useState<PracticeDefinition[]>([]);
  const [activeFilter, setActiveFilter] = useState<Peripheral | "all">("all");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function loadCatalog() {
      try {
        const catalog = await getPractices();
        if (ignore) return;
        setPractices(catalog);
        setError(null);
      } catch {
        if (ignore) return;
        setError("No se pudo cargar el catálogo de prácticas. Intenta nuevamente en unos momentos.");
      }
    }

    loadCatalog();
    return () => {
      ignore = true;
    };
  }, []);

  const filteredPractices = useMemo(() => {
    if (activeFilter === "all") return practices;
    return practices.filter((practice) => practice.peripheral === activeFilter);
  }, [activeFilter, practices]);

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-lab-primary">
              <FlaskConical size={21} aria-hidden="true" />
              <p className="text-sm font-semibold uppercase tracking-[0.08em]">Prácticas guiadas</p>
            </div>
            <h2 className="text-2xl font-semibold text-text-primary">Catálogo de prácticas parametrizables</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">
              Selecciona una práctica, configura parámetros permitidos y genera una vista previa desde plantillas ESP-IDF.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {[
            ["all", "Todas"],
            ["gpio", "GPIO"],
            ["adc", "ADC"],
            ["pwm", "PWM"]
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveFilter(id as Peripheral | "all")}
              className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                activeFilter === id
                  ? "border-lab-primary bg-lab-primarySoft text-lab-primary"
                  : "border-border-soft bg-app-subtle text-text-secondary"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {error ? (
        <section className="rounded-lg border border-lab-warningSoft bg-lab-warningSoft p-5">
          <div className="mb-2 flex items-center gap-2 text-lab-warning">
            <AlertTriangle size={19} aria-hidden="true" />
            <h3 className="font-semibold text-text-primary">Catálogo no disponible</h3>
          </div>
          <p className="text-sm leading-6 text-text-secondary">{error}</p>
        </section>
      ) : null}

      {!error && !filteredPractices.length ? (
        <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
          <p className="text-sm text-text-secondary">No hay prácticas para mostrar con el filtro seleccionado.</p>
        </section>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-2 2xl:grid-cols-3">
        {filteredPractices.map((practice) => (
          <PracticeCard
            key={practice.id}
            practice={practice}
            onSelect={() => {
              const initialParameters = defaultParametersFor(practice);
              logEvidence({
                event_type: "practice_opened",
                mode: "student",
                module: practice.peripheral,
                level: practice.level,
                practice_id: practice.id,
                selected_parameters: initialParameters
              }).catch(() => undefined);
              onSelectPractice(practice.id, initialParameters);
            }}
          />
        ))}
      </section>
    </div>
  );
}
