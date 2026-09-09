import { Copy, FileCode } from "lucide-react";
import { useState } from "react";
import type { GeneratedFile } from "../../types/practice";

type CodePreviewerProps = {
  files?: GeneratedFile[];
};

export function CodePreviewer({ files }: CodePreviewerProps) {
  const [activePath, setActivePath] = useState(files?.[0]?.path ?? "");

  if (!files?.length) {
    return (
      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="mb-2 flex items-center gap-2 text-text-muted">
          <FileCode size={18} aria-hidden="true" />
          <h3 className="font-semibold text-text-primary">Código generado</h3>
        </div>
        <p className="text-sm leading-6 text-text-secondary">
          El código aparecerá aquí después de validar y generar la vista previa.
        </p>
      </section>
    );
  }

  const activeFile = files.find((file) => file.path === activePath) ?? files[0];

  return (
    <section className="min-w-0 rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-lab-primary">
          <FileCode size={19} aria-hidden="true" />
          <h3 className="font-semibold text-text-primary">Código generado</h3>
        </div>
        <button
          type="button"
          onClick={() => navigator.clipboard?.writeText(activeFile.content)}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-border-soft bg-white px-3 text-sm font-semibold text-text-secondary transition hover:border-border-strong hover:text-text-primary"
        >
          <Copy size={15} aria-hidden="true" />
          Copiar
        </button>
      </div>

      <div className="mb-3 flex max-w-full gap-2 overflow-x-auto pb-1">
        {files.map((file) => (
          <button
            key={file.path}
            type="button"
            onClick={() => setActivePath(file.path)}
            className={`max-w-[260px] shrink-0 truncate rounded-lg border px-3 py-2 text-sm font-semibold ${
              activeFile.path === file.path
                ? "border-lab-primary bg-lab-primarySoft text-lab-primary"
                : "border-border-soft bg-app-subtle text-text-secondary"
            }`}
          >
            {file.path}
          </button>
        ))}
      </div>

      <p className="mb-3 rounded-xl border border-lab-infoSoft bg-lab-infoSoft p-3 text-sm leading-6 text-text-secondary">
        Este código fue generado desde una plantilla preconfigurada. En esta iteración no se edita directamente.
      </p>

      <pre className="m-0 max-h-[560px] max-w-full overflow-auto rounded-lg bg-lab-codeBg p-4 font-code text-[13px] leading-6 text-lab-codeText">
        <code>{activeFile.content}</code>
      </pre>
    </section>
  );
}
