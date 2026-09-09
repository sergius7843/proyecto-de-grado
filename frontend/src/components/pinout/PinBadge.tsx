import { AlertTriangle, CheckCircle2, Circle, MousePointer2, XCircle } from "lucide-react";
import type { PinState } from "../../types/session";

type PinBadgeProps = {
  state: PinState;
};

const badgeMap = {
  default: {
    label: "Sin filtro",
    className: "border-border-soft bg-white text-text-secondary",
    icon: Circle
  },
  compatible: {
    label: "Compatible",
    className: "border-lab-successSoft bg-lab-successSoft text-lab-success",
    icon: CheckCircle2
  },
  selected: {
    label: "Seleccionado",
    className: "border-lab-primary bg-lab-primarySoft text-lab-primary",
    icon: MousePointer2
  },
  incompatible: {
    label: "No compatible",
    className: "border-lab-dangerSoft bg-lab-dangerSoft text-lab-danger",
    icon: XCircle
  },
  warning: {
    label: "Precaución",
    className: "border-lab-warningSoft bg-lab-warningSoft text-lab-warning",
    icon: AlertTriangle
  }
};

export function PinBadge({ state }: PinBadgeProps) {
  const badge = badgeMap[state];
  const Icon = badge.icon;

  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${badge.className}`}>
      <Icon size={14} aria-hidden="true" />
      {badge.label}
    </span>
  );
}
