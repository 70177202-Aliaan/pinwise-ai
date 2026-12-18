"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { DEMO_PRESETS } from "./presets";
import {
  checkMissingCommonGround,
  getAllCachedBlueprints,
  getLibraryPart,
  getPinDef,
  gradeViva,
  loadUserApiKey,
  pickWireColor,
  saveUserApiKey,
  swapBlueprintBoard,
  validateUserWire,
  type CachedProjectEntry,
} from "./hardware-engine";
import type {
  ApiStatus,
  ArchitectBlueprint,
  ArchitectMcuChoice,
  Bench3DMode,
  BenchDiagnostic,
  BudgetTier,
  BuildOutputTab,
  ComponentModelId,
  SerialLogEntry,
  StudioTab,
  TargetMcu,
  UserWire,
} from "./types";

interface WorkbenchContextValue {
  // Studio navigation & modals
  activeTab: StudioTab;
  setActiveTab: (tab: StudioTab) => void;
  buildOutputTab: BuildOutputTab;
  setBuildOutputTab: (tab: BuildOutputTab) => void;
  labCalcOpen: boolean;
  setLabCalcOpen: (open: boolean) => void;
  apiModalOpen: boolean;
  setApiModalOpen: (open: boolean) => void;

  // Signature features: Exploded 3D View + Live Pin-to-3D Highlight Sync + 1-Click Board Swap
  explodedView: boolean;
  setExplodedView: React.Dispatch<React.SetStateAction<boolean>>;
  highlightedPinIdx: number | null;
  setHighlightedPinIdx: (idx: number | null) => void;
  swapBoard: (mcu: TargetMcu) => void;

  // API & BYOK key
  apiStatus: ApiStatus | null;
  setApiStatus: (status: ApiStatus) => void;
  userApiKey: string;
  updateUserApiKey: (key: string) => void;

  // Active project + presets + cached custom projects
  activePresetId: string | null;
  cachedProjects: CachedProjectEntry[];
  refreshCachedProjects: () => void;
  description: string;
  setDescription: (val: string) => void;
  targetMcuChoice: ArchitectMcuChoice;
  setTargetMcuChoice: (mcu: ArchitectMcuChoice) => void;
  budgetTier: BudgetTier;
  setBudgetTier: (tier: BudgetTier) => void;
  blueprint: ArchitectBlueprint;
  setBlueprint: (bp: ArchitectBlueprint, sourceLabel?: string) => void;
  loadPreset: (presetId: string) => void;
  loadCachedProject: (entry: CachedProjectEntry) => void;
  blueprintSourceTag: string;
  rejectionReason: string | null;
  setRejectionReason: (reason: string | null) => void;

  // Safety & checklist state
  resolvedHazardIds: string[];
  toggleHazardResolved: (id: string) => void;
  applyTopSafetyFix: () => void;
  completedStepIds: string[];
  toggleStepCompleted: (id: string) => void;
  markStepsCompleted: (ids: string[]) => void;

  // 3D Bench & Solo Part Inspector state
  bench3DMode: Bench3DMode;
  setBench3DMode: (m: Bench3DMode) => void;
  soloInspectPart: ComponentModelId | null;
  setSoloInspectPart: (id: ComponentModelId | null) => void;
  guidedStep: number;
  setGuidedStep: React.Dispatch<React.SetStateAction<number>>;
  guidedPlaying: boolean;
  setGuidedPlaying: React.Dispatch<React.SetStateAction<boolean>>;
  placedComponents: ComponentModelId[];
  addComponentToBench: (id: ComponentModelId) => void;
  removeComponentFromBench: (id: ComponentModelId) => void;
  userWires: UserWire[];
  addUserWire: (
    fromComp: ComponentModelId,
    fromPinId: string,
    toComp: ComponentModelId,
    toPinId: string
  ) => UserWire | null;
  undoUserWire: () => void;
  clearUserWires: () => void;
  latestWireWarning: { title: string; fix: string; severity: "critical" | "warning" } | null;
  dismissWireWarning: () => void;
  powerState: "off" | "energized" | "tripped";
  powerTripReason: string | null;
  toggleVirtualPower: () => void;

