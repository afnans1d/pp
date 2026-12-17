import React from 'react';

export const GeometricRosette: React.FC<{className?: string}> = ({className = ''}) => (
  <svg
    viewBox="0 0 240 240"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <g stroke="currentColor" strokeWidth="0.9">
      <circle cx="120" cy="120" r="106" strokeOpacity="0.28" />
      <circle cx="120" cy="120" r="88" strokeOpacity="0.18" strokeDasharray="3 5" />
      <rect
        x="48"
        y="48"
        width="144"
        height="144"
        strokeOpacity="0.35"
      />
      <rect
        x="48"
        y="48"
        width="144"
        height="144"
        transform="rotate(45 120 120)"
        strokeOpacity="0.35"
      />
      <rect
        x="70"
        y="70"
        width="100"
        height="100"
        strokeOpacity="0.25"
        transform="rotate(22.5 120 120)"
      />
      <rect
        x="70"
        y="70"
        width="100"
        height="100"
        strokeOpacity="0.25"
        transform="rotate(67.5 120 120)"
      />
      <circle cx="120" cy="120" r="32" strokeOpacity="0.4" />
      <circle cx="120" cy="120" r="10" strokeOpacity="0.55" />
    </g>
  </svg>
);

export const ArchFrameLines: React.FC<{className?: string}> = ({className = ''}) => (
  <svg
    viewBox="0 0 400 500"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path
      d="M24 490 V200 C24 100 104 24 200 24 C296 24 376 100 376 200 V490"
      stroke="currentColor"
      strokeWidth="1"
      strokeOpacity="0.25"
    />
    <path
      d="M36 490 V204 C36 112 110 38 200 38 C290 38 364 112 364 204 V490"
      stroke="currentColor"
      strokeWidth="0.75"
      strokeOpacity="0.18"
    />
  </svg>
);

export const RadiatingLightRings: React.FC<{className?: string}> = ({className = ''}) => (
  <svg
    viewBox="0 0 420 420"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <g stroke="currentColor">
      <circle cx="210" cy="210" r="46" strokeWidth="1" strokeOpacity="0.45" />
      <circle cx="210" cy="210" r="84" strokeWidth="0.85" strokeOpacity="0.32" />
      <circle
        cx="210"
        cy="210"
        r="128"
        strokeWidth="0.8"
        strokeOpacity="0.22"
        strokeDasharray="2 6"
      />
      <circle cx="210" cy="210" r="172" strokeWidth="0.75" strokeOpacity="0.16" />
      <circle
        cx="210"
        cy="210"
        r="204"
        strokeWidth="0.75"
        strokeOpacity="0.12"
        strokeDasharray="6 10"
      />
      <path
        d="M210 14 V62 M210 358 V406 M14 210 H62 M358 210 H406"
        strokeWidth="0.9"
        strokeOpacity="0.3"
      />
      <path
        d="M72 72 L106 106 M314 314 L348 348 M348 72 L314 106 M106 314 L72 348"
        strokeWidth="0.8"
        strokeOpacity="0.22"
      />
    </g>
  </svg>
);

export const OrnamentalDivider: React.FC<{className?: string}> = ({className = ''}) => (
  <div className={`flex items-center justify-center gap-4 ${className}`} aria-hidden="true">
    <span className="h-px flex-1 max-w-28 bg-gradient-to-l from-current/35 to-transparent" />
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="shrink-0 opacity-75">
      <rect
        x="6.5"
        y="6.5"
        width="11"
        height="11"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <rect
        x="6.5"
        y="6.5"
        width="11"
        height="11"
        transform="rotate(45 12 12)"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <circle cx="12" cy="12" r="1.8" fill="currentColor" />
    </svg>
    <span className="h-px flex-1 max-w-28 bg-gradient-to-r from-current/35 to-transparent" />
  </div>
);
