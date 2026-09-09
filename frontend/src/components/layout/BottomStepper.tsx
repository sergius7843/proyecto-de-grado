import { CheckCircle2 } from "lucide-react";
import type { AppView } from "../../types/session";

const steps = [
  { id: "concept", label: "Concepto", views: ["home", "learning-path", "module"] },
  { id: "pin", label: "Pin físico", views: ["pinout"] },
  { id: "signal", label: "Señal", views: ["signals"] },
  { id: "practice", label: "Práctica", views: ["practices", "practice-configurator"] },
  { id: "evaluation", label: "Evaluación", views: ["evaluations"] }
];

type BottomStepperProps = {
  currentView: AppView;
};

export function BottomStepper({ currentView }: BottomStepperProps) {
  return (
    <div className="app-stepper border-t border-border-soft bg-white px-4 py-3 lg:px-6">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {steps.map((step, index) => {
          const isActive = step.views.includes(currentView);
          return (
            <div
              key={step.id}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${
                isActive
                  ? "border-lab-primary bg-lab-primarySoft text-lab-primary"
                  : "border-border-soft bg-white text-text-muted"
              }`}
            >
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>{index + 1}. {step.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
