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
} from "@/components/three/HardwareModels";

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
 * Matte Carbon, Brushed Titanium & Silver-Ice 3D Embedded & Robotics World.
 * - Continuous C2 Catmull-Rom spline drone camera + exponential damping
 * - Features ESP32, Ultrasonic Rover Turret, RFID RC522 Reader, MQ-2 Gas Drum, OLED Screen & L298N
 * - Zero React re-renders during scroll, DPR capped <= 1.25, auto-paused offscreen/hidden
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
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.backgroundColor = "#050608";
    renderer.domElement.style.transform = "translateZ(0)";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050608);
    scene.fog = new THREE.FogExp2(0x050608, 0.036);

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

    // Matte Carbon + Ceramic White key + Anodized Silver-Ice rim lighting
    scene.add(new THREE.HemisphereLight(0xeef3fb, 0x07080b, 0.74));
    const keyLight = new THREE.DirectionalLight(0xf4f6fa, 2.2);
    keyLight.position.set(5.5, 9.2, 5.2);
    scene.add(keyLight);

    const silverRim = new THREE.DirectionalLight(0xc4d5f2, 1.35);
    silverRim.position.set(-6.0, 4.4, -5.0);
    scene.add(silverRim);

    const titaniumFill = new THREE.PointLight(0xd9e3f4, 1.2, 18);
    titaniumFill.position.set(3.4, 2.6, -2.8);
    scene.add(titaniumFill);

    const mats = createSharedMaterials();
    const world = new THREE.Group();
    scene.add(world);

    // Optical carbon wafer grid plane
    const waferTex = createEsdMatTexture();
    const waferMat = new THREE.MeshStandardMaterial({
      map: waferTex,
      roughness: 0.8,
      metalness: 0.16,
    });
    const wafer = new THREE.Mesh(new THREE.PlaneGeometry(36, 30), waferMat);
    wafer.rotation.x = -Math.PI / 2;
    wafer.position.y = -0.02;
    world.add(wafer);

    // Machined carrier deck
    const carrier = new THREE.Mesh(
      createBeveledBox(9.0, 0.12, 6.4, 0.04),
      new THREE.MeshStandardMaterial({
        color: 0x0b0d12,
        roughness: 0.48,
        metalness: 0.4,
      })
    );
    carrier.position.set(0.45, 0.04, 0.05);
    world.add(carrier);

    const railMat = new THREE.MeshBasicMaterial({ color: 0x262c38 });
    const borderTop = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.014, 0.028), railMat);
    borderTop.position.set(0.45, 0.106, -2.92);
    const borderBot = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.014, 0.028), railMat);
    borderBot.position.set(0.45, 0.106, 3.02);
    world.add(borderTop, borderBot);

    // 1. Hero ESP32 DevKit
    const mcu = buildModularComponent("esp32", mats);
    mcu.group.position.set(0.2, 0.1, 0.15);
    for (const led of mcu.statusLeds) {
      led.color.setHex(0xc4d5f2);
    }
    world.add(mcu.group);

    // 2. Ultrasonic Robotics Turret
    const rover = new THREE.Group();
    rover.position.set(3.05, 0.1, -0.55);
    rover.rotation.y = -0.42;
    world.add(rover);

    const chassis = new THREE.Mesh(
      createBeveledBox(2.2, 0.16, 2.5, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x11141c, roughness: 0.44, metalness: 0.46 })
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

    // 3. Monochrome OLED Telemetry Display
    const oled = buildModularComponent("oled", mats);
    oled.group.position.set(-2.35, 0.1, 1.3);
    oled.group.rotation.y = 0.26;
    if (oled.oledScreenMat && oled.oledOnTex) {
      oled.oledScreenMat.map = oled.oledOnTex;
      oled.oledScreenMat.needsUpdate = true;
    }
    world.add(oled.group);

    // 4. RFID RC522 Reader + Hovering Keycard
    const rfid = buildModularComponent("rfid_rc522", mats);
    rfid.group.position.set(-2.4, 0.1, -1.25);
    rfid.group.rotation.y = 0.14;
    world.add(rfid.group);

    // 5. MQ-2 Gas Sensor Steel Mesh Drum
    const mq2 = buildModularComponent("mq2_gas", mats);
    mq2.group.position.set(2.9, 0.1, 1.8);
    mq2.group.rotation.y = -0.2;
    world.add(mq2.group);

    // 6. Instanced Silver-Plated Bus Pins
    const busPinCount = 48;
    const busInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.26, 6),
      mats.aluminum,
      busPinCount
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < busPinCount; i++) {
      const row = i < 24 ? 0 : 1;
      const col = i % 24;
      dummy.position.set(-3.2 + col * 0.3, 0.18, row === 0 ? 2.66 : -2.6);
      dummy.updateMatrix();
      busInst.setMatrixAt(i, dummy.matrix);
    }
    busInst.instanceMatrix.needsUpdate = true;
    world.add(busInst);

    // 7. Routed Silver-Ice & Ceramic-White PCB Signal Traces
    const traceDefs: { pts: THREE.Vector3[]; isSilver: boolean; speed: number; phase: number }[] = [
      {
        pts: [
          new THREE.Vector3(1.1, 0.13, 0.55),
          new THREE.Vector3(1.9, 0.13, 0.55),
          new THREE.Vector3(2.2, 0.13, 0.1),
          new THREE.Vector3(2.6, 0.35, -0.3),
        ],
        isSilver: true,
        speed: 0.28,
        phase: 0.0,
      },
      {
        pts: [
          new THREE.Vector3(-0.75, 0.13, 0.95),
          new THREE.Vector3(-1.45, 0.13, 0.95),
          new THREE.Vector3(-1.85, 0.13, 1.18),
          new THREE.Vector3(-2.15, 0.22, 1.22),
        ],
        isSilver: false,
        speed: 0.24,
        phase: 0.38,
      },
      {
        pts: [
          new THREE.Vector3(-0.75, 0.13, -0.55),
          new THREE.Vector3(-1.55, 0.13, -0.55),
          new THREE.Vector3(-1.8, 0.13, -1.05),
          new THREE.Vector3(-2.15, 0.24, -1.1),
        ],
        isSilver: true,
        speed: 0.22,
        phase: 0.65,
      },
      {
        pts: [
          new THREE.Vector3(1.1, 0.13, 1.45),
          new THREE.Vector3(1.85, 0.13, 1.45),
          new THREE.Vector3(2.25, 0.13, 1.72),
          new THREE.Vector3(2.6, 0.22, 1.78),
        ],
        isSilver: true,
        speed: 0.25,
        phase: 0.18,
      },
      {
        pts: [
          new THREE.Vector3(-3.3, 0.115, 2.4),
          new THREE.Vector3(-0.8, 0.115, 2.4),
          new THREE.Vector3(-0.3, 0.115, 2.0),
          new THREE.Vector3(0.2, 0.13, 1.95),
        ],
        isSilver: false,
        speed: 0.21,
        phase: 0.52,
      },
      {
        pts: [
          new THREE.Vector3(4.2, 0.115, -2.35),
          new THREE.Vector3(1.6, 0.115, -2.35),
          new THREE.Vector3(0.95, 0.115, -1.85),
          new THREE.Vector3(0.2, 0.13, -1.7),
        ],
        isSilver: true,
        speed: 0.24,
        phase: 0.82,
      },
    ];

    const pulses: PulseRunner[] = [];
    const pulseGeo = new THREE.SphereGeometry(0.05, 8, 8);
    const silverTraceMat = new THREE.MeshStandardMaterial({
      color: 0xc4d5f2,
      emissive: 0xc4d5f2,
      emissiveIntensity: 0.3,
      roughness: 0.34,
      metalness: 0.7,
    });
    const whiteTraceMat = new THREE.MeshStandardMaterial({
      color: 0xd9dfe9,
      emissive: 0xf4f6fa,
      emissiveIntensity: 0.16,
      roughness: 0.36,
      metalness: 0.62,
    });
    const silverPulseMat = new THREE.MeshBasicMaterial({ color: 0xc4d5f2 });
    const whitePulseMat = new THREE.MeshBasicMaterial({ color: 0xf4f6fa });

    for (const def of traceDefs) {
      const curve = new THREE.CatmullRomCurve3(def.pts, false, "catmullrom", 0.25);
      const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.02, 5, false);
      world.add(
        new THREE.Mesh(tubeGeo, def.isSilver ? silverTraceMat : whiteTraceMat)
      );

      const pulseMesh = new THREE.Mesh(
        pulseGeo,
        def.isSilver ? silverPulseMat : whitePulseMat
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

      camPos.x += pointer.sx * 0.32 + Math.sin(elapsed * 0.45) * 0.1;
      camPos.y += -pointer.sy * 0.18 + Math.cos(elapsed * 0.35) * 0.05;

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
      silverTraceMat.dispose();
      whiteTraceMat.dispose();
      silverPulseMat.dispose();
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
          backgroundColor: "#050608",
          backgroundImage:
            "linear-gradient(rgba(196,213,242,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(196,213,242,0.03) 1px, transparent 1px)",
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