  // Live Help state
  serialConnected: boolean;
  setSerialConnected: (v: boolean) => void;
  baudRate: 9600 | 115200;
  setBaudRate: (b: 9600 | 115200) => void;
  serialLogs: SerialLogEntry[];
  appendSerialLogs: (entries: Omit<SerialLogEntry, "id" | "timestamp">[]) => void;
  clearSerialLogs: () => void;
  capturedImage: string | null;
  setCapturedImage: (dataUrl: string | null) => void;
  diagnostics: BenchDiagnostic[];
  addDiagnostic: (diag: BenchDiagnostic) => void;
  faultsInjected: string[];
  recordFaultInjected: (label: string) => void;

  // Report & 3-Question Viva (always clean empty placeholders)
  studentName: string;
  setStudentName: (v: string) => void;
  studentId: string;
  setStudentId: (v: string) => void;
  instructorNotes: string;
  setInstructorNotes: (v: string) => void;
  vivaAnswers: Record<string, number>;
  setVivaAnswer: (questionId: string, optionIdx: number) => void;
  vivaGrade: { correct: number; answered: number; total: number };

  // Computed real safety & readiness metrics
  currentRiskScore: number;
  safetyScorePct: number;
  unresolvedCriticalCount: number;
  missingCommonGround: boolean;
  clearedForPowerOn: boolean;
  checklistCompletionPct: number;
  readinessScore: number;
  latestPowerOnSafe: boolean | null;
}

const WorkbenchContext = createContext<WorkbenchContextValue | null>(null);

let eventCounter = 0;

function formatNowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
}

const DEFAULT_PRESET = DEMO_PRESETS[0];

