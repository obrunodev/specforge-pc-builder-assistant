import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

export type RiskTierKey = "max_performance" | "balanced" | "zero_headache";
export type PriceBandKey = "entry" | "mainstream" | "advanced" | "enthusiast";
export type StatusTone = "success" | "warning" | "danger" | "info";

export const RISK_TIER_LABELS: Record<RiskTierKey, string> = {
  max_performance: "Máximo Desempenho",
  balanced: "Equilibrado",
  zero_headache: "Sem Dor de Cabeça",
};

export const PRICE_BAND_LABELS: Record<PriceBandKey, string> = {
  entry: "Entrada",
  mainstream: "Intermediário",
  advanced: "Avançado",
  enthusiast: "Entusiasta",
};

export interface ChipProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: "neutral" | StatusTone | RiskTierKey | PriceBandKey;
  dot?: boolean;
  icon?: ReactNode;
  mono?: boolean;
}

const toneClasses: Record<NonNullable<ChipProps["tone"]>, string> = {
  neutral: "bg-elevated text-fg-secondary border-border-subtle",
  success: "bg-status-success-bg text-status-success border-status-success/40",
  warning: "bg-status-warning-bg text-status-warning border-status-warning/40",
  danger: "bg-status-danger-bg text-status-danger border-status-danger/40",
  info: "bg-status-info-bg text-status-info border-status-info/40",
  max_performance: "bg-risk-max-bg text-risk-max border-risk-max-border",
  balanced: "bg-risk-balanced-bg text-risk-balanced border-risk-balanced-border",
  zero_headache: "bg-risk-safe-bg text-risk-safe border-risk-safe-border",
  entry: "bg-elevated text-band-entry border-band-entry/40",
  mainstream: "bg-risk-balanced-bg text-band-mainstream border-band-mainstream/40",
  advanced: "bg-elevated text-band-advanced border-band-advanced/40",
  enthusiast: "bg-status-warning-bg text-band-enthusiast border-band-enthusiast/40",
};

export function Chip({
  tone = "neutral",
  dot = false,
  icon,
  mono = false,
  className,
  children,
  ...props
}: ChipProps) {
  return (
    <span
      className={cn(
        "rounded-sf-full inline-flex items-center gap-1.5 border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        mono && "sf-tabular font-mono font-medium",
        toneClasses[tone],
        className,
      )}
      {...props}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
      {icon}
      <span>{children}</span>
    </span>
  );
}

export const Badge = Chip;
