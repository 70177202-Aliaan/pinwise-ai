import React from "react";

interface BrandLogoProps {
  className?: string;
  size?: number;
  showWordmark?: boolean;
  wordmarkClassName?: string;
}

/**
 * Minimal precision etched PCB-pin hexagon mark — flat, razor-sharp strokes, zero clipart.
 */
export function BrandLogo({
  className = "",
  size = 22,
  showWordmark = true,
  wordmarkClassName = "text-[15px] font-semibold tracking-[-0.025em] leading-none",
}: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Etched geometric hexagon perimeter */}
        <path
          d="M12 2L20.66 7V17L12 22L3.34 17V7L12 2Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="miter"
        />
        {/* Precision PCB trace ticks */}
        <path
          d="M12 2V7.2M12 16.8V22M3.34 7L7.8 9.6M20.66 17L16.2 14.4"
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="1.25"
        />
        {/* Inner silicon die frame */}
        <rect
          x="8.25"
          y="8.25"
          width="7.5"
          height="7.5"
          stroke="currentColor"
          strokeWidth="1.35"
        />
        {/* Active oscilloscope cyan pin node */}
        <rect x="10.75" y="10.75" width="2.5" height="2.5" fill="#00D4FF" />
      </svg>
      {showWordmark && <span className={wordmarkClassName}>PinWise</span>}
    </span>
  );
}