export function WorkbenchProvider({
  children,
  initialTab = "build",
}: {
  children: React.ReactNode;
  initialTab?: StudioTab;
}) {
  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);
  const [buildOutputTab, setBuildOutputTab] = useState<BuildOutputTab>("wiring");
  const [labCalcOpen, setLabCalcOpen] = useState(false);
  const [apiModalOpen, setApiModalOpen] = useState(false);

  const [explodedView, setExplodedView] = useState(false);
  const [highlightedPinIdx, setHighlightedPinIdx] = useState<number | null>(null);

  const [apiStatus, setApiStatus] = useState<ApiStatus | null>(null);
  const [userApiKey, setUserApiKey] = useState("");
  const [cachedProjects, setCachedProjects] = useState<CachedProjectEntry[]>([]);

  const [activePresetId, setActivePresetId] = useState<string | null>(DEFAULT_PRESET.id);
  const [description, setDescription] = useState("");
  const [targetMcuChoice, setTargetMcuChoice] = useState<ArchitectMcuChoice>("Auto");
  const [budgetTier, setBudgetTier] = useState<BudgetTier>("Student Low-Cost");
  const [blueprint, setBlueprintState] = useState<ArchitectBlueprint>(
    DEFAULT_PRESET.sampleBlueprint
  );
  const [blueprintSourceTag, setBlueprintSourceTag] = useState("Sample project");
  const [rejectionReason, setRejectionReason] = useState<string | null>(null);

  const [resolvedHazardIds, setResolvedHazardIds] = useState<string[]>([]);
  const [completedStepIds, setCompletedStepIds] = useState<string[]>(
    DEFAULT_PRESET.sampleBlueprint.bringup_checklist[0]
      ? [DEFAULT_PRESET.sampleBlueprint.bringup_checklist[0].id]
      : []
  );

  // 3D Bench state
  const [bench3DMode, setBench3DMode] = useState<Bench3DMode>("orbit");
  const [soloInspectPart, setSoloInspectPart] = useState<ComponentModelId | null>(null);
  const [guidedStep, setGuidedStep] = useState<number>(
    DEFAULT_PRESET.sampleBlueprint.wiring_svg_connections.length
  );
  const [guidedPlaying, setGuidedPlaying] = useState(false);
  const [placedComponents, setPlacedComponents] = useState<ComponentModelId[]>(
    DEFAULT_PRESET.sampleBlueprint.component_models
  );
  const [userWires, setUserWires] = useState<UserWire[]>([]);
  const [latestWireWarning, setLatestWireWarning] = useState<{
    title: string;
    fix: string;
    severity: "critical" | "warning";
  } | null>(null);
  const [powerState, setPowerState] = useState<"off" | "energized" | "tripped">("off");
  const [powerTripReason, setPowerTripReason] = useState<string | null>(null);

  // Live Help state
  const [serialConnected, setSerialConnected] = useState(false);
  const [baudRate, setBaudRate] = useState<9600 | 115200>(115200);
  const [serialLogs, setSerialLogs] = useState<SerialLogEntry[]>([]);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<BenchDiagnostic[]>([]);
  const [faultsInjected, setFaultsInjected] = useState<string[]>([]);

  // Report + Viva state (always empty placeholders)
  const [studentName, setStudentName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [instructorNotes, setInstructorNotes] = useState("");
  const [vivaAnswers, setVivaAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    queueMicrotask(() => {
      setUserApiKey(loadUserApiKey());
      setCachedProjects(getAllCachedBlueprints());
    });
  }, []);

  const refreshCachedProjects = useCallback(() => {
    setCachedProjects(getAllCachedBlueprints());
  }, []);

  // Guided build auto-play
  useEffect(() => {
    if (!guidedPlaying || bench3DMode !== "guided") return;
    const maxSteps = Math.max(1, blueprint.wiring_svg_connections.length);
    const timer = window.setInterval(() => {
      setGuidedStep((prev) => {
        if (prev >= maxSteps) {
          setGuidedPlaying(false);
          return maxSteps;
        }
        return prev + 1;
      });
    }, 1150);
    return () => window.clearInterval(timer);
  }, [guidedPlaying, bench3DMode, blueprint.wiring_svg_connections.length]);

  const updateUserApiKey = useCallback((key: string) => {
    const clean = key.trim();
    setUserApiKey(clean);
    saveUserApiKey(clean);
  }, []);

  const appendSerialLogs = useCallback(
    (entries: Omit<SerialLogEntry, "id" | "timestamp">[]) => {
      const stamp = formatNowTime();
      const mapped: SerialLogEntry[] = entries.map((e) => ({
        ...e,
        id: `log-${++eventCounter}`,
        timestamp: stamp,
      }));
      setSerialLogs((prev) => [...prev, ...mapped].slice(-250));
    },
    []
  );

  const clearSerialLogs = useCallback(() => {
    setSerialLogs([]);
  }, []);

  const setBlueprint = useCallback(
    (bp: ArchitectBlueprint, sourceLabel = "Generated blueprint") => {
      const models =
        bp.components_3d && bp.components_3d.length > 0
          ? bp.components_3d
          : bp.component_models;
      const safeModels: ComponentModelId[] =
        models.length > 0 ? models : ["esp32", "breadboard"];
      setBlueprintState({ ...bp, component_models: safeModels, components_3d: safeModels });
      setBlueprintSourceTag(sourceLabel);
      setActivePresetId(null);
      setResolvedHazardIds([]);
      setCompletedStepIds([]);
      setVivaAnswers({});
      setRejectionReason(null);
      setSoloInspectPart(null);
      setHighlightedPinIdx(null);
      setPlacedComponents(safeModels);
      setGuidedStep(bp.wiring_svg_connections.length);
      setGuidedPlaying(false);
      setUserWires([]);
      setLatestWireWarning(null);
      setPowerState("off");
      setPowerTripReason(null);
      setCachedProjects(getAllCachedBlueprints());
    },
    []
  );

  const loadPreset = useCallback((presetId: string) => {
    const preset = DEMO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const bp = preset.sampleBlueprint;
    setActivePresetId(preset.id);
    setDescription(preset.description);
    setBlueprintState(bp);
    setBlueprintSourceTag("Sample project");
    setResolvedHazardIds([]);
    setCompletedStepIds(
      bp.bringup_checklist[0] ? [bp.bringup_checklist[0].id] : []
    );
    setVivaAnswers({});
    setRejectionReason(null);
    setSoloInspectPart(null);
    setHighlightedPinIdx(null);
    setPlacedComponents(bp.component_models);
    setGuidedStep(bp.wiring_svg_connections.length);
    setGuidedPlaying(false);
    setUserWires([]);
    setLatestWireWarning(null);
    setPowerState("off");
    setPowerTripReason(null);
  }, []);

  const loadCachedProject = useCallback((entry: CachedProjectEntry) => {
    const bp = entry.blueprint;
    setActivePresetId(null);
    setDescription(bp.summary || bp.project_title);
    setBlueprintState(bp);
    setBlueprintSourceTag("Saved locally");
    setResolvedHazardIds([]);
    setCompletedStepIds([]);
    setVivaAnswers({});
    setRejectionReason(null);
    setSoloInspectPart(null);
    setHighlightedPinIdx(null);
    setPlacedComponents(
      bp.component_models.length > 0 ? bp.component_models : ["esp32", "breadboard"]
    );
    setGuidedStep(bp.wiring_svg_connections.length);
    setGuidedPlaying(false);
    setUserWires([]);
    setLatestWireWarning(null);
    setPowerState("off");
    setPowerTripReason(null);
  }, []);

  // Signature Feature #2: 1-Click Instant Board Swap (0ms, 0 API calls)
  const swapBoard = useCallback(
    (mcu: TargetMcu) => {
      setBlueprintState((prev) => {
        const swapped = swapBlueprintBoard(prev, mcu);
        setPlacedComponents(swapped.component_models);
        setGuidedStep(swapped.wiring_svg_connections.length);
        return swapped;
      });
      setResolvedHazardIds([]);
      setHighlightedPinIdx(null);
      setPowerState("off");
      setPowerTripReason(null);
      setBlueprintSourceTag(`Switched to ${mcu}`);
      appendSerialLogs([
        {
          text: `[BOARD] Switched to ${mcu} — pins & voltage checks updated`,
          level: "system",
        },
      ]);
    },
    [appendSerialLogs]
  );

  const toggleHazardResolved = useCallback((id: string) => {
    setResolvedHazardIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setPowerState((p) => (p === "tripped" ? "off" : p));
  }, []);

  const toggleStepCompleted = useCallback((id: string) => {
    setCompletedStepIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const markStepsCompleted = useCallback((ids: string[]) => {
    if (!ids.length) return;
    setCompletedStepIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.add(id);
      return Array.from(next);
    });
  }, []);

  const applyTopSafetyFix = useCallback(() => {
    const unresolvedCrit = blueprint.hazards.filter(
      (h) => h.severity === "critical" && !resolvedHazardIds.includes(h.id)
    );
    const target =
      unresolvedCrit[0] ??
      blueprint.hazards.find((h) => !resolvedHazardIds.includes(h.id));
    if (target) {
      setResolvedHazardIds((prev) =>
        prev.includes(target.id) ? prev : [...prev, target.id]
      );
    }
    setUserWires((prev) => prev.filter((w) => w.hazard?.severity !== "critical"));
    setLatestWireWarning(null);
    setPowerState((p) => (p === "tripped" ? "off" : p));
    setPowerTripReason(null);
    if (target) {
      appendSerialLogs([
        { text: `[SAFE] Marked fixed: ${target.title}`, level: "success" },
      ]);
    }
  }, [blueprint.hazards, resolvedHazardIds, appendSerialLogs]);

  const addComponentToBench = useCallback((id: ComponentModelId) => {
    setSoloInspectPart(null);
    setPlacedComponents((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const removeComponentFromBench = useCallback((id: ComponentModelId) => {
    setPlacedComponents((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((c) => c !== id);
    });
    setUserWires((prev) => prev.filter((w) => w.fromComp !== id && w.toComp !== id));
  }, []);

  const addUserWire = useCallback(
    (
      fromComp: ComponentModelId,
      fromPinId: string,
      toComp: ComponentModelId,
      toPinId: string
    ): UserWire | null => {
      if (fromComp === toComp && fromPinId === toPinId) return null;
      const pinA = getPinDef(fromComp, fromPinId);
      const pinB = getPinDef(toComp, toPinId);
      if (!pinA || !pinB) return null;

      const hazard = validateUserWire(fromComp, pinA, toComp, pinB);
      const wire: UserWire = {
        id: `uw-${++eventCounter}`,
        fromComp,
        fromPinId,
        fromPinLabel: `${getLibraryPart(fromComp).shortName} ${pinA.label}`,
        toComp,
        toPinId,
        toPinLabel: `${getLibraryPart(toComp).shortName} ${pinB.label}`,
        color:
          hazard?.severity === "critical"
            ? "#FB7185"
            : pickWireColor(pinA.role, pinB.role),
        hazard,
      };

      setUserWires((prev) => [...prev, wire]);

      if (hazard) {
        setLatestWireWarning(hazard);
        setPowerState((p) => (p === "energized" ? "tripped" : p));
        appendSerialLogs([
          {
            text: `[WIRE CHECK] ${hazard.title} (${wire.fromPinLabel} → ${wire.toPinLabel})`,
            level: hazard.severity === "critical" ? "error" : "warn",
          },
        ]);
      } else {
        setLatestWireWarning(null);
      }

      return wire;
    },
    [appendSerialLogs]
  );

  const undoUserWire = useCallback(() => {
    setUserWires((prev) => {
      const next = prev.slice(0, -1);
      const stillBad = next.find((w) => w.hazard !== null);
      setLatestWireWarning(stillBad?.hazard ?? null);
      return next;
    });
  }, []);

  const clearUserWires = useCallback(() => {
    setUserWires([]);
    setLatestWireWarning(null);
  }, []);

  const dismissWireWarning = useCallback(() => {
    setLatestWireWarning(null);
  }, []);

  const addDiagnostic = useCallback(
    (diag: BenchDiagnostic) => {
      setDiagnostics((prev) => [diag, ...prev]);
      if (diag.verified_step_ids.length > 0) {
        markStepsCompleted(diag.verified_step_ids);
      }
    },
    [markStepsCompleted]
  );

  const recordFaultInjected = useCallback((label: string) => {
    setFaultsInjected((prev) => (prev.includes(label) ? prev : [...prev, label]));
  }, []);

  const setVivaAnswer = useCallback((questionId: string, optionIdx: number) => {
    setVivaAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  }, []);

  const vivaGrade = useMemo(
    () => gradeViva(blueprint.viva_questions, vivaAnswers),
    [blueprint.viva_questions, vivaAnswers]
  );

  const computed = useMemo(() => {
    const resolvedSet = new Set(resolvedHazardIds);
    const unresolvedHazards = blueprint.hazards.filter((h) => !resolvedSet.has(h.id));
    const unresolvedBlueprintCritical = unresolvedHazards.filter(
      (h) => h.severity === "critical"
    ).length;

    const criticalUserWires = userWires.filter(
      (w) => w.hazard?.severity === "critical"
    );
    const warningUserWires = userWires.filter(
      (w) => w.hazard?.severity === "warning"
    );
    const missingCommonGround =
      bench3DMode === "wire" && checkMissingCommonGround(userWires);

    const unresolvedCriticalCount =
      unresolvedBlueprintCritical +
      criticalUserWires.length +
      (missingCommonGround ? 1 : 0);

    const totalPoints = blueprint.hazards.reduce(
      (sum, h) => sum + Math.max(1, h.riskPoints),
      0
    );
    const resolvedPoints = blueprint.hazards
      .filter((h) => resolvedSet.has(h.id))
      .reduce((sum, h) => sum + Math.max(1, h.riskPoints), 0);

    const base = Math.max(8, Math.min(100, blueprint.base_risk_score));
    const blueprintRisk =
      totalPoints > 0
        ? Math.round(base * (1 - resolvedPoints / totalPoints))
        : 6;
    const wirePenalty =
      criticalUserWires.length * 30 +
      warningUserWires.length * 10 +
      (missingCommonGround ? 24 : 0);
    const currentRiskScore = Math.max(4, Math.min(100, blueprintRisk + wirePenalty));
    const safetyScorePct = Math.max(0, Math.min(100, 100 - currentRiskScore));

    const latestPowerOnSafe = diagnostics[0]?.power_on_safe ?? null;
    const clearedForPowerOn =
      unresolvedCriticalCount === 0 && latestPowerOnSafe !== false;

    const totalSteps = blueprint.bringup_checklist.length;
    const completedCount = blueprint.bringup_checklist.filter((s) =>
      completedStepIds.includes(s.id)
    ).length;
    const checklistCompletionPct =
      totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

    const totalHazards = blueprint.hazards.length;
    const hazardRatio =
      totalHazards > 0
        ? (totalHazards - unresolvedHazards.length) / totalHazards
        : 1;
    const hazardScore =
      Math.round(hazardRatio * 35) - (unresolvedCriticalCount > 0 ? 10 : 0);
    const checklistScore = Math.round((checklistCompletionPct / 100) * 35);
    const vivaRatio =
      vivaGrade.total > 0 ? vivaGrade.correct / vivaGrade.total : 0;
    const vivaScore = Math.round(vivaRatio * 15);
    const benchScore =
      powerState === "energized" || latestPowerOnSafe === true
        ? 15
        : diagnostics.length > 0 || faultsInjected.length > 0
          ? 7
          : 0;
    const readinessScore = Math.max(
      0,
      Math.min(100, hazardScore + checklistScore + vivaScore + benchScore)
    );

    return {
      currentRiskScore,
      safetyScorePct,
      unresolvedCriticalCount,
      missingCommonGround,
      clearedForPowerOn,
      checklistCompletionPct,
      readinessScore,
      latestPowerOnSafe,
    };
  }, [
    blueprint,
    resolvedHazardIds,
    completedStepIds,
    userWires,
    bench3DMode,
    diagnostics,
    faultsInjected,
    vivaGrade,
    powerState,
  ]);

  const toggleVirtualPower = useCallback(() => {
    if (powerState === "energized") {
      setPowerState("off");
      setPowerTripReason(null);
      appendSerialLogs([{ text: "[POWER] Virtual bench turned OFF", level: "system" }]);
      return;
    }

    const critWire = userWires.find((w) => w.hazard?.severity === "critical");
    if (critWire?.hazard) {
      const msg = `${critWire.hazard.title} — ${critWire.hazard.fix}`;
      setPowerState("tripped");
      setPowerTripReason(msg);
      appendSerialLogs([{ text: `[BLOCKED] ${msg}`, level: "error" }]);
      return;
    }

    if (computed.missingCommonGround) {
      const msg = "Connect board GND to your motor driver or battery GND first.";
      setPowerState("tripped");
      setPowerTripReason(msg);
      appendSerialLogs([{ text: `[BLOCKED] ${msg}`, level: "error" }]);
      return;
    }

    const unresolvedCrit = blueprint.hazards.find(
      (h) => h.severity === "critical" && !resolvedHazardIds.includes(h.id)
    );
    if (unresolvedCrit) {
      const msg = `${unresolvedCrit.title} — ${unresolvedCrit.fix}`;
      setPowerState("tripped");
      setPowerTripReason(msg);
      appendSerialLogs([{ text: `[BLOCKED] ${msg}`, level: "error" }]);
      return;
    }

    setPowerState("energized");
    setPowerTripReason(null);
    appendSerialLogs([
      {
        text: "[POWER] Virtual bench powered ON — all checks safe",
        level: "success",
      },
    ]);
  }, [
    powerState,
    userWires,
    computed.missingCommonGround,
    blueprint.hazards,
    resolvedHazardIds,
    appendSerialLogs,
  ]);

  const value: WorkbenchContextValue = {
    activeTab,
    setActiveTab,
    buildOutputTab,
    setBuildOutputTab,
    labCalcOpen,
    setLabCalcOpen,
    apiModalOpen,
    setApiModalOpen,
    explodedView,
    setExplodedView,
    highlightedPinIdx,
    setHighlightedPinIdx,
    swapBoard,
    apiStatus,
    setApiStatus,
    userApiKey,
    updateUserApiKey,
    activePresetId,
    cachedProjects,
    refreshCachedProjects,
    description,
    setDescription,
    targetMcuChoice,
    setTargetMcuChoice,
    budgetTier,
    setBudgetTier,
    blueprint,
    setBlueprint,
    loadPreset,
    loadCachedProject,
    blueprintSourceTag,
    rejectionReason,
    setRejectionReason,
    resolvedHazardIds,
    toggleHazardResolved,
    applyTopSafetyFix,
    completedStepIds,
    toggleStepCompleted,
    markStepsCompleted,
    bench3DMode,
    setBench3DMode,
    soloInspectPart,
    setSoloInspectPart,
    guidedStep,
    setGuidedStep,
    guidedPlaying,
    setGuidedPlaying,
    placedComponents,
    addComponentToBench,
    removeComponentFromBench,
    userWires,
    addUserWire,
    undoUserWire,
    clearUserWires,
    latestWireWarning,
    dismissWireWarning,
    powerState,
    powerTripReason,
    toggleVirtualPower,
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
    faultsInjected,
    recordFaultInjected,
    studentName,
    setStudentName,
    studentId,
    setStudentId,
    instructorNotes,
    setInstructorNotes,
    vivaAnswers,
    setVivaAnswer,
    vivaGrade,
    ...computed,
  };

  return (
    <WorkbenchContext.Provider value={value}>
      {children}
    </WorkbenchContext.Provider>
  );
}

export function useWorkbench() {
  const ctx = useContext(WorkbenchContext);
  if (!ctx) {
    throw new Error("useWorkbench must be used inside WorkbenchProvider");
  }
  return ctx;
}
