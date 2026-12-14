import type { Peripheral } from "./session";

export type ParameterType = "number" | "select" | "boolean" | "gpio_pin" | "gpio_input_pin" | "gpio_output_pin" | "adc_pin" | "pwm_pin";

export type PracticeParameterOption = {
  label: string;
  value: string | number | boolean;
  description?: string;
};

export type PracticeParameter = {
  id: string;
  label: string;
  type: ParameterType;
  required: boolean;
  default?: string | number | boolean;
  min?: number;
  max?: number;
  step?: number;
  options: PracticeParameterOption[];
  help_text?: string;
  hidden?: boolean;
};

export type PracticeDefinition = {
  id: string;
  peripheral: Peripheral;
  level: string;
  title: string;
  short_title: string;
  objective: string;
  description: string;
  required_components: string[];
  parameters: PracticeParameter[];
  template_id: string;
  expected_result: string;
  related_concepts: string[];
  tutor_hints: string[];
};

export type ValidationIssue = {
  code: string;
  field?: string | null;
  message: string;
  severity?: "blocking" | "warning" | "info" | string;
  educational_explanation?: string | null;
  suggested_action?: string | null;
  related_concepts?: string[];
};

export type PracticeValidationResult = {
  status: "valid" | "warning" | "error";
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  normalized_parameters: Record<string, unknown>;
  can_generate: boolean;
};

export type GeneratedFile = {
  path: string;
  language: string;
  content: string;
};

export type CodeTraceItem = {
  parameter: string;
  label: string;
  value: string;
  code_reference: string;
  explanation: string;
};

export type CodePreviewResponse = {
  practice_id: string;
  validation: PracticeValidationResult;
  files: GeneratedFile[];
  trace: CodeTraceItem[];
};

export type PracticeSessionState = {
  selectedPracticeId?: string;
  practiceSessionId?: string;
  module?: Peripheral;
  level?: string;
  selectedPracticeParameters: Record<string, unknown>;
  validationResult?: PracticeValidationResult;
  generatedFiles?: GeneratedFile[];
  codeTrace?: CodeTraceItem[];
  lastGeneratedAt?: string;
};
