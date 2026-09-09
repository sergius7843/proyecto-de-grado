import type { CodeTraceItem, GeneratedFile, ValidationIssue } from "./practice";
import type { AppMode, LevelId, ModuleId } from "./session";

export type TutorContext = {
  mode: AppMode;
  active_module?: ModuleId | null;
  active_level?: LevelId;
  active_practice_id?: string;
  selected_pin?: number;
  selected_parameters?: Record<string, unknown>;
  validation_status?: "valid" | "warning" | "error";
  validation_issues?: ValidationIssue[];
  generated_files?: GeneratedFile[];
  code_trace?: CodeTraceItem[];
  evaluation_result?: "passed" | "review";
  last_user_action?: string;
  objective?: string;
  current_concept?: string;
  recent_error?: string;
  selected_mode?: "input" | "output";
  connection_type?: "active_high" | "active_low";
  gpio_state?: "HIGH" | "LOW";
  expected_component_state?: "on" | "off";
  student_prediction?: "on" | "off";
  input_mode?: "none" | "input" | "input_pullup" | "input_pulldown";
  button_state?: "free" | "pressed";
  expected_reading?: "HIGH" | "LOW" | "not_guaranteed";
  normalized_input?: number;
  raw_value?: number;
  resolution_bits?: 9 | 10 | 11 | 12;
  adc_levels?: number;
  digital_min?: number;
  digital_max?: number;
  adc_unit?: "ADC1" | "ADC2";
  adc_channel?: string;
  duty_percent?: number;
  pwm_frequency_hz?: number;
  pwm_resolution_bits?: 8 | 10 | 12;
  pwm_levels?: number;
  pwm_raw_duty?: number;
  pwm_pin?: number;
  adc_pin?: number;
  adc_resolution_bits?: 9 | 10 | 11 | 12;
  adc_raw_value?: number;
};

export type TutorResponse = {
  answer: string;
  intent: string;
  source: "rule" | "graph" | "tree" | "hybrid_rule_graph_llm" | "fallback";
  related_concepts: string[];
  suggested_actions: string[];
  used_llm: boolean;
  limitations?: string[];
};

export type TutorHealth = {
  status: "ok" | "degraded";
  provider: string;
  base_url: string;
  model: string;
  model_available: boolean;
  llm_enabled: boolean;
  fallback?: string | null;
};

export type TutorChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  source?: TutorResponse["source"];
  usedLlm?: boolean;
};
