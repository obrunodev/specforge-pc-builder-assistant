"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { useId } from "react";
import { cn } from "./cn";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

export interface SelectProps {
  label?: string;
  placeholder?: string;
  value?: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  disabled?: boolean;
  error?: string;
  className?: string;
}

export function Select({
  label,
  placeholder = "Selecione...",
  value,
  onValueChange,
  options,
  disabled,
  error,
  className,
}: SelectProps) {
  const id = useId();

  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={id} className="text-fg-primary block text-sm font-medium">
          {label}
        </label>
      )}
      <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectPrimitive.Trigger
          id={id}
          aria-invalid={Boolean(error) || undefined}
          className={cn(
            "bg-surface rounded-sf-md text-fg-primary inline-flex h-10 w-full cursor-pointer items-center justify-between gap-2 border px-3 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-45",
            error
              ? "border-status-danger"
              : "border-border-subtle hover:border-border-strong data-[state=open]:border-border-focus",
          )}
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon>
            <ChevronDown className="text-fg-muted h-4 w-4" aria-hidden="true" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>

        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={6}
            className="sf-glass-elevated rounded-sf-md z-40 max-h-64 min-w-[var(--radix-select-trigger-width)] overflow-hidden p-1"
          >
            <SelectPrimitive.Viewport className="space-y-0.5">
              {options.map((opt) => (
                <SelectPrimitive.Item
                  key={opt.value}
                  value={opt.value}
                  className="text-fg-primary data-[highlighted]:bg-interactive rounded-sf-sm relative flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm outline-none select-none"
                >
                  <div className="min-w-0">
                    <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                    {opt.description && <p className="text-fg-muted text-xs">{opt.description}</p>}
                  </div>
                  <SelectPrimitive.ItemIndicator>
                    <Check className="text-accent h-4 w-4" aria-hidden="true" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      {error && (
        <p role="alert" className="text-status-danger text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
