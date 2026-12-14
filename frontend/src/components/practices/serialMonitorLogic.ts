import type { SerialMonitorState } from "../../types/serial";

export const SERIAL_BUFFER_LIMIT = 750;

export function appendSerialLine(lines: string[], line: string, limit = SERIAL_BUFFER_LIMIT): string[] {
  const next = [...lines, line];
  return next.length > limit ? next.slice(next.length - limit) : next;
}

export function isPracticeSerialLine(line: string): boolean {
  return line.startsWith("[PRACTICA]");
}

export function serialStateLabel(state: SerialMonitorState): string {
  const labels: Record<SerialMonitorState, string> = {
    disconnected: "Desconectado",
    connecting: "Conectando",
    listening: "Escuchando",
    stopped: "Detenido",
    error: "Error"
  };
  return labels[state];
}

