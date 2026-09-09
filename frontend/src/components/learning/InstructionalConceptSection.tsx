import { BookOpen, Eye } from "lucide-react";
import type { ConceptBlock } from "../../types/learning";

type InstructionalConceptSectionProps = {
  levelId: string;
  concepts: ConceptBlock[];
  observationSummary?: string;
  showObservation?: boolean;
};

export function InstructionalConceptSection({
  levelId,
  concepts,
  observationSummary,
  showObservation = false
}: InstructionalConceptSectionProps) {
  if (showObservation && observationSummary) {
    return (
      <section className="rounded-lg border border-lab-successSoft bg-lab-successSoft p-5">
        <div className="flex items-center gap-2 text-lab-success">
          <Eye size={19} aria-hidden="true" />
          <h3 className="font-semibold text-text-primary">Qué acabas de observar</h3>
        </div>
        <p className="mt-3 max-w-4xl text-sm leading-6 text-text-secondary">{observationSummary}</p>
      </section>
    );
  }

  return (
    <section id={`concept-${levelId}`} className="scroll-mt-24 rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="flex items-center gap-2 text-lab-primary">
        <BookOpen size={19} aria-hidden="true" />
        <h3 className="font-semibold text-text-primary">Concepto esencial</h3>
      </div>
      <div className={`mt-4 grid gap-4 ${concepts.length > 1 ? "lg:grid-cols-2 2xl:grid-cols-3" : ""}`}>
        {concepts.map((concept) => (
          <article key={concept.title} className="rounded-xl border border-border-soft bg-app-subtle p-4">
            <h4 className="text-sm font-semibold text-text-primary">{concept.title}</h4>
            <p className="mt-2 text-sm leading-6 text-text-secondary">{concept.explanation}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
