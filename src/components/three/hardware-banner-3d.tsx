"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  buildModularComponent,
  createEsdMatTexture,
  createSharedMaterials,
  disposeObject3D,
} from "@/components/three/HardwareModels";
import { getLibraryPart } from "@/lib/hardware-engine";
import type { ComponentModelId, WiringSvgConnection } from "@/lib/types";

interface HardwareBanner3DProps {
  components: ComponentModelId[];
  connections?: WiringSvgConnection[];
  active?: boolean;
  exploded?: boolean;
  highlightedConnectionIdx?: number | null;
  soloPart?: ComponentModelId | null;
  topDown?: boolean;
  cameraOffset?: [number, number, number];
  scrollSwoopRef?: React.MutableRefObject<number>;
  className?: string;
}

const MCU_IDS = new Set<ComponentModelId>([
  "esp32",
  "stm32",
  "arduino",
  "rpi",
  "esp8266",
  "arduino_nano",
]);

interface PlacedEntry {
  id: ComponentModelId;
  group: THREE.Group;
  baseY: number;
  explodeLift: number;
  leaderLine: THREE.Mesh;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  servoArm?: THREE.Object3D;
}

interface WireEntry {
  fromComp: ComponentModelId;
  toComp: ComponentModelId;
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  bead: THREE.Mesh;
  beadMat: THREE.MeshBasicMaterial;
  curve: THREE.CatmullRomCurve3;
  baseY: number;
  phase: number;
  speed: number;
}

/**
 * Flagship 60 FPS Interactive 3D Hardware Stage (Matte Carbon, Brushed Titanium & Silver-Ice).
 * Supports:
 * - Dynamic project-matched multi-sensor assemblies + solo part hero mode + top-down report mode
 * - Smooth animated Exploded View with translucent vertical leader lines
 * - Bi-directional Pin-to-3D Highlight Sync (glows matching wire + lifts connected 3D parts)
 * - Raycast hover tooltip showing part name & operating voltage
 * - Strictly dpr <= 1.5, RoomEnvironment PBR, IntersectionObserver + document.hidden auto-pause, full GPU disposal
 */
