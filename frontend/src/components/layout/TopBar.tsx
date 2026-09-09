import { Cpu, RotateCcw } from "lucide-react";
import type { SessionState } from "../../types/session";

type TopBarProps = {
  session: SessionState;
  selectedPinLabel?: string;
  onResetMode: () => void;
};

const moduleLabels = {
  signals: "Señales",
  gpio: "GPIO",
  adc: "ADC",
  pwm: "PWM"
};

export function TopBar({ session, selectedPinLabel, onResetMode }: TopBarProps) {
  const modeLabel = session.mode === "teacher" ? "Modo docente" : "Modo estudiante";
  const moduleLabel = session.activeModule ? moduleLabels[session.activeModule] : "Sin módulo";

  return (
    <header className="app-topbar sticky top-0 z-30 border-b border-border-soft bg-white/95 backdrop-blur">
      <div className="flex min-h-16 items-center justify-between gap-4 px-4 py-2.5 lg:px-5 2xl:px-7">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-lab-primarySoft text-lab-primary">
            <Cpu size={22} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold text-text-primary">ESP32 Lab</h1>
            <p className="hidden truncate text-sm text-text-secondary md:block">Laboratorio interactivo de señales, GPIO, ADC y PWM</p>
          </div>
        </div>

        <div className="flex min-w-0 items-center justify-end gap-2 text-sm">
          <span className="hidden rounded-full border border-border-soft bg-app-surface px-3 py-1 font-medium text-text-secondary sm:inline-flex">
            {modeLabel}
          </span>
          <span className="hidden rounded-full border border-border-soft bg-app-surface px-3 py-1 text-text-secondary lg:inline-flex">
            Módulo: <strong className="ml-1 text-text-primary">{moduleLabel}</strong>
          </span>
          <span className="hidden rounded-full border border-border-soft bg-app-surface px-3 py-1 text-text-secondary xl:inline-flex">
            Nivel {session.activeLevel}
          </span>
          <span className="hidden rounded-full border border-border-soft bg-app-surface px-3 py-1 text-text-secondary 2xl:inline-flex">
            Progreso: <strong className="ml-1 text-text-primary">{session.progress}%</strong>
          </span>
          <span className="hidden rounded-full border border-border-soft bg-app-surface px-3 py-1 text-text-secondary 2xl:inline-flex">
            Pin: <strong className="ml-1 text-text-primary">{selectedPinLabel ?? "sin seleccionar"}</strong>
          </span>
          <button
            type="button"
            onClick={onResetMode}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-border-soft bg-white px-3 text-sm font-medium text-text-secondary transition hover:border-border-strong hover:text-text-primary"
            title="Cambiar modo"
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span className="hidden sm:inline">Cambiar modo</span>
          </button>
        </div>
      </div>
    </header>
  );
}
