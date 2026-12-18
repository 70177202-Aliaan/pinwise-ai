"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  buildModularComponent,
  createEsdMatTexture,
  createSharedMaterials,
  disposeObject3D,
} from "@/lib/three-components";
import type { ComponentModelId } from "@/lib/types";

interface HardwareBanner3DProps {
  components: ComponentModelId[];
  active?: boolean;
  cameraOffset?: [number, number, number];
}

const MCU_IDS = new Set<ComponentModelId>([
  "esp32",
  "stm32",
  "arduino",
  "rpi",
  "esp8266",
  "arduino_nano",
]);

/**
 * Lightweight panoramic 3D hardware banner with subtle mouse-parallax & horizontal drag orbit.
 * Enforces dpr <= 1.5, RoomEnvironment PBR reflections, copper/white trace pulses,
 * IntersectionObserver + document.hidden auto-pause, and full GPU disposal on unmount.
 */
export function HardwareBanner3D({
  components,
  active = true,
  cameraOffset = [0.2, 3.8, 5.4],
}: HardwareBanner3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const visibleRef = useRef(true);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const compKey = components.slice(0, 5).join(",");

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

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
    renderer.toneMappingExposure = 1.14;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.backgroundColor = "#0A0C10";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0c10);
    scene.fog = new THREE.FogExp2(0x0a0c10, 0.055);

    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      50
    );
    camera.position.set(cameraOffset[0], cameraOffset[1], cameraOffset[2]);
    camera.lookAt(0, 0.25, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xeef2f7, 0x090b0f, 0.72));
    const keyLight = new THREE.DirectionalLight(0xf5f6f8, 2.0);
    keyLight.position.set(4.5, 8.0, 4.5);
    scene.add(keyLight);

    const copperRim = new THREE.DirectionalLight(0xe2a15f, 1.25);
    copperRim.position.set(-5.5, 4.0, -4.0);
    scene.add(copperRim);

    const mats = createSharedMaterials();
    const stage = new THREE.Group();
    scene.add(stage);

    const matTex = createEsdMatTexture();
    const matMaterial = new THREE.MeshStandardMaterial({
      map: matTex,
      roughness: 0.8,
      metalness: 0.16,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), matMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    stage.add(floor);

    const list: ComponentModelId[] = (
      compKey
        ? (compKey.split(",") as ComponentModelId[])
        : (["esp32", "hcsr04", "l298n"] as ComponentModelId[])
    ).slice(0, 5);
    const primaryMcu = list.find((c) => MCU_IDS.has(c)) ?? list[0];
    const others = list.filter((c) => c !== primaryMcu).slice(0, 3);

    // Position assembly cleanly right-of-center so bottom-left title overlay stays unobstructed
    const assembly = new THREE.Group();
    assembly.position.set(0.85, 0, -0.1);
    stage.add(assembly);

    const mcuHandle = buildModularComponent(primaryMcu, mats);
    mcuHandle.group.position.set(0, 0.04, 0);
    for (const led of mcuHandle.statusLeds) {
      led.color.setHex(0xe2a15f);
    }
    assembly.add(mcuHandle.group);

    const slots: [number, number, number][] = [
      [2.55, 0.04, -0.35],
      [-2.45, 0.04, -0.45],
      [2.35, 0.04, 1.45],
    ];

    const traceMatCopper = new THREE.MeshStandardMaterial({
      color: 0xe2a15f,
      emissive: 0xe2a15f,
      emissiveIntensity: 0.35,
      roughness: 0.32,
      metalness: 0.72,
    });
    const traceMatWhite = new THREE.MeshStandardMaterial({
      color: 0xd9dde4,
      emissive: 0xf5f6f8,
      emissiveIntensity: 0.2,
      roughness: 0.35,
      metalness: 0.65,
    });
    const pulseGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const pulseCopperMat = new THREE.MeshBasicMaterial({ color: 0xe2a15f });
    const pulseWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf5f6f8 });

    const runners: { mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; phase: number; speed: number }[] = [];
    const servoArms: THREE.Object3D[] = [];

    others.forEach((cid, idx) => {
      const [sx, sy, sz] = slots[idx] ?? [2.4, 0.04, 0];
      const h = buildModularComponent(cid, mats);
      h.group.position.set(sx, sy, sz);
      h.group.rotation.y = sx > 0 ? -0.22 : 0.22;
      if (h.oledScreenMat && h.oledOnTex) {
        h.oledScreenMat.map = h.oledOnTex;
        h.oledScreenMat.needsUpdate = true;
      }
      if (h.servoArm) servoArms.push(h.servoArm);
      for (const led of h.statusLeds) {
        led.color.setHex(0x34d399);
      }
      assembly.add(h.group);

      const startX = sx > 0 ? 0.92 : -0.92;
      const midX = (startX + sx) * 0.5;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(startX, 0.24, sz * 0.3),
        new THREE.Vector3(midX, 0.68 + idx * 0.12, sz * 0.65),
        new THREE.Vector3(sx * 0.78, 0.24, sz),
      ]);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 22, 0.019, 5, false),
        idx % 2 === 0 ? traceMatCopper : traceMatWhite
      );
      assembly.add(tube);

      const bead = new THREE.Mesh(
        pulseGeo,
        idx % 2 === 0 ? pulseCopperMat : pulseWhiteMat
      );
      assembly.add(bead);
      runners.push({ mesh: bead, curve, phase: idx * 0.33, speed: 0.28 + idx * 0.04 });
    });

    // Subtle pointer parallax + horizontal drag orbit
    let dragging = false;
    let lastX = 0;
    let targetYaw = -0.18;
    let currentYaw = -0.18;
    let hoverX = 0;
    let hoverY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      renderer.domElement.style.cursor = "grabbing";
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      hoverX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      hoverY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      if (dragging) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        targetYaw += dx * 0.008;
      }
    };
    const onPointerUp = () => {
      dragging = false;
      renderer.domElement.style.cursor = "grab";
    };

    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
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
    let lastNow = performance.now();
    let rafId = 0;

    // Paint initial frame synchronously to prevent any blank flash on mount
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

      if (!dragging) {
        targetYaw += dt * 0.06;
      }
      const alpha = 1 - Math.exp(-6.5 * dt);
      currentYaw += (targetYaw - currentYaw) * alpha;
      assembly.rotation.y = currentYaw + hoverX * 0.14;
      assembly.rotation.x = -hoverY * 0.04;

      for (let i = 0; i < servoArms.length; i++) {
        servoArms[i].rotation.y = Math.sin(elapsed * 1.4 + i) * 0.55;
      }

      for (let i = 0; i < runners.length; i++) {
        const r = runners[i];
        const u = (((elapsed * r.speed + r.phase) % 1) + 1) % 1;
        r.curve.getPoint(u, r.mesh.position);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      envTarget.dispose();
      matTex.dispose();
      matMaterial.dispose();
      traceMatCopper.dispose();
      traceMatWhite.dispose();
      pulseGeo.dispose();
      pulseCopperMat.dispose();
      pulseWhiteMat.dispose();
      disposeObject3D(stage, mats);
      mats.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [compKey, cameraOffset]);

  if (webglUnavailable) {
    return (
      <div
        className="absolute inset-0"
        style={{
          backgroundColor: "#0A0C10",
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      />
    );
  }

  return (
    <div
      ref={hostRef}
      className="absolute inset-0 h-full w-full select-none"
      style={{ contain: "strict" }}
    />
  );
}
