import type { SignalVisualKind } from "../../types/learning";

type SignalThumbnailProps = {
  kind: SignalVisualKind;
};

const paths: Record<SignalVisualKind, string> = {
  "flat-high": "M 10 20 L 150 20",
  "digital-step": "M 10 62 L 38 62 L 38 20 L 92 20 L 92 62 L 150 62",
  "analog-ramp": "M 10 64 C 42 62, 55 48, 80 42 C 108 35, 125 20, 150 18",
  "analog-wave": "M 10 43 C 28 10, 48 10, 66 43 C 84 76, 104 76, 122 43 C 132 25, 142 22, 150 34"
};

export function SignalThumbnail({ kind }: SignalThumbnailProps) {
  const digital = kind === "flat-high" || kind === "digital-step";
  return (
    <svg viewBox="0 0 160 82" className="h-20 w-full" role="img" aria-label="Representación gráfica de una señal">
      <line x1="10" y1="20" x2="150" y2="20" stroke="#cbd5e1" strokeDasharray="4 4" />
      <line x1="10" y1="62" x2="150" y2="62" stroke="#cbd5e1" strokeDasharray="4 4" />
      <path d={paths[kind]} fill="none" stroke={digital ? "#2563eb" : "#f97316"} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
