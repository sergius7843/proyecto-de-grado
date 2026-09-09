import type { CodePreviewResponse } from "../types/practice";
import { apiRequest } from "./apiClient";

export function previewCode(practiceId: string, parameters: Record<string, unknown>) {
  return apiRequest<CodePreviewResponse>("/code/preview", {
    method: "POST",
    body: JSON.stringify({ practice_id: practiceId, parameters })
  });
}
