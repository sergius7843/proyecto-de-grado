import {
  ChevronLeft,
  ChevronRight,
  FileText,
  FileUp,
  Film,
  Image as ImageIcon,
  Maximize2,
  Presentation,
  Trash2,
  Upload
} from "lucide-react";
import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from "react";

type PresentationKind = "pdf" | "image" | "video";

type PresentationFile = {
  id: string;
  file: File;
  url: string;
  kind: PresentationKind;
};

function fileKind(file: File): PresentationKind | null {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (file.type === "application/pdf" || extension === "pdf") return "pdf";
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  return null;
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const kindIcon = {
  pdf: FileText,
  image: ImageIcon,
  video: Film
};

export function PresentationScreen() {
  const [files, setFiles] = useState<PresentationFile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const viewerRef = useRef<HTMLDivElement>(null);
  const filesRef = useRef<PresentationFile[]>([]);
  filesRef.current = files;

  useEffect(() => {
    return () => {
      filesRef.current.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, []);

  const activeIndex = useMemo(() => files.findIndex((item) => item.id === activeId), [activeId, files]);
  const activeFile = activeIndex >= 0 ? files[activeIndex] : undefined;

  function addFiles(incoming: FileList | File[]) {
    const accepted: PresentationFile[] = [];
    const rejected: string[] = [];

    Array.from(incoming).forEach((file) => {
      const kind = fileKind(file);
      if (!kind) {
        rejected.push(file.name);
        return;
      }
      accepted.push({
        id: crypto.randomUUID(),
        file,
        url: URL.createObjectURL(file),
        kind
      });
    });

    if (accepted.length) {
      setFiles((current) => [...current, ...accepted]);
      setActiveId((current) => current ?? accepted[0].id);
    }
    setError(rejected.length ? `Formato no compatible: ${rejected.join(", ")}` : null);
  }

  function handleInput(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files?.length) addFiles(event.target.files);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length) addFiles(event.dataTransfer.files);
  }

  function removeFile(id: string) {
    const item = files.find((file) => file.id === id);
    if (item) URL.revokeObjectURL(item.url);

    const remaining = files.filter((file) => file.id !== id);
    setFiles(remaining);
    if (activeId === id) {
      setActiveId(remaining[0]?.id ?? null);
    }
  }

  function moveActive(direction: -1 | 1) {
    if (!files.length) return;
    const nextIndex = activeIndex < 0 ? 0 : (activeIndex + direction + files.length) % files.length;
    setActiveId(files[nextIndex].id);
  }

  async function enterFullscreen() {
    await viewerRef.current?.requestFullscreen();
  }

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-lab-info">
              <Presentation size={21} aria-hidden="true" />
              <p className="text-sm font-semibold uppercase tracking-[0.08em]">Presentaciones</p>
            </div>
            <h2 className="text-2xl font-semibold text-text-primary">Mesa de presentación docente</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">
              Prepara el material de la clase y preséntalo junto a los recursos interactivos del laboratorio.
            </p>
          </div>
          {activeFile ? (
            <button
              type="button"
              onClick={enterFullscreen}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-lab-info px-4 text-sm font-semibold text-white"
            >
              <Maximize2 size={17} aria-hidden="true" />
              Iniciar presentación
            </button>
          ) : null}
        </div>
      </section>

      <div className="grid min-w-0 gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="space-y-4">
          <label
            className={`flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-5 text-center transition ${
              dragging
                ? "border-lab-info bg-lab-infoSoft"
                : "border-border-strong bg-white hover:border-lab-info hover:bg-app-subtle"
            }`}
            onDragEnter={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-lab-infoSoft text-lab-info">
              <Upload size={22} aria-hidden="true" />
            </span>
            <span className="mt-3 text-sm font-semibold text-text-primary">Agregar archivos</span>
            <span className="mt-1 text-xs leading-5 text-text-muted">PDF, imágenes o video</span>
            <input
              type="file"
              multiple
              accept="application/pdf,image/*,video/*"
              onChange={handleInput}
              className="sr-only"
            />
          </label>

          {error ? (
            <div className="rounded-lg border border-lab-warningSoft bg-lab-warningSoft p-3 text-sm text-text-secondary">
              {error}
            </div>
          ) : null}

          <section className="rounded-lg border border-border-soft bg-white p-3 shadow-soft">
            <div className="flex items-center justify-between gap-3 px-2 py-1">
              <h3 className="text-sm font-semibold text-text-primary">Material de clase</h3>
              <span className="text-xs font-semibold text-text-muted">{files.length}</span>
            </div>
            <div className="mt-2 space-y-1">
              {files.length ? (
                files.map((item, index) => {
                  const Icon = kindIcon[item.kind];
                  const active = item.id === activeId;
                  return (
                    <div
                      key={item.id}
                      className={`group flex items-center gap-2 rounded-lg border p-2 ${
                        active ? "border-lab-info bg-lab-infoSoft" : "border-transparent hover:bg-app-subtle"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveId(item.id)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-lab-info">
                          <Icon size={18} aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-text-primary">
                            {index + 1}. {item.file.name}
                          </span>
                          <span className="block text-xs text-text-muted">{formatSize(item.file.size)}</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFile(item.id)}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-white hover:text-lab-danger"
                        title={`Quitar ${item.file.name}`}
                        aria-label={`Quitar ${item.file.name}`}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  );
                })
              ) : (
                <p className="px-2 py-5 text-sm leading-6 text-text-secondary">Aún no hay material agregado.</p>
              )}
            </div>
          </section>
        </aside>

        <section className="min-w-0 rounded-lg border border-border-soft bg-white p-4 shadow-soft">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase text-text-muted">Vista de presentación</p>
              <h3 className="mt-1 truncate font-semibold text-text-primary">
                {activeFile?.file.name ?? "Selecciona un archivo"}
              </h3>
            </div>
            {activeFile && files.length > 1 ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => moveActive(-1)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border-soft bg-white text-text-secondary"
                  title="Archivo anterior"
                  aria-label="Archivo anterior"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <span className="min-w-14 text-center text-sm font-semibold text-text-secondary">
                  {activeIndex + 1}/{files.length}
                </span>
                <button
                  type="button"
                  onClick={() => moveActive(1)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border-soft bg-white text-text-secondary"
                  title="Archivo siguiente"
                  aria-label="Archivo siguiente"
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>

          <div
            ref={viewerRef}
            className="presentation-viewer flex min-h-[640px] min-w-0 items-center justify-center overflow-hidden rounded-lg border border-border-soft bg-slate-950"
          >
            {!activeFile ? (
              <div className="px-6 text-center text-slate-300">
                <FileUp size={34} className="mx-auto" aria-hidden="true" />
                <p className="mt-3 text-sm">Agrega un PDF, una imagen o un video para comenzar.</p>
              </div>
            ) : activeFile.kind === "pdf" ? (
              <iframe
                key={activeFile.id}
                src={`${activeFile.url}#toolbar=1&navpanes=0&view=FitH`}
                title={activeFile.file.name}
                className="h-[640px] w-full bg-white fullscreen:h-screen"
              />
            ) : activeFile.kind === "image" ? (
              <img
                key={activeFile.id}
                src={activeFile.url}
                alt={activeFile.file.name}
                className="max-h-[640px] max-w-full object-contain fullscreen:max-h-screen"
              />
            ) : (
              <video
                key={activeFile.id}
                src={activeFile.url}
                controls
                className="max-h-[640px] w-full fullscreen:max-h-screen"
              >
                <track kind="captions" />
              </video>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
