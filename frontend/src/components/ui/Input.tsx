"use client";

import type { InputHTMLAttributes, ReactNode } from "react";
import { forwardRef, useId } from "react";
import { cn } from "./cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  prefixNode?: ReactNode;
  suffixNode?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, prefixNode, suffixNode, id, className, ...props },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const helperId = `${inputId}-helper`;
  const hasHelper = Boolean(error || hint);

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="text-fg-primary block text-sm font-medium">
          {label}
        </label>
      )}
      <div
        className={cn(
          "bg-surface rounded-sf-md flex h-10 items-center gap-2 border px-3 transition-colors",
          error
            ? "border-status-danger focus-within:border-status-danger"
            : "border-border-subtle focus-within:border-border-focus",
          props.disabled && "opacity-45",
        )}
      >
        {prefixNode && <span className="text-fg-muted text-sm">{prefixNode}</span>}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={hasHelper ? helperId : undefined}
          className={cn(
            "text-fg-primary placeholder:text-fg-muted w-full bg-transparent text-sm focus:outline-none disabled:cursor-not-allowed",
            className,
          )}
          {...props}
        />
        {suffixNode && <span className="text-fg-muted text-sm">{suffixNode}</span>}
      </div>
      {hasHelper && (
        <p
          id={helperId}
          role={error ? "alert" : undefined}
          className={cn("text-xs", error ? "text-status-danger" : "text-fg-muted")}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
});
