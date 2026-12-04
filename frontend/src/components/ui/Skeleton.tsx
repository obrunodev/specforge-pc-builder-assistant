import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("bg-elevated rounded-sf-md animate-pulse", className)}
      {...props}
    />
  );
}

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "sf-glass rounded-sf-lg flex flex-col items-center justify-center gap-3 px-6 py-10 text-center",
        className,
      )}
    >
      {icon && (
        <div className="bg-elevated border-border-subtle text-accent rounded-sf-full flex h-12 w-12 items-center justify-center border">
          {icon}
        </div>
      )}
      <div className="max-w-sm space-y-1">
        <h3 className="font-display text-fg-primary text-base font-semibold">{title}</h3>
        <p className="text-fg-secondary text-sm">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
