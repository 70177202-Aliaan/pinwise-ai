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

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Unobstructed 3D Embedded & Robotics World with scroll-driven drone camera choreography.
 * Single rAF loop, dpr <= 1.5, RoomEnvironment PBR reflections, auto-paused when offscreen/hidden.
 */
export function DroneCircuitScene({
  scrollProgressRef,
  active,
}: DroneCircuitSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglUnavailable(true));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07080a);
    scene.fog = new THREE.FogExp2(0x07080a, 0.036);

    const camera = new THREE.PerspectiveCamera(
      36,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      80
    );
    camera.position.set(6.4, 5.2, 7.6);
    camera.lookAt(0.4, 0.35, 0.1);

    // Studio metallic reflections via RoomEnvironment (zero external HDRI)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Precision architectural lighting
    scene.add(new THREE.HemisphereLight(0xdce8f8, 0x0b0e14, 0.72));
    const keyLight = new THREE.DirectionalLight(0xf4f8ff, 2.1);
    keyLight.position.set(5.5, 9.0, 5.0);
    scene.add(keyLight);

    const cyanRim = new THREE.DirectionalLight(0x00d4ff, 1.05);
    cyanRim.position.set(-6.0, 4.2, -5.0);
    scene.add(cyanRim);

    const copperFill = new THREE.PointLight(0xd98a4e, 1.6, 16);
    copperFill.position.set(3.2, 2.4, -2.6);
    scene.add(copperFill);

    const mats = createSharedMaterials();
    const world = new THREE.Group();
    scene.add(world);

    // Dark wafer plane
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

    // Architectural machined PCB mother-carrier deck beneath the ESP32
    const carrier = new THREE.Mesh(
      createBeveledBox(8.6, 0.12, 6.2, 0.04),
      new THREE.MeshStandardMaterial({
        color: 0x0b0e14,
        roughness: 0.5,
        metalness: 0.35,
      })
    );
    carrier.position.set(0.5, 0.04, 0.05);
    world.add(carrier);

    // Recessed copper & cyan carrier border rails
    const railMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    const borderTop = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.014, 0.03), railMat);
    borderTop.position.set(0.5, 0.105, -2.85);
    const borderBot = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.014, 0.03), railMat);
    borderBot.position.set(0.5, 0.105, 2.95);
    world.add(borderTop, borderBot);

    // === 1. HERO ESP32-S3 MOTHERBOARD ===
    const mcu = buildModularComponent("esp32", mats);
    mcu.group.position.set(0.2, 0.1, 0.15);
    for (const led of mcu.statusLeds) {
      led.color.setHex(0x00d4ff);
    }
    world.add(mcu.group);

    // === 2. MINI ROVER CHASSIS + ULTRASONIC TURRET (Servo Gimbal + HC-SR04) ===
    const rover = new THREE.Group();
    rover.position.set(3.0, 0.1, -0.55);
    rover.rotation.y = -0.45;
    world.add(rover);

    const chassis = new THREE.Mesh(
      createBeveledBox(2.2, 0.16, 2.55, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x11151f, roughness: 0.44, metalness: 0.42 })
    );
    chassis.position.y = 0.28;
    rover.add(chassis);

    // Twin anodized drive wheels
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.26, 24);
    const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.28, 16);
    for (const [wx, wz] of [[-1.24, 0.55], [1.24, 0.55], [-1.24, -0.55], [1.24, -0.55]]) {
      const tire = new THREE.Mesh(wheelGeo, mats.plasticDark);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(wx, 0.42, wz);
      const hub = new THREE.Mesh(rimGeo, mats.aluminum);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, 0.42, wz);
      rover.add(tire, hub);
    }

    // Servo gimbal + Ultrasonic sensor turret mounted on rover deck
    const turretPivot = new THREE.Group();
    turretPivot.position.set(0, 0.38, 0.35);
    rover.add(turretPivot);

    const gimbalPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.26, 0.34, 18),
      mats.steel
    );
    gimbalPost.position.y = 0.16;
    turretPivot.add(gimbalPost);

    const ultrasonic = buildModularComponent("hcsr04", mats);
    ultrasonic.group.scale.setScalar(0.86);
    ultrasonic.group.position.set(0, 0.26, 0.08);
    turretPivot.add(ultrasonic.group);

    // === 3. GLOWING 0.96" I2C OLED TELEMETRY MODULE ===
    const oled = buildModularComponent("oled", mats);
    oled.group.position.set(-2.25, 0.1, 1.25);
    oled.group.rotation.y = 0.28;
    if (oled.oledScreenMat && oled.oledOnTex) {
      oled.oledScreenMat.map = oled.oledOnTex;
      oled.oledScreenMat.needsUpdate = true;
    }
    world.add(oled.group);

    // === 4. L298N MOTOR DRIVER & BUCK REGULATOR ===
    const l298n = buildModularComponent("l298n", mats);
    l298n.group.position.set(-2.3, 0.1, -1.25);
    l298n.group.rotation.y = 0.12;
    for (const led of l298n.statusLeds) {
      led.color.setHex(0x10b981);
    }
    world.add(l298n.group);

    const buck = buildModularComponent("buck_5v", mats);
    buck.group.position.set(2.85, 0.1, 1.8);
    buck.group.rotation.y = -0.18;
    world.add(buck.group);

    // === 5. INSTANCED WAFER PIN BUS ARRAYS ===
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

    // === 6. RECESSED PCB TRACE LINES + ANIMATED CYAN/COPPER SIGNAL PULSES ===
    const traceDefs: { pts: THREE.Vector3[]; color: number; speed: number; phase: number }[] = [
      {
        pts: [
          new THREE.Vector3(1.1, 0.13, 0.55),
          new THREE.Vector3(1.9, 0.13, 0.55),
          new THREE.Vector3(2.2, 0.13, 0.1),
          new THREE.Vector3(2.6, 0.35, -0.3),
        ],
        color: 0x00d4ff,
        speed: 0.32,
        phase: 0.0,
      },
      {
        pts: [
          new THREE.Vector3(-0.75, 0.13, 0.95),
          new THREE.Vector3(-1.45, 0.13, 0.95),
          new THREE.Vector3(-1.8, 0.13, 1.15),
          new THREE.Vector3(-2.1, 0.22, 1.15),
        ],
        color: 0x00d4ff,
        speed: 0.28,
        phase: 0.38,
      },
      {
        pts: [
          new THREE.Vector3(-0.75, 0.13, -0.55),
          new THREE.Vector3(-1.55, 0.13, -0.55),
          new THREE.Vector3(-1.75, 0.13, -1.05),
          new THREE.Vector3(-2.1, 0.26, -1.05),
        ],
        color: 0xd98a4e,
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
        color: 0xd98a4e,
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
        color: 0x00d4ff,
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
        color: 0xd98a4e,
        speed: 0.25,
        phase: 0.82,
      },
    ];

    const pulses: PulseRunner[] = [];
    const pulseGeo = new THREE.SphereGeometry(0.055, 10, 10);

    for (const def of traceDefs) {
      const curve = new THREE.CatmullRomCurve3(def.pts, false, "catmullrom", 0.25);
      const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.022, 6, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: def.color,
        emissive: def.color,
        emissiveIntensity: 0.32,
        roughness: 0.35,
        metalness: 0.65,
      });
      world.add(new THREE.Mesh(tubeGeo, tubeMat));

      const pulseMat = new THREE.MeshBasicMaterial({ color: def.color });
      const pulseMesh = new THREE.Mesh(pulseGeo, pulseMat);
      world.add(pulseMesh);
      pulses.push({
        mesh: pulseMesh,
        curve,
        speed: def.speed,
        phase: def.phase,
      });
    }

    // Subtle mouse parallax (damped)
    const pointer = { tx: 0, ty: 0, sx: 0, sy: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointer.ty = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    // Camera waypoint vectors (reused every frame to prevent GC churn)
    const p0 = new THREE.Vector3(6.2, 5.1, 7.6);
    const p1 = new THREE.Vector3(3.4, 2.9, 4.9);
    const p2 = new THREE.Vector3(-2.15, 1.65, 3.65);
    const p3 = new THREE.Vector3(2.8, 2.05, -3.45);

    const t0 = new THREE.Vector3(0.45, 0.35, 0.15);
    const t1 = new THREE.Vector3(0.25, 0.28, -0.05);
    const t2 = new THREE.Vector3(0.65, 0.38, -0.2);
    const t3 = new THREE.Vector3(0.35, 0.42, 0.35);

    const camPos = new THREE.Vector3().copy(p0);
    const camTarget = new THREE.Vector3().copy(t0);
    const curPos = new THREE.Vector3().copy(p0);
    const curTarget = new THREE.Vector3().copy(t0);

    let smoothedScroll = scrollProgressRef.current;
    let elapsed = 0;
    let lastNow = performance.now();
    let rafId = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden || !activeRef.current) {
        lastNow = now;
        return;
      }

      const dt = Math.max(0, Math.min(0.05, (now - lastNow) * 0.001));
      lastNow = now;
      elapsed += dt;

      // Damped scroll interpolation
      const targetSp = clamp01(scrollProgressRef.current);
      smoothedScroll += (targetSp - smoothedScroll) * Math.min(1, dt * 6.5);

      pointer.sx += (pointer.tx - pointer.sx) * Math.min(1, dt * 4.5);
      pointer.sy += (pointer.ty - pointer.sy) * Math.min(1, dt * 4.5);

      // 3-beat piecewise drone path
      const s1 = smoothstep(0.0, 0.34, smoothedScroll);
      const s2 = smoothstep(0.32, 0.68, smoothedScroll);
      const s3 = smoothstep(0.66, 1.0, smoothedScroll);

      camPos.copy(p0).lerp(p1, s1).lerp(p2, s2).lerp(p3, s3);
      camTarget.copy(t0).lerp(t1, s1).lerp(t2, s2).lerp(t3, s3);

      // Subtle breathing + pointer parallax
      camPos.x += pointer.sx * 0.36 + Math.sin(elapsed * 0.45) * 0.14;
      camPos.y += -pointer.sy * 0.2 + Math.cos(elapsed * 0.35) * 0.08;

      curPos.lerp(camPos, Math.min(1, dt * 7));
      curTarget.lerp(camTarget, Math.min(1, dt * 7));

      camera.position.copy(curPos);
      camera.lookAt(curTarget);

      // Ultrasonic turret gentle scanning sweep
      turretPivot.rotation.y = Math.sin(elapsed * 0.9) * 0.48;

      // Signal pulses along recessed traces (always clamped to [0, 1))
      for (const p of pulses) {
        const u = (((elapsed * p.speed + p.phase) % 1) + 1) % 1;
        p.curve.getPointAt(u, p.mesh.position);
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
          backgroundColor: "#07080A",
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
    );
  }

  return <div ref={containerRef} className="absolute inset-0 h-full w-full" />;
}
