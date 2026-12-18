"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  buildModularComponent,
  createEsdMatTexture,
  createRadialGlowTexture,
  createSharedMaterials,
  disposeObject3D,
  type ComponentBuildHandle,
} from "@/components/three/HardwareModels";
import { getLibraryPart } from "@/lib/hardware-engine";
import type {
  Bench3DMode,
  ComponentModelId,
  UserWire,
  WiringSvgConnection,
} from "@/lib/types";

export type CameraViewPreset = "isometric" | "top" | "hero" | "front";

interface Bench3DCanvasProps {
  active: boolean;
  mode: Bench3DMode;
  exploded: boolean;
  soloInspectPart: ComponentModelId | null;
  placedComponents: ComponentModelId[];
  guidedConnections: WiringSvgConnection[];
  guidedStep: number;
  userWires: UserWire[];
  powerState: "off" | "energized" | "tripped";
  cameraView: CameraViewPreset;
  resetCameraNonce: number;
  onCreateWire: (
    fromComp: ComponentModelId,
    fromPinId: string,
    toComp: ComponentModelId,
    toPinId: string
  ) => void;
}

const MCU_IDS = new Set<ComponentModelId>([
  "esp32",
  "stm32",
  "arduino",
  "rpi",
  "esp8266",
  "arduino_nano",
]);

interface BenchSlot {
  x: number;
  z: number;
  ry: number;
  explodeLift: number;
}

function layoutBenchSlots(
  components: ComponentModelId[]
): Map<ComponentModelId, BenchSlot> {
  const map = new Map<ComponentModelId, BenchSlot>();
  const primaryMcu = components.find((c) => MCU_IDS.has(c)) ?? components[0];
  if (primaryMcu) {
    map.set(primaryMcu, { x: 0, z: 0.15, ry: 0, explodeLift: 0.65 });
  }

  const peripherals = components.filter((c) => c !== primaryMcu);
  const ringSlots: Omit<BenchSlot, "explodeLift">[] = [
    { x: 2.95, z: 0.15, ry: 0 },
    { x: -2.85, z: -0.95, ry: 0.12 },
    { x: -2.75, z: 1.55, ry: -0.1 },
    { x: 0.15, z: -2.95, ry: 0 },
    { x: 2.95, z: -2.6, ry: -0.18 },
    { x: 2.85, z: 2.65, ry: 0.15 },
    { x: -2.75, z: -3.1, ry: 0.1 },
    { x: 0.0, z: 3.15, ry: 0 },
    { x: 5.1, z: -0.8, ry: -0.2 },
    { x: 5.1, z: 1.6, ry: 0.2 },
    { x: -5.0, z: 0.2, ry: 0.15 },
  ];

  peripherals.forEach((comp, idx) => {
    const lift = comp === "breadboard" ? 0.12 : 1.0 + (idx % 3) * 0.28;
    if (idx < ringSlots.length) {
      map.set(comp, { ...ringSlots[idx], explodeLift: lift });
    } else {
      const angle = ((idx - ringSlots.length) / 6) * Math.PI * 2;
      map.set(comp, {
        x: Math.cos(angle) * 5.6,
        z: Math.sin(angle) * 4.2,
        ry: -angle,
        explodeLift: lift,
      });
    }
  });

  return map;
}

function wireColorHex(colorName: string): number {
  const c = colorName.toLowerCase();
  if (c.startsWith("#")) return parseInt(c.slice(1), 16);
  if (c.includes("rose") || c.includes("red") || c.includes("coral")) return 0xfda4af;
  if (c.includes("black") || c.includes("brown")) return 0x454d5c;
  if (c.includes("silver") || c.includes("blue") || c.includes("cyan")) return 0xc4d5f2;
  if (c.includes("white")) return 0xf4f6fa;
  if (c.includes("green")) return 0xa7f3d0;
  return 0x8d95a5;
}

