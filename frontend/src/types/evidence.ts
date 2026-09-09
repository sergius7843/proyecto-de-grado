import type { LevelId, ModuleId } from "./session";

export type EvidenceRecord = {
  id?: string;
  timestamp?: string;
  event_type: string;
  mode: "student" | "teacher";
  module?: ModuleId | null;
  level?: LevelId;
  practice_id?: string;
  selected_parameters?: Record<string, unknown>;
  validation_status?: "valid" | "warning" | "error";
  generated_code?: boolean;
  evaluation_result?: "passed" | "review";
  tutor_interactions?: number;
  tutor_used_llm?: boolean;
  difficulty_tags?: string[];
};

export type EvidenceSummary = {
  total_records: number;
  practices_opened: number;
  validations: Record<"valid" | "warning" | "error", number>;
  generated_code_events: number;
  tutor_interactions: number;
  tutor_llm_interactions: number;
  difficulty_tags: Record<string, number>;
  evaluation_results: Record<"passed" | "review", number>;
};
