import type { SerialMonitorStatus } from "../types/serial";
import { API_BASE_URL } from "./apiClient";

type ErrorPayload = {
  detail?: string | { message?: string };
};

async function serialRequest(path: string, options?: RequestInit): Promise<SerialMonitorStatus> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers }
  });
  if (!response.ok) {
    let payload: ErrorPayload | undefined;
    try {
      payload = await response.json() as ErrorPayload;
    } catch {
      payload = undefined;
    }
    const detail = payload?.detail;
    const message = typeof detail === "string" ? detail : detail?.message;
    throw new Error(message || "No se pudo completar la operación del monitor serial.");
  }
  return response.json() as Promise<SerialMonitorStatus>;
}

export function getSerialMonitorStatus() {
  return serialRequest("/serial/status");
}

export function startSerialMonitor(port: string) {
  return serialRequest("/serial/start", {
    method: "POST",
    body: JSON.stringify({ port })
  });
}

export function stopSerialMonitor() {
  return serialRequest("/serial/stop", { method: "POST", body: "{}" });
}

export function serialWebSocketUrl(location: Location = window.location): string {
  const apiBase = new URL(API_BASE_URL, location.href);
  apiBase.protocol = apiBase.protocol === "https:" ? "wss:" : "ws:";
  apiBase.pathname = `${apiBase.pathname.replace(/\/$/, "")}/serial/ws`;
  apiBase.search = "";
  apiBase.hash = "";
  return apiBase.toString();
}

