import type { PracticeSessionState } from "./practice";

export type AppMode = "student" | "teacher";

export type Peripheral = "gpio" | "adc" | "pwm";

export type ModuleId = "signals" | Peripheral;

export type LevelId = string;

export type LevelCompletionStatus = "not_started" | "in_progress" | "completed" | "completed_with_support";

export type LevelProgress = {
  status: LevelCompletionStatus;
  attempts: number;
  recentError?: string;
  completedAt?: string;
};

export type GpioLearningState = {
  selectedMode: "input" | "output";
  gpioState: "LOW" | "HIGH";
  connectionType: "active_high" | "active_low";
  studentPrediction?: "on" | "off";
  predictionRevealed: boolean;
  inputMode: "none" | "pullup" | "pulldown";
  buttonState: "free" | "pressed";
};

export type AdcResolutionBits = 9 | 10 | 11 | 12;

export type AdcLearningState = {
  normalizedInput: number;
  prediction?: "increase" | "decrease" | "same";
  predictionRevealed: boolean;
  resolutionBits: AdcResolutionBits;
};

export type PwmResolutionBits = 8 | 10 | 12;

export type PwmLearningState = {
  dutyPercent: number;
  frequencyHz: number;
  resolutionBits: PwmResolutionBits;
  prediction?: "increase" | "decrease" | "same";
  predictionRevealed: boolean;
  pwmPinId: string | null;
  adcPinId: string | null;
};

export type PinFilter = Peripheral | "restrictions";

export type AppView =
  | "home"
  | "learning-path"
  | "pinout"
  | "module"
  | "practices"
  | "practice-configurator"
  | "evaluations"
  | "evidence"
  | "student-report"
  | "presentations"
  | "settings"
  | "signals"
  | "questions";

export type PinState = "default" | "compatible" | "selected" | "incompatible" | "warning";

export type PinCapability =
  | "digitalInput"
  | "digitalOutput"
  | "adc"
  | "pwm"
  | "uart"
  | "i2c"
  | "spi"
  | "power"
  | "ground"
  | "enable";

export type Esp32Pin = {
  id: string;
  label: string;
  gpio?: number;
  x: number;
  y: number;
  side: "left" | "right";
  type: "gpio" | "power" | "ground" | "system";
  capabilities: PinCapability[];
  aliases: string[];
  recommendedFor: string[];
  restrictions: string[];
  warning?: string;
  inputOnly?: boolean;
  bootSensitive?: boolean;
  adcUnit?: "ADC1" | "ADC2";
  adcChannel?: number;
  adcChannelMacro?: string;
};

export type SessionState = {
  sessionId: string;
  contextVersion: number;
  mode: AppMode | null;
  view: AppView;
  activeModule: ModuleId | null;
  activeLevel: LevelId;
  pinFilter: PinFilter;
  selectedPinId: string | null;
  progress: number;
  unlockedLevels: Record<ModuleId, LevelId[]>;
  evaluationResults: Record<string, "passed" | "review">;
  levelProgress: Record<string, LevelProgress>;
  gpioLearning: GpioLearningState;
  adcLearning: AdcLearningState;
  pwmLearning: PwmLearningState;
  practiceSession: PracticeSessionState;
};