export function HardwareBanner3D({
  components,
  connections = [],
  active = true,
  exploded = false,
  highlightedConnectionIdx = null,
  soloPart = null,
  topDown = false,
  cameraOffset,
  scrollSwoopRef,
  className = "",
}: HardwareBanner3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const explodedRef = useRef(exploded);
  const highlightIdxRef = useRef<number | null>(highlightedConnectionIdx);
  const visibleRef = useRef(true);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [hoveredPart, setHoveredPart] = useState<{
    name: string;
    voltage: string;
    x: number;
    y: number;
  } | null>(null);

  const compKey = soloPart
    ? `solo:${soloPart}`
    : `${topDown ? "top:" : ""}${components.slice(0, 6).join(",")}`;

  // Store latest connections in ref so highlighting never triggers a WebGL rebuild
  const connectionsRef = useRef<WiringSvgConnection[]>(connections);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    explodedRef.current = exploded;
  }, [exploded]);

  useEffect(() => {
    highlightIdxRef.current = highlightedConnectionIdx;
  }, [highlightedConnectionIdx]);

  useEffect(() => {
    connectionsRef.current = connections;
  }, [connections]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const io = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    io.observe(container);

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
      return () => io.disconnect();
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(
      Math.max(1, container.clientWidth),
      Math.max(1, container.clientHeight)
    );
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.backgroundColor = "#07090D";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07090d);
    scene.fog = new THREE.FogExp2(0x07090d, topDown ? 0.025 : 0.048);

    const defaultCam: [number, number, number] = soloPart
      ? [0, 2.3, 3.6]
      : topDown
        ? [0, 6.4, 1.45]
        : cameraOffset ?? [0.1, 3.9, 5.6];

    const camera = new THREE.PerspectiveCamera(
      soloPart ? 32 : topDown ? 30 : 34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      60
    );
    camera.position.set(defaultCam[0], defaultCam[1], defaultCam[2]);
    camera.lookAt(0, soloPart ? 0.35 : 0.25, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Matte Carbon, Brushed Titanium & Anodized Silver-Ice studio rim lighting
    scene.add(new THREE.HemisphereLight(0xeef3fb, 0x07080c, 0.78));
    const keyLight = new THREE.DirectionalLight(0xf4f6fa, 2.15);
    keyLight.position.set(4.8, 8.5, 4.5);
    scene.add(keyLight);

    const silverRim = new THREE.DirectionalLight(0xc4d5f2, 1.35);
    silverRim.position.set(-5.8, 4.4, -4.5);
    scene.add(silverRim);

    const mats = createSharedMaterials();
    const stage = new THREE.Group();
    scene.add(stage);

    const matTex = createEsdMatTexture();
    const matMaterial = new THREE.MeshStandardMaterial({
      map: matTex,
      roughness: 0.82,
      metalness: 0.16,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 18), matMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    stage.add(floor);

    const assembly = new THREE.Group();
    assembly.position.set(soloPart || topDown ? 0 : 0.35, 0, 0);
    stage.add(assembly);

    const placedEntries: PlacedEntry[] = [];
    const wireEntries: WireEntry[] = [];
    const pickTargets: { mesh: THREE.Object3D; id: ComponentModelId }[] = [];

    const leaderGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 6);
    const leaderMat = new THREE.MeshBasicMaterial({
      color: 0xc4d5f2,
      transparent: true,
      opacity: 0,
    });
    const ringGeo = new THREE.RingGeometry(0.68, 0.74, 32);
    const pulseGeo = new THREE.SphereGeometry(0.044, 8, 8);

    const registerComponent = (
      id: ComponentModelId,
      pos: [number, number, number],
      rotY: number,
      explodeLift: number,
      scale = 1
    ) => {
      const h = buildModularComponent(id, mats);
      h.group.position.set(pos[0], pos[1], pos[2]);
      h.group.rotation.y = rotY;
      h.group.scale.setScalar(scale);

      if (h.oledScreenMat && h.oledOnTex) {
        h.oledScreenMat.map = h.oledOnTex;
        h.oledScreenMat.needsUpdate = true;
      }
      for (const led of h.statusLeds) {
        led.color.setHex(MCU_IDS.has(id) ? 0xc4d5f2 : 0xa7f3d0);
      }

      // Attach metadata for raycast hover
      h.group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.partId = id;
          pickTargets.push({ mesh: child, id });
        }
      });

      assembly.add(h.group);

      const leaderLine = new THREE.Mesh(leaderGeo, leaderMat);
      leaderLine.position.set(pos[0], pos[1], pos[2]);
      leaderLine.scale.y = 0.001;
      leaderLine.visible = false;
      assembly.add(leaderLine);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xc4d5f2,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(pos[0], 0.01, pos[2]);
      assembly.add(ringMesh);

      placedEntries.push({
        id,
        group: h.group,
        baseY: pos[1],
        explodeLift,
        leaderLine,
        ringMesh,
        ringMat,
        servoArm: h.servoArm,
      });

      return pos;
    };

    const soloId = soloPart ? (`${soloPart}` as ComponentModelId) : null;
    if (soloId) {
      registerComponent(soloId, [0, 0.14, 0], -0.25, 0.55, 1.32);
    } else {
      const rawList: ComponentModelId[] = (
        components.length > 0 ? components : (["esp32", "rfid_rc522", "servo", "oled"] as ComponentModelId[])
      ).slice(0, 6);

      const primaryMcu = rawList.find((c) => MCU_IDS.has(c)) ?? rawList[0];
      const hasBreadboard = rawList.includes("breadboard");
      const peripherals = rawList
        .filter((c) => c !== primaryMcu && c !== "breadboard")
        .slice(0, 4);

      const posMap = new Map<ComponentModelId, [number, number, number]>();

      // Place primary MCU center
      posMap.set(
        primaryMcu,
        registerComponent(primaryMcu, [0, 0.06, 0.05], 0, 0.58)
      );

      // Place breadboard low-left base layer
      if (hasBreadboard) {
        posMap.set(
          "breadboard",
          registerComponent("breadboard", [-2.45, 0.04, 0.55], 0.12, 0.14)
        );
      }

      const peripheralSlots: [number, number, number, number][] = [
        [2.45, 0.06, -0.55, -0.22],
        [-2.35, 0.06, -1.15, 0.2],
        [2.35, 0.06, 1.25, -0.18],
        [0.15, 0.06, -2.05, 0],
      ];

      peripherals.forEach((cid, idx) => {
        const slot = peripheralSlots[idx] ?? [2.4, 0.06, 0, -0.2];
        posMap.set(
          cid,
          registerComponent(
            cid,
            [slot[0], slot[1], slot[2]],
            slot[3],
            0.95 + idx * 0.22
          )
        );
      });

      // Build crisp 3D wire arcs connecting MCU & peripherals
      const activeConns = connectionsRef.current;
      const wirePairs: { from: ComponentModelId; to: ComponentModelId }[] =
        activeConns.length > 0
          ? activeConns.slice(0, 8).map((c) => ({
              from: posMap.has(c.fromComponent) ? c.fromComponent : primaryMcu,
              to: posMap.has(c.toComponent)
                ? c.toComponent
                : peripherals[0] ?? primaryMcu,
            }))
          : peripherals.map((p) => ({ from: primaryMcu, to: p }));

      wirePairs.forEach((pair, idx) => {
        const a = posMap.get(pair.from) ?? [0, 0.06, 0];
        const b = posMap.get(pair.to) ?? [2.2, 0.06, 0];
        if (pair.from === pair.to) return;

        const spread = ((idx % 3) - 1) * 0.22;
        const start = new THREE.Vector3(a[0] + spread * 0.6, 0.24, a[2] + spread * 0.4);
        const end = new THREE.Vector3(b[0] - spread * 0.5, 0.24, b[2] - spread * 0.3);
        const mid = start
          .clone()
          .add(end)
          .multiplyScalar(0.5)
          .add(new THREE.Vector3(0, 0.56 + (idx % 3) * 0.14, spread * 0.4));

        const curve = new THREE.CatmullRomCurve3([start, mid, end]);
        const isSilver = idx % 2 === 0;
        const wireMat = new THREE.MeshStandardMaterial({
          color: isSilver ? 0xc4d5f2 : 0x9aa4b6,
          emissive: isSilver ? 0xc4d5f2 : 0xf4f6fa,
          emissiveIntensity: 0.22,
          roughness: 0.34,
          metalness: 0.58,
          transparent: true,
          opacity: 0.92,
        });
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 22, 0.019, 6, false),
          wireMat
        );
        assembly.add(tube);

        const beadMat = new THREE.MeshBasicMaterial({
          color: isSilver ? 0xc4d5f2 : 0xf4f6fa,
          transparent: true,
          opacity: 0.95,
        });
        const bead = new THREE.Mesh(pulseGeo, beadMat);
        assembly.add(bead);

        wireEntries.push({
          fromComp: pair.from,
          toComp: pair.to,
          mesh: tube,
          mat: wireMat,
          bead,
          beadMat,
          curve,
          baseY: 0,
          phase: idx * 0.23,
          speed: 0.24 + (idx % 3) * 0.04,
        });
      });
    }

    // Pointer interaction: horizontal orbit drag + hover raycast tooltip
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let dragging = false;
    let lastX = 0;
    let targetYaw = soloPart ? 0.3 : topDown ? 0 : -0.16;
    let currentYaw = targetYaw;
    let hoverX = 0;
    let hoverY = 0;
    let lastHoveredId: ComponentModelId | null = null;
    let rayTimer = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (topDown) return;
      dragging = true;
      lastX = e.clientX;
      renderer.domElement.style.cursor = "grabbing";
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;
      hoverX = (relX / Math.max(1, rect.width) - 0.5) * 2;
      hoverY = (relY / Math.max(1, rect.height) - 0.5) * 2;

      if (dragging) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        targetYaw += dx * 0.0085;
        return;
      }

      if (soloPart || topDown) return;

      // Throttle raycasting slightly for locked 60 FPS
      const now = performance.now();
      if (now - rayTimer < 45) return;
      rayTimer = now;

      if (relX < 0 || relY < 0 || relX > rect.width || relY > rect.height) {
        if (lastHoveredId !== null) {
          lastHoveredId = null;
          setHoveredPart(null);
        }
        return;
      }

      ndc.x = (relX / rect.width) * 2 - 1;
      ndc.y = -(relY / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(
        pickTargets.map((t) => t.mesh),
        false
      );
      const hitId = (hits[0]?.object?.userData?.partId as ComponentModelId | undefined) ?? null;

      if (hitId) {
        const spec = getLibraryPart(hitId);
        lastHoveredId = hitId;
        setHoveredPart({
          name: spec.name,
          voltage: spec.operatingVoltage,
          x: Math.min(rect.width - 180, Math.max(12, relX + 12)),
          y: Math.max(12, relY - 36),
        });
      } else if (lastHoveredId !== null) {
        lastHoveredId = null;
        setHoveredPart(null);
      }
    };

    const onPointerLeave = () => {
      if (lastHoveredId !== null) {
        lastHoveredId = null;
        setHoveredPart(null);
      }
    };

    const onPointerUp = () => {
      dragging = false;
      if (!topDown) renderer.domElement.style.cursor = "grab";
    };

    renderer.domElement.style.cursor = topDown ? "default" : "grab";
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });

    const ro = new ResizeObserver(() => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let elapsed = 0;
    let explodeFactor = explodedRef.current ? 1 : 0;
    let lastNow = performance.now();
    let rafId = 0;

    // Immediate first frame paint — prevents any blank flash on mount
    assembly.rotation.y = currentYaw;
    renderer.render(scene, camera);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden || !activeRef.current || !visibleRef.current) {
        lastNow = now;
        return;
      }

      const dt = Math.max(0, Math.min(0.05, (now - lastNow) * 0.001));
      lastNow = now;
      elapsed += dt;

      if (!dragging && !topDown) {
        targetYaw += dt * (soloPart ? 0.24 : 0.055);
      }
      const alpha = 1 - Math.exp(-6.5 * dt);
      currentYaw += (targetYaw - currentYaw) * alpha;

      // Scroll-driven subtle fly-through swoop (if attached)
      const swoop = scrollSwoopRef ? Math.max(0, Math.min(1, scrollSwoopRef.current)) : 0;
      if (!soloPart && !topDown) {
        camera.position.set(
          defaultCam[0] + swoop * 0.65,
          defaultCam[1] - swoop * 0.72,
          defaultCam[2] - swoop * 0.85
        );
        camera.lookAt(0, 0.25 + explodeFactor * 0.35, 0);
      }

      assembly.rotation.y = topDown ? Math.sin(elapsed * 0.22) * 0.06 : currentYaw + hoverX * 0.11;
      assembly.rotation.x = topDown ? 0 : -hoverY * 0.035;

      // Smooth Exploded View animation
      const targetExplode = explodedRef.current ? 1 : 0;
      explodeFactor += (targetExplode - explodeFactor) * (1 - Math.exp(-7.5 * dt));
      leaderMat.opacity = explodeFactor * 0.42;

      // Active Pin-to-3D Highlight Sync
      const hiIdx = highlightIdxRef.current;
      const hiWire =
        hiIdx !== null && wireEntries.length > 0
          ? wireEntries[hiIdx % wireEntries.length]
          : null;

      for (let i = 0; i < placedEntries.length; i++) {
        const entry = placedEntries[i];
        const isHighlighted =
          hiWire !== null &&
          (entry.id === hiWire.fromComp || entry.id === hiWire.toComp);
        const bob = soloPart ? Math.sin(elapsed * 1.4) * 0.05 : 0;
        const highlightLift = isHighlighted ? 0.24 : 0;
        const targetY =
          entry.baseY + entry.explodeLift * explodeFactor + highlightLift + bob;
        entry.group.position.y +=
          (targetY - entry.group.position.y) * (1 - Math.exp(-10 * dt));

        // Vertical leader line from wafer up to component
        const liftDelta = entry.group.position.y - entry.baseY;
        if (liftDelta > 0.04) {
          entry.leaderLine.visible = true;
          entry.leaderLine.scale.y = liftDelta;
          entry.leaderLine.position.y = entry.baseY + liftDelta * 0.5;
        } else {
          entry.leaderLine.visible = false;
        }

        // Subtle silver-ice halo ring beneath highlighted parts
        const targetRingOp = isHighlighted ? 0.75 : 0;
        entry.ringMat.opacity += (targetRingOp - entry.ringMat.opacity) * (1 - Math.exp(-10 * dt));
        if (isHighlighted) {
          const pulseScale = 1 + Math.sin(elapsed * 4.2) * 0.06;
          entry.ringMesh.scale.setScalar(pulseScale);
        }

        if (entry.servoArm) {
          entry.servoArm.rotation.y = Math.sin(elapsed * 1.5 + i) * 0.55;
        }
      }

      // Wire highlight + animated signal pulses
      for (let i = 0; i < wireEntries.length; i++) {
        const w = wireEntries[i];
        const isActiveWire = hiWire !== null && w === hiWire;
        const isDimmed = hiWire !== null && !isActiveWire;

        const wireY = explodeFactor * 0.72 + (isActiveWire ? 0.22 : 0);
        w.mesh.position.y += (wireY - w.mesh.position.y) * (1 - Math.exp(-9 * dt));

        w.mat.emissiveIntensity = isActiveWire ? 1.45 : isDimmed ? 0.05 : 0.24;
        w.mat.opacity = isActiveWire ? 1 : isDimmed ? 0.22 : 0.88;
        w.beadMat.opacity = isDimmed ? 0.18 : 1;

        const u = (((elapsed * (isActiveWire ? w.speed * 1.9 : w.speed) + w.phase) % 1) + 1) % 1;
        w.curve.getPoint(u, w.bead.position);
        w.bead.position.y += w.mesh.position.y;
        w.bead.scale.setScalar(isActiveWire ? 1.55 : 1);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      envTarget.dispose();
      matTex.dispose();
      matMaterial.dispose();
      leaderGeo.dispose();
      leaderMat.dispose();
      ringGeo.dispose();
      pulseGeo.dispose();
      for (const e of placedEntries) e.ringMat.dispose();
      for (const w of wireEntries) {
        w.mat.dispose();
        w.beadMat.dispose();
      }
      disposeObject3D(stage, mats);
      mats.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compKey, soloPart, topDown]);

  if (webglUnavailable) {
    return (
      <div
        className={`absolute inset-0 ${className}`}
        style={{
          backgroundColor: "#07090D",
          backgroundImage:
            "linear-gradient(rgba(196,213,242,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(196,213,242,0.035) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      />
    );
  }

  return (
    <div className={`absolute inset-0 h-full w-full select-none ${className}`}>
      <div
        ref={hostRef}
        className="h-full w-full"
        style={{ contain: "strict" }}
      />
      {hoveredPart && (
        <div
          className="pointer-events-none absolute z-20 rounded-md border border-white/[0.12] bg-[#0B0D12]/95 px-2.5 py-1 text-[11.5px] text-[#F4F6FA] shadow-lg"
          style={{ left: hoveredPart.x, top: hoveredPart.y }}
        >
          <span className="font-medium">{hoveredPart.name}</span>
          <span className="ml-2 font-mono text-[10.5px] text-[#C4D5F2]">
            {hoveredPart.voltage}
          </span>
        </div>
      )}
    </div>
  );
}
