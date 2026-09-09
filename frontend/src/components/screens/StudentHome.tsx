import { ArrowRight, BarChart3, CheckCircle2, CircuitBoard, Lock, Radio, Route, SlidersHorizontal, Zap } from "lucide-react";
import { getFirstLevelId, instructionalPath } from "../../content/instructionalPath";
import type { AppView, Esp32Pin, LevelId, ModuleId, SessionState } from "../../types/session";

type StudentHomeProps = {
  selectedPin?: Esp32Pin;
  session: SessionState;
  onNavigate: (view: AppView, activeModule?: ModuleId | null) => void;
  onSelectLevel: (moduleId: ModuleId, levelId: LevelId) => void;
};

const moduleIcons = {
  signals: Radio,
  gpio: CircuitBoard,
  adc: SlidersHorizontal,
  pwm: Zap
};

const moduleColors = {
  signals: { color: "text-lab-info", bg: "bg-lab-infoSoft" },
  gpio: { color: "text-lab-gpio", bg: "bg-lab-gpioSoft" },
  adc: { color: "text-lab-adc", bg: "bg-lab-adcSoft" },
  pwm: { color: "text-lab-pwm", bg: "bg-lab-pwmSoft" }
};

export function StudentHome({ selectedPin, session, onNavigate, onSelectLevel }: StudentHomeProps) {
  const isCompleted = (key: string) => ["completed", "completed_with_support"].includes(session.levelProgress[key]?.status);
  const s1Completed = isCompleted("signals-S1");
  const s2Completed = isCompleted("signals-S2");
  const g1Completed = isCompleted("gpio-G1");
  const g2Completed = isCompleted("gpio-G2");
  const g3Completed = isCompleted("gpio-G3");
  const a1Completed = isCompleted("adc-A1");
  const a2Completed = isCompleted("adc-A2");
  const a3Completed = isCompleted("adc-A3");
  const p1Completed = isCompleted("pwm-P1");
  const p2Completed = isCompleted("pwm-P2");
  const p3Completed = isCompleted("pwm-P3");
  const nextModule: ModuleId = !s1Completed || !s2Completed ? "signals" : !g1Completed || !g2Completed || !g3Completed ? "gpio" : !a1Completed || !a2Completed || !a3Completed ? "adc" : "pwm";
  const nextLevel = !s1Completed ? "S1" : !s2Completed ? "S2" : !g1Completed ? "G1" : !g2Completed ? "G2" : !g3Completed ? "G3" : !a1Completed ? "A1" : !a2Completed ? "A2" : !a3Completed ? "A3" : !p1Completed ? "P1" : !p2Completed ? "P2" : "P3";
  const nextLabel = nextModule === "signals" ? `Señales ${nextLevel}` : nextModule === "gpio" ? `GPIO ${nextLevel}` : nextModule === "adc" ? `ADC ${nextLevel}` : `PWM ${nextLevel}`;

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-lab-primary">
              <Route size={21} aria-hidden="true" />
              <p className="text-sm font-semibold uppercase tracking-[0.08em]">Ruta de aprendizaje</p>
            </div>
            <h2 className="text-2xl font-semibold text-text-primary">Recorrido guiado: de la señal a la conversión</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">
              Avanza desde señales y GPIO hasta conversión ADC, selección de canal y generación de PWM.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate("student-report")}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-border-soft bg-white px-4 text-sm font-semibold text-text-primary transition hover:border-lab-primary hover:text-lab-primary"
            >
              <BarChart3 size={17} aria-hidden="true" />
              Ver mi reporte
            </button>
            <button
              type="button"
              onClick={() => onNavigate("learning-path")}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white transition hover:brightness-95"
            >
              Ver ruta
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-4">
        {instructionalPath.map((module) => {
          const Icon = moduleIcons[module.id];
          const colors = moduleColors[module.id];
          const unlockedLevels = session.unlockedLevels[module.id] ?? [];
          const firstLevel = getFirstLevelId(module.id);
          const firstLevelUnlocked = firstLevel ? unlockedLevels.includes(firstLevel) : false;
          const completedLevels = module.levels.filter((level) => {
            const key = `${module.id}-${level.id}`;
            if (module.id === "signals" || module.id === "gpio" || module.id === "adc" || module.id === "pwm") {
              return ["completed", "completed_with_support"].includes(session.levelProgress[key]?.status);
            }
            return session.evaluationResults[key] === "passed";
          }).length;

          return (
            <article key={module.id} className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
              <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${colors.bg} ${colors.color}`}>
                <Icon size={22} aria-hidden="true" />
              </div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-text-primary">{module.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-text-secondary">{module.subtitle}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    firstLevelUnlocked ? "bg-lab-successSoft text-lab-success" : "bg-app-muted text-text-muted"
                  }`}
                >
                  {firstLevelUnlocked ? `${firstLevel} disponible` : "Bloqueado"}
                </span>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-border-soft pt-4 text-sm text-text-secondary">
                <span>{completedLevels}/{module.levels.length} niveles completados</span>
                {!firstLevelUnlocked ? (
                  <Lock size={16} className="text-text-muted" aria-hidden="true" />
                ) : (
                  <button
                    type="button"
                    onClick={() => firstLevel && onSelectLevel(module.id, firstLevel)}
                    className="font-semibold text-lab-primary hover:underline"
                  >
                    Abrir {firstLevel}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <article className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
          <h3 className="text-lg font-semibold text-text-primary">Estado de la sesión</h3>
          <div className="mt-4 grid gap-3 md:grid-cols-4">
            {[
              ["Modo", "Estudiante"],
              ["Módulo activo", `${session.activeModule?.toUpperCase() ?? "GPIO"} Nivel ${session.activeLevel}`],
              ["Progreso", `${session.progress}%`],
              ["Pin seleccionado", selectedPin?.label ?? "Sin seleccionar"]
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-border-soft bg-app-subtle p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-text-muted">{label}</p>
                <p className="mt-2 font-medium text-text-primary">{value}</p>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-lg border border-lab-primarySoft bg-lab-primarySoft p-5">
          <div className="mb-3 flex items-center gap-2 text-lab-success">
            <CheckCircle2 size={18} aria-hidden="true" />
            <p className="font-semibold text-text-primary">Siguiente acción</p>
          </div>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            {!s1Completed
              ? "Abre S1 y explora cómo cambian las señales digitales y analógicas."
              : !s2Completed
                ? "Continúa con S2 para relacionar voltaje físico, conversión ADC y valor digital."
                : !g1Completed
                  ? "Continúa con G1 para distinguir cuándo el ESP32 recibe o envía información."
                  : !g2Completed
                    ? "Continúa con G2 para interpretar HIGH y LOW según la conexión."
                    : !g3Completed
                      ? "Continúa con G3 para estabilizar entradas digitales."
                      : !a1Completed
                        ? "Continúa con A1 para observar cómo una entrada física se convierte en un valor digital."
                        : !a2Completed
                          ? "Continúa con A2 para comparar la resolución de 9 a 12 bits."
                          : !a3Completed
                            ? "Continúa con A3 para seleccionar un pin ADC1 y relacionarlo con su canal."
                            : !p1Completed
                              ? "Continúa con P1 para interpretar duty y distinguir PWM de una señal analógica."
                              : !p2Completed
                                ? "Continúa con P2 para diferenciar duty, frecuencia y resolución."
                                : !p3Completed
                                  ? "Completa P3 integrando la entrada ADC con la salida PWM."
                                  : "La ruta principal está completa; revisa tu reporte y consolida la práctica integrada."}
          </p>
          <button
            type="button"
            onClick={() => onSelectLevel(nextModule, nextLevel)}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white"
          >
            Abrir {nextLabel}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </article>
      </section>
    </div>
  );
}
