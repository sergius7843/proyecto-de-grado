import { ArrowRight, CircleDot } from "lucide-react";

type GpioInputPracticeVisualProps = {
  pinNumber?: number;
  useInternalPullup: boolean;
  buttonState: "free" | "pressed";
  onButtonStateChange: (state: "free" | "pressed") => void;
};

export function GpioInputPracticeVisual({ pinNumber, useInternalPullup, buttonState, onButtonStateChange }: GpioInputPracticeVisualProps) {
  const pressed = buttonState === "pressed";
  const reading = useInternalPullup ? (pressed ? "LOW" : "HIGH") : "Según la conexión externa";

  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="flex items-center gap-2 text-lab-gpio">
        <CircleDot size={20} aria-hidden="true" />
        <h3 className="font-semibold text-text-primary">Pulsador como entrada digital</h3>
      </div>
      <p className="mt-2 text-sm leading-6 text-text-secondary">
        El pulsador envía información al ESP32. El GPIO permanece configurado como entrada y el programa consulta su nivel lógico.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => onButtonStateChange("free")} aria-pressed={!pressed} className={`h-10 rounded-lg border text-sm font-semibold ${!pressed ? "border-lab-primary bg-lab-primary text-white" : "border-border-soft bg-app-subtle text-text-secondary"}`}>
          Pulsador libre
        </button>
        <button type="button" onClick={() => onButtonStateChange("pressed")} aria-pressed={pressed} className={`h-10 rounded-lg border text-sm font-semibold ${pressed ? "border-lab-primary bg-lab-primary text-white" : "border-border-soft bg-app-subtle text-text-secondary"}`}>
          Pulsador presionado
        </button>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3 rounded-xl border border-lab-gpioSoft bg-lab-gpioSoft p-5 text-center font-semibold text-text-primary">
        <span className="rounded-lg bg-white px-4 py-3">Pulsador</span>
        <ArrowRight className="text-lab-gpio" aria-hidden="true" />
        <span className="rounded-lg bg-white px-4 py-3">GPIO {pinNumber ?? "—"} · INPUT</span>
        <ArrowRight className="text-lab-gpio" aria-hidden="true" />
        <span className="rounded-lg bg-white px-4 py-3 text-lab-gpio">{reading}</span>
      </div>

      <p className="mt-4 rounded-lg border border-lab-infoSoft bg-lab-infoSoft p-3 text-sm leading-6 text-text-secondary">
        {useInternalPullup
          ? "INPUT_PULLUP define HIGH con el pulsador libre y LOW al presionarlo hacia GND. No convierte el GPIO en salida."
          : "La resistencia externa debe mantener un estado definido cuando el pulsador está libre; la lectura exacta depende de cómo esté conectada."}
      </p>

      <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-950 p-4 text-sm leading-7 text-slate-100"><code>{`gpio_set_direction(GPIO_NUM_${pinNumber ?? "PIN"}, GPIO_MODE_INPUT);${useInternalPullup ? `\ngpio_set_pull_mode(GPIO_NUM_${pinNumber ?? "PIN"}, GPIO_PULLUP_ONLY);` : ""}\nint estado = gpio_get_level(GPIO_NUM_${pinNumber ?? "PIN"});`}</code></pre>
    </section>
  );
}
