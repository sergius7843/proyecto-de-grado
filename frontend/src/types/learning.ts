import type { LevelId, ModuleId, Peripheral } from "./session";

export type VisualType = "digital" | "analog" | "pwm";

export type ConceptBlock = {
  title: string;
  explanation: string;
};

export type LessonLevel = {
  id: LevelId;
  title: string;
  shortTitle: string;
  objective: string;
  attention: string;
  prerequisite: string;
  keyIdea: string;
  example: string;
  conceptBlocks: ConceptBlock[];
  keyPoints: string[];
  commonMistakes: string[];
  application: string;
  visualType: VisualType;
  practiceTitle: string;
  practiceDescription: string;
  evaluationId: string;
  tutorQuestions: string[];
};

export type LearningModule = {
  id: Peripheral;
  title: string;
  subtitle: string;
  description: string;
  color: "gpio" | "adc" | "pwm";
  levels: LessonLevel[];
};

export type EvaluationOption = {
  id: string;
  text: string;
};

export type EvaluationQuestion = {
  id: string;
  moduleId: Peripheral;
  levelId: LevelId;
  prompt: string;
  options: EvaluationOption[];
  correctOptionId: string;
  feedbackCorrect: string;
  feedbackIncorrect: string;
  reviewHint: string;
};

export type BloomProcess = "comprender" | "aplicar" | "interpretar" | "diferenciar" | "clasificar" | "analizar";

export type SignalVisualKind = "flat-high" | "digital-step" | "analog-ramp" | "analog-wave";

export type Misconception = {
  id: string;
  statement: string;
  correction: string;
};

type FormativeActivityBase = {
  id: string;
  title: string;
  prompt: string;
  feedbackCorrect: string;
  feedbackIncorrect: string;
  misconceptionId?: string;
};

export type ClassificationActivity = FormativeActivityBase & {
  type: "classification";
  mode: "select-digital" | "label-each";
  items: Array<{
    id: string;
    label: string;
    visual: SignalVisualKind;
    category: "digital" | "analog";
  }>;
};

export type BinaryPredictionActivity = FormativeActivityBase & {
  type: "binary_prediction";
  expectedAnswer: "yes" | "no";
};

export type SliderTargetActivity = FormativeActivityBase & {
  type: "slider_target";
  min: number;
  max: number;
  step: number;
  targetMin: number;
  targetMax: number;
  unit: string;
};

export type MatchingActivity = FormativeActivityBase & {
  type: "matching";
  pairs: Array<{
    id: string;
    label: string;
    correctOptionId: string;
  }>;
  options: Array<{ id: string; label: string }>;
};

export type ControlledCorrectionActivity = FormativeActivityBase & {
  type: "controlled_correction";
  statement: string;
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
};

export type SingleChoiceActivity = FormativeActivityBase & {
  type: "single_choice";
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
  codeSnippet?: string;
};

export type PinSelectionActivity = FormativeActivityBase & {
  type: "pin_selection";
  requiredCapability: "digitalInput" | "digitalOutput" | "adc1";
};

export type SequenceOrderActivity = FormativeActivityBase & {
  type: "sequence_order";
  items: Array<{ id: string; label: string }>;
  correctOrder: string[];
};

export type FormativeActivity =
  | ClassificationActivity
  | BinaryPredictionActivity
  | SliderTargetActivity
  | MatchingActivity
  | ControlledCorrectionActivity
  | SingleChoiceActivity
  | PinSelectionActivity
  | SequenceOrderActivity;

export type InstructionalLevel = {
  id: LevelId;
  title: string;
  shortTitle: string;
  observableObjective: string;
  bloom: BloomProcess[];
  currentConcept: string;
  openingQuestion: string;
  essentialConcepts: ConceptBlock[];
  observationSummary: string;
  tutorQuestions: string[];
  misconceptions: Misconception[];
  activities: FormativeActivity[];
  physicalPractice?: {
    required: boolean;
    practiceId?: string;
  };
};

export type InstructionalModule = {
  id: ModuleId;
  title: string;
  subtitle: string;
  description: string;
  levels: InstructionalLevel[];
};
