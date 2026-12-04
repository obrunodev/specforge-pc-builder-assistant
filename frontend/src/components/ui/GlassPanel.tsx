import type { HTMLAttributes } from "react";
import { forwardRef } from "react";
import { cn } from "./cn";

export type PanelVariant = "glass" | "solid" | "interactive";

export interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  variant?: PanelVariant;
  selected?: boolean;
  elevated?: boolean;
}

export const GlassPanel = forwardRef<HTMLDivElement, GlassPanelProps>(function GlassPanel(
  { variant = "glass", selected = false, elevated = false, className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      data-selected={selected ? "true" : undefined}
      className={cn(
        "rounded-sf-lg transition-[border-color,box-shadow,background-color] duration-200",
        variant === "solid" && "bg-surface border-border-subtle border",
        variant === "glass" && (elevated ? "sf-glass-elevated" : "sf-glass"),
        variant === "interactive" &&
          "sf-glass hover:border-border-strong hover:bg-elevated/80 cursor-pointer",
        selected && "border-accent shadow-sf-glow-cyan",
        className,
      )}
      {...props}
    />
  );
});

export const Card = GlassPanel;
