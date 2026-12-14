import type { TutorContext, TutorHealth, TutorHistoryTurn, TutorResponse } from "../types/tutor";
import { apiRequest } from "./apiClient";

export function getTutorHealth() {
  return apiRequest<TutorHealth>("/tutor/health");
}

export function askTutor(message: string, context: TutorContext, history: TutorHistoryTurn[] = [], requestId?: string) {
  return apiRequest<TutorResponse>("/tutor/ask", {
    method: "POST",
    body: JSON.stringify({ message, context, history, request_id: requestId })
  });
}

export function askTutorHint(message: string, context: TutorContext, history: TutorHistoryTurn[] = [], requestId?: string) {
  return apiRequest<TutorResponse>("/tutor/hint", {
    method: "POST",
    body: JSON.stringify({ message, context, history, request_id: requestId })
  });
}

export function explainValidation(validationCode: string, context: TutorContext, history: TutorHistoryTurn[] = [], requestId?: string) {
  return apiRequest<TutorResponse>("/tutor/explain-validation", {
    method: "POST",
    body: JSON.stringify({ validation_code: validationCode, context, history, request_id: requestId })
  });
}

export function explainCode(question: string, context: TutorContext, history: TutorHistoryTurn[] = [], requestId?: string) {
  return apiRequest<TutorResponse>("/tutor/explain-code", {
    method: "POST",
    body: JSON.stringify({ question, context, history, request_id: requestId })
  });
}
