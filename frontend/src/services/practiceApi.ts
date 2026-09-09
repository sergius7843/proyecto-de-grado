import type { PracticeDefinition, PracticeValidationResult } from "../types/practice";
import type { Esp32Pin } from "../types/session";
import { apiRequest } from "./apiClient";

export function getHealth() {
  return apiRequest<{ status: string; service: string }>("/health");
}

export function getPractices() {
  return apiRequest<PracticeDefinition[]>("/practices");
}

export function getPractice(practiceId: string) {
  return apiRequest<PracticeDefinition>(`/practices/${practiceId}`);
}

export function getPins() {
  return apiRequest<Esp32Pin[]>("/pins");
}

export function validatePractice(practiceId: string, parameters: Record<string, unknown>) {
  return apiRequest<PracticeValidationResult>("/practices/validate", {
    method: "POST",
    body: JSON.stringify({ practice_id: practiceId, parameters })
  });
}
