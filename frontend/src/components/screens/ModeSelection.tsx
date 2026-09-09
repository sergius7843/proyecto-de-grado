import { GraduationCap, MonitorPlay, UserRound } from "lucide-react";
import type { AppMode } from "../../types/session";

type ModeSelectionProps = {
  onSelectMode: (mode: AppMode) => void;
};

export function ModeSelection({ onSelectMode }: ModeSelectionProps) {
  return (
    <main className="min-h-screen bg-app-bg px-4 py-8 text-text-primary">
      <section className="mx-auto min-h-[calc(100vh-4rem)] max-w-6xl rounded-lg border border-border-soft bg-white p-6 shadow-soft md:p-8">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-soft pb-6">
            <div>
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-lab-primarySoft text-lab-primary">
                <MonitorPlay size={26} aria-hidden="true" />
              </div>
              <h1 className="text-3xl font-semibold text-text-primary">ESP32 Lab</h1>
              <p className="mt-2 max-w-2xl text-base leading-7 text-text-secondary">
                Aprende GPIO, ADC y PWM conectando pines, señales, prácticas y código.
              </p>
            </div>
          </div>

          <div className="grid gap-5 py-10 md:grid-cols-2">
            <article className="rounded-lg border border-border-soft bg-app-surface p-6 shadow-soft">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-lab-primarySoft text-lab-primary">
                <UserRound size={25} aria-hidden="true" />
              </div>
              <h2 className="text-2xl font-semibold text-text-primary">Modo estudiante</h2>
              <p className="mt-2 text-sm leading-6 text-text-secondary">
                Ruta por niveles, consulta de pines y acompañamiento con pistas breves.
              </p>
              <ul className="mt-5 space-y-2 text-sm text-text-secondary">
                <li>GPIO, ADC y PWM por pasos.</li>
                <li>Pinout con compatibilidad visible.</li>
                <li>Seguimiento del avance por módulo.</li>
              </ul>
              <button
                type="button"
                onClick={() => onSelectMode("student")}
                className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-lab-primary px-5 text-sm font-semibold text-white transition hover:brightness-95"
              >
                Entrar como estudiante
              </button>
            </article>

            <article className="rounded-lg border border-border-soft bg-app-surface p-6 shadow-soft">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-lab-infoSoft text-lab-info">
                <GraduationCap size={26} aria-hidden="true" />
              </div>
              <h2 className="text-2xl font-semibold text-text-primary">Modo docente</h2>
              <p className="mt-2 text-sm leading-6 text-text-secondary">
                Vista de clase para presentar módulos, comparar señales y explicar restricciones.
              </p>
              <ul className="mt-5 space-y-2 text-sm text-text-secondary">
                <li>Acceso directo a recursos de demostración.</li>
                <li>Pinout explicativo para el aula.</li>
                <li>Preguntas guía por periférico.</li>
              </ul>
              <button
                type="button"
                onClick={() => onSelectMode("teacher")}
                className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-lab-info px-5 text-sm font-semibold text-white transition hover:brightness-95"
              >
                Entrar como docente
              </button>
            </article>
          </div>
        </div>

      </section>
    </main>
  );
}
