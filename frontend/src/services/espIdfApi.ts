import type { EspIdfOperationResponse, EspIdfPortsResponse, EspIdfStatus } from "../types/espidf";
import { apiRequest } from "./apiClient";

export function getEspIdfStatus() {
  return apiRequest<EspIdfStatus>("/espidf/status");
}

export function getEspIdfPorts() {
  return apiRequest<EspIdfPortsResponse>("/espidf/ports");
}

export function buildEspIdfProject(
  practiceId: string,
  parameters: Record<string, unknown>,
  jobId?: string
) {
  return apiRequest<EspIdfOperationResponse>("/espidf/build", {
    method: "POST",
    body: JSON.stringify({ practice_id: practiceId, parameters, job_id: jobId })
  });
}

export function flashEspIdfProject(jobId: string, port: string) {
  return apiRequest<EspIdfOperationResponse>("/espidf/flash", {
    method: "POST",
    body: JSON.stringify({ job_id: jobId, port })
  });
}
