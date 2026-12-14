export type EspIdfWorkflowState =
  | "idle"
  | "generating"
  | "building"
  | "build_success"
  | "build_failed"
  | "flashing"
  | "flash_success"
  | "flash_failed";

export type EspIdfStatus = {
  installed: boolean;
  version?: string | null;
  expected_version: string;
  target: string;
  ready: boolean;
  error_category?: string | null;
  message: string;
};

export type SerialPortInfo = {
  device: string;
  description?: string | null;
  manufacturer?: string | null;
  vid?: number | null;
  pid?: number | null;
};

export type EspIdfPortsResponse = {
  ports: SerialPortInfo[];
  message: string;
};

export type EspIdfStep = {
  id: string;
  label: string;
  status: "pending" | "success" | "failed";
};

export type EspIdfOperationResponse = {
  success: boolean;
  status: "build_success" | "build_failed" | "flash_success" | "flash_failed";
  duration_ms: number;
  job_id?: string | null;
  firmware_ready: boolean;
  exit_code?: number | null;
  error_category?: string | null;
  error_origin?: "environment" | "system" | "configuration" | "device" | null;
  message: string;
  steps: EspIdfStep[];
  logs: string;
};
