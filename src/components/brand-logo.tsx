import React from "react";

interface BrandLogoProps {
  className?: string;
  size?: number;
  showWordmark?: boolean;
  wordmarkClassName?: string;
}

/**
 * Bespoke geometric etched-PCB hexagon/pin PinWise emblem:
 * 1.5px ceramic-white strokes with machined PCB copper (#E2A15F) center via.
 */
export function BrandLogo({
  className = "",
  size = 22,
  showWordmark = true,
  wordmarkClassName = "font-display text-[15.5px] font-semibold tracking-[-0.03em] leading-none",
}: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Precision outer hexagon chassis */}
        <path
          d="M12 2.25L20.44 7.12V16.88L12 21.75L3.56 16.88V7.12L12 2.25Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="miter"
        />
        {/* Etched PCB pin traces */}
        <path
          d="M12 2.25V7.6M12 16.4V21.75M3.56 7.12L8.2 9.8M20.44 16.88L15.8 14.2M20.44 7.12L15.8 9.8M3.56 16.88L8.2 14.2"
          stroke="currentColor"
          strokeOpacity="0.32"
          strokeWidth="1.2"
        />
        {/* Inner silicon die frame */}
        <rect
          x="8.25"
          y="8.25"
          width="7.5"
          height="7.5"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        {/* Machined PCB copper center via */}
        <circle cx="12" cy="12" r="1.65" fill="#E2A15F" />
      </svg>
      {showWordmark && <span className={wordmarkClassName}>PinWise</span>}
    </span>
  );
}
