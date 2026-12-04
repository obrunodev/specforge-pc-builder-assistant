import { AlertOctagon, AlertTriangle, Info } from "lucide-react";
import type { ReactNode } from "react";
import { Chip } from "./Chip";
import { cn } from "./cn";

export type AlertSeverity = "info" | "warning" | "critical";

export interface AlertProps {
  severity: AlertSeverity;
  title: string;
  message: string;
  suggestion?: string | null;
  relatedSlots?: string[];
  action?: ReactNode;
  className?: string;
}

const severityConfig: Record<
  AlertSeverity,
  { border: string; bg: string; iconColor: string; Icon: typeof Info }
> = {
  info: {
    border: "border-l-status-info border-status-info/30",
    bg: "bg-status-info-bg",
    iconColor: "text-status-info",
    Icon: Info,
  },
  warning: {
    border: "border-l-status-warning border-status-warning/30",
    bg: "bg-status-warning-bg",
    iconColor: "text-status-warning",
    Icon: AlertTriangle,
  },
  critical: {
    border: "border-l-status-danger border-status-danger/40",
    bg: "bg-status-danger-bg",
    iconColor: "text-status-danger",
    Icon: AlertOctagon,
  },
};

export function Alert({
  severity,
  title,
  message,
  suggestion,
  relatedSlots,
  action,
  className,
}: AlertProps) {
  const { border, bg, iconColor, Icon } = severityConfig[severity];

  return (
    <div
      role={severity === "critical" ? "alert" : "status"}
      data-severity={severity}
      className={cn("rounded-sf-md space-y-2 border border-l-4 p-4", border, bg, className)}
    >
      <div className="flex items-start gap-3">
        <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", iconColor)} aria-hidden="true" />
        <div className="min-w-0 flex-1 space-y-1">
          <h4 className="font-display text-fg-primary text-sm font-semibold">{title}</h4>
          <p className="text-fg-secondary text-sm">{message}</p>

          {suggestion && (
            <p className="bg-surface/70 border-border-subtle text-fg-primary rounded-sf-sm mt-2 border px-3 py-2 text-xs">
              <strong className="text-accent-text font-semibold">Sugestão: </strong>
              {suggestion}
            </p>
          )}

          {relatedSlots && relatedSlots.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {relatedSlots.map((slot) => (
                <Chip key={slot} tone="neutral" mono>
                  {slot}
                </Chip>
              ))}
            </div>
          )}

          {action && <div className="pt-2">{action}</div>}
        </div>
      </div>
    </div>
  );
}
