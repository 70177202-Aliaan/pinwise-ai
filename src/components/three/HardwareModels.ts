import * as THREE from "three";
import type { ComponentModelId } from "@/lib/types";

export interface ComponentBuildHandle {
  group: THREE.Group;
  servoArm?: THREE.Object3D;
  oledScreenMat?: THREE.MeshBasicMaterial;
  oledOffTex?: THREE.CanvasTexture;
  oledOnTex?: THREE.CanvasTexture;
  statusLeds: THREE.MeshBasicMaterial[];
  powerLedHex: number;
}

export interface SharedHardwareMaterials {
  gold: THREE.MeshStandardMaterial;
  solder: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  aluminum: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  silicon: THREE.MeshStandardMaterial;
  plasticDark: THREE.MeshStandardMaterial;
  ceramic: THREE.MeshStandardMaterial;
  translucentShell: THREE.MeshStandardMaterial;
  breadboardWhite: THREE.MeshStandardMaterial;
  meshFaceTex: THREE.CanvasTexture;
  dispose: () => void;
}

export function createBeveledBox(
  w: number,
  h: number,
  d: number,
  bevel = 0.03
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = Math.max(0.02, w / 2 - bevel);
  const hd = Math.max(0.02, d / 2 - bevel);
  const r = Math.min(hw * 0.4, hd * 0.4, bevel * 1.2);
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, h - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

/**
 * Matte carbon optical grid plane with hairline silver-ice registration marks.
 */
export function createEsdMatTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#050608";
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.024)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 1024; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 1024);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(1024, i);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(196, 213, 242, 0.065)";
    ctx.lineWidth = 1.1;
    for (let i = 0; i <= 1024; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 1024);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(1024, i);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(244, 246, 250, 0.095)";
    ctx.lineWidth = 1.2;
    for (let x = 128; x < 1024; x += 256) {
      for (let y = 128; y < 1024; y += 256) {
        ctx.beginPath();
        ctx.moveTo(x - 6, y);
        ctx.lineTo(x + 6, y);
        ctx.moveTo(x, y - 6);
        ctx.lineTo(x, y + 6);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 2.4);
  tex.anisotropy = 4;
  return tex;
}

