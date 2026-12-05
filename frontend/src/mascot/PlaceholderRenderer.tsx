"use client";

import type { MascotState } from "@/contract";
import { MASCOT_STATE_LABELS_PT, type MascotRendererProps } from "./config";

const VISOR_COLOR_BY_STATE: Record<MascotState, string> = {
  idle: "var(--sf-color-accent-primary)",
  thinking: "var(--sf-color-accent-secondary)",
  presenting_part: "var(--sf-color-accent-primary)",
  warning_risk: "var(--sf-color-status-warning)",
  completed: "var(--sf-color-status-success)",
};

/**
 * Vector SVG + CSS animated provisional renderer for Spark following docs/design-system/mascot.md.
 * Renders 5 clearly distinguishable visual states via `data-state` and respects prefers-reduced-motion.
 */
export function PlaceholderRenderer({ state, size = 88, className }: MascotRendererProps) {
  const glowColor = VISOR_COLOR_BY_STATE[state];

  return (
    <div
      data-testid="spark-placeholder-renderer"
      data-state={state}
      className={`sf-spark-body relative inline-flex shrink-0 items-center justify-center ${className ?? ""}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Mascote Spark — ${MASCOT_STATE_LABELS_PT[state]}`}
    >
      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible"
      >
        {/* Ambient state aura */}
        <circle cx="60" cy="64" r="46" fill={glowColor} opacity={state === "idle" ? 0.08 : 0.16} />

        {/* Top micro-antenna */}
        <line
          x1="60"
          y1="26"
          x2="60"
          y2="13"
          stroke="var(--sf-color-border-strong)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="60" cy="11" r="5" fill={glowColor} />

        {/* Hexagonal-rounded dark metallic drone chassis */}
        <path
          d="M32 30 H88 C98 30 104 38 104 48 V78 C104 88 98 96 88 96 H32 C22 96 16 88 16 78 V48 C16 38 22 30 32 30 Z"
          fill="var(--sf-color-bg-elevated)"
          stroke={state === "idle" ? "var(--sf-color-border-strong)" : glowColor}
          strokeWidth="3"
        />

        {/* Side modular ear pods */}
        <rect
          x="10"
          y="50"
          width="6"
          height="26"
          rx="3"
          fill="var(--sf-color-bg-surface)"
          stroke="var(--sf-color-border-strong)"
          strokeWidth="1.5"
        />
        <rect
          x="104"
          y="50"
          width="6"
          height="26"
          rx="3"
          fill="var(--sf-color-bg-surface)"
          stroke="var(--sf-color-border-strong)"
          strokeWidth="1.5"
        />

        {/* Front dark glass visor */}
        <rect
          x="24"
          y="40"
          width="72"
          height="44"
          rx="14"
          fill="var(--sf-color-bg-canvas)"
          stroke="var(--sf-color-border-subtle)"
          strokeWidth="2"
        />

        {/* Expressive state-specific eyes / glyphs inside visor */}
        {state === "idle" && (
          <>
            <rect x="38" y="54" width="12" height="16" rx="6" fill={glowColor} />
            <rect x="70" y="54" width="12" height="16" rx="6" fill={glowColor} />
          </>
        )}

        {state === "thinking" && (
          <>
            <circle cx="42" cy="62" r="5" fill={glowColor} />
            <circle cx="60" cy="62" r="5" fill={glowColor} opacity="0.7" />
            <circle cx="78" cy="62" r="5" fill={glowColor} opacity="0.4" />
          </>
        )}

        {state === "presenting_part" && (
          <>
            {/* Attentive angled focus eyes pointing slightly right toward the 3D scene */}
            <rect x="42" y="52" width="13" height="18" rx="6" fill={glowColor} />
            <rect x="73" y="55" width="11" height="14" rx="5.5" fill={glowColor} />
            <path
              d="M54 74 Q63 79 72 74"
              stroke={glowColor}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </>
        )}

        {state === "warning_risk" && (
          <>
            {/* Alert triangle + exclamation glyph */}
            <rect x="36" y="56" width="12" height="11" rx="3" fill={glowColor} />
            <rect x="72" y="56" width="12" height="11" rx="3" fill={glowColor} />
            <rect x="57.5" y="48" width="5" height="15" rx="2.5" fill={glowColor} />
            <circle cx="60" cy="70" r="3" fill={glowColor} />
          </>
        )}

        {state === "completed" && (
          <>
            {/* Happy celebratory emerald arcs */}
            <path
              d="M36 64 Q44 52 52 64"
              stroke={glowColor}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M68 64 Q76 52 84 64"
              stroke={glowColor}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M51 74 Q60 80 69 74"
              stroke={glowColor}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </>
        )}

        {/* Bottom hover thruster bar */}
        <rect x="42" y="102" width="36" height="4" rx="2" fill={glowColor} opacity="0.55" />
      </svg>
    </div>
  );
}
