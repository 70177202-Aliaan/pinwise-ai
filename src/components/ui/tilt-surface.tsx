"use client";

import React, { useRef } from "react";

interface TiltSurfaceProps {
  children: React.ReactNode;
  className?: string;
  maxTiltDeg?: number;
}

/**
 * Lightweight hardware-accelerated 3D micro-tilt (+/-2.5deg max) + subtle top specular sheen.
 * Zero React re-renders on pointer move (direct GPU transform on DOM ref).
 */
export function TiltSurface({
  children,
  className = "",
  maxTiltDeg = 2.2,
}: TiltSurfaceProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = outerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    const rx = (-ny * maxTiltDeg * 2).toFixed(2);
    const ry = (nx * maxTiltDeg * 2).toFixed(2);
    el.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(0)`;

    const sheen = sheenRef.current;
    if (sheen) {
      const pctX = Math.round((nx + 0.5) * 100);
      sheen.style.opacity = "1";
      sheen.style.background = `radial-gradient(280px 44px at ${pctX}% 0%, rgba(196,213,242,0.2), transparent 72%)`;
    }
  };

  const handleLeave = () => {
    const el = outerRef.current;
    if (el) {
      el.style.transform =
        "perspective(1200px) rotateX(0deg) rotateY(0deg) translateZ(0)";
    }
    const sheen = sheenRef.current;
    if (sheen) {
      sheen.style.opacity = "0";
    }
  };

  return (
    <div
      ref={outerRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`relative transition-transform duration-200 ease-out will-change-transform ${className}`}
      style={{
        transform: "perspective(1200px) rotateX(0deg) rotateY(0deg) translateZ(0)",
      }}
    >
      <div
        ref={sheenRef}
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-14 rounded-t-[inherit] transition-opacity duration-200"
        style={{ opacity: 0 }}
      />
      {children}
    </div>
  );
}