function getCameraCoords(
  preset: CameraViewPreset,
  isSolo: boolean
): { pos: [number, number, number]; target: [number, number, number] } {
  if (isSolo) {
    return { pos: [0, 2.85, 4.35], target: [0, 0.35, 0] };
  }
  if (preset === "top") {
    return { pos: [0.01, 9.6, 0.2], target: [0, 0.1, 0] };
  }
  if (preset === "hero") {
    return { pos: [5.4, 2.5, 5.2], target: [0, 0.35, 0] };
  }
  if (preset === "front") {
    return { pos: [0, 2.6, 8.2], target: [0, 0.35, 0] };
  }
  return { pos: [0.4, 5.8, 7.6], target: [0, 0.25, 0] };
}

interface PinHotspotMeta {
  compId: ComponentModelId;
  pinId: string;
  label: string;
  voltage: string;
  compName: string;
}

export function Bench3DCanvas({
  active,
  mode,
  exploded,
  soloInspectPart,
  placedComponents,
  guidedConnections,
  guidedStep,
  userWires,
  powerState,
  cameraView,
  resetCameraNonce,
  onCreateWire,
}: Bench3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const powerRef = useRef(powerState);
  const modeRef = useRef(mode);
  const explodedRef = useRef(exploded);
  const soloRef = useRef(soloInspectPart);
  const onCreateWireRef = useRef(onCreateWire);

  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [hoveredPin, setHoveredPin] = useState<{
    x: number;
    y: number;
    text: string;
  } | null>(null);
  const [selectedPin, setSelectedPin] = useState<PinHotspotMeta | null>(null);
  const selectedPinRef = useRef<PinHotspotMeta | null>(null);

  const sceneBundleRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    mats: ReturnType<typeof createSharedMaterials>;
    assemblyGroup: THREE.Group;
    wiresGroup: THREE.Group;
    pinsGroup: THREE.Group;
    leadersGroup: THREE.Group;
    smokeGroup: THREE.Group;
    turntableRing: THREE.Mesh;
    leaderMat: THREE.MeshBasicMaterial;
    handles: Map<ComponentModelId, ComponentBuildHandle>;
    liftTargets: {
      group: THREE.Group;
      baseY: number;
      lift: number;
      leader: THREE.Mesh;
    }[];
    pinMeshes: THREE.Mesh[];
    dangerWireMats: THREE.MeshStandardMaterial[];
    pulseRunners: {
      mesh: THREE.Mesh;
      curve: THREE.CatmullRomCurve3;
      phase: number;
    }[];
  } | null>(null);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    powerRef.current = powerState;
  }, [powerState]);

  useEffect(() => {
    explodedRef.current = exploded;
  }, [exploded]);

  useEffect(() => {
    modeRef.current = mode;
    if (mode !== "wire") {
      selectedPinRef.current = null;
      queueMicrotask(() => {
        setSelectedPin(null);
        setHoveredPin(null);
      });
    }
  }, [mode]);

  useEffect(() => {
    soloRef.current = soloInspectPart;
  }, [soloInspectPart]);

  useEffect(() => {
    onCreateWireRef.current = onCreateWire;
  }, [onCreateWire]);

  // 1) Initialize single WebGLRenderer + OrbitControls + RoomEnvironment
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        stencil: false,
        preserveDrawingBuffer: false,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglUnavailable(true));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.backgroundColor = "#050608";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050608);
    scene.fog = new THREE.FogExp2(0x050608, 0.032);

    const camera = new THREE.PerspectiveCamera(
      38,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      80
    );
    camera.position.set(0.4, 5.8, 7.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.0;
    controls.maxDistance = 16.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.target.set(0, 0.25, 0);
    controls.update();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xeef3fb, 0x07080c, 0.78));
    const key = new THREE.DirectionalLight(0xf4f6fa, 2.1);
    key.position.set(5, 10, 6);
    scene.add(key);
    const silverRim = new THREE.DirectionalLight(0xc4d5f2, 1.25);
    silverRim.position.set(-6, 4.5, -5);
    scene.add(silverRim);

    const mats = createSharedMaterials();

    const matTex = createEsdMatTexture();
    const matMaterial = new THREE.MeshStandardMaterial({
      map: matTex,
      roughness: 0.8,
      metalness: 0.16,
    });
    const esdMat = new THREE.Mesh(new THREE.PlaneGeometry(34, 26), matMaterial);
    esdMat.rotation.x = -Math.PI / 2;
    esdMat.position.y = 0;
    scene.add(esdMat);

    const turntableRing = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 1.81, 48),
      new THREE.MeshBasicMaterial({
        color: 0xc4d5f2,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
      })
    );
    turntableRing.rotation.x = -Math.PI / 2;
    turntableRing.position.y = 0.015;
    turntableRing.visible = false;
    scene.add(turntableRing);

    const assemblyGroup = new THREE.Group();
    const wiresGroup = new THREE.Group();
    const pinsGroup = new THREE.Group();
    const leadersGroup = new THREE.Group();
    const smokeGroup = new THREE.Group();
    scene.add(assemblyGroup, wiresGroup, pinsGroup, leadersGroup, smokeGroup);

    const leaderMat = new THREE.MeshBasicMaterial({
      color: 0xc4d5f2,
      transparent: true,
      opacity: 0,
    });

    const smokeTex = createRadialGlowTexture(
      "rgba(251, 113, 133, 0.78)",
      "rgba(196, 213, 242, 0.18)"
    );
    const smokePlanes: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.7 + i * 0.45, 1.7 + i * 0.45),
        new THREE.MeshBasicMaterial({
          map: smokeTex,
          transparent: true,
          opacity: 0.6 - i * 0.15,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        })
      );
      plane.rotation.x = -Math.PI / 2;
      plane.position.y = 0.45 + i * 0.35;
      smokeGroup.add(plane);
      smokePlanes.push(plane);
    }
    smokeGroup.visible = false;

    const bundle = {
      scene,
      camera,
      controls,
      mats,
      assemblyGroup,
      wiresGroup,
      pinsGroup,
      leadersGroup,
      smokeGroup,
      turntableRing,
      leaderMat,
      handles: new Map<ComponentModelId, ComponentBuildHandle>(),
      liftTargets: [] as {
        group: THREE.Group;
        baseY: number;
        lift: number;
        leader: THREE.Mesh;
      }[],
      pinMeshes: [] as THREE.Mesh[],
      dangerWireMats: [] as THREE.MeshStandardMaterial[],
      pulseRunners: [] as {
        mesh: THREE.Mesh;
        curve: THREE.CatmullRomCurve3;
        phase: number;
      }[],
    };
    sceneBundleRef.current = bundle;

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    const getHitPin = (e: PointerEvent): THREE.Mesh | null => {
      if (modeRef.current !== "wire" || soloRef.current !== null) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(bundle.pinMeshes, false);
      return hits.length > 0 ? (hits[0].object as THREE.Mesh) : null;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (modeRef.current !== "wire" || soloRef.current !== null) return;
      const hit = getHitPin(e);
      if (hit) {
        const meta = hit.userData as PinHotspotMeta;
        const rect = renderer.domElement.getBoundingClientRect();
        renderer.domElement.style.cursor = "pointer";
        setHoveredPin({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          text: `${meta.compName} · ${meta.label} (${meta.voltage})`,
        });
      } else {
        renderer.domElement.style.cursor = "grab";
        setHoveredPin(null);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (modeRef.current !== "wire" || soloRef.current !== null) return;
      if (e.button !== 0) return;
      const hit = getHitPin(e);
      if (!hit) return;
      const meta = hit.userData as PinHotspotMeta;
      const prev = selectedPinRef.current;
      if (!prev) {
        selectedPinRef.current = meta;
        setSelectedPin(meta);
      } else if (prev.compId === meta.compId && prev.pinId === meta.pinId) {
        selectedPinRef.current = null;
        setSelectedPin(null);
      } else {
        onCreateWireRef.current(
          prev.compId,
          prev.pinId,
          meta.compId,
          meta.pinId
        );
        selectedPinRef.current = null;
        setSelectedPin(null);
      }
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let elapsed = 0;
    let explodeFactor = explodedRef.current ? 1 : 0;
    let lastNow = performance.now();
    let rafId = 0;

    renderer.render(scene, camera);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden || !activeRef.current) {
        lastNow = now;
        return;
      }

      const dt = Math.max(0, Math.min(0.05, (now - lastNow) * 0.001));
      lastNow = now;
      elapsed += dt;

      controls.update();

      if (soloRef.current !== null) {
        bundle.assemblyGroup.rotation.y += dt * 0.42;
      } else {
        bundle.assemblyGroup.rotation.y = 0;
      }

      // Smooth Exploded View animation
      const wantExplode = explodedRef.current && soloRef.current === null ? 1 : 0;
      explodeFactor += (wantExplode - explodeFactor) * (1 - Math.exp(-7.5 * dt));
      bundle.leaderMat.opacity = explodeFactor * 0.42;

      for (const item of bundle.liftTargets) {
        const y = item.baseY + item.lift * explodeFactor;
        item.group.position.y = y;
        const delta = y - item.baseY;
        if (delta > 0.04) {
          item.leader.visible = true;
          item.leader.scale.y = delta;
          item.leader.position.y = item.baseY + delta * 0.5;
        } else {
          item.leader.visible = false;
        }
      }
      bundle.wiresGroup.position.y = explodeFactor * 0.78;
      bundle.pinsGroup.position.y = explodeFactor * 0.65;

      const energized =
        powerRef.current === "energized" && soloRef.current === null;
      const tripped =
        powerRef.current === "tripped" && soloRef.current === null;

      bundle.handles.forEach((h) => {
        if (h.servoArm) {
          h.servoArm.rotation.y = energized
            ? Math.sin(elapsed * 2.2) * 0.85
            : h.servoArm.rotation.y * 0.9;
        }
        if (h.oledScreenMat && h.oledOnTex && h.oledOffTex) {
          const targetTex = energized ? h.oledOnTex : h.oledOffTex;
          if (h.oledScreenMat.map !== targetTex) {
            h.oledScreenMat.map = targetTex;
            h.oledScreenMat.needsUpdate = true;
          }
        }
        h.statusLeds.forEach((ledMat, idx) => {
          if (energized) {
            ledMat.color.setHex(idx === 0 ? 0xc4d5f2 : 0xa7f3d0);
          } else if (tripped) {
            const flash = Math.sin(elapsed * 10) > 0;
            ledMat.color.setHex(flash ? 0xfb7185 : 0x3a181f);
          } else {
            ledMat.color.setHex(0x181c24);
          }
        });
      });

      for (const dMat of bundle.dangerWireMats) {
        dMat.emissiveIntensity = 0.45 + Math.sin(elapsed * 7.5) * 0.4;
      }

      for (const runner of bundle.pulseRunners) {
        runner.mesh.visible = energized;
        if (energized) {
          const u = (((elapsed * 0.4 + runner.phase) % 1) + 1) % 1;
          runner.curve.getPoint(u, runner.mesh.position);
        }
      }

      smokeGroup.visible = tripped;
      if (tripped) {
        smokePlanes.forEach((p, idx) => {
          const cycle = (((elapsed * 0.55 + idx * 0.33) % 1) + 1) % 1;
          p.position.y = 0.35 + cycle * 1.4;
          p.scale.setScalar(0.85 + cycle * 0.65);
          (p.material as THREE.MeshBasicMaterial).opacity = (1 - cycle) * 0.6;
        });
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      controls.dispose();
      envTarget.dispose();
      matTex.dispose();
      matMaterial.dispose();
      esdMat.geometry.dispose();
      turntableRing.geometry.dispose();
      (turntableRing.material as THREE.Material).dispose();
      leaderMat.dispose();
      smokeTex.dispose();
      disposeObject3D(assemblyGroup, mats);
      disposeObject3D(wiresGroup, mats);
      disposeObject3D(pinsGroup, mats);
      disposeObject3D(leadersGroup, mats);
      disposeObject3D(smokeGroup, mats);
      mats.dispose();
      renderer.dispose();
      sceneBundleRef.current = null;
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // 2) Rebuild 3D components on placedComponents or soloInspectPart change
  useEffect(() => {
    const bundle = sceneBundleRef.current;
    if (!bundle) return;

    disposeObject3D(bundle.assemblyGroup, bundle.mats);
    bundle.assemblyGroup.clear();
    disposeObject3D(bundle.leadersGroup, bundle.mats);
    bundle.leadersGroup.clear();
    bundle.handles.clear();
    bundle.liftTargets = [];

    if (soloInspectPart) {
      bundle.turntableRing.visible = true;
      const handle = buildModularComponent(soloInspectPart, bundle.mats);
      handle.group.scale.setScalar(1.35);
      handle.group.position.set(0, 0.1, 0);
      bundle.assemblyGroup.add(handle.group);
      bundle.handles.set(soloInspectPart, handle);
      const coords = getCameraCoords("isometric", true);
      bundle.camera.position.set(...coords.pos);
      bundle.controls.target.set(...coords.target);
      bundle.controls.update();
      return;
    }

    bundle.turntableRing.visible = false;
    const slots = layoutBenchSlots(placedComponents);
    const leaderGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 6);

    placedComponents.forEach((compId) => {
      const slot = slots.get(compId);
      if (!slot) return;
      const handle = buildModularComponent(compId, bundle.mats);
      handle.group.position.set(slot.x, 0.02, slot.z);
      handle.group.rotation.y = slot.ry;
      bundle.assemblyGroup.add(handle.group);
      bundle.handles.set(compId, handle);

      const leader = new THREE.Mesh(leaderGeo, bundle.leaderMat);
      leader.position.set(slot.x, 0.02, slot.z);
      leader.visible = false;
      bundle.leadersGroup.add(leader);

      bundle.liftTargets.push({
        group: handle.group,
        baseY: 0.02,
        lift: slot.explodeLift,
        leader,
      });
    });
  }, [placedComponents, soloInspectPart]);

  // 3) Rebuild 3D wires & Click-to-Wire pin hotspots
  useEffect(() => {
    const bundle = sceneBundleRef.current;
    if (!bundle) return;

    disposeObject3D(bundle.wiresGroup, bundle.mats);
    bundle.wiresGroup.clear();
    disposeObject3D(bundle.pinsGroup, bundle.mats);
    bundle.pinsGroup.clear();
    bundle.pinMeshes = [];
    bundle.dangerWireMats = [];
    bundle.pulseRunners = [];

    if (soloInspectPart) return;

    const slots = layoutBenchSlots(placedComponents);

    const resolvePinWorld = (
      compId: ComponentModelId,
      pinId: string
    ): THREE.Vector3 | null => {
      const slot = slots.get(compId);
      if (!slot) return null;
      const spec = getLibraryPart(compId);
      const pin =
        spec.pins.find((p) => p.id === pinId) ??
        spec.pins.find((p) => p.id.toLowerCase() === pinId.toLowerCase()) ??
        spec.pins.find((p) =>
          p.label.toLowerCase().includes(pinId.toLowerCase())
        ) ??
        spec.pins[0];
      if (!pin) return null;
      const local = new THREE.Vector3(
        pin.localPos[0],
        pin.localPos[1] + 0.06,
        pin.localPos[2]
      );
      local.applyAxisAngle(new THREE.Vector3(0, 1, 0), slot.ry);
      local.x += slot.x;
      local.z += slot.z;
      return local;
    };

    const addArcWire = (
      p1: THREE.Vector3,
      p2: THREE.Vector3,
      hex: number,
      isDanger: boolean,
      idx: number
    ) => {
      const dist = p1.distanceTo(p2);
      const lift = 0.55 + Math.min(1.15, dist * 0.18) + (idx % 3) * 0.12;
      const mid = new THREE.Vector3(
        (p1.x + p2.x) * 0.5,
        Math.max(p1.y, p2.y) + lift,
        (p1.z + p2.z) * 0.5
      );
      const curve = new THREE.CatmullRomCurve3([p1, mid, p2]);
      const geo = new THREE.TubeGeometry(
        curve,
        24,
        isDanger ? 0.036 : 0.025,
        7,
        false
      );
      const mat = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: isDanger ? 0xfb7185 : hex,
        emissiveIntensity: isDanger ? 0.65 : 0.18,
        roughness: 0.35,
        metalness: 0.25,
      });
      if (isDanger) bundle.dangerWireMats.push(mat);
      bundle.wiresGroup.add(new THREE.Mesh(geo, mat));

      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.052, 8, 8),
        new THREE.MeshBasicMaterial({ color: isDanger ? 0xfb7185 : 0xc4d5f2 })
      );
      bead.visible = false;
      bundle.wiresGroup.add(bead);
      bundle.pulseRunners.push({ mesh: bead, curve, phase: (idx * 0.19) % 1 });
    };

    if (mode === "orbit" || mode === "guided") {
      const sorted = guidedConnections
        .slice()
        .sort((a, b) => a.stepOrder - b.stepOrder);
      const visibleCount =
        mode === "orbit" ? sorted.length : Math.min(sorted.length, guidedStep);
      for (let i = 0; i < visibleCount; i++) {
        const conn = sorted[i];
        const a = resolvePinWorld(conn.fromComponent, conn.fromPin);
        const b = resolvePinWorld(conn.toComponent, conn.toPin);
        if (a && b) {
          addArcWire(a, b, wireColorHex(conn.wireColor), false, i);
        }
      }
    }

    if (mode === "wire") {
      userWires.forEach((w, idx) => {
        const a = resolvePinWorld(w.fromComp, w.fromPinId);
        const b = resolvePinWorld(w.toComp, w.toPinId);
        if (a && b) {
          addArcWire(
            a,
            b,
            wireColorHex(w.color),
            w.hazard?.severity === "critical",
            idx
          );
        }
      });

      const pinSphereGeo = new THREE.SphereGeometry(0.092, 12, 12);
      placedComponents.forEach((compId) => {
        const spec = getLibraryPart(compId);
        spec.pins.forEach((pin) => {
          const pos = resolvePinWorld(compId, pin.id);
          if (!pos) return;
          const isSelected =
            selectedPin?.compId === compId && selectedPin?.pinId === pin.id;
          const color = isSelected
            ? 0xa7f3d0
            : pin.role === "power5v" || pin.role === "powerVbat"
              ? 0xfda4af
              : pin.role === "gnd"
                ? 0x8d95a5
                : 0xc4d5f2;
          const mesh = new THREE.Mesh(
            pinSphereGeo,
            new THREE.MeshBasicMaterial({ color })
          );
          mesh.position.copy(pos);
          mesh.scale.setScalar(isSelected ? 1.45 : 1);
          mesh.userData = {
            compId,
            pinId: pin.id,
            label: pin.label,
            voltage: pin.voltage,
            compName: spec.shortName,
          } satisfies PinHotspotMeta;
          bundle.pinsGroup.add(mesh);
          bundle.pinMeshes.push(mesh);
        });
      });
    }
  }, [
    mode,
    soloInspectPart,
    placedComponents,
    guidedConnections,
    guidedStep,
    userWires,
    selectedPin,
  ]);

  // 4) Camera Views & Reset Camera trigger
  useEffect(() => {
    const bundle = sceneBundleRef.current;
    if (!bundle) return;
    const coords = getCameraCoords(cameraView, soloInspectPart !== null);
    bundle.camera.position.set(...coords.pos);
    bundle.controls.target.set(...coords.target);
    bundle.controls.update();
  }, [cameraView, resetCameraNonce, soloInspectPart]);

  if (webglUnavailable) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#050608] text-[13px] text-[#8D95A5]">
        3D graphics are unavailable in this browser. Switch to the 2D Wiring Diagram in Build.
      </div>
    );
  }

  return (
    <div className="relative h-full w-full select-none">
      <div ref={containerRef} className="h-full w-full" />

      {mode === "wire" && !soloInspectPart && hoveredPin && (
        <div
          className="machined pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full px-2.5 py-1 font-mono text-[11px] text-[#F4F6FA] whitespace-nowrap"
          style={{ left: hoveredPin.x, top: hoveredPin.y - 12 }}
        >
          {hoveredPin.text}
        </div>
      )}

      {mode === "wire" && !soloInspectPart && selectedPin && (
        <div className="machined pointer-events-none absolute top-4 left-1/2 z-20 -translate-x-1/2 px-3.5 py-1.5 font-mono text-[11.5px] text-[#C4D5F2]">
          Connecting from {selectedPin.compName}.{selectedPin.label} — click another pin
        </div>
      )}
    </div>
  );
}