export function createRadialGlowTexture(
  inner: string,
  mid: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
    g.addColorStop(0, inner);
    g.addColorStop(0.42, mid);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMeshFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#101319";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#566074";
    ctx.lineWidth = 3;
    for (let i = 0; i < 256; i += 10) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRfidCoilTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0D111A";
    ctx.fillRect(0, 0, 512, 512);
    // Concentric silver-plated 13.56MHz RFID antenna spiral
    ctx.strokeStyle = "#C4D5F2";
    ctx.lineWidth = 7;
    for (let i = 0; i < 6; i++) {
      const pad = 42 + i * 24;
      ctx.strokeRect(pad, pad, 512 - pad * 2, 340 - pad * 1.4);
    }
    ctx.fillStyle = "#F4F6FA";
    ctx.font = "700 28px monospace";
    ctx.textAlign = "center";
    ctx.fillText("RC522 · 13.56MHz", 256, 444);
    ctx.fillStyle = "#8D95A5";
    ctx.font = "500 18px monospace";
    ctx.fillText("3.3V SPI READER", 256, 476);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createMcuPcbTexture(
  title: string,
  sub: string,
  bgHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.024)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 1024; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 1024);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(1024, i);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(244, 246, 250, 0.34)";
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, 968, 968);

    // Silver-plated & subtle copper physical PCB traces
    for (let i = 0; i < 18; i++) {
      const y = 140 + i * 42;
      const jog = (i % 4) * 26;
      const dir = i % 2 === 0 ? 20 : -20;
      ctx.strokeStyle =
        i % 3 === 0
          ? "rgba(196, 213, 242, 0.34)"
          : "rgba(244, 246, 250, 0.14)";
      ctx.lineWidth = i % 3 === 0 ? 3.0 : 2.0;
      ctx.beginPath();
      ctx.moveTo(96, y);
      ctx.lineTo(240 + jog, y);
      ctx.lineTo(286 + jog, y + dir);
      ctx.lineTo(465, y + dir);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(928, y);
      ctx.lineTo(784 - jog, y);
      ctx.lineTo(738 - jog, y - dir);
      ctx.lineTo(558, y - dir);
      ctx.stroke();
    }

    // PCB RF meander antenna
    ctx.strokeStyle = "#C4D5F2";
    ctx.lineWidth = 7;
    for (let x = 360; x <= 620; x += 52) {
      ctx.beginPath();
      ctx.moveTo(x, 96);
      ctx.lineTo(x, 44);
      ctx.lineTo(x + 26, 44);
      ctx.lineTo(x + 26, 96);
      ctx.stroke();
    }

    const leftLabels = [
      "3V3",
      "EN",
      "IO04",
      "IO05",
      "SDA",
      "SCL",
      "IO18",
      "IO25",
      "GND",
      "5V",
    ];
    const rightLabels = [
      "GND",
      "TX0",
      "RX0",
      "IO12",
      "IO14",
      "IO26",
      "IO27",
      "IO34",
      "BOOT",
      "3V3",
    ];
    ctx.font = "600 22px monospace";
    for (let i = 0; i < leftLabels.length; i++) {
      const y = 178 + i * 74;
      ctx.textAlign = "left";
      ctx.fillStyle =
        leftLabels[i] === "3V3" || leftLabels[i] === "5V"
          ? "#C4D5F2"
          : "#E8ECF4";
      ctx.fillText(leftLabels[i], 116, y);
      ctx.textAlign = "right";
      ctx.fillStyle =
        rightLabels[i] === "TX0" || rightLabels[i] === "RX0"
          ? "#C4D5F2"
          : "#E8ECF4";
      ctx.fillText(rightLabels[i], 908, y);
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#F4F6FA";
    ctx.font = "700 44px monospace";
    ctx.fillText(title, 512, 650);
    ctx.fillStyle = "#C4D5F2";
    ctx.font = "500 22px monospace";
    ctx.fillText(sub, 512, 692);
    ctx.fillStyle = "rgba(141, 149, 165, 0.85)";
    ctx.font = "500 18px monospace";
    ctx.fillText("PINWISE · REV 5.0", 512, 730);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createShieldTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, "#cfd6e0");
    grad.addColorStop(0.5, "#98a2b2");
    grad.addColorStop(0.58, "#dce2ec");
    grad.addColorStop(1, "#7f8998");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(16,20,28,0.34)";
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, 472, 472);
    ctx.fillStyle = "#10141c";
    ctx.beginPath();
    ctx.arc(62, 62, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.font = "700 46px monospace";
    ctx.fillText(label, 256, 224);
    ctx.font = "600 20px monospace";
    ctx.fillText("PINWISE VERIFIED", 256, 272);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createOledScreenTexture(energized: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = energized ? "#05070B" : "#090B10";
    ctx.fillRect(0, 0, 256, 128);
    if (energized) {
      ctx.fillStyle = "#F4F6FA";
      ctx.font = "bold 15px monospace";
      ctx.fillText("PINWISE · 0x3C OK", 12, 26);
      ctx.strokeStyle = "#C4D5F2";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let x = 12; x <= 244; x += 8) {
        const y = 74 + Math.sin(x * 0.08) * 18;
        if (x === 12) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = "#A7F3D0";
      ctx.font = "13px monospace";
      ctx.fillText("3.30V   READY", 12, 118);
    } else {
      ctx.fillStyle = "rgba(141, 149, 165, 0.35)";
      ctx.font = "13px monospace";
      ctx.textAlign = "center";
      ctx.fillText("OLED STANDBY", 128, 70);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLcdTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#162030";
    ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = "#E8ECF4";
    ctx.font = "bold 18px monospace";
    ctx.fillText("PINWISE  16x2", 14, 38);
    ctx.font = "16px monospace";
    ctx.fillText("I2C 0x27  5.0V", 14, 72);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSharedMaterials(): SharedHardwareMaterials {
  const meshFaceTex = createMeshFaceTexture();
  const gold = new THREE.MeshStandardMaterial({
    color: 0xd9c28c,
    metalness: 0.94,
    roughness: 0.2,
    envMapIntensity: 1.3,
  });
  const solder = new THREE.MeshStandardMaterial({
    color: 0xd8dde6,
    metalness: 0.95,
    roughness: 0.19,
    envMapIntensity: 1.25,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0xc8d0dc,
    metalness: 0.94,
    roughness: 0.22,
    envMapIntensity: 1.35,
  });
  const aluminum = new THREE.MeshStandardMaterial({
    color: 0xd6dce6,
    metalness: 0.95,
    roughness: 0.2,
    envMapIntensity: 1.4,
  });
  const copper = new THREE.MeshStandardMaterial({
    color: 0xb89678,
    metalness: 0.9,
    roughness: 0.26,
    envMapIntensity: 1.2,
  });
  const silicon = new THREE.MeshStandardMaterial({
    color: 0x11141c,
    roughness: 0.42,
    metalness: 0.22,
  });
  const plasticDark = new THREE.MeshStandardMaterial({
    color: 0x0e1118,
    roughness: 0.58,
    metalness: 0.08,
  });
  const ceramic = new THREE.MeshStandardMaterial({
    color: 0xbec5d2,
    roughness: 0.36,
    metalness: 0.12,
  });
  const translucentShell = new THREE.MeshStandardMaterial({
    color: 0x283548,
    roughness: 0.22,
    metalness: 0.18,
    transparent: true,
    opacity: 0.82,
  });
  const breadboardWhite = new THREE.MeshStandardMaterial({
    color: 0xe6eaf2,
    roughness: 0.5,
    metalness: 0.05,
  });

  return {
    gold,
    solder,
    steel,
    aluminum,
    copper,
    silicon,
    plasticDark,
    ceramic,
    translucentShell,
    breadboardWhite,
    meshFaceTex,
    dispose: () => {
      gold.dispose();
      solder.dispose();
      steel.dispose();
      aluminum.dispose();
      copper.dispose();
      silicon.dispose();
      plasticDark.dispose();
      ceramic.dispose();
      translucentShell.dispose();
      breadboardWhite.dispose();
      meshFaceTex.dispose();
    },
  };
}

function addPinRow(
  group: THREE.Group,
  mats: SharedHardwareMaterials,
  count: number,
  spacing: number,
  x: number,
  y: number,
  z: number,
  axis: "x" | "z" = "x"
) {
  const half = ((count - 1) * spacing) / 2;
  for (let i = 0; i < count; i++) {
    const offset = -half + i * spacing;
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.22, 6),
      mats.gold
    );
    pin.position.set(
      axis === "x" ? x + offset : x,
      y,
      axis === "z" ? z + offset : z
    );
    group.add(pin);
  }
}

/**
 * Builds any of the 32 procedural PBR 3D hardware modules in Matte Carbon, Brushed Titanium & Silver.
 */
export function buildModularComponent(
  id: ComponentModelId,
  mats: SharedHardwareMaterials
): ComponentBuildHandle {
  const group = new THREE.Group();
  const statusLeds: THREE.MeshBasicMaterial[] = [];
  let powerLedHex = 0xc4d5f2;

  // ==================== BOARDS (6) ====================
  if (
    id === "esp32" ||
    id === "stm32" ||
    id === "arduino" ||
    id === "rpi" ||
    id === "esp8266" ||
    id === "arduino_nano"
  ) {
    const cfg =
      id === "stm32"
        ? {
            w: 1.48,
            d: 3.45,
            pcb: 0x0e1828,
            bg: "#0e1828",
            title: "STM32 BLUE PILL",
            sub: "STM32F103 · 3.3V · I2C",
            chip: "STM32F103",
            pins: 16,
            dual: false,
            led: 0xa7f3d0,
          }
        : id === "arduino"
          ? {
              w: 2.65,
              d: 3.5,
              pcb: 0x0f1a22,
              bg: "#0f1a22",
              title: "ARDUINO UNO",
              sub: "ATMEGA328P · 5.0V",
              chip: "ATMEGA328",
              pins: 14,
              dual: false,
              led: 0xc4d5f2,
            }
          : id === "rpi"
            ? {
                w: 1.52,
                d: 3.6,
                pcb: 0x0e1d18,
                bg: "#0e1d18",
                title: "RPI PICO",
                sub: "RP2040 · 3.3V · DUAL",
                chip: "RP2040",
                pins: 18,
                dual: false,
                led: 0xa7f3d0,
              }
            : id === "esp8266"
              ? {
                  w: 1.9,
                  d: 3.35,
                  pcb: 0x0f1219,
                  bg: "#0f1219",
                  title: "ESP8266",
                  sub: "NODEMCU · 3.3V · WIFI",
                  chip: "ESP-12E",
                  pins: 15,
                  dual: false,
                  led: 0xc4d5f2,
                }
              : id === "arduino_nano"
                ? {
                    w: 1.18,
                    d: 2.45,
                    pcb: 0x101826,
                    bg: "#101826",
                    title: "NANO V3",
                    sub: "328P · 5V",
                    chip: "ATMEGA328",
                    pins: 12,
                    dual: false,
                    led: 0xc4d5f2,
                  }
                : {
                    w: 2.08,
                    d: 3.9,
                    pcb: 0x0b0d12,
                    bg: "#0b0d12",
                    title: "ESP32",
                    sub: "3.3V · WIFI/BT · DUAL CORE",
                    chip: "ESP32-S3",
                    pins: 18,
                    dual: false,
                    led: 0xc4d5f2,
                  };

    powerLedHex = cfg.led;
    const pcbMat = new THREE.MeshStandardMaterial({
      color: cfg.pcb,
      roughness: 0.44,
      metalness: 0.28,
    });
    const pcbTex = createMcuPcbTexture(cfg.title, cfg.sub, cfg.bg);
    const topMat = new THREE.MeshStandardMaterial({
      map: pcbTex,
      roughness: 0.4,
      metalness: 0.22,
    });

    const substrate = new THREE.Mesh(
      createBeveledBox(cfg.w, 0.14, cfg.d, 0.025),
      pcbMat
    );
    substrate.position.y = 0.14;
    group.add(substrate);

    const topPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(cfg.w * 0.94, cfg.d * 0.95),
      topMat
    );
    topPlate.rotation.x = -Math.PI / 2;
    topPlate.position.y = 0.212;
    group.add(topPlate);

    const ringGeo = new THREE.TorusGeometry(0.068, 0.02, 8, 16);
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const ring = new THREE.Mesh(ringGeo, mats.steel);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(
        sx * (cfg.w / 2 - 0.13),
        0.218,
        sz * (cfg.d / 2 - 0.14)
      );
      group.add(ring);
    }

    const shieldTex = createShieldTexture(cfg.chip);
    const shieldTopMat = new THREE.MeshStandardMaterial({
      map: shieldTex,
      metalness: 0.88,
      roughness: 0.24,
    });
    const isNarrow = id === "arduino_nano" || id === "stm32" || id === "rpi";
    const shieldW = id === "arduino" ? 0.65 : isNarrow ? 0.56 : 1.04;
    const shieldD = id === "arduino" ? 1.45 : isNarrow ? 0.56 : 1.15;
    const shieldZ =
      id === "esp32" || id === "esp8266" ? -0.82 : id === "arduino" ? 0.28 : -0.1;

    const shield = new THREE.Mesh(
      createBeveledBox(shieldW, isNarrow ? 0.11 : 0.18, shieldD, 0.025),
      isNarrow ? mats.silicon : mats.aluminum
    );
    shield.position.set(0, isNarrow ? 0.26 : 0.29, shieldZ);
    if (isNarrow) shield.rotation.y = Math.PI / 4;
    group.add(shield);

    if (!isNarrow) {
      const etch = new THREE.Mesh(
        new THREE.PlaneGeometry(shieldW * 0.88, shieldD * 0.88),
        shieldTopMat
      );
      etch.rotation.x = -Math.PI / 2;
      etch.position.set(0, 0.384, shieldZ);
      group.add(etch);
    } else {
      shieldTex.dispose();
      shieldTopMat.dispose();
    }

    const usb = new THREE.Mesh(
      createBeveledBox(isNarrow ? 0.42 : 0.54, 0.17, 0.4, 0.035),
      mats.steel
    );
    usb.position.set(0, 0.26, cfg.d / 2 - 0.12);
    group.add(usb);

    if (!isNarrow) {
      for (const bx of [-cfg.w * 0.26, cfg.w * 0.26]) {
        const btn = new THREE.Mesh(
          createBeveledBox(0.22, 0.07, 0.16, 0.015),
          mats.steel
        );
        btn.position.set(bx, 0.24, cfg.d * 0.36);
        group.add(btn);
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.048, 0.052, 0.06, 12),
          mats.plasticDark
        );
        cap.position.set(bx, 0.295, cfg.d * 0.36);
        group.add(cap);
      }
    }

    const ledMat1 = new THREE.MeshBasicMaterial({ color: 0x262f3e });
    const ledMat2 = new THREE.MeshBasicMaterial({ color: 0x1e322b });
    statusLeds.push(ledMat1, ledMat2);
    const led1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.065), ledMat1);
    led1.position.set(-cfg.w * 0.16, 0.24, cfg.d * 0.34);
    const led2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.065), ledMat2);
    led2.position.set(cfg.w * 0.16, 0.24, cfg.d * 0.34);
    group.add(led1, led2);

    // InstancedMesh metallic GPIO header pins + solder cones
    const totalPins = cfg.pins * (cfg.dual ? 4 : 2);
    const pinInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.019, 0.019, 0.38, 6),
      mats.gold,
      totalPins
    );
    const solderInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.042, 0.044, 8),
      mats.solder,
      totalPins
    );
    const dummy = new THREE.Object3D();
    const span = cfg.d * 0.78;
    const step = span / Math.max(1, cfg.pins - 1);
    const edgeX = cfg.w / 2 - 0.12;
    let idx = 0;
    const put = (x: number, z: number) => {
      dummy.position.set(x, 0.08, z);
      dummy.updateMatrix();
      pinInst.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(x, 0.23, z);
      dummy.updateMatrix();
      solderInst.setMatrixAt(idx, dummy.matrix);
      idx++;
    };
    for (let i = 0; i < cfg.pins; i++) {
      const z = -span / 2 + i * step;
      put(-edgeX, z);
      put(edgeX, z);
      if (cfg.dual) {
        put(-edgeX + 0.13, z);
        put(edgeX - 0.13, z);
      }
    }
    pinInst.instanceMatrix.needsUpdate = true;
    solderInst.instanceMatrix.needsUpdate = true;
    group.add(pinInst, solderInst);

    return { group, statusLeds, powerLedHex };
  }

  // ==================== SENSORS (8) ====================
  if (id === "hcsr04") {
    const holder = new THREE.Group();
    holder.position.y = 0.44;
    holder.rotation.x = -0.14;
    group.add(holder);

    const pcb = new THREE.Mesh(
      createBeveledBox(1.85, 0.84, 0.1, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x0f141e,
        roughness: 0.44,
        metalness: 0.26,
      })
    );
    holder.add(pcb);

    const meshMat = new THREE.MeshStandardMaterial({
      map: mats.meshFaceTex,
      metalness: 0.7,
      roughness: 0.38,
    });
    for (const tx of [-0.5, 0.5]) {
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.31, 0.31, 0.4, 24),
        mats.aluminum
      );
      cyl.rotation.x = Math.PI / 2;
      cyl.position.set(tx, 0, 0.22);
      holder.add(cyl);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.295, 0.022, 10, 24),
        mats.steel
      );
      rim.position.set(tx, 0, 0.42);
      holder.add(rim);

      const face = new THREE.Mesh(new THREE.CircleGeometry(0.27, 20), meshMat);
      face.position.set(tx, 0, 0.422);
      holder.add(face);
    }

    const xtal = new THREE.Mesh(
      createBeveledBox(0.34, 0.13, 0.1, 0.025),
      mats.steel
    );
    xtal.position.set(0, 0.25, 0.07);
    holder.add(xtal);
    addPinRow(holder, mats, 4, 0.16, 0, -0.44, 0.02, "x");
    return { group, statusLeds, powerLedHex };
  }

  // === RFID RC522 READER (Etched Antenna Coil + Hovering Access Card) ===
  if (id === "rfid_rc522") {
    const pcb = new THREE.Mesh(
      createBeveledBox(1.62, 0.1, 2.25, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x0e131e,
        roughness: 0.44,
        metalness: 0.28,
      })
    );
    pcb.position.y = 0.08;
    group.add(pcb);

    const coilTex = createRfidCoilTexture();
    const coilPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 2.12),
      new THREE.MeshStandardMaterial({
        map: coilTex,
        roughness: 0.38,
        metalness: 0.32,
      })
    );
    coilPlate.rotation.x = -Math.PI / 2;
    coilPlate.position.y = 0.134;
    group.add(coilPlate);

    const ic = new THREE.Mesh(
      createBeveledBox(0.3, 0.06, 0.3, 0.012),
      mats.silicon
    );
    ic.position.set(0, 0.16, 0.42);
    ic.rotation.y = Math.PI / 4;
    group.add(ic);

    // Floating ceramic-white RFID keycard tilted above reader coil
    const keycard = new THREE.Mesh(
      createBeveledBox(1.18, 0.04, 0.78, 0.012),
      mats.breadboardWhite
    );
    keycard.position.set(0.32, 0.54, -0.22);
    keycard.rotation.set(0.12, -0.26, -0.18);
    group.add(keycard);

    // Metallic chip contact pad on keycard
    const chipPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.044, 0.16),
      mats.gold
    );
    chipPad.position.set(-0.24, 0.005, 0);
    keycard.add(chipPad);

    addPinRow(group, mats, 4, 0.22, 0, 0.16, 0.98, "x");
    return { group, statusLeds, powerLedHex };
  }

  // === MQ-2 GAS SENSOR (Perforated Steel Mesh Drum) ===
  if (id === "mq2_gas") {
    const pcb = new THREE.Mesh(
      createBeveledBox(1.15, 0.1, 1.56, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x0e121a,
        roughness: 0.46,
        metalness: 0.24,
      })
    );
    pcb.position.y = 0.07;
    group.add(pcb);

    // Black ceramic heater base + stainless steel mesh drum
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.42, 0.16, 22),
      mats.plasticDark
    );
    base.position.set(0, 0.2, -0.16);
    group.add(base);

    const meshDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.48, 24),
      new THREE.MeshStandardMaterial({
        map: mats.meshFaceTex,
        metalness: 0.82,
        roughness: 0.3,
      })
    );
    meshDrum.position.set(0, 0.5, -0.16);
    group.add(meshDrum);

    const topCap = new THREE.Mesh(
      new THREE.TorusGeometry(0.33, 0.032, 10, 24),
      mats.aluminum
    );
    topCap.rotation.x = Math.PI / 2;
    topCap.position.set(0, 0.74, -0.16);
    group.add(topCap);

    // Sensitivity trimpot
    const pot = new THREE.Mesh(
      createBeveledBox(0.32, 0.2, 0.32, 0.02),
      mats.translucentShell
    );
    pot.position.set(0, 0.2, 0.42);
    group.add(pot);

    const led = new THREE.MeshBasicMaterial({ color: 0x262f3e });
    statusLeds.push(led);
    const ledM = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.06), led);
    ledM.position.set(-0.36, 0.14, 0.42);
    group.add(ledM);

    addPinRow(group, mats, 4, 0.18, 0, 0.14, 0.68, "x");
    return { group, statusLeds, powerLedHex };
  }

  if (id === "soil_dht") {
    const pcb = new THREE.Mesh(
      createBeveledBox(0.86, 0.09, 1.95, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x0e1118,
        roughness: 0.45,
        metalness: 0.22,
      })
    );
    pcb.position.y = 0.07;
    group.add(pcb);
    // Dual brushed-metal sensing prongs
    for (const tx of [-0.18, 0.18]) {
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.018, 1.24),
        mats.steel
      );
      pad.position.set(tx, 0.125, 0.28);
      group.add(pad);
    }
    const ic = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.08, 0.22),
      mats.silicon
    );
    ic.position.set(0, 0.14, -0.45);
    group.add(ic);
    addPinRow(group, mats, 3, 0.22, 0, 0.14, -0.78, "x");
    return { group, statusLeds, powerLedHex };
  }

  if (id === "dht22") {
    const pcb = new THREE.Mesh(
      createBeveledBox(0.95, 0.09, 1.35, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x0f131c,
        roughness: 0.46,
        metalness: 0.22,
      })
    );
    pcb.position.y = 0.06;
    group.add(pcb);

    const housing = new THREE.Mesh(
      createBeveledBox(0.76, 0.42, 0.96, 0.03),
      mats.breadboardWhite
    );
    housing.position.set(0, 0.31, -0.12);
    group.add(housing);

    for (let r = -2; r <= 2; r++) {
      const slit = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.012, 0.055),
        mats.plasticDark
      );
      slit.position.set(0, 0.525, -0.12 + r * 0.14);
      group.add(slit);
    }
    addPinRow(group, mats, 3, 0.24, 0, 0.14, 0.56, "x");
    return { group, statusLeds, powerLedHex };
  }

  if (id === "bmp280") {
    const pcb = new THREE.Mesh(
      createBeveledBox(0.95, 0.09, 1.05, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x131722,
        roughness: 0.44,
        metalness: 0.25,
      })
    );
    pcb.position.y = 0.07;
    group.add(pcb);

    const sensorCan = new THREE.Mesh(
      createBeveledBox(0.28, 0.08, 0.28, 0.015),
      mats.aluminum
    );
    sensorCan.position.set(0, 0.15, -0.1);
    group.add(sensorCan);
    const port = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.02, 12),
      mats.plasticDark
    );
    port.position.set(0.05, 0.195, -0.1);
    group.add(port);

    addPinRow(group, mats, 4, 0.16, 0, 0.14, 0.44, "x");
    return { group, statusLeds, powerLedHex };
  }

  if (id === "pir_sr501") {
    const pcb = new THREE.Mesh(
      createBeveledBox(1.38, 0.09, 1.38, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x0e141c,
        roughness: 0.46,
        metalness: 0.22,
      })
    );
    pcb.position.y = 0.07;
    group.add(pcb);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({
        color: 0xedf0f6,
        roughness: 0.38,
        metalness: 0.04,
      })
    );
    dome.position.set(0, 0.11, -0.05);
    group.add(dome);

    for (const tx of [-0.35, 0.35]) {
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.08, 14),
        mats.steel
      );
      pot.position.set(tx, 0.15, 0.48);
      group.add(pot);
    }

    addPinRow(group, mats, 3, 0.22, 0, 0.14, 0.62, "x");
    return { group, statusLeds, powerLedHex };
  }

  if (id === "ir_obstacle") {
    const pcb = new THREE.Mesh(
      createBeveledBox(0.95, 0.09, 1.52, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x0f141e,
        roughness: 0.45,
        metalness: 0.22,
      })
    );
    pcb.position.y = 0.07;
    group.add(pcb);

    const txLed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.38, 16),
      new THREE.MeshStandardMaterial({
        color: 0xdbe4f4,
        roughness: 0.16,
        metalness: 0.12,
      })
    );
    txLed.rotation.x = Math.PI / 2;
    txLed.position.set(-0.2, 0.18, 0.85);
    const rxLed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.38, 16),
      mats.silicon
    );
    rxLed.rotation.x = Math.PI / 2;
    rxLed.position.set(0.2, 0.18, 0.85);
    group.add(txLed, rxLed);

    const trim = new THREE.Mesh(
      createBeveledBox(0.32, 0.2, 0.32, 0.02),
      mats.translucentShell
    );
    trim.position.set(0, 0.2, 0.08);
    group.add(trim);
    const screw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12),
      mats.steel
    );
    screw.position.set(0, 0.31, 0.08);
    group.add(screw);

    addPinRow(group, mats, 3, 0.2, 0, 0.14, -0.66, "x");
    return { group, statusLeds, powerLedHex };
  }

  // ==================== MOTORS & ACTUATORS (6) ====================
  if (id === "l298n") {
    const pcb = new THREE.Mesh(
      createBeveledBox(1.68, 0.12, 1.68, 0.025),
      new THREE.MeshStandardMaterial({
        color: 0x161922,
        roughness: 0.46,
        metalness: 0.26,
      })
    );
    pcb.position.y = 0.08;
    group.add(pcb);

    const hs = new THREE.Group();
    hs.position.set(0, 0.58, -0.22);
    hs.add(new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.92, 0.14), mats.aluminum));
    for (let f = -3; f <= 3; f++) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.052, 0.92, 0.44),
        mats.aluminum
      );
      fin.position.set(f * 0.165, 0, -0.22);
      hs.add(fin);
    }
    const ic = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.42, 0.16),
      mats.silicon
    );
    ic.position.set(0, -0.1, 0.14);
    hs.add(ic);
    group.add(hs);

    for (const [tx, tz, ry] of [
      [-0.58, 0.34, 0],
      [0.58, 0.34, 0],
      [0, 0.62, Math.PI / 2],
    ]) {
      const blk = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.26, 0.58),
        mats.plasticDark
      );
      blk.position.set(tx, 0.25, tz);
      blk.rotation.y = ry;
      group.add(blk);
      for (const s of [-0.15, 0.15]) {
        const screw = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.055, 0.03, 12),
          mats.steel
        );
        screw.position.set(tx + (ry ? s : 0), 0.39, tz + (ry ? 0 : s));
        group.add(screw);
      }
    }

    for (const cx of [-0.34, 0.34]) {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.36, 16),
        mats.plasticDark
      );
      cap.position.set(cx, 0.3, 0.2);
      group.add(cap);
      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.115, 0.02, 16),
        mats.aluminum
      );
      top.position.set(cx, 0.485, 0.2);
      group.add(top);
    }

    const led = new THREE.MeshBasicMaterial({ color: 0x1e322b });
    statusLeds.push(led);
    const ledM = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.06), led);
    ledM.position.set(-0.5, 0.16, -0.54);
    group.add(ledM);
    powerLedHex = 0xa7f3d0;
    return { group, statusLeds, powerLedHex };
  }

  if (id === "servo" || id === "mg996r") {
    const heavy = id === "mg996r";
    const shellMat = heavy ? mats.plasticDark : mats.translucentShell;
    const scale = heavy ? 1.28 : 1.0;

    const body = new THREE.Mesh(
      createBeveledBox(0.98 * scale, 0.88 * scale, 0.52 * scale, 0.03),
      shellMat
    );
    body.position.y = 0.44 * scale;
    group.add(body);

    const flange = new THREE.Mesh(
      createBeveledBox(1.36 * scale, 0.09 * scale, 0.52 * scale, 0.015),
      shellMat
    );
    flange.position.y = 0.68 * scale;
    group.add(flange);

    const gearHub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22 * scale, 0.22 * scale, 0.18 * scale, 20),
      heavy ? mats.aluminum : shellMat
    );
    gearHub.position.set(0.22 * scale, 0.94 * scale, 0);
    group.add(gearHub);

    const spline = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08 * scale, 0.08 * scale, 0.14 * scale, 14),
      mats.aluminum
    );
    spline.position.set(0.22 * scale, 1.06 * scale, 0);
    group.add(spline);

    const servoArm = new THREE.Group();
    servoArm.position.set(0.22 * scale, 1.12 * scale, 0);
    const horn = new THREE.Mesh(
      createBeveledBox(0.76 * scale, 0.07 * scale, 0.16 * scale, 0.02),
      heavy ? mats.aluminum : mats.breadboardWhite
    );
    horn.position.x = 0.25 * scale;
    servoArm.add(horn);
    const screw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.08, 12),
      mats.steel
    );
    servoArm.add(screw);
    group.add(servoArm);

    return { group, servoArm, statusLeds, powerLedHex };
  }

  // === 5V RELAY + MINI WATER PUMP ===
  if (id === "relay") {
    const pcb = new THREE.Mesh(
      createBeveledBox(1.65, 0.1, 1.05, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x0f141e,
        roughness: 0.48,
        metalness: 0.22,
      })
    );
    pcb.position.y = 0.07;
    group.add(pcb);

    const cube = new THREE.Mesh(
      createBeveledBox(0.78, 0.62, 0.62, 0.03),
      mats.translucentShell
    );
    cube.position.set(-0.08, 0.42, 0);
    group.add(cube);

    const term = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.28, 0.78),
      mats.plasticDark
    );
    term.position.set(0.54, 0.24, 0);
    group.add(term);
    for (const sz of [-0.24, 0, 0.24]) {
      const s = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.03, 12),
        mats.steel
      );
      s.position.set(0.54, 0.39, sz);
      group.add(s);
    }

    // Compact submersible mini water pump coupled beside relay
    const pumpBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.56, 20),
      mats.breadboardWhite
    );
    pumpBody.rotation.z = Math.PI / 2;
    pumpBody.position.set(0.05, 0.28, -0.95);
    group.add(pumpBody);
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.3, 14),
      mats.aluminum
    );
    nozzle.position.set(0.18, 0.56, -0.95);
    group.add(nozzle);

    addPinRow(group, mats, 3, 0.2, -0.72, 0.16, 0, "z");

    const led = new THREE.MeshBasicMaterial({ color: 0x1e322b });
    statusLeds.push(led);
    const ledM = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.07), led);
    ledM.position.set(-0.46, 0.14, 0.34);
    group.add(ledM);
    powerLedHex = 0xa7f3d0;
    return { group, statusLeds, powerLedHex };
  }

  // === DC GEAR MOTOR + ROBOT WHEEL ===
  if (id === "tt_motor") {
    const gearbox = new THREE.Mesh(
      createBeveledBox(1.1, 0.54, 0.5, 0.03),
      mats.plasticDark
    );
    gearbox.position.set(-0.18, 0.44, 0);
    group.add(gearbox);

    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.6, 20),
      mats.steel
    );
    can.rotation.z = Math.PI / 2;
    can.position.set(0.56, 0.44, 0);
    group.add(can);

    // Attached robotic tire + machined aluminum hub wheel
    const wheel = new THREE.Group();
    wheel.position.set(-0.44, 0.44, 0.46);
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.44, 0.24, 24),
      mats.plasticDark
    );
    tire.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.26, 18),
      mats.aluminum
    );
    hub.rotation.x = Math.PI / 2;
    wheel.add(tire, hub);
    group.add(wheel);

    for (const tz of [-0.14, 0.14]) {
      const tab = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.04, 0.06),
        mats.gold
      );
      tab.position.set(0.86, 0.44, tz);
      group.add(tab);
    }

    return { group, statusLeds, powerLedHex };
  }

  if (id === "a4988") {
    const pcb = new THREE.Mesh(
      createBeveledBox(1.12, 0.09, 1.48, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x161922,
        roughness: 0.46,
        metalness: 0.24,
      })
    );
    pcb.position.y = 0.07;
    group.add(pcb);

    const hsBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.24, 0.46),
      mats.aluminum
    );
    hsBase.position.set(0, 0.24, -0.05);
    group.add(hsBase);
    for (let f = -2; f <= 2; f++) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.36, 0.46),
        mats.aluminum
      );
      fin.position.set(f * 0.095, 0.32, -0.05);
      group.add(fin);
    }

    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12),
      mats.steel
    );
    pot.position.set(0, 0.16, 0.42);
    group.add(pot);

    addPinRow(group, mats, 8, 0.16, -0.46, 0.16, 0, "z");
    addPinRow(group, mats, 8, 0.16, 0.46, 0.16, 0, "z");
    return { group, statusLeds, powerLedHex };
  }

  // ==================== DISPLAYS & ALERTS (6) ====================
  if (id === "oled") {
    const pcb = new THREE.Mesh(
      createBeveledBox(1.25, 0.09, 1.25, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x0f141e,
        roughness: 0.46,
        metalness: 0.24,
      })
    );
    pcb.position.y = 0.08;
    group.add(pcb);

    const bezel = new THREE.Mesh(
      createBeveledBox(1.12, 0.07, 0.72, 0.015),
      mats.plasticDark
    );
    bezel.position.set(0, 0.14, 0.08);
    group.add(bezel);

    const oledOffTex = createOledScreenTexture(false);
    const oledOnTex = createOledScreenTexture(true);
    const oledScreenMat = new THREE.MeshBasicMaterial({ map: oledOffTex });
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.02, 0.56),
      oledScreenMat
    );
    screen.rotation.x = -Math.PI / 2;
    screen.position.set(0, 0.18, 0.08);
    group.add(screen);

    addPinRow(group, mats, 4, 0.14, 0, 0.16, -0.52, "x");
    return {
      group,
      oledScreenMat,
      oledOffTex,
      oledOnTex,
      statusLeds,
      powerLedHex,
    };
  }

  if (id === "lcd1602") {
    const pcb = new THREE.Mesh(
      createBeveledBox(2.45, 0.1, 1.15, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x0f151e,
        roughness: 0.48,
        metalness: 0.22,
      })
    );
    pcb.position.y = 0.08;
    group.add(pcb);

    const bezel = new THREE.Mesh(
      createBeveledBox(2.1, 0.24, 0.84, 0.025),
      mats.plasticDark
    );
    bezel.position.set(0.06, 0.24, 0);
    group.add(bezel);

    const lcdTex = createLcdTexture();
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.92, 0.64),
      new THREE.MeshBasicMaterial({ map: lcdTex })
    );
    screen.rotation.x = -Math.PI / 2;
    screen.position.set(0.06, 0.365, 0);
    group.add(screen);

    addPinRow(group, mats, 4, 0.2, -1.18, 0.16, 0, "z");
    return { group, statusLeds, powerLedHex };
  }

  if (id === "neopixel") {
    const pcb = new THREE.Mesh(
      createBeveledBox(2.08, 0.08, 0.42, 0.015),
      new THREE.MeshStandardMaterial({
        color: 0x0b0e14,
        roughness: 0.45,
        metalness: 0.22,
      })
    );
    pcb.position.y = 0.06;
    group.add(pcb);

    for (let i = 0; i < 8; i++) {
      const x = -0.78 + i * 0.22;
      const pkg = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.06, 0.15),
        mats.breadboardWhite
      );
      pkg.position.set(x, 0.13, 0);
      group.add(pkg);
      const emitter = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x2a3344 : 0x1e322b,
      });
      statusLeds.push(emitter);
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.052, 0.02, 12),
        emitter
      );
      lens.position.set(x, 0.165, 0);
      group.add(lens);
    }

    addPinRow(group, mats, 3, 0.14, -0.95, 0.14, 0, "z");
    return { group, statusLeds, powerLedHex: 0xc4d5f2 };
  }

  if (id === "hc05") {
    const pcb = new THREE.Mesh(
      createBeveledBox(1.06, 0.09, 1.52, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x101622,
        roughness: 0.45,
        metalness: 0.24,
      })
    );
    pcb.position.y = 0.07;
    group.add(pcb);

    const rf = new THREE.Mesh(
      createBeveledBox(0.84, 0.07, 1.02, 0.015),
      new THREE.MeshStandardMaterial({
        color: 0x151b26,
        roughness: 0.46,
        metalness: 0.22,
      })
    );
    rf.position.set(0, 0.15, -0.15);
    group.add(rf);
    const chip = new THREE.Mesh(
      createBeveledBox(0.38, 0.07, 0.38, 0.01),
      mats.silicon
    );
    chip.position.set(0, 0.21, -0.05);
    group.add(chip);
    const ant = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.015, 0.16),
      mats.steel
    );
    ant.position.set(0, 0.19, -0.52);
    group.add(ant);

    addPinRow(group, mats, 4, 0.24, 0, 0.14, 0.68, "x");
    return { group, statusLeds, powerLedHex };
  }

  if (id === "nrf24") {
    const pcb = new THREE.Mesh(
      createBeveledBox(1.02, 0.09, 1.48, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x0c0e14,
        roughness: 0.45,
        metalness: 0.24,
      })
    );
    pcb.position.y = 0.07;
    group.add(pcb);

    for (let x = -0.32; x <= 0.32; x += 0.16) {
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.014, 0.34),
        mats.steel
      );
      seg.position.set(x, 0.125, -0.48);
      group.add(seg);
    }
    const ic = new THREE.Mesh(
      createBeveledBox(0.32, 0.07, 0.32, 0.01),
      mats.silicon
    );
    ic.position.set(0, 0.15, 0.02);
    group.add(ic);
    const xtal = new THREE.Mesh(
      createBeveledBox(0.28, 0.12, 0.12, 0.02),
      mats.aluminum
    );
    xtal.position.set(-0.22, 0.17, 0.28);
    group.add(xtal);

    addPinRow(group, mats, 3, 0.28, 0, 0.16, 0.52, "x");
    return { group, statusLeds, powerLedHex };
  }

  if (id === "buzzer") {
    const pcb = new THREE.Mesh(
      createBeveledBox(0.95, 0.09, 1.22, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x0f121a,
        roughness: 0.45,
        metalness: 0.22,
      })
    );
    pcb.position.y = 0.07;
    group.add(pcb);

    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.36, 24),
      mats.plasticDark
    );
    drum.position.set(0, 0.29, -0.1);
    group.add(drum);
    const port = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.04, 16),
      mats.aluminum
    );
    port.position.set(0, 0.48, -0.1);
    group.add(port);

    addPinRow(group, mats, 3, 0.22, 0, 0.14, 0.52, "x");
    return { group, statusLeds, powerLedHex };
  }

  // ==================== POWER & WIRING (6) ====================
  if (id === "breadboard") {
    const base = new THREE.Mesh(
      createBeveledBox(1.55, 0.22, 2.35, 0.025),
      mats.breadboardWhite
    );
    base.position.y = 0.11;
    group.add(base);

    const trench = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.04, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xc4cad4, roughness: 0.65 })
    );
    trench.position.y = 0.215;
    group.add(trench);

    const posMat = new THREE.MeshBasicMaterial({ color: 0xd9737e });
    const gndMat = new THREE.MeshBasicMaterial({ color: 0x6b778d });
    for (const sx of [-1, 1]) {
      const rStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.008, 2.08),
        posMat
      );
      rStripe.position.set(sx * 0.68, 0.224, 0);
      const bStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.008, 2.08),
        gndMat
      );
      bStripe.position.set(sx * 0.54, 0.224, 0);
      group.add(rStripe, bStripe);
    }

    const rows = 14;
    const cols = 10;
    const holeInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.042, 0.015, 0.042),
      mats.plasticDark,
      rows * cols
    );
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      const z = -0.95 + (r / (rows - 1)) * 1.9;
      for (let c = 0; c < cols; c++) {
        const x = c < 5 ? -0.45 + c * 0.085 : 0.11 + (c - 5) * 0.085;
        dummy.position.set(x, 0.222, z);
        dummy.updateMatrix();
        holeInst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    holeInst.instanceMatrix.needsUpdate = true;
    group.add(holeInst);

    const resMat = new THREE.MeshStandardMaterial({
      color: 0x4b5c78,
      roughness: 0.35,
      metalness: 0.2,
    });
    for (const rz of [-0.15, 0.15]) {
      const res = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.28, 12),
        resMat
      );
      res.rotation.z = Math.PI / 2;
      res.position.set(0.24, 0.27, rz);
      group.add(res);
    }
    return { group, statusLeds, powerLedHex };
  }

  if (id === "buck_5v") {
    const pcb = new THREE.Mesh(
      createBeveledBox(1.68, 0.1, 0.96, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x0f141e,
        roughness: 0.45,
        metalness: 0.26,
      })
    );
    pcb.position.y = 0.07;
    group.add(pcb);

    const inductor = new THREE.Mesh(
      createBeveledBox(0.46, 0.28, 0.46, 0.03),
      mats.silicon
    );
    inductor.position.set(0.18, 0.26, -0.05);
    group.add(inductor);
    for (const cx of [-0.46, 0.56]) {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.34, 18),
        mats.aluminum
      );
      cap.position.set(cx, 0.29, 0.1);
      group.add(cap);
    }
    const trim = new THREE.Mesh(
      createBeveledBox(0.32, 0.28, 0.16, 0.015),
      mats.translucentShell
    );
    trim.position.set(-0.14, 0.26, 0.26);
    group.add(trim);
    const screw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12),
      mats.steel
    );
    screw.position.set(-0.24, 0.42, 0.26);
    group.add(screw);

    for (const sx of [-0.72, 0.72]) {
      for (const sz of [-0.28, 0.28]) {
        const pad = new THREE.Mesh(
          new THREE.TorusGeometry(0.065, 0.02, 8, 14),
          mats.steel
        );
        pad.rotation.x = Math.PI / 2;
        pad.position.set(sx, 0.128, sz);
        group.add(pad);
      }
    }
    return { group, statusLeds, powerLedHex };
  }

  if (id === "level_shifter") {
    const pcb = new THREE.Mesh(
      createBeveledBox(1.12, 0.09, 0.96, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0x0f141e,
        roughness: 0.45,
        metalness: 0.24,
      })
    );
    pcb.position.y = 0.07;
    group.add(pcb);

    for (let i = 0; i < 4; i++) {
      const fet = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.06, 0.08),
        mats.silicon
      );
      fet.position.set(0, 0.14, -0.3 + i * 0.2);
      group.add(fet);
    }
    addPinRow(group, mats, 4, 0.2, -0.46, 0.14, 0, "z");
    addPinRow(group, mats, 4, 0.2, 0.46, 0.14, 0, "z");
    return { group, statusLeds, powerLedHex };
  }

  if (id === "potentiometer") {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.28, 24),
      mats.aluminum
    );
    body.position.y = 0.16;
    group.add(body);

    const bushing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.22, 18),
      mats.steel
    );
    bushing.position.y = 0.4;
    group.add(bushing);

    const knob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.26, 0.42, 20),
      mats.plasticDark
    );
    knob.position.y = 0.68;
    group.add(knob);
    const indicator = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.04, 0.2),
      new THREE.MeshBasicMaterial({ color: 0xc4d5f2 })
    );
    indicator.position.set(0, 0.9, -0.1);
    group.add(indicator);

    addPinRow(group, mats, 3, 0.24, 0, 0.16, 0.56, "x");
    return { group, statusLeds, powerLedHex };
  }

  if (id === "resistor_div") {
    const pcb = new THREE.Mesh(
      createBeveledBox(1.18, 0.08, 0.72, 0.015),
      new THREE.MeshStandardMaterial({
        color: 0x0e1118,
        roughness: 0.48,
        metalness: 0.2,
      })
    );
    pcb.position.y = 0.06;
    group.add(pcb);

    const rBodyMat = new THREE.MeshStandardMaterial({
      color: 0x45536b,
      roughness: 0.34,
      metalness: 0.18,
    });
    for (const [rz, bandHex] of [
      [-0.14, 0xc4d5f2],
      [0.14, 0xf4f6fa],
    ] as const) {
      const rBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.48, 16),
        rBodyMat
      );
      rBody.rotation.z = Math.PI / 2;
      rBody.position.set(0, 0.22, rz);
      group.add(rBody);
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.084, 0.084, 0.06, 16),
        new THREE.MeshBasicMaterial({ color: bandHex })
      );
      band.rotation.z = Math.PI / 2;
      band.position.set(-0.12, 0.22, rz);
      group.add(band);
      const wire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.86, 8),
        mats.steel
      );
      wire.rotation.z = Math.PI / 2;
      wire.position.set(0, 0.22, rz);
      group.add(wire);
    }

    addPinRow(group, mats, 2, 0.32, 0.46, 0.16, 0, "z");
    addPinRow(group, mats, 1, 0.1, -0.46, 0.16, 0, "z");
    return { group, statusLeds, powerLedHex };
  }

  // === DEFAULT: 2S 7.4V LIPO BATTERY PACK ===
  const pack = new THREE.Mesh(
    createBeveledBox(1.65, 0.48, 0.92, 0.05),
    new THREE.MeshStandardMaterial({
      color: 0x10131b,
      roughness: 0.4,
      metalness: 0.3,
    })
  );
  pack.position.y = 0.26;
  group.add(pack);

  const wrap = new THREE.Mesh(
    createBeveledBox(0.42, 0.495, 0.94, 0.03),
    new THREE.MeshStandardMaterial({
      color: 0x1a202d,
      roughness: 0.38,
      metalness: 0.38,
    })
  );
  wrap.position.set(-0.18, 0.26, 0);
  group.add(wrap);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.5, 0.95),
    new THREE.MeshBasicMaterial({ color: 0xc4d5f2 })
  );
  stripe.position.set(0.06, 0.26, 0);
  group.add(stripe);

  const plug = new THREE.Mesh(
    createBeveledBox(0.32, 0.24, 0.38, 0.03),
    mats.aluminum
  );
  plug.position.set(0.95, 0.2, 0);
  group.add(plug);

  for (const pz of [-0.1, 0.1]) {
    const bullet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.14, 12),
      mats.gold
    );
    bullet.rotation.z = Math.PI / 2;
    bullet.position.set(1.12, 0.2, pz);
    group.add(bullet);
  }

  return { group, statusLeds, powerLedHex };
}

export function disposeObject3D(
  root: THREE.Object3D,
  sharedMaterials: SharedHardwareMaterials
) {
  const sharedSet = new Set<THREE.Material>([
    sharedMaterials.gold,
    sharedMaterials.solder,
    sharedMaterials.steel,
    sharedMaterials.aluminum,
    sharedMaterials.copper,
    sharedMaterials.silicon,
    sharedMaterials.plasticDark,
    sharedMaterials.ceramic,
    sharedMaterials.translucentShell,
    sharedMaterials.breadboardWhite,
  ]);

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
      obj.geometry?.dispose();
      const matList = Array.isArray(obj.material)
        ? obj.material
        : [obj.material];
      for (const m of matList) {
        if (!m || sharedSet.has(m)) continue;
        const std = m as THREE.MeshStandardMaterial;
        if (std.map && std.map !== sharedMaterials.meshFaceTex) {
          std.map.dispose();
        }
        m.dispose();
      }
    }
  });
}
