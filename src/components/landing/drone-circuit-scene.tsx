"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  buildModularComponent,
  createBeveledBox,
  createEsdMatTexture,
  createSharedMaterials,
  disposeObject3D,
} from "@/lib/three-components";

interface DroneCircuitSceneProps {
  scrollProgressRef: React.MutableRefObject<number>;
  active: boolean;
  onFrameProgress?: (smoothedProgress: number) => void;
}

interface PulseRunner {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  speed: number;
  phase: number;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Flagship Obsidian, Titanium & Machined Copper 3D Embedded & Robotics World.
 * - Continuous C2 Catmull-Rom spline drone camera + exponential damping
 * - Zero React re-renders during scroll (frame-synced via onFrameProgress)
 * - DPR capped (<= 1.25), stencil off, zero per-frame allocations, auto-paused offscreen/hidden
 */
export function DroneCircuitScene({
  scrollProgressRef,
  active,
  onFrameProgress,
}: DroneCircuitSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const onFrameProgressRef = useRef(onFrameProgress);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    onFrameProgressRef.current = onFrameProgress;
  }, [onFrameProgress]);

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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.transform = "translateZ(0)";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060709);
    scene.fog = new THREE.FogExp2(0x060709, 0.036);

    const camera = new THREE.PerspectiveCamera(
      36,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      70
    );

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Studio rim lighting — ceramic white key + warm machined copper rim
    scene.add(new THREE.HemisphereLight(0xebeef4, 0x090a0e, 0.72));
    const keyLight = new THREE.DirectionalLight(0xf5f6f8, 2.15);
    keyLight.position.set(5.5, 9.0, 5.0);
    scene.add(keyLight);

    const copperRim = new THREE.DirectionalLight(0xe2a15f, 1.25);
    copperRim.position.set(-6.0, 4.2, -5.0);
    scene.add(copperRim);

    const titaniumFill = new THREE.PointLight(0xd9dde6, 1.3, 18);
    titaniumFill.position.set(3.4, 2.6, -2.8);
    scene.add(titaniumFill);

    const mats = createSharedMaterials();
    const world = new THREE.Group();
    scene.add(world);

    // Optical wafer plane
    const waferTex = createEsdMatTexture();
    const waferMat = new THREE.MeshStandardMaterial({
      map: waferTex,
      roughness: 0.78,
      metalness: 0.18,
    });
    const wafer = new THREE.Mesh(new THREE.PlaneGeometry(34, 28), waferMat);
    wafer.rotation.x = -Math.PI / 2;
    wafer.position.y = -0.02;
    world.add(wafer);

    // Machined anodized PCB mother-carrier deck
    const carrier = new THREE.Mesh(
      createBeveledBox(8.6, 0.12, 6.2, 0.04),
      new THREE.MeshStandardMaterial({
        color: 0x0b0d12,
        roughness: 0.48,
        metalness: 0.38,
      })
    );
    carrier.position.set(0.5, 0.04, 0.05);
    world.add(carrier);

    const railMat = new THREE.MeshBasicMaterial({ color: 0x252932 });
    const borderTop = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.014, 0.03), railMat);
    borderTop.position.set(0.5, 0.105, -2.85);
    const borderBot = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.014, 0.03), railMat);
    borderBot.position.set(0.5, 0.105, 2.95);
    world.add(borderTop, borderBot);

    // === 1. HERO ESP32-S3 MOTHERBOARD ===
    const mcu = buildModularComponent("esp32", mats);
    mcu.group.position.set(0.2, 0.1, 0.15);
    for (const led of mcu.statusLeds) {
      led.color.setHex(0xe2a15f);
    }
    world.add(mcu.group);

    // === 2. ARTICULATED ULTRASONIC ROBOTICS TURRET ===
    const rover = new THREE.Group();
    rover.position.set(3.0, 0.1, -0.55);
    rover.rotation.y = -0.45;
    world.add(rover);

    const chassis = new THREE.Mesh(
      createBeveledBox(2.2, 0.16, 2.55, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x12151b, roughness: 0.44, metalness: 0.44 })
    );
    chassis.position.y = 0.28;
    rover.add(chassis);

    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.26, 20);
    const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.28, 14);
    for (const [wx, wz] of [[-1.24, 0.55], [1.24, 0.55], [-1.24, -0.55], [1.24, -0.55]]) {
      const tire = new THREE.Mesh(wheelGeo, mats.plasticDark);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(wx, 0.42, wz);
      const hub = new THREE.Mesh(rimGeo, mats.aluminum);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, 0.42, wz);
      rover.add(tire, hub);
    }

    const turretPivot = new THREE.Group();
    turretPivot.position.set(0, 0.38, 0.35);
    rover.add(turretPivot);

    const gimbalPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.26, 0.34, 16),
      mats.steel
    );
    gimbalPost.position.y = 0.16;
    turretPivot.add(gimbalPost);

    const ultrasonic = buildModularComponent("hcsr04", mats);
    ultrasonic.group.scale.setScalar(0.86);
    ultrasonic.group.position.set(0, 0.26, 0.08);
    turretPivot.add(ultrasonic.group);

    // === 3. LIVE OLED TELEMETRY MICRO-SCREEN ===
    const oled = buildModularComponent("oled", mats);
    oled.group.position.set(-2.25, 0.1, 1.25);
    oled.group.rotation.y = 0.28;
    if (oled.oledScreenMat && oled.oledOnTex) {
      oled.oledScreenMat.map = oled.oledOnTex;
      oled.oledScreenMat.needsUpdate = true;
    }
    world.add(oled.group);

    // === 4. L298N HEATSINK DRIVER & BUCK REGULATOR ===
    const l298n = buildModularComponent("l298n", mats);
    l298n.group.position.set(-2.3, 0.1, -1.25);
    l298n.group.rotation.y = 0.12;
    for (const led of l298n.statusLeds) {
      led.color.setHex(0x34d399);
    }
    world.add(l298n.group);

    const buck = buildModularComponent("buck_5v", mats);
    buck.group.position.set(2.85, 0.1, 1.8);
    buck.group.rotation.y = -0.18;
    world.add(buck.group);

    // === 5. INSTANCED GOLD PIN BUS RAILS ===
    const busPinCount = 48;
    const busInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.26, 6),
      mats.gold,
      busPinCount
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < busPinCount; i++) {
      const row = i < 24 ? 0 : 1;
      const col = i % 24;
      dummy.position.set(-3.1 + col * 0.29, 0.18, row === 0 ? 2.62 : -2.56);
      dummy.updateMatrix();
      busInst.setMatrixAt(i, dummy.matrix);
    }
    busInst.instanceMatrix.needsUpdate = true;
    world.add(busInst);

    // === 6. ROUTED COPPER & CERAMIC-WHITE SIGNAL TRACES ===
    const traceDefs: { pts: THREE.Vector3[]; isCopper: boolean; speed: number; phase: number }[] = [
      {
        pts: [
          new THREE.Vector3(1.1, 0.13, 0.55),
          new THREE.Vector3(1.9, 0.13, 0.55),
          new THREE.Vector3(2.2, 0.13, 0.1),
          new THREE.Vector3(2.6, 0.35, -0.3),
        ],
        isCopper: true,
        speed: 0.3,
        phase: 0.0,
      },
      {
        pts: [
          new THREE.Vector3(-0.75, 0.13, 0.95),
          new THREE.Vector3(-1.45, 0.13, 0.95),
          new THREE.Vector3(-1.8, 0.13, 1.15),
          new THREE.Vector3(-2.1, 0.22, 1.15),
        ],
        isCopper: false,
        speed: 0.26,
        phase: 0.38,
      },
      {
        pts: [
          new THREE.Vector3(-0.75, 0.13, -0.55),
          new THREE.Vector3(-1.55, 0.13, -0.55),
          new THREE.Vector3(-1.75, 0.13, -1.05),
          new THREE.Vector3(-2.1, 0.26, -1.05),
        ],
        isCopper: true,
        speed: 0.24,
        phase: 0.65,
      },
      {
        pts: [
          new THREE.Vector3(1.1, 0.13, 1.45),
          new THREE.Vector3(1.85, 0.13, 1.45),
          new THREE.Vector3(2.2, 0.13, 1.72),
          new THREE.Vector3(2.55, 0.2, 1.78),
        ],
        isCopper: true,
        speed: 0.26,
        phase: 0.18,
      },
      {
        pts: [
          new THREE.Vector3(-3.3, 0.115, 2.4),
          new THREE.Vector3(-0.8, 0.115, 2.4),
          new THREE.Vector3(-0.3, 0.115, 2.0),
          new THREE.Vector3(0.2, 0.13, 1.95),
        ],
        isCopper: false,
        speed: 0.22,
        phase: 0.52,
      },
      {
        pts: [
          new THREE.Vector3(4.2, 0.115, -2.35),
          new THREE.Vector3(1.6, 0.115, -2.35),
          new THREE.Vector3(0.95, 0.115, -1.85),
          new THREE.Vector3(0.2, 0.13, -1.7),
        ],
        isCopper: true,
        speed: 0.25,
        phase: 0.82,
      },
    ];

    const pulses: PulseRunner[] = [];
    const pulseGeo = new THREE.SphereGeometry(0.052, 8, 8);
    const copperTraceMat = new THREE.MeshStandardMaterial({
      color: 0xe2a15f,
      emissive: 0xe2a15f,
      emissiveIntensity: 0.34,
      roughness: 0.34,
      metalness: 0.72,
    });
    const whiteTraceMat = new THREE.MeshStandardMaterial({
      color: 0xd0d5de,
      emissive: 0xf5f6f8,
      emissiveIntensity: 0.18,
      roughness: 0.36,
      metalness: 0.65,
    });
    const copperPulseMat = new THREE.MeshBasicMaterial({ color: 0xe2a15f });
    const whitePulseMat = new THREE.MeshBasicMaterial({ color: 0xf5f6f8 });

    for (const def of traceDefs) {
      const curve = new THREE.CatmullRomCurve3(def.pts, false, "catmullrom", 0.25);
      const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.021, 5, false);
      world.add(
        new THREE.Mesh(tubeGeo, def.isCopper ? copperTraceMat : whiteTraceMat)
      );

      const pulseMesh = new THREE.Mesh(
        pulseGeo,
        def.isCopper ? copperPulseMat : whitePulseMat
      );
      world.add(pulseMesh);
      pulses.push({
        mesh: pulseMesh,
        curve,
        speed: def.speed,
        phase: def.phase,
      });
    }

    const cameraSpline = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(6.2, 5.1, 7.6),
        new THREE.Vector3(3.3, 2.75, 4.7),
        new THREE.Vector3(-2.1, 1.65, 3.6),
        new THREE.Vector3(-0.6, 2.0, -2.2),
        new THREE.Vector3(2.9, 2.05, -3.4),
      ],
      false,
      "centripetal",
      0.5
    );

    const targetSpline = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.45, 0.35, 0.15),
        new THREE.Vector3(0.25, 0.28, -0.05),
        new THREE.Vector3(0.6, 0.38, -0.2),
        new THREE.Vector3(0.45, 0.4, 0.1),
        new THREE.Vector3(0.35, 0.42, 0.35),
      ],
      false,
      "centripetal",
      0.5
    );

    const pointer = { tx: 0, ty: 0, sx: 0, sy: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointer.ty = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let lastW = container.clientWidth;
    let lastH = container.clientHeight;
    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize, { passive: true });

    const camPos = new THREE.Vector3();
    const camTarget = new THREE.Vector3();

    let smoothedScroll = clamp01(scrollProgressRef.current);
    let elapsed = 0;
    let lastNow = performance.now();
    let rafId = 0;

    cameraSpline.getPoint(smoothedScroll, camPos);
    targetSpline.getPoint(smoothedScroll, camTarget);
    camera.position.copy(camPos);
    camera.lookAt(camTarget);
    onFrameProgressRef.current?.(smoothedScroll);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden || !activeRef.current) {
        lastNow = now;
        return;
      }

      const dt = Math.max(0, Math.min(0.05, (now - lastNow) * 0.001));
      lastNow = now;
      elapsed += dt;

      const targetSp = clamp01(scrollProgressRef.current);
      const scrollAlpha = 1 - Math.exp(-8.5 * dt);
      const diff = targetSp - smoothedScroll;
      smoothedScroll =
        Math.abs(diff) < 0.00015 ? targetSp : smoothedScroll + diff * scrollAlpha;

      const ptrAlpha = 1 - Math.exp(-5.5 * dt);
      pointer.sx += (pointer.tx - pointer.sx) * ptrAlpha;
      pointer.sy += (pointer.ty - pointer.sy) * ptrAlpha;

      const u = clamp01(smoothedScroll);
      cameraSpline.getPoint(u, camPos);
      targetSpline.getPoint(u, camTarget);

      camPos.x += pointer.sx * 0.32 + Math.sin(elapsed * 0.45) * 0.11;
      camPos.y += -pointer.sy * 0.18 + Math.cos(elapsed * 0.35) * 0.06;

      camera.position.copy(camPos);
      camera.lookAt(camTarget);
      onFrameProgressRef.current?.(u);

      turretPivot.rotation.y = Math.sin(elapsed * 0.9) * 0.48;

      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i];
        const pu = (((elapsed * p.speed + p.phase) % 1) + 1) % 1;
        p.curve.getPoint(pu, p.mesh.position);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      envTarget.dispose();
      waferTex.dispose();
      waferMat.dispose();
      pulseGeo.dispose();
      copperTraceMat.dispose();
      whiteTraceMat.dispose();
      copperPulseMat.dispose();
      whitePulseMat.dispose();
      disposeObject3D(world, mats);
      mats.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [scrollProgressRef]);

  if (webglUnavailable) {
    return (
      <div
        className="absolute inset-0"
        style={{
          backgroundColor: "#060709",
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 h-full w-full"
      style={{ contain: "strict" }}
    />
  );
}
