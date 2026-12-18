"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertOctagon,
  Camera,
  CameraOff,
  CheckCircle2,
  ClipboardList,
  Eye,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  Plug,
  PlugZap,
  Send,
  ShieldAlert,
  ShieldCheck,
  Terminal,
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
    apiStatus,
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
        "Webcam API unavailable in this browser. Upload a board photo instead."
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
        "Camera permission denied or no webcam found. Use Upload Photo instead."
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

  // Single-snapshot JPEG capture only — never streams frames continuously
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
        "Chrome Web Serial API is unavailable in this browser. Use Chrome/Edge over HTTPS/localhost, or select a Demo Fault Simulator preset."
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
      { text: `[SIM] Injecting fault preset: ${preset.label}`, level: "system" },
      ...preset.lines,
    ]);
    recordFaultInjected(preset.label);
    if (!question.trim()) {
      setQuestion(
        `Diagnose the latest UART logs (${preset.shortTag}) and tell me whether it is safe to keep power on.`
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
      setAssistError(
        "Web Speech recognition is unavailable here. Type your question below."
      );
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
      setAssistError(
        "Ask a diagnostic question or click Capture & Inspect Board."
      );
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
        setAssistError(data.error || "Live Bench Co-Pilot request failed.");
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
    } catch {
      setAssistError("Network error contacting /api/bench-assist.");
    } finally {
      setInspecting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 py-6">
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        {/* LEFT COLUMN: Single-Snapshot Camera + Web Serial Terminal */}
        <div className="space-y-5">
          {/* Webcam / Photo Snapshot Panel */}
          <div className="panel overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#090A0D] px-4 py-3">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-[#00D4FF]" strokeWidth={1.7} />
                <span className="label-mono text-[#F4F6F9]">
                  Board Vision (Snapshot Only)
                </span>
                {cameraActive && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-[#10B981]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                    LIVE
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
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
                  className="btn-secondary h-8 px-2.5 text-[12px]"
                >
                  <ImagePlus className="h-3.5 w-3.5" strokeWidth={1.7} />
                  Upload Photo
                </button>
                {cameraActive ? (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="btn-secondary h-8 border-[#EF4444]/40 px-2.5 text-[12px] text-[#EF4444]"
                  >
                    <CameraOff className="h-3.5 w-3.5" strokeWidth={1.7} />
                    Stop
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="btn-secondary h-8 px-2.5 text-[12px]"
                  >
                    <Camera className="h-3.5 w-3.5" strokeWidth={1.7} />
                    Start Camera
                  </button>
                )}
              </div>
            </div>

            <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-[#07080A]">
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
                    className="mx-auto mb-2.5 h-8 w-8 text-[#475569]"
                    strokeWidth={1.5}
                  />
                  <p className="text-[13px] font-medium text-[#F4F6F9]">
                    On-demand board inspection
                  </p>
                  <p className="mt-1 text-[12px] text-[#868E9C]">
                    Start your webcam or upload a photo. A single JPEG frame is
                    sent only when you click Capture &amp; Inspect Board.
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[#090A0D] px-4 py-3">
              <div className="flex items-center gap-3">
                {capturedImage && (
                  <button
                    type="button"
                    onClick={() => setCapturedImage(null)}
                    className="cursor-pointer text-[12px] text-[#868E9C] hover:text-[#EF4444]"
                  >
                    Clear snapshot
                  </button>
                )}
                {cameraError && (
                  <span className="text-[11.5px] text-[#F59E0B]">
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
                className="btn-primary"
              >
                {inspecting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.8} />
                )}
                Capture &amp; Inspect Board
              </button>
            </div>
          </div>

          {/* Chrome Web Serial Terminal + Demo Fault Simulator */}
          <div className="panel overflow-hidden">
            <div className="space-y-3 border-b border-white/[0.08] bg-[#090A0D] px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Terminal
                    className="h-4 w-4 text-[#00D4FF]"
                    strokeWidth={1.7}
                  />
                  <span className="label-mono text-[#F4F6F9]">
                    Web Serial UART
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-[#868E9C]">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: serialConnected
                          ? "#10B981"
                          : "#64748B",
                      }}
                    />
                    {serialConnected ? "Connected" : "Idle"}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label="Baud rate"
                    value={baudRate}
                    disabled={serialConnected}
                    onChange={(e) =>
                      setBaudRate(Number(e.target.value) as 9600 | 115200)
                    }
                    className="input-clean h-8 px-2 font-mono text-[11.5px]"
                  >
                    <option value={9600} className="bg-[#0E1015]">
                      9600
                    </option>
                    <option value={115200} className="bg-[#0E1015]">
                      115200
                    </option>
                  </select>

                  {serialConnected ? (
                    <button
                      type="button"
                      onClick={disconnectSerial}
                      className="btn-secondary h-8 border-[#EF4444]/40 px-2.5 text-[12px] text-[#EF4444]"
                    >
                      <PlugZap className="h-3.5 w-3.5" strokeWidth={1.7} />
                      Disconnect
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={connectSerial}
                      className="btn-secondary h-8 px-2.5 text-[12px]"
                    >
                      <Plug className="h-3.5 w-3.5" strokeWidth={1.7} />
                      Connect USB
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={clearSerialLogs}
                    className="btn-icon h-8 w-8"
                    aria-label="Clear serial logs"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 border-t border-white/[0.06] pt-2.5">
                <label
                  htmlFor="fault-sim-select"
                  className="label-mono shrink-0 text-[#00D4FF]"
                >
                  Demo Fault Simulator
                </label>
                <select
                  id="fault-sim-select"
                  value={selectedFault}
                  onChange={(e) => handleInjectFault(e.target.value)}
                  className="input-clean h-8 min-w-[200px] flex-1 px-2.5 text-[12px]"
                >
                  <option value="" className="bg-[#0E1015]">
                    Inject realistic UART fault preset...
                  </option>
                  {FAULT_PRESETS.map((f) => (
                    <option key={f.id} value={f.id} className="bg-[#0E1015]">
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="h-60 space-y-1 overflow-y-auto bg-[#07080A] p-3.5 font-mono text-[11.5px] leading-relaxed">
              {serialLogs.length === 0 ? (
                <p className="text-[#64748B]">
                  [READY] Waiting for USB UART bytes ({baudRate} baud). Connect a
                  board in Chrome or inject a Demo Fault Simulator preset above.
                </p>
              ) : (
                serialLogs.map((log) => (
                  <div key={log.id} className="flex gap-2.5 break-all">
                    <span className="shrink-0 text-[#475569]">
                      {log.timestamp}
                    </span>
                    <span
                      className={
                        log.level === "error"
                          ? "text-[#EF4444]"
                          : log.level === "warn"
                            ? "text-[#F59E0B]"
                            : log.level === "success"
                              ? "text-[#10B981]"
                              : log.level === "system"
                                ? "text-[#00D4FF]"
                                : "text-[#E2E8F0]"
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
              <div className="border-t border-[#F59E0B]/25 bg-[#F59E0B]/[0.06] px-4 py-2.5 text-[12px] text-[#F59E0B]">
                {serialError}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Voice / Text Prompt, Diagnostic Cards, Synced Checklist */}
        <div className="space-y-5">
          <div className="panel space-y-4 p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="label-mono">Live Bench Co-Pilot</span>
                <h2 className="mt-1 text-[16px] font-semibold tracking-[-0.02em] text-[#F4F6F9]">
                  Voice &amp; UART Diagnostics
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAutoSpeak((v) => !v)}
                className={`btn-secondary h-8 px-3 text-[12px] ${
                  autoSpeak ? "border-[#00D4FF]/40 text-[#00D4FF]" : ""
                }`}
              >
                {autoSpeak ? (
                  <Volume2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" strokeWidth={1.7} />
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
                className={`btn-secondary shrink-0 ${
                  listening
                    ? "border-[#EF4444]/50 text-[#EF4444]"
                    : ""
                }`}
              >
                {listening ? (
                  <MicOff className="h-4 w-4" strokeWidth={1.7} />
                ) : (
                  <Mic className="h-4 w-4 text-[#00D4FF]" strokeWidth={1.7} />
                )}
                {listening ? "Listening..." : "Speak"}
              </button>
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask why the board keeps resetting or check a UART error..."
                className="input-clean h-9 flex-1 px-3 text-[13px]"
              />
              <button
                type="submit"
                disabled={inspecting}
                className="btn-primary shrink-0"
              >
                {inspecting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" strokeWidth={1.8} />
                )}
                Diagnose
              </button>
            </form>

            <p className="text-[11.5px] text-[#868E9C]">
              Sends 1 snapshot ({capturedImage ? "attached" : "none"}) + last{" "}
              <span className="font-mono text-[#F4F6F9]">
                {Math.min(25, serialLogs.length)}/25
              </span>{" "}
              UART lines to <span className="font-mono text-[#00D4FF]">/api/bench-assist</span>.
            </p>

            {apiStatus && !apiStatus.configured && !userApiKey && (
              <p className="text-[11.5px] text-[#868E9C]">
                Webcam preview, Web Serial, Fault Simulator, and checklist run
                locally with 0 API calls. Add a key via top-bar{" "}
                <strong className="text-[#F4F6F9]">API</strong> for live AI
                diagnoses.
              </p>
            )}

            {assistError && (
              <div className="flex items-start gap-2 rounded-md border border-[#EF4444]/35 bg-[#EF4444]/[0.06] p-3 text-[12px] text-[#FCA5A5]">
                <AlertOctagon
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]"
                  strokeWidth={1.7}
                />
                <span>{assistError}</span>
              </div>
            )}
          </div>

          {/* Structured AI Diagnostic Cards */}
          <div className="space-y-3">
            {diagnostics.length === 0 ? (
              <div className="panel border-dashed p-5 text-center">
                <p className="text-[13px] font-medium text-[#F4F6F9]">
                  No bench diagnostics logged yet
                </p>
                <p className="mt-1 text-[12px] text-[#868E9C]">
                  Inject a Demo Fault Simulator preset or capture a board
                  snapshot, then click Diagnose.
                </p>
              </div>
            ) : (
              diagnostics.map((d) => (
                <div key={d.id} className="panel space-y-3.5 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
                    <div>
                      <span className="font-mono text-[10.5px] text-[#868E9C]">
                        {d.createdAt} ·{" "}
                        {d.hadImage ? "Snapshot + UART" : "UART / Text"}
                      </span>
                      <p className="mt-0.5 text-[13.5px] font-medium text-[#F4F6F9]">
                        “{d.question}”
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded border border-white/[0.08] bg-[#151821] px-2.5 py-1 text-[11.5px] font-medium text-[#F4F6F9]">
                      {d.power_on_safe ? (
                        <>
                          <ShieldCheck
                            className="h-3.5 w-3.5 text-[#10B981]"
                            strokeWidth={1.8}
                          />
                          Power-On Safe
                        </>
                      ) : (
                        <>
                          <ShieldAlert
                            className="h-3.5 w-3.5 text-[#EF4444]"
                            strokeWidth={1.8}
                          />
                          Hold Power
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3 rounded-md border border-[#00D4FF]/25 bg-[#090A0D] p-3.5">
                    <div>
                      <span className="label-mono text-[#00D4FF]">
                        Spoken Guidance
                      </span>
                      <p className="mt-1 text-[13px] leading-relaxed text-[#F4F6F9]">
                        {d.spoken_guidance}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakText(d.spoken_guidance)}
                      className="btn-icon shrink-0"
                      aria-label="Replay spoken guidance"
                    >
                      <Volume2 className="h-4 w-4 text-[#00D4FF]" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="panel-inset p-3.5">
                      <span className="label-mono">Visual Observations</span>
                      <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[12.5px] text-[#E2E8F0]">
                        {d.visual_observations.map((obs, i) => (
                          <li key={i}>{obs}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="panel-inset p-3.5">
                      <span className="label-mono text-[#00D4FF]">
                        UART Root-Cause
                      </span>
                      <p className="mt-2 text-[12.5px] leading-relaxed text-[#E2E8F0]">
                        {d.uart_diagnosis}
                      </p>
                    </div>
                  </div>

                  {d.verified_step_ids.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#10B981]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Auto-verified:
                      </span>
                      {d.verified_step_ids.map((id) => (
                        <span
                          key={id}
                          className="rounded border border-[#10B981]/30 bg-[#10B981]/[0.08] px-2 py-0.5 font-mono text-[10.5px] text-[#10B981]"
                        >
                          {id}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Synchronized Bring-Up Checklist */}
          <div className="panel p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="label-mono inline-flex items-center gap-2 text-[#F4F6F9]">
                <ClipboardList className="h-3.5 w-3.5 text-[#00D4FF]" strokeWidth={1.7} />
                Bring-Up Checklist ({blueprint.project_title})
              </h3>
              <span className="font-mono text-[11px] text-[#00D4FF] tabular">
                {completedStepIds.length}/{blueprint.bringup_checklist.length}{" "}
                verified
              </span>
            </div>

            <div className="space-y-2">
              {blueprint.bringup_checklist
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((step) => {
                  const done = completedStepIds.includes(step.id);
                  return (
                    <label
                      key={step.id}
                      className="flex cursor-pointer items-start gap-3 rounded-md border border-white/[0.08] bg-[#090A0D] px-3 py-2.5 transition-colors hover:border-white/[0.16]"
                    >
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => toggleStepCompleted(step.id)}
                        className="mt-0.5 h-4 w-4 cursor-pointer accent-[#00D4FF]"
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-[13px] font-medium ${
                            done
                              ? "text-[#868E9C] line-through"
                              : "text-[#F4F6F9]"
                          }`}
                        >
                          {step.order}. {step.title}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-[#868E9C]">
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
    </div>
  );
}
