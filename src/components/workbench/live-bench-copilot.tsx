"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  Eye,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  Plug,
  PlugZap,
  Send,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { FAULT_PRESETS } from "@/lib/presets";
import { useWorkbench } from "@/lib/workbench-context";
import type {
  BenchDiagnostic,
  NavigatorWithSerial,
  SerialPortLike,
  SpeechRecognitionConstructor,
  SpeechRecognitionLike,
} from "@/lib/types";

function nowLabel(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function classifyLine(line: string): "info" | "warn" | "error" | "system" {
  const upper = line.toUpperCase();
  if (
    upper.includes("ERR") ||
    upper.includes("BROWNOUT") ||
    upper.includes("PANIC") ||
    upper.includes("NACK") ||
    upper.includes("FAIL")
  ) {
    return "error";
  }
  if (
    upper.includes("WARN") ||
    upper.includes("TIMEOUT") ||
    upper.includes("RST:")
  ) {
    return "warn";
  }
  if (upper.startsWith("ETS ") || upper.includes("[PINWISE]")) return "system";
  return "info";
}

export function LiveBenchCopilot() {
  const {
    blueprint,
    resolvedHazardIds,
    completedStepIds,
    toggleStepCompleted,
    serialConnected,
    setSerialConnected,
    baudRate,
    setBaudRate,
    serialLogs,
    appendSerialLogs,
    clearSerialLogs,
    capturedImage,
    setCapturedImage,
    diagnostics,
    addDiagnostic,
    recordFaultInjected,
    userApiKey,
  } = useWorkbench();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);
  const serialPortRef = useRef<SerialPortLike | null>(null);
  const serialReaderRef =
    useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [serialError, setSerialError] = useState<string | null>(null);
  const [selectedFault, setSelectedFault] = useState<string>("");

  const [question, setQuestion] = useState("");
  const [listening, setListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [inspecting, setInspecting] = useState(false);
  const [assistError, setAssistError] = useState<string | null>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [serialLogs.length]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      recognitionRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      serialReaderRef.current?.cancel().catch(() => undefined);
      serialPortRef.current?.close().catch(() => undefined);
    };
  }, []);

  const speakText = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.04;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
  };

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Webcam unavailable in this browser. Upload a board photo instead."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        "Camera permission denied or no device found. Upload a photo instead."
      );
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const captureSnapshot = (): string | null => {
    const video = videoRef.current;
    if (!video || !cameraActive || video.videoWidth === 0) return capturedImage;
    const maxW = 1024;
    const scale = Math.min(1, maxW / video.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
    setCapturedImage(dataUrl);
    return dataUrl;
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCapturedImage(reader.result);
        setCameraError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const connectSerial = async () => {
    setSerialError(null);
    const nav = navigator as NavigatorWithSerial;
    if (!nav.serial) {
      setSerialError(
        "Web Serial requires Chrome or Edge over HTTPS/localhost. You can also test using a Fault Simulator preset."
      );
      return;
    }
    try {
      const port = await nav.serial.requestPort();
      await port.open({ baudRate });
      serialPortRef.current = port;
      setSerialConnected(true);
      appendSerialLogs([
        {
          text: `[PINWISE] Connected to USB Serial @ ${baudRate} baud`,
          level: "system",
        },
      ]);

      if (port.readable) {
        const reader = port.readable.getReader();
        serialReaderRef.current = reader;
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          if (value) {
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() ?? "";
            const nonEmpty = lines.filter((l) => l.trim().length > 0);
            if (nonEmpty.length > 0) {
              appendSerialLogs(
                nonEmpty.map((text) => ({ text, level: classifyLine(text) }))
              );
            }
          }
        }
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not open serial port.";
      if (!msg.toLowerCase().includes("no port selected")) {
        setSerialError(msg);
      }
      setSerialConnected(false);
    }
  };

  const disconnectSerial = async () => {
    try {
      await serialReaderRef.current?.cancel();
      serialReaderRef.current = null;
      await serialPortRef.current?.close();
      serialPortRef.current = null;
    } catch {
      // ignore
    }
    setSerialConnected(false);
    appendSerialLogs([
      { text: "[PINWISE] USB Serial port disconnected", level: "system" },
    ]);
  };

  const handleInjectFault = (faultId: string) => {
    setSelectedFault(faultId);
    const preset = FAULT_PRESETS.find((f) => f.id === faultId);
    if (!preset) return;
    appendSerialLogs([
      { text: `[SIM] Injecting preset: ${preset.label}`, level: "system" },
      ...preset.lines,
    ]);
    recordFaultInjected(preset.label);
    if (!question.trim()) {
      setQuestion(
        `Diagnose the latest UART logs (${preset.shortTag}) and advise whether it is safe to keep power on.`
      );
    }
  };

  const toggleVoiceInput = () => {
    setAssistError(null);
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setAssistError("Voice input unavailable here. Type your question below.");
      return;
    }
    const rec = new Rec();
    rec.lang = "en-US";
    rec.continuous = false;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setQuestion(transcript.trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const runBenchAssist = async (
    promptOverride?: string,
    captureNew = false
  ) => {
    const activeQuestion = (promptOverride ?? question).trim();
    if (!activeQuestion) {
      setAssistError("Ask a diagnostic question or click Inspect Board.");
      return;
    }
    setAssistError(null);
    setInspecting(true);

    const frame = captureNew ? captureSnapshot() : capturedImage;
    const recentLogs = serialLogs
      .slice(-25)
      .map((l) => `[${l.timestamp}] ${l.text}`);

    let imageMimeType: string | undefined;
    if (frame?.startsWith("data:")) {
      const m = frame.match(/^data:([^;]+);base64,/);
      imageMimeType = m?.[1];
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 50_000);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (userApiKey) {
        headers["x-user-gemini-key"] = userApiKey;
      }

      const res = await fetch("/api/bench-assist", {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          question: activeQuestion,
          imageBase64: frame || undefined,
          imageMimeType,
          uartLogs: recentLogs,
          blueprintSummary: {
            project_title: blueprint.project_title,
            target_mcu: blueprint.recommended_mcu,
            summary: blueprint.summary,
            unresolvedHazards: blueprint.hazards
              .filter((h) => !resolvedHazardIds.includes(h.id))
              .map((h) => `[${h.severity.toUpperCase()}] ${h.title}`),
            checklist: blueprint.bringup_checklist.map((s) => ({
              id: s.id,
              title: s.title,
              completed: completedStepIds.includes(s.id),
            })),
          },
        }),
      });

      const data = (await res.json()) as {
        diagnostic?: Omit<
          BenchDiagnostic,
          "id" | "createdAt" | "question" | "hadImage"
        >;
        error?: string;
      };

      if (!res.ok || !data.diagnostic) {
        setAssistError(data.error || "Live Bench inspection failed.");
        return;
      }

      const entry: BenchDiagnostic = {
        id: `diag-${Date.now()}`,
        createdAt: nowLabel(),
        question: activeQuestion,
        hadImage: Boolean(frame),
        ...data.diagnostic,
      };
      addDiagnostic(entry);
      if (autoSpeak) {
        speakText(entry.spoken_guidance);
      }
      if (!promptOverride) setQuestion("");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setAssistError(
          "Diagnostic request timed out. Please retry in a few seconds."
        );
      } else {
        setAssistError(
          "Unable to reach the Live Bench service. Check your connection and retry."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setInspecting(false);
    }
  };

  return (
    <div className="grid min-h-[calc(100vh-48px)] grid-cols-1 xl:grid-cols-2">
      {/* LEFT COLUMN: Optical Viewfinder + Authentic Web Serial Terminal */}
      <div className="flex flex-col border-b border-white/[0.07] xl:border-b-0 xl:border-r">
        {/* Optical Camera Viewfinder */}
        <div className="border-b border-white/[0.07] p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: cameraActive ? "#34D399" : "#525866",
                }}
              />
              <h2 className="text-[14px] font-medium text-[#F5F6F8]">
                Optical Inspection
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="btn-ghost h-8 px-2.5 text-[12px]"
              >
                <ImagePlus className="h-3.5 w-3.5" strokeWidth={1.5} />
                Upload Photo
              </button>
              {cameraActive ? (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="btn-secondary h-8 px-2.5 text-[12px]"
                >
                  <CameraOff className="h-3.5 w-3.5 text-[#E5534B]" strokeWidth={1.5} />
                  Stop Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startCamera}
                  className="btn-secondary h-8 px-2.5 text-[12px]"
                >
                  <Camera className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Start Camera
                </button>
              )}
            </div>
          </div>

          <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-xl border border-white/[0.08] bg-[#0A0C10]">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`h-full w-full object-cover ${cameraActive ? "block" : "hidden"}`}
            />
            {!cameraActive && capturedImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={capturedImage}
                alt="Captured breadboard snapshot"
                className="h-full w-full object-contain"
              />
            )}
            {!cameraActive && !capturedImage && (
              <div className="px-6 text-center">
                <Camera
                  className="mx-auto mb-2.5 h-7 w-7 text-[#525866]"
                  strokeWidth={1.4}
                />
                <p className="text-[13px] font-medium text-[#F5F6F8]">
                  Single-frame optical capture
                </p>
                <p className="mt-1 text-[12px] text-[#8E95A2]">
                  Start camera or upload a board photo. One compressed frame is
                  sent only when you click Inspect Board.
                </p>
              </div>
            )}

            {/* Minimal titanium corner viewfinder ticks */}
            <span className="pointer-events-none absolute left-3 top-3 h-3.5 w-3.5 border-l border-t border-white/25" />
            <span className="pointer-events-none absolute right-3 top-3 h-3.5 w-3.5 border-r border-t border-white/25" />
            <span className="pointer-events-none absolute bottom-3 left-3 h-3.5 w-3.5 border-b border-l border-white/25" />
            <span className="pointer-events-none absolute bottom-3 right-3 h-3.5 w-3.5 border-b border-r border-white/25" />
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              {capturedImage && (
                <button
                  type="button"
                  onClick={() => setCapturedImage(null)}
                  className="cursor-pointer text-[12px] text-[#8E95A2] hover:text-[#F5F6F8]"
                >
                  Clear snapshot
                </button>
              )}
              {cameraError && (
                <span className="inline-flex items-center gap-1.5 text-[12px] text-[#8E95A2]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#E2A15F]" />
                  {cameraError}
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={inspecting}
              onClick={() =>
                runBenchAssist(
                  question.trim() ||
                    "Inspect my single board snapshot and recent UART logs for hazards, misplaced pins, or power faults.",
                  true
                )
              }
              className="btn-primary h-9 px-4 text-[13px]"
            >
              {inspecting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.6} />
              ) : (
                <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
              Inspect Board
            </button>
          </div>
        </div>

        {/* Authentic Dark Web Serial Terminal + Fault Simulator */}
        <div className="flex flex-1 flex-col p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: serialConnected ? "#34D399" : "#525866",
                }}
              />
              <h2 className="text-[14px] font-medium text-[#F5F6F8]">
                Web Serial UART
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                aria-label="Baud rate"
                value={baudRate}
                disabled={serialConnected}
                onChange={(e) =>
                  setBaudRate(Number(e.target.value) as 9600 | 115200)
                }
                className="input-field h-8 px-2 font-mono text-[11.5px]"
              >
                <option value={9600} className="bg-[#0C0E12]">
                  9600
                </option>
                <option value={115200} className="bg-[#0C0E12]">
                  115200
                </option>
              </select>

              {serialConnected ? (
                <button
                  type="button"
                  onClick={disconnectSerial}
                  className="btn-secondary h-8 px-2.5 text-[12px]"
                >
                  <PlugZap className="h-3.5 w-3.5 text-[#E5534B]" strokeWidth={1.5} />
                  Disconnect
                </button>
              ) : (
                <button
                  type="button"
                  onClick={connectSerial}
                  className="btn-secondary h-8 px-2.5 text-[12px]"
                >
                  <Plug className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Connect USB
                </button>
              )}

              <button
                type="button"
                onClick={clearSerialLogs}
                className="btn-icon h-8 w-8"
                aria-label="Clear serial logs"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-2.5">
            <label
              htmlFor="fault-sim-select"
              className="shrink-0 text-[12px] font-medium text-[#8E95A2]"
            >
              Demo Fault Simulator
            </label>
            <select
              id="fault-sim-select"
              value={selectedFault}
              onChange={(e) => handleInjectFault(e.target.value)}
              className="input-field h-8 min-w-[200px] flex-1 px-2.5 text-[12px]"
            >
              <option value="" className="bg-[#0C0E12]">
                Select a realistic UART fault preset...
              </option>
              {FAULT_PRESETS.map((f) => (
                <option key={f.id} value={f.id} className="bg-[#0C0E12]">
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div className="h-60 space-y-1 overflow-y-auto rounded-xl border border-white/[0.07] bg-[#0A0C10] p-3.5 font-mono text-[11.5px] leading-relaxed">
            {serialLogs.length === 0 ? (
              <p className="text-[#525866]">
                [READY] Listening at {baudRate} baud. Connect USB in Chrome or
                inject a Fault Simulator preset above.
              </p>
            ) : (
              serialLogs.map((log) => (
                <div key={log.id} className="flex gap-2.5 break-all">
                  <span className="shrink-0 text-[#525866]">{log.timestamp}</span>
                  <span
                    className={
                      log.level === "error"
                        ? "text-[#E5534B]"
                        : log.level === "warn"
                          ? "text-[#E2A15F]"
                          : log.level === "success"
                            ? "text-[#34D399]"
                            : log.level === "system"
                              ? "text-[#8E95A2]"
                              : "text-[#F5F6F8]"
                    }
                  >
                    {log.text}
                  </span>
                </div>
              ))
            )}
            <div ref={logEndRef} />
          </div>

          {serialError && (
            <p className="mt-2.5 flex items-center gap-2 text-[12px] text-[#8E95A2]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#E2A15F]" />
              {serialError}
            </p>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Voice / Query Bar, Hairline Diagnostics, Synced Checklist */}
      <div className="flex flex-col p-6 lg:p-8">
        <div className="border-b border-white/[0.07] pb-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[18px] font-semibold text-[#F5F6F8]">
                Diagnostics Console
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#8E95A2]">
                Snapshot ({capturedImage ? "attached" : "none"}) ·{" "}
                <span className="font-mono text-[#F5F6F8]">
                  {Math.min(25, serialLogs.length)}/25
                </span>{" "}
                UART lines
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAutoSpeak((v) => !v)}
              className="btn-ghost h-8 px-2.5 text-[12px]"
            >
              {autoSpeak ? (
                <Volume2 className="h-3.5 w-3.5 text-[#E2A15F]" strokeWidth={1.5} />
              ) : (
                <VolumeX className="h-3.5 w-3.5" strokeWidth={1.5} />
              )}
              Voice {autoSpeak ? "On" : "Off"}
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runBenchAssist(undefined, false);
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              className="btn-secondary shrink-0 px-3"
            >
              {listening ? (
                <MicOff className="h-3.5 w-3.5 text-[#E5534B]" strokeWidth={1.5} />
              ) : (
                <Mic className="h-3.5 w-3.5 text-[#E2A15F]" strokeWidth={1.5} />
              )}
              {listening ? "Listening" : "Speak"}
            </button>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask why the board resets or verify a pin reading..."
              className="input-field h-9 flex-1 px-3 text-[13px]"
            />
            <button
              type="submit"
              disabled={inspecting}
              className="btn-primary shrink-0"
            >
              {inspecting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.6} />
              ) : (
                <Send className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
              Diagnose
            </button>
          </form>

          {assistError && (
            <p className="mt-3 flex items-start gap-2 text-[12.5px] text-[#F5F6F8]">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E5534B]" />
              {assistError}
            </p>
          )}
        </div>

        {/* Hairline Diagnosis Entries (Zero Colored Alert Boxes) */}
        <div className="border-b border-white/[0.07] py-6">
          {diagnostics.length === 0 ? (
            <p className="text-[13px] text-[#525866]">
              No diagnostics logged yet. Inject a fault preset or capture a board
              snapshot, then run Diagnose.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.07]">
              {diagnostics.map((d) => (
                <div key={d.id} className="space-y-3 py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] text-[#525866]">
                        {d.createdAt} ·{" "}
                        {d.hadImage ? "Snapshot + UART" : "UART / Text"}
                      </span>
                      <p className="mt-0.5 text-[13.5px] font-medium text-[#F5F6F8]">
                        “{d.question}”
                      </p>
                    </div>

                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#F5F6F8]">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: d.power_on_safe
                            ? "#34D399"
                            : "#E5534B",
                        }}
                      />
                      {d.power_on_safe ? "Power-On Safe" : "Hold Power"}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3 rounded-lg border border-white/[0.07] bg-[#0C0E12] p-3.5">
                    <p className="text-[13px] leading-relaxed text-[#F5F6F8]">
                      {d.spoken_guidance}
                    </p>
                    <button
                      type="button"
                      onClick={() => speakText(d.spoken_guidance)}
                      className="btn-icon shrink-0"
                      aria-label="Replay spoken guidance"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#E2A15F]" strokeWidth={1.5} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 pt-1 md:grid-cols-2">
                    <div>
                      <span className="text-[11.5px] font-medium text-[#525866]">
                        Visual Observations
                      </span>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[12.5px] text-[#8E95A2]">
                        {d.visual_observations.map((obs, i) => (
                          <li key={i}>{obs}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <span className="text-[11.5px] font-medium text-[#E2A15F]">
                        UART Root-Cause
                      </span>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#8E95A2]">
                        {d.uart_diagnosis}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Synchronized Bring-Up Checklist */}
        <div className="pt-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[13.5px] font-medium text-[#F5F6F8]">
              Bring-Up Checklist
            </h3>
            <span className="font-mono text-[11.5px] text-[#8E95A2] tabular">
              {completedStepIds.length}/{blueprint.bringup_checklist.length}{" "}
              verified
            </span>
          </div>

          <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
            {blueprint.bringup_checklist
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((step) => {
                const done = completedStepIds.includes(step.id);
                return (
                  <label
                    key={step.id}
                    className="flex cursor-pointer items-start gap-3 py-3 transition-colors hover:bg-white/[0.015]"
                  >
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() => toggleStepCompleted(step.id)}
                      className="mt-0.5 h-4 w-4 cursor-pointer accent-[#E2A15F]"
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-[13px] font-medium ${
                          done
                            ? "text-[#525866] line-through"
                            : "text-[#F5F6F8]"
                        }`}
                      >
                        <span className="mr-1.5 font-mono text-[11px] text-[#E2A15F]">
                          {String(step.order).padStart(2, "0")}
                        </span>
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#8E95A2]">
                        {step.expectedResult}
                      </p>
                    </div>
                  </label>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
}
