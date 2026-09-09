import type { EvidenceRecord, EvidenceSummary } from "../types/evidence";
import { apiRequest } from "./apiClient";

export function logEvidence(record: EvidenceRecord) {
  return apiRequest<EvidenceRecord>("/evidence/log", {
    method: "POST",
    body: JSON.stringify(record)
  });
}

export function getEvidence() {
  return apiRequest<EvidenceRecord[]>("/evidence");
}

export function getEvidenceSummary() {
  return apiRequest<EvidenceSummary>("/evidence/summary");
}
