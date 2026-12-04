"use client";

import { Check } from "lucide-react";
import { cn } from "./cn";

export interface StepItem {
  id: string;
  label: string;
}

export interface StepperProps {
  steps: StepItem[];
  currentIndex: number;
  maxVisitedIndex?: number;
  onStepSelect?: (index: number) => void;
  className?: string;
}

export function Stepper({
  steps,
  currentIndex,
  maxVisitedIndex = currentIndex,
  onStepSelect,
  className,
}: StepperProps) {
  const safeCurrent = Math.min(Math.max(0, currentIndex), Math.max(0, steps.length - 1));
  const progressPct = steps.length > 1 ? (safeCurrent / (steps.length - 1)) * 100 : 100;
  const activeStep = steps[safeCurrent];

  return (
    <nav aria-label="Etapas do assistente" className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-accent-text sf-tabular font-mono font-medium">
          Passo {safeCurrent + 1} de {steps.length}
        </span>
        {activeStep && <span className="text-fg-primary font-medium">{activeStep.label}</span>}
      </div>

      <div className="bg-elevated rounded-sf-full h-1.5 w-full overflow-hidden">
        <div
          className="bg-accent h-full transition-[width] duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <ol className="flex flex-wrap items-center gap-1.5">
        {steps.map((step, idx) => {
          const isActive = idx === safeCurrent;
          const isCompleted = idx < safeCurrent;
          const isClickable =
            Boolean(onStepSelect) && idx <= Math.max(maxVisitedIndex, safeCurrent);

          return (
            <li key={step.id}>
              <button
                type="button"
                disabled={!isClickable}
                aria-current={isActive ? "step" : undefined}
                onClick={() => isClickable && onStepSelect?.(idx)}
                className={cn(
                  "rounded-sf-full inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-medium transition-colors",
                  isActive && "bg-accent text-fg-inverse border-accent font-semibold",
                  !isActive &&
                    isCompleted &&
                    "bg-elevated text-fg-primary border-accent/40 hover:border-accent cursor-pointer",
                  !isActive &&
                    !isCompleted &&
                    isClickable &&
                    "bg-surface text-fg-secondary border-border-subtle hover:border-border-strong cursor-pointer",
                  !isClickable &&
                    "bg-surface/60 text-fg-muted border-border-subtle cursor-not-allowed opacity-50",
                )}
              >
                {isCompleted ? (
                  <Check className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <span className="sf-tabular font-mono">{idx + 1}</span>
                )}
                <span className="hidden sm:inline">{step.label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
