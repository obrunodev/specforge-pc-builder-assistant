"use client";

import * as SliderPrimitive from "@radix-ui/react-slider";
import { HelpCircle } from "lucide-react";
import { useId, useState } from "react";
import { Chip, PRICE_BAND_LABELS, type PriceBandKey } from "./Chip";
import { cn } from "./cn";

export function budgetToPriceBand(budgetBrl: number): PriceBandKey {
  if (budgetBrl < 3800) return "entry";
  if (budgetBrl < 6500) return "mainstream";
  if (budgetBrl < 10500) return "advanced";
  return "enthusiast";
}

export function formatBrl(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

export interface BudgetSliderProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  onHelpClick?: () => void;
  disabled?: boolean;
  className?: string;
}

export function BudgetSlider({
  value,
  onChange,
  min = 2200,
  max = 18000,
  step = 250,
  label = "Orçamento estimado",
  onHelpClick,
  disabled = false,
  className,
}: BudgetSliderProps) {
  const inputId = useId();
  const clamped = Math.min(max, Math.max(min, value));
  const [draft, setDraft] = useState<string | null>(null);
  const band = budgetToPriceBand(clamped);
  const bandLabel = PRICE_BAND_LABELS[band];

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-fg-primary text-sm font-medium">
          {label}
        </label>
        <div className="flex items-center gap-2">
          <span className="text-accent-text sf-tabular font-mono text-base font-semibold">
            {formatBrl(clamped)}
          </span>
          <Chip tone={band} data-testid="budget-price-band">
            {bandLabel}
          </Chip>
        </div>
      </div>

      <SliderPrimitive.Root
        min={min}
        max={max}
        step={step}
        value={[clamped]}
        disabled={disabled}
        onValueChange={([next]) => {
          if (typeof next === "number") {
            setDraft(null);
            onChange(next);
          }
        }}
        className="relative flex h-6 w-full touch-none items-center select-none"
      >
        <SliderPrimitive.Track className="bg-elevated rounded-sf-full relative h-2 w-full grow overflow-hidden">
          <SliderPrimitive.Range className="bg-accent absolute h-full" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          aria-label={`${label} (controle deslizante)`}
          aria-valuetext={`${formatBrl(clamped)} — faixa ${bandLabel}`}
          className="bg-accent border-canvas rounded-sf-full shadow-sf-glow-cyan block h-5 w-5 cursor-pointer border-2 transition-transform hover:scale-110 disabled:cursor-not-allowed"
        />
      </SliderPrimitive.Root>

      <div className="text-fg-muted sf-tabular flex items-center justify-between font-mono text-xs">
        <span>{formatBrl(min)}</span>
        <span>{formatBrl(max)}</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="bg-surface border-border-subtle focus-within:border-border-focus rounded-sf-md flex h-10 items-center gap-2 border px-3">
          <span className="text-fg-muted font-mono text-xs">R$</span>
          <input
            id={inputId}
            type="number"
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            value={draft ?? String(clamped)}
            onChange={(e) => {
              const rawText = e.target.value;
              setDraft(rawText);
              const parsed = Number(rawText);
              if (rawText !== "" && !Number.isNaN(parsed) && parsed >= min && parsed <= max) {
                onChange(parsed);
              }
            }}
            onBlur={() => {
              if (draft !== null) {
                const parsed = Number(draft);
                if (!Number.isNaN(parsed) && draft.trim() !== "") {
                  onChange(Math.min(max, Math.max(min, parsed)));
                }
                setDraft(null);
              }
            }}
            className="text-fg-primary sf-tabular w-28 bg-transparent font-mono text-sm focus:outline-none"
          />
        </div>

        {onHelpClick && (
          <button
            type="button"
            onClick={onHelpClick}
            className="text-accent-text hover:text-accent inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium underline-offset-4 hover:underline"
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Não sei, me ajude
          </button>
        )}
      </div>
    </div>
  );
}
