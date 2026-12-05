"use client";

import { AlertOctagon, AlertTriangle } from "lucide-react";
import type { RefCallback } from "react";
import { Chip, PRICE_BAND_LABELS, RISK_TIER_LABELS } from "@/components/ui";
import type { Alert as ContractAlert, BuildPart, RiskTier, Slot } from "@/contract";
import { SLOT_LABELS_PT, summarizePartSpecs } from "@/stores";
import { StoreLinkButton } from "./StoreLinkButton";

export interface PartCardProps {
  buildPart: BuildPart;
  buildRiskTier: RiskTier;
  relatedAlerts: ContractAlert[];
  selected: boolean;
  mounted: boolean;
  isActivelyMounting: boolean;
  onSelect: (slot: Slot) => void;
  cardRef?: RefCallback<HTMLElement>;
}

export function PartCard({
  buildPart,
  buildRiskTier,
  relatedAlerts,
  selected,
  mounted,
  isActivelyMounting,
  onSelect,
  cardRef,
}: PartCardProps) {
  const { part, reason, search_links } = buildPart;
  const specsText = summarizePartSpecs(part.specs);
  const hasCritical = relatedAlerts.some((a) => a.severity === "critical");
  const hasWarning = relatedAlerts.some((a) => a.severity === "warning");

  const borderClass = selected
    ? "border-accent bg-accent/10 shadow-md"
    : isActivelyMounting
      ? "border-accent/60 bg-surface/90"
      : hasCritical
        ? "border-status-danger/60 bg-surface/75"
        : hasWarning
          ? "border-status-warning/50 bg-surface/75"
          : "border-border-subtle bg-surface/60 hover:border-border-strong";

  return (
    <article
      ref={cardRef}
      data-slot={part.slot}
      data-selected={selected ? "true" : "false"}
      className={`rounded-sf-md border p-3.5 transition-all ${borderClass} ${
        !mounted && !isActivelyMounting ? "opacity-65" : "opacity-100"
      }`}
    >
      {/* Interactive header button to focus part in 3D scene */}
      <button
        type="button"
        aria-pressed={selected}
        onClick={() => onSelect(part.slot)}
        className="w-full cursor-pointer text-left focus:outline-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-fg-muted font-mono text-[11px] font-semibold tracking-wide uppercase">
            {SLOT_LABELS_PT[part.slot]}
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {isActivelyMounting && <Chip tone="info">Instalando...</Chip>}
            {!mounted && !isActivelyMounting && <Chip tone="neutral">Na fila</Chip>}
            <Chip tone={part.price_band}>{PRICE_BAND_LABELS[part.price_band]}</Chip>
            <Chip tone={buildRiskTier}>{RISK_TIER_LABELS[buildRiskTier]}</Chip>
          </div>
        </div>

        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <h3 className="font-display text-fg-primary text-sm font-semibold">{part.name}</h3>
          <span className="text-fg-muted shrink-0 font-mono text-[11px]">{part.brand}</span>
        </div>

        <p className="text-accent-text sf-tabular mt-1 font-mono text-xs">{specsText}</p>
      </button>

      {/* Justification */}
      <p className="text-fg-secondary mt-2 text-xs leading-relaxed">{reason}</p>

      {/* Related alerts inline badges */}
      {relatedAlerts.length > 0 && (
        <ul className="mt-2.5 space-y-1.5" aria-label={`Alertas de ${SLOT_LABELS_PT[part.slot]}`}>
          {relatedAlerts.map((alert) => (
            <li
              key={alert.id}
              className={`rounded-sf-sm flex items-start gap-2 border px-2.5 py-1.5 text-xs ${
                alert.severity === "critical"
                  ? "bg-status-danger-bg border-status-danger/40 text-fg-primary"
                  : alert.severity === "warning"
                    ? "bg-status-warning-bg border-status-warning/40 text-fg-primary"
                    : "bg-status-info-bg border-status-info/30 text-fg-secondary"
              }`}
            >
              {alert.severity === "critical" ? (
                <AlertOctagon
                  className="text-status-danger mt-0.5 h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <AlertTriangle
                  className="text-status-warning mt-0.5 h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
              )}
              <div>
                <span className="font-semibold">{alert.title}: </span>
                <span className="text-fg-secondary">{alert.message}</span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Search links */}
      {search_links && search_links.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {search_links.map((link) => (
            <StoreLinkButton key={`${part.id}-${link.store}`} link={link} partName={part.name} />
          ))}
        </div>
      )}
    </article>
  );
}
