import type { PracticeParameter } from "../../types/practice";
import type { Esp32Pin } from "../../types/session";

type ParameterFieldProps = {
  parameter: PracticeParameter;
  value: unknown;
  pins: Esp32Pin[];
  onChange: (key: string, value: unknown) => void;
};

function pinMatches(parameter: PracticeParameter, pin: Esp32Pin) {
  if (pin.type !== "gpio" || pin.gpio === undefined) return false;
  if (parameter.type === "adc_pin") {
    return pin.capabilities.includes("adc") && pin.aliases.some((alias) => alias.startsWith("ADC1_CH"));
  }
  if (parameter.type === "pwm_pin") return pin.capabilities.includes("pwm") && !pin.inputOnly;
  if (parameter.type === "gpio_input_pin") return pin.capabilities.includes("digitalInput");
  if (parameter.type === "gpio_output_pin") return pin.capabilities.includes("digitalOutput") && !pin.inputOnly;
  if (parameter.type === "gpio_pin") return pin.capabilities.includes("digitalInput") || pin.capabilities.includes("digitalOutput");
  return false;
}

export function ParameterField({ parameter, value, pins, onChange }: ParameterFieldProps) {
  const fieldId = `field-${parameter.id}`;

  if (parameter.type === "select") {
    return (
      <label className="block" htmlFor={fieldId}>
        <span className="text-sm font-semibold text-text-primary">{parameter.label}</span>
        <select
          id={fieldId}
          value={String(value ?? parameter.default ?? "")}
          onChange={(event) => {
            const option = parameter.options.find((item) => String(item.value) === event.target.value);
            onChange(parameter.id, option?.value ?? event.target.value);
          }}
          className="mt-2 h-11 w-full rounded-lg border border-border-soft bg-white px-3 text-sm text-text-primary outline-none focus:border-lab-primary"
        >
          {parameter.options.map((option) => (
            <option key={String(option.value)} value={String(option.value)}>
              {option.label}
            </option>
          ))}
        </select>
        {parameter.help_text ? <span className="mt-1 block text-xs leading-5 text-text-muted">{parameter.help_text}</span> : null}
      </label>
    );
  }

  if (parameter.type === "number") {
    const numberValue = Number(value ?? parameter.default ?? parameter.min ?? 0);
    const hasRange = parameter.min !== undefined && parameter.max !== undefined;

    return (
      <label className="block" htmlFor={fieldId}>
        <span className="flex items-center justify-between gap-3 text-sm font-semibold text-text-primary">
          {parameter.label}
          <span className="font-mono text-xs text-text-muted">{numberValue}</span>
        </span>
        {hasRange ? (
          <input
            id={fieldId}
            type="range"
            min={parameter.min}
            max={parameter.max}
            step={parameter.step ?? 1}
            value={numberValue}
            onChange={(event) => onChange(parameter.id, Number(event.target.value))}
            className="mt-3 w-full accent-blue-600"
          />
        ) : (
          <input
            id={fieldId}
            type="number"
            value={numberValue}
            onChange={(event) => onChange(parameter.id, Number(event.target.value))}
            className="mt-2 h-11 w-full rounded-lg border border-border-soft bg-white px-3 text-sm text-text-primary outline-none focus:border-lab-primary"
          />
        )}
        {parameter.help_text ? <span className="mt-1 block text-xs leading-5 text-text-muted">{parameter.help_text}</span> : null}
      </label>
    );
  }

  if (parameter.type === "boolean") {
    return (
      <label className="flex items-center justify-between gap-3 rounded-xl border border-border-soft bg-app-subtle p-3">
        <span>
          <span className="block text-sm font-semibold text-text-primary">{parameter.label}</span>
          {parameter.help_text ? <span className="mt-1 block text-xs leading-5 text-text-muted">{parameter.help_text}</span> : null}
        </span>
        <input
          type="checkbox"
          checked={Boolean(value ?? parameter.default ?? false)}
          onChange={(event) => onChange(parameter.id, event.target.checked)}
          className="h-5 w-5 accent-blue-600"
        />
      </label>
    );
  }

  const compatiblePins = pins.filter((pin) => pinMatches(parameter, pin));

  return (
    <label className="block" htmlFor={fieldId}>
      <span className="text-sm font-semibold text-text-primary">{parameter.label}</span>
      <select
        id={fieldId}
        value={String(value ?? parameter.default ?? "")}
        onChange={(event) => onChange(parameter.id, Number(event.target.value))}
        className="mt-2 h-11 w-full rounded-lg border border-border-soft bg-white px-3 text-sm text-text-primary outline-none focus:border-lab-primary"
      >
        {compatiblePins.map((pin) => (
          <option key={pin.id} value={pin.gpio}>
            {pin.label}
          </option>
        ))}
      </select>
      {parameter.help_text ? <span className="mt-1 block text-xs leading-5 text-text-muted">{parameter.help_text}</span> : null}
      {parameter.type === "adc_pin" ? (
        <span className="mt-1 block text-xs leading-5 text-lab-warning">
          ADC2 existe en el ESP32, pero no se utiliza en las prácticas de esta versión. Selecciona un pin ADC1.
        </span>
      ) : null}
    </label>
  );
}
