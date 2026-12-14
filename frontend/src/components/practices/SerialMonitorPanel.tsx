import { CircleStop, Eraser, LoaderCircle, Play, Radio, Terminal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  getSerialMonitorStatus,
  serialWebSocketUrl,
  startSerialMonitor,
  stopSerialMonitor
} from "../../services/serialApi";
import type { SerialPortInfo } from "../../types/espidf";
import type { SerialMonitorStatus, SerialStreamEvent } from "../../types/serial";
import { appendSerialLine, isPracticeSerialLine, serialStateLabel } from "./serialMonitorLogic";

type SerialMonitorPanelProps = {
  selectedPort: string;
  ports: SerialPortInfo[];
};

const initialStatus: SerialMonitorStatus = {
  state: "disconnected",
  baud_rate: 115200,
  message: "Monitor serial desconectado."
};

export function SerialMonitorPanel({ selectedPort, ports }: SerialMonitorPanelProps) {
  const [status, setStatus] = useState<SerialMonitorStatus>(initialStatus);
  const [lines, setLines] = useState<string[]>([]);
  const [autoScroll, setAutoScroll] = useState(true);
  const [requestError, setRequestError] = useState<string | null>(null);
  const outputEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    getSerialMonitorStatus()
      .then((current) => {
        if (!cancelled) setStatus(current);
      })
      .catch((error: unknown) => {
        if (!cancelled) setRequestError(error instanceof Error ? error.message : "No se pudo consultar el monitor serial.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: number | undefined;
    let reconnectDelay = 1500;

    const connect = () => {
      if (cancelled) return;
      socket = new WebSocket(serialWebSocketUrl());
      socket.onopen = () => {
        reconnectDelay = 1500;
      };
      socket.onmessage = (message) => {
        try {
          const event = JSON.parse(message.data) as SerialStreamEvent;
          if (event.type === "status") {
            setStatus(event.status);
            if (event.status.state !== "error") setRequestError(null);
          } else if (event.type === "line") {
            setLines((current) => appendSerialLine(current, event.line));
          }
        } catch {
          // Ignore malformed frames; the backend only emits the closed event schema above.
        }
      };
      socket.onclose = () => {
        if (!cancelled) {
          reconnectTimer = window.setTimeout(connect, reconnectDelay);
          reconnectDelay = Math.min(reconnectDelay * 2, 10000);
        }
      };
    };

    connect();
    return () => {
      cancelled = true;
      if (reconnectTimer !== undefined) window.clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, []);

  useEffect(() => {
    if (
      selectedPort
      && status.port
      && selectedPort.toLocaleLowerCase() !== status.port.toLocaleLowerCase()
      && (status.state === "connecting" || status.state === "listening")
    ) {
      stopSerialMonitor().then(setStatus).catch(() => undefined);
    }
  }, [selectedPort, status.port, status.state]);

  useEffect(() => () => {
    stopSerialMonitor().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (autoScroll) outputEndRef.current?.scrollIntoView({ block: "end" });
  }, [autoScroll, lines]);

  async function handleStart() {
    if (!selectedPort) return;
    setRequestError(null);
    try {
      setStatus((current) => ({ ...current, state: "connecting", port: selectedPort, message: `Abriendo ${selectedPort}...` }));
      setStatus(await startSerialMonitor(selectedPort));
    } catch (error) {
      const message = error instanceof Error ? error.message : `No se pudo abrir ${selectedPort}.`;
      setRequestError(message);
      setStatus((current) => ({ ...current, state: "error", port: selectedPort, message }));
    }
  }

  async function handleStop() {
    setRequestError(null);
    try {
      setStatus(await stopSerialMonitor());
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "No se pudo detener el monitor serial.");
    }
  }

  const portInfo = ports.find((port) => port.device.toLocaleLowerCase() === selectedPort.toLocaleLowerCase());
  const listening = status.state === "listening";
  const busy = status.state === "connecting";

  return (
    <section className="mt-4 overflow-hidden rounded-lg border border-border-soft bg-white" aria-labelledby="serial-monitor-title">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-soft px-4 py-3">
        <div>
          <div className="flex items-center gap-2 text-lab-primary">
            <Terminal size={18} aria-hidden="true" />
            <h4 id="serial-monitor-title" className="font-semibold text-text-primary">Monitor serial</h4>
          </div>
          <p className="mt-1 text-xs text-text-muted">
            {selectedPort || "Sin puerto seleccionado"}{portInfo?.description ? ` — ${portInfo.description}` : ""} · 115200 baudios
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${listening ? "bg-lab-successSoft text-lab-success" : status.state === "error" ? "bg-lab-dangerSoft text-lab-danger" : "bg-app-muted text-text-secondary"}`}>
          {busy ? <LoaderCircle size={13} className="animate-spin" aria-hidden="true" /> : <Radio size={13} aria-hidden="true" />}
          {serialStateLabel(status.state)}
        </span>
      </div>

      <div className="border-b border-border-soft bg-lab-infoSoft px-4 py-2 text-xs leading-5 text-text-secondary">
        Al iniciar pueden aparecer mensajes internos del ESP32. Las líneas de la práctica aparecerán después y se resaltan como <strong>[PRACTICA]</strong>.
      </div>

      <div role="log" aria-live="polite" aria-label="Salida del monitor serial" className="h-64 overflow-auto bg-lab-codeBg p-4 font-code text-xs leading-5 text-lab-codeText">
        {lines.length ? lines.map((line, index) => (
          <div key={`${index}-${line}`} className={isPracticeSerialLine(line) ? "font-semibold text-emerald-300" : "text-slate-300"}>
            {line || " "}
          </div>
        )) : <p className="text-slate-400">La salida serial aparecerá aquí al iniciar la escucha.</p>}
        <div ref={outputEndRef} />
      </div>

      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        <button type="button" onClick={handleStart} disabled={!selectedPort || listening || busy} className="inline-flex h-9 items-center gap-2 rounded-lg bg-lab-primary px-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">
          {busy ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          Iniciar
        </button>
        <button type="button" onClick={handleStop} disabled={!listening && !busy} className="inline-flex h-9 items-center gap-2 rounded-lg border border-border-soft bg-white px-3 text-sm font-semibold text-text-secondary disabled:cursor-not-allowed disabled:text-text-muted">
          <CircleStop size={15} aria-hidden="true" />
          Detener
        </button>
        <button type="button" onClick={() => setLines([])} disabled={!lines.length} className="inline-flex h-9 items-center gap-2 rounded-lg border border-border-soft bg-white px-3 text-sm font-semibold text-text-secondary disabled:cursor-not-allowed disabled:text-text-muted">
          <Eraser size={15} aria-hidden="true" />
          Limpiar
        </button>
        <label className="ml-auto inline-flex items-center gap-2 text-xs font-semibold text-text-secondary">
          <input type="checkbox" checked={autoScroll} onChange={(event) => setAutoScroll(event.target.checked)} />
          Auto-scroll
        </label>
      </div>

      <div className={`border-t px-4 py-2 text-xs leading-5 ${requestError || status.state === "error" ? "border-lab-dangerSoft bg-lab-dangerSoft text-lab-danger" : "border-border-soft bg-app-subtle text-text-secondary"}`}>
        {requestError ?? status.message}
      </div>
    </section>
  );
}
