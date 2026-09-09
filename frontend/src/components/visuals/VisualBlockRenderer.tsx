import type { VisualType } from "../../types/learning";
import { AnalogSignal } from "./AnalogSignal";
import { DigitalSignal } from "./DigitalSignal";
import { PwmSignal } from "./PwmSignal";

type VisualBlockRendererProps = {
  type: VisualType;
  digitalState?: "LOW" | "HIGH";
  connectionType?: "active_high" | "active_low";
  onDigitalStateChange?: (state: "LOW" | "HIGH") => void;
};

export function VisualBlockRenderer({ type, digitalState, connectionType, onDigitalStateChange }: VisualBlockRendererProps) {
  if (type === "analog") return <AnalogSignal />;
  if (type === "pwm") return <PwmSignal />;
  return <DigitalSignal state={digitalState} connectionType={connectionType} onStateChange={onDigitalStateChange} />;
}
