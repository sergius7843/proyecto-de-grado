import { ArrowDown, ArrowRight, CircleDot, CircuitBoard, Lightbulb, MousePointerClick, Power } from "lucide-react";
import type { GpioLearningState } from "../../types/session";

type UpdateGpioState = (updates: Partial<GpioLearningState>) => void;

type GpioDirectionExplorerProps = {
  state: GpioLearningState;
  pinNumber?: number;
  onUpdate: UpdateGpioState;
};

export function GpioDirectionExplorer({ state, pinNumber, onUpdate }: GpioDirectionExplorerProps) {
  const isOutput = state.selectedMode === "output";
  const pinLabel = pinNumber === undefined ? "PIN" : String(pinNumber);
  const logicalValue = state.gpioState === "HIGH" ? 1 : 0;

  return (
    <section className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <article className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="flex items-center gap-2 text-lab-gpio">
          <CircuitBoard size={20} aria-hidden="true" />
          <h3 className="font-semibold text-text-primary">Explora la dirección de la información</h3>
        </div>
        <p className="mt-3 text-sm leading-6 text-text-secondary">
          {isOutput ? "Queremos controlar un LED desde el ESP32." : "Queremos detectar el estado de un pulsador."}
        </p>
        <p className="mt-4 text-sm font-semibold text-text-primary">¿El ESP32 recibe o envía información?</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <button type="button" onClick={() => onUpdate({ selectedMode: "input" })} aria-pressed={!isOutput} className={`rounded-lg border p-3 text-sm font-semibold ${!isOutput ? "border-lab-gpio bg-lab-gpioSoft text-lab-gpio" : "border-border-soft bg-app-subtle text-text-secondary"}`}>
            Recibe · Entrada
          </button>
          <button type="button" onClick={() => onUpdate({ selectedMode: "output" })} aria-pressed={isOutput} className={`rounded-lg border p-3 text-sm font-semibold ${isOutput ? "border-lab-gpio bg-lab-gpioSoft text-lab-gpio" : "border-border-soft bg-app-subtle text-text-secondary"}`}>
            Envía · Salida
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-lab-gpioSoft bg-lab-gpioSoft p-5">
          <div className="flex flex-wrap items-center justify-center gap-3 text-center font-semibold text-text-primary">
            <span className="rounded-lg bg-white px-4 py-3">{isOutput ? "ESP32" : "Pulsador"}</span>
            <ArrowRight className="text-lab-gpio" aria-hidden="true" />
            <span className="rounded-lg bg-white px-4 py-3">Señal digital</span>
            <ArrowRight className="text-lab-gpio" aria-hidden="true" />
            <span className="rounded-lg bg-white px-4 py-3">{isOutput ? "LED" : "GPIO · ESP32"}</span>
          </div>
          <p className="mt-4 text-center text-sm font-semibold text-lab-gpio">
            {isOutput ? "Envía información → GPIO como SALIDA" : "Recibe información → GPIO como ENTRADA"}
          </p>
        </div>

        {isOutput ? (
          <div className="mt-4">
            <p className="text-sm font-semibold text-text-primary">Estado lógico de salida</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(["LOW", "HIGH"] as const).map((gpioState) => (
                <button key={gpioState} type="button" onClick={() => onUpdate({ gpioState })} aria-pressed={state.gpioState === gpioState} className={`h-10 rounded-lg border text-sm font-semibold ${state.gpioState === gpioState ? "border-lab-primary bg-lab-primary text-white" : "border-border-soft bg-white text-text-secondary"}`}>
                  {gpioState}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </article>

      <article className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <h3 className="font-semibold text-text-primary">Configuración ↔ código</h3>
        <p className="mt-2 text-sm leading-6 text-text-secondary">La selección visual modifica el mismo pin, modo y estado mostrados aquí.</p>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-950 p-4 text-sm leading-7 text-slate-100"><code>{`gpio_set_direction(GPIO_NUM_${pinLabel}, GPIO_MODE_${isOutput ? "OUTPUT" : "INPUT"});${isOutput ? `\ngpio_set_level(GPIO_NUM_${pinLabel}, ${logicalValue});` : ""}`}</code></pre>
        <dl className="mt-4 space-y-3 text-sm leading-6">
          <div className="rounded-lg bg-app-subtle p-3">
            <dt className="font-mono font-semibold text-lab-primary">GPIO_NUM_{pinLabel}</dt>
            <dd className="text-text-secondary">↑ pin seleccionado directamente en el pinout</dd>
          </div>
          <div className="rounded-lg bg-app-subtle p-3">
            <dt className="font-mono font-semibold text-lab-gpio">GPIO_MODE_{isOutput ? "OUTPUT" : "INPUT"}</dt>
            <dd className="text-text-secondary">↑ modo según la dirección de información</dd>
          </div>
          {isOutput ? <div className="rounded-lg bg-app-subtle p-3 text-text-secondary"><strong className="text-text-primary">{logicalValue}</strong> → {state.gpioState}. El efecto físico según la conexión se estudiará en G2.</div> : null}
        </dl>
      </article>
    </section>
  );
}

type GpioLogicExplorerProps = {
  state: GpioLearningState;
  pinNumber?: number;
  onUpdate: UpdateGpioState;
};

export function GpioLogicExplorer({ state, pinNumber, onUpdate }: GpioLogicExplorerProps) {
  const expectedOn = state.connectionType === "active_high" ? state.gpioState === "HIGH" : state.gpioState === "LOW";
  const logicalValue = state.gpioState === "HIGH" ? 1 : 0;
  const predictionCorrect = state.studentPrediction === (expectedOn ? "on" : "off");

  function resetPrediction(updates: Partial<GpioLearningState>) {
    onUpdate({ ...updates, studentPrediction: undefined, predictionRevealed: false });
  }

  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="flex items-center gap-2 text-lab-gpio">
        <Lightbulb size={20} aria-hidden="true" />
        <h3 className="font-semibold text-text-primary">Predicción → observación → explicación</h3>
      </div>
      <div className="mt-4 grid gap-5 2xl:grid-cols-[0.85fr_1.15fr]">
        <div>
          <p className="text-sm font-semibold text-text-primary">1. Elige la conexión</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {(["active_high", "active_low"] as const).map((connectionType) => (
              <button key={connectionType} type="button" onClick={() => resetPrediction({ connectionType })} aria-pressed={state.connectionType === connectionType} className={`rounded-lg border p-3 text-sm font-semibold ${state.connectionType === connectionType ? "border-lab-gpio bg-lab-gpioSoft text-lab-gpio" : "border-border-soft bg-app-subtle text-text-secondary"}`}>
                {connectionType === "active_high" ? "Circuito A · activo en HIGH" : "Circuito B · activo en LOW"}
              </button>
            ))}
          </div>
          <div className="mt-3 rounded-xl border border-border-soft bg-app-subtle p-4 text-center text-sm font-semibold text-text-primary">
            {state.connectionType === "active_high" ? "GPIO → resistencia → LED → GND" : "3.3 V → resistencia → LED → GPIO"}
          </div>

          <p className="mt-4 text-sm font-semibold text-text-primary">2. Establece el estado GPIO</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(["LOW", "HIGH"] as const).map((gpioState) => (
              <button key={gpioState} type="button" onClick={() => resetPrediction({ gpioState })} aria-pressed={state.gpioState === gpioState} className={`h-10 rounded-lg border text-sm font-semibold ${state.gpioState === gpioState ? "border-lab-primary bg-lab-primary text-white" : "border-border-soft bg-white text-text-secondary"}`}>
                {gpioState}
              </button>
            ))}
          </div>

          <p className="mt-4 text-sm font-semibold text-text-primary">3. Predice antes de revelar</p>
          <p className="mt-1 text-sm text-text-secondary">¿Qué ocurrirá con el LED?</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(["on", "off"] as const).map((prediction) => (
              <button key={prediction} type="button" onClick={() => onUpdate({ studentPrediction: prediction, predictionRevealed: false })} aria-pressed={state.studentPrediction === prediction} className={`h-10 rounded-lg border text-sm font-semibold ${state.studentPrediction === prediction ? "border-lab-info bg-lab-infoSoft text-lab-info" : "border-border-soft bg-app-subtle text-text-secondary"}`}>
                {prediction === "on" ? "Se encenderá" : "Se apagará"}
              </button>
            ))}
          </div>
          <button type="button" disabled={!state.studentPrediction} onClick={() => onUpdate({ predictionRevealed: true })} className="mt-3 h-10 w-full rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">
            Comprobar predicción
          </button>
        </div>

        <div className="rounded-xl border border-border-soft bg-app-subtle p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-text-muted">Resultado del circuito</p>
          {!state.predictionRevealed ? (
            <div className="mt-8 flex flex-col items-center justify-center text-center text-text-muted">
              <MousePointerClick size={38} aria-hidden="true" />
              <p className="mt-3 text-sm leading-6">Registra una predicción y pulsa “Comprobar” para revelar el efecto.</p>
            </div>
          ) : (
            <div className="mt-5" aria-live="polite">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-white p-4 text-center"><p className="text-xs text-text-muted">GPIO</p><p className="mt-1 text-xl font-semibold text-lab-primary">{state.gpioState}</p></div>
                <div className="rounded-lg bg-white p-4 text-center"><p className="text-xs text-text-muted">Tipo</p><p className="mt-1 font-semibold text-text-primary">{state.connectionType === "active_high" ? "Activo en HIGH" : "Activo en LOW"}</p></div>
                <div className="rounded-lg bg-white p-4 text-center"><p className="text-xs text-text-muted">LED</p><p className={`mt-1 text-xl font-semibold ${expectedOn ? "text-lab-warning" : "text-text-muted"}`}>{expectedOn ? "ENCENDIDO" : "APAGADO"}</p></div>
              </div>
              <p className={`mt-4 rounded-lg p-3 text-sm font-semibold ${predictionCorrect ? "bg-lab-successSoft text-lab-success" : "bg-lab-warningSoft text-text-primary"}`}>
                {predictionCorrect ? "Tu predicción coincide con la conexión." : "La predicción no coincide. Observa cuál estado activa esta conexión y vuelve a probar."}
              </p>
            </div>
          )}
          <pre className="mt-5 overflow-x-auto rounded-xl bg-slate-950 p-4 text-sm text-slate-100"><code>{`gpio_set_level(GPIO_NUM_${pinNumber ?? "PIN"}, ${logicalValue}); // ${state.gpioState}`}</code></pre>
          <p className="mt-4 rounded-lg border border-lab-infoSoft bg-lab-infoSoft p-3 text-sm leading-6 text-text-secondary">
            <strong className="text-text-primary">El código establece el estado lógico.</strong> La conexión determina el efecto físico.
          </p>
        </div>
      </div>
    </section>
  );
}

type GpioInputExplorerProps = {
  state: GpioLearningState;
  pinNumber?: number;
  onUpdate: UpdateGpioState;
};

export function expectedInputReading(state: Pick<GpioLearningState, "inputMode" | "buttonState">) {
  if (state.inputMode === "none") return "not_guaranteed" as const;
  if (state.inputMode === "pullup") return state.buttonState === "free" ? "HIGH" as const : "LOW" as const;
  return state.buttonState === "free" ? "LOW" as const : "HIGH" as const;
}

export function GpioInputExplorer({ state, pinNumber, onUpdate }: GpioInputExplorerProps) {
  const reading = expectedInputReading(state);
  const inputModeLabel = state.inputMode === "none" ? "GPIO_MODE_INPUT · sin polarización" : state.inputMode === "pullup" ? "INPUT_PULLUP" : "Entrada con pull-down";

  return (
    <section className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
      <article className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <div className="flex items-center gap-2 text-lab-gpio">
          <CircleDot size={20} aria-hidden="true" />
          <h3 className="font-semibold text-text-primary">Explora una entrada digital</h3>
        </div>
        <p className="mt-4 text-sm font-semibold text-text-primary">1. Selecciona la polarización</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {(["none", "pullup", "pulldown"] as const).map((inputMode) => (
            <button key={inputMode} type="button" onClick={() => onUpdate({ inputMode })} aria-pressed={state.inputMode === inputMode} className={`rounded-lg border p-3 text-sm font-semibold ${state.inputMode === inputMode ? "border-lab-gpio bg-lab-gpioSoft text-lab-gpio" : "border-border-soft bg-app-subtle text-text-secondary"}`}>
              {inputMode === "none" ? "Ninguna" : inputMode === "pullup" ? "Pull-up" : "Pull-down"}
            </button>
          ))}
        </div>

        <p className="mt-4 text-sm font-semibold text-text-primary">2. Cambia el pulsador</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(["free", "pressed"] as const).map((buttonState) => (
            <button key={buttonState} type="button" onClick={() => onUpdate({ buttonState })} aria-pressed={state.buttonState === buttonState} className={`h-11 rounded-lg border text-sm font-semibold ${state.buttonState === buttonState ? "border-lab-primary bg-lab-primary text-white" : "border-border-soft bg-app-subtle text-text-secondary"}`}>
              {buttonState === "free" ? "Libre" : "Presionado"}
            </button>
          ))}
        </div>

        <div className="mt-5 rounded-xl border border-border-soft bg-app-subtle p-5 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-text-muted">El GPIO sigue siendo una entrada</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 font-semibold text-text-primary">
            <span className="rounded-lg bg-white px-4 py-3">Pulsador {state.buttonState === "free" ? "libre" : "presionado"}</span>
            <ArrowRight className="text-lab-gpio" aria-hidden="true" />
            <span className="rounded-lg bg-white px-4 py-3">GPIO {pinNumber ?? "—"} · INPUT</span>
            <ArrowRight className="text-lab-gpio" aria-hidden="true" />
            <span className={`rounded-lg px-4 py-3 ${reading === "not_guaranteed" ? "bg-lab-warningSoft text-lab-warning" : "bg-lab-successSoft text-lab-success"}`}>
              {reading === "not_guaranteed" ? "NO GARANTIZADO" : reading}
            </span>
          </div>
          {reading === "not_guaranteed" ? <p className="mt-3 text-sm text-text-secondary">Sin una referencia, la entrada abierta puede quedar flotante; no simulamos ruido aleatorio.</p> : null}
        </div>
      </article>

      <article className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
        <h3 className="font-semibold text-text-primary">Lectura y configuración</h3>
        <div className="mt-4 overflow-hidden rounded-xl border border-border-soft">
          <table className="w-full text-left text-sm">
            <thead className="bg-app-muted text-text-secondary"><tr><th className="px-4 py-3">Pulsador</th><th className="px-4 py-3">Con INPUT_PULLUP</th></tr></thead>
            <tbody className="divide-y divide-border-soft bg-white">
              <tr><td className="px-4 py-3">Libre</td><td className="px-4 py-3 font-semibold text-lab-success">HIGH</td></tr>
              <tr><td className="px-4 py-3">Presionado hacia GND</td><td className="px-4 py-3 font-semibold text-lab-primary">LOW</td></tr>
            </tbody>
          </table>
        </div>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-950 p-4 text-sm leading-7 text-slate-100"><code>{`gpio_set_direction(GPIO_NUM_${pinNumber ?? "PIN"}, GPIO_MODE_INPUT);${state.inputMode === "pullup" ? `\ngpio_set_pull_mode(GPIO_NUM_${pinNumber ?? "PIN"}, GPIO_PULLUP_ONLY);` : state.inputMode === "pulldown" ? `\ngpio_set_pull_mode(GPIO_NUM_${pinNumber ?? "PIN"}, GPIO_PULLDOWN_ONLY);` : `\ngpio_set_pull_mode(GPIO_NUM_${pinNumber ?? "PIN"}, GPIO_FLOATING);`}`}</code></pre>
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-lab-infoSoft bg-lab-infoSoft p-3 text-sm leading-6 text-text-secondary">
          <Power size={17} className="mt-1 shrink-0 text-lab-info" aria-hidden="true" />
          <p><strong className="text-text-primary">{inputModeLabel}</strong>: la polarización define el estado de reposo; no convierte el pin en salida.</p>
        </div>
        <div className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-lab-gpioSoft p-3 text-sm font-semibold text-text-primary">
          Pulsador <ArrowDown size={16} aria-hidden="true" /> GPIO entrada <ArrowDown size={16} aria-hidden="true" /> estado lógico <ArrowDown size={16} aria-hidden="true" /> acción preconfigurada
        </div>
      </article>
    </section>
  );
}
