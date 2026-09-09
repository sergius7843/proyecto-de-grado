import { Link2 } from "lucide-react";
import type { CodeTraceItem } from "../../types/practice";

type ConfigToCodeTraceProps = {
  trace?: CodeTraceItem[];
};

export function ConfigToCodeTrace({ trace }: ConfigToCodeTraceProps) {
  if (!trace?.length) {
    return null;
  }

  return (
    <section className="min-w-0 rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="mb-4 flex items-center gap-2 text-lab-primary">
        <Link2 size={19} aria-hidden="true" />
        <h3 className="font-semibold text-text-primary">Trazabilidad configuración {"->"} código</h3>
      </div>
      <div className="space-y-3">
        {trace.map((item) => (
          <article key={`${item.parameter}-${item.code_reference}`} className="min-w-0 rounded-lg border border-border-soft bg-app-subtle p-4">
            <div className="grid min-w-0 gap-3 xl:grid-cols-[180px_minmax(0,1fr)]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-text-muted">{item.label}</p>
                <p className="mt-1 font-semibold text-text-primary">{item.value}</p>
              </div>
              <div className="min-w-0">
                <code className="block max-w-full overflow-x-auto whitespace-nowrap rounded-lg bg-lab-codeBg px-3 py-2 font-code text-sm text-lab-codeText">
                  {item.code_reference}
                </code>
                <p className="mt-2 text-sm leading-6 text-text-secondary">{item.explanation}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
