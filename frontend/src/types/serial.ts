export type SerialMonitorState = "disconnected" | "connecting" | "listening" | "stopped" | "error";

export type SerialMonitorStatus = {
  state: SerialMonitorState;
  port?: string | null;
  baud_rate: 115200;
  message: string;
  error_category?: string | null;
};

export type SerialStreamEvent =
  | { type: "status"; status: SerialMonitorStatus }
  | { type: "line"; line: string };

