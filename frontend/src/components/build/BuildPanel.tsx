"use client";

import { Check, Copy, Cpu, Pencil } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Button,
  Chip,
  EmptyState,
  PRICE_BAND_LABELS,
  RISK_TIER_LABELS,
  Skeleton,
} from "@/components/ui";
import {
  CANONICAL_ASSEMBLY_ORDER,
  type Alert as ContractAlert,
  type AlternativeSummary,
  type BuildRecommendation,
  type RequirementFitStatus,
  type Slot,
} from "@/contract";
import {
  SLOT_LABELS_PT,
  summarizePartSpecs,
  useBuildStore,
  useMascotStore,
  useSceneStore,
} from "@/stores";
import { PartCard } from "./PartCard";
import { StoreLinksDisclaimer } from "./StoreLinkButton";

export interface BuildPanelProps {
  onEditIntake?: () => void;
  onSelectAlternative?: (alt: AlternativeSummary) => void;
}

const FIT_BADGE_CONFIG: Record<
  RequirementFitStatus,
  { tone: "success" | "info" | "warning" | "danger"; label: string }
> = {
  exceeds: { tone: "success", label: "Acima do recomendado" },
  meets_recommended: { tone: "info", label: "Atende recomendado" },
  meets_minimum: { tone: "warning", label: "Atende mínimo" },
  below_minimum: { tone: "danger", label: "Abaixo do mínimo" },
};

const ALERT_ORDER: Record<ContractAlert["severity"], number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

/**
 * Formats a recommendation as a clean PT-BR shareable text list for clipboard copy.
 */
export function formatBuildAsShareText(rec: BuildRecommendation): string {
  const lines: string[] = [
    `SpecForge — Build ${RISK_TIER_LABELS[rec.risk_tier]} (${PRICE_BAND_LABELS[rec.price_band]})`,
    rec.summary,
    "",
    "Peças recomendadas:",
  ];

  const bySlot = new Map(rec.parts.map((bp) => [bp.part.slot, bp]));
  for (const slot of CANONICAL_ASSEMBLY_ORDER) {
    const bp = bySlot.get(slot);
    if (!bp) continue;
    const firstLink = bp.search_links?.[0]?.url ? ` | ${bp.search_links[0].url}` : "";
    lines.push(
      `- ${SLOT_LABELS_PT[slot]}: ${bp.part.name} (${summarizePartSpecs(bp.part.specs)})${firstLink}`,
    );
  }

  lines.push("", `Equilíbrio: ${rec.bottleneck_summary}`);
  lines.push("Obs.: Links de busca — preços e estoque variam conforme a loja.");
  return lines.join("\n");
}

export function BuildPanel({ onEditIntake, onSelectAlternative }: BuildPanelProps) {
  const recommendation = useBuildStore((s) => s.recommendation);
  const partsBySlot = useBuildStore((s) => s.partsBySlot);
  const selectedSlot = useBuildStore((s) => s.selectedSlot);
  const mountedSlots = useBuildStore((s) => s.mountedSlots);
  const activeAssemblySlot = useBuildStore((s) => s.activeAssemblySlot);
  const status = useBuildStore((s) => s.status);
  const contractMismatch = useBuildStore((s) => s.contractMismatch);
  const selectPart = useBuildStore((s) => s.selectPart);

  const focusSlot = useSceneStore((s) => s.focusSlot);
  const triggerMascot = useMascotStore((s) => s.triggerImmediate);

  const cardRefs = useRef<Partial<Record<Slot, HTMLElement | null>>>({});
  const [copied, setCopied] = useState(false);

  // Bidirectional sync: selecting a part in the 3D scene or clicking a floating label scrolls to its card
  useEffect(() => {
    if (!selectedSlot) return;
    const node = cardRefs.current[selectedSlot];
    if (node && typeof node.scrollIntoView === "function") {
      node.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [selectedSlot]);

  const sortedAlerts = useMemo(() => {
    const alerts = recommendation?.alerts ?? [];
    return [...alerts].sort((a, b) => ALERT_ORDER[a.severity] - ALERT_ORDER[b.severity]);
  }, [recommendation]);

  const handleSelectSlot = (slot: Slot) => {
    selectPart(slot);
    focusSlot(slot);
    const bp = partsBySlot[slot];
    if (bp) {
      const slotAlerts = sortedAlerts.filter((a) => a.related_slots?.includes(slot));
      const hasRisk = slotAlerts.some((a) => a.severity === "critical" || a.severity === "warning");
      triggerMascot(
        hasRisk ? "warning_risk" : "presenting_part",
        `${SLOT_LABELS_PT[slot]} (${bp.part.name}): ${bp.reason}`,
        slot,
      );
    }
  };

  const handleCopyBuild = async () => {
    if (!recommendation) return;
    const text = formatBuildAsShareText(recommendation);
    try {
      await navigator.clipboard?.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Gerando recomendação de build">
        <div className="space-y-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-14 w-full" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!recommendation) {
    return (
      <EmptyState
        icon={<Cpu className="h-6 w-6" aria-hidden="true" />}
        title="Nenhuma build montada ainda"
        description="Complete as etapas do assistente ou descreva o PC que deseja para ver a recomendação compatível, justificativas e links de busca."
        action={
          onEditIntake ? (
            <Button type="button" size="sm" onClick={onEditIntake}>
              Iniciar assistente
            </Button>
          ) : undefined
        }
      />
    );
  }

  const fits = recommendation.requirement_fits ?? [];
  const alternatives = recommendation.alternatives ?? [];

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Header & Summary */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Chip tone={recommendation.risk_tier} dot>
              {RISK_TIER_LABELS[recommendation.risk_tier]}
            </Chip>
            <Chip tone={recommendation.price_band}>
              {PRICE_BAND_LABELS[recommendation.price_band]}
            </Chip>
            {recommendation.ai_fallback && (
              <Chip tone="neutral" mono>
                Modo determinístico
              </Chip>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleCopyBuild}
              aria-label="Copiar lista da build em texto"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copiar lista</span>
                </>
              )}
            </Button>
            {onEditIntake && (
              <Button type="button" size="sm" variant="ghost" onClick={onEditIntake}>
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Editar</span>
              </Button>
            )}
          </div>
        </div>

        {contractMismatch && (
          <Alert
            severity="warning"
            title="Versão de contrato divergente"
            message={`A API retornou contrato ${recommendation.contract_version}; alguns campos visuais podem operar em modo de compatibilidade.`}
          />
        )}

        <div className="bg-surface/75 border-border-subtle rounded-sf-md space-y-1.5 border p-3.5">
          <h2 className="font-display text-fg-primary text-sm font-semibold">
            Resumo da configuração
          </h2>
          <p className="text-fg-secondary text-xs leading-relaxed">{recommendation.summary}</p>
          <p className="text-accent-text text-xs leading-relaxed">
            {recommendation.bottleneck_summary}
          </p>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-5 overflow-y-auto pr-1">
        {/* Requirement Fits */}
        {fits.length > 0 && (
          <section aria-label="Adequação aos jogos e programas" className="space-y-2">
            <h3 className="text-fg-muted font-mono text-xs uppercase">
              Adequação a jogos e programas
            </h3>
            <ul className="space-y-2">
              {fits.map((fit) => {
                const badge = FIT_BADGE_CONFIG[fit.status];
                return (
                  <li
                    key={fit.target_id}
                    className="bg-surface/60 border-border-subtle rounded-sf-md border p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-fg-primary text-xs font-semibold">
                        {fit.target_name}
                      </span>
                      <Chip tone={badge.tone}>{badge.label}</Chip>
                    </div>
                    <p className="text-fg-secondary mt-1 text-xs">{fit.notes}</p>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Grouped Alerts by Severity */}
        {sortedAlerts.length > 0 && (
          <section aria-label="Alertas e pontos de atenção" className="space-y-2">
            <h3 className="text-fg-muted font-mono text-xs uppercase">
              Alertas ({sortedAlerts.length})
            </h3>
            <div className="space-y-2">
              {sortedAlerts.map((alert) => {
                const slots = alert.related_slots ?? [];
                return (
                  <Alert
                    key={alert.id}
                    severity={alert.severity}
                    title={alert.title}
                    message={alert.message}
                    suggestion={alert.suggestion}
                    action={
                      slots.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {slots.map((slot) => (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => handleSelectSlot(slot)}
                              className="bg-elevated border-border-subtle hover:border-accent text-accent-text rounded-sf-full border px-2.5 py-0.5 font-mono text-[11px] transition-colors"
                            >
                              Ver {SLOT_LABELS_PT[slot]}
                            </button>
                          ))}
                        </div>
                      ) : undefined
                    }
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* Parts List (8 Canonical Slots) */}
        <section aria-label="Lista de peças da build" className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-fg-muted font-mono text-xs uppercase">
              Peças ({mountedSlots.length}/8 montadas)
            </h3>
          </div>
          <StoreLinksDisclaimer />

          <div className="space-y-2.5">
            {CANONICAL_ASSEMBLY_ORDER.map((slot) => {
              const bp = partsBySlot[slot];
              if (!bp) return null;
              const slotAlerts = sortedAlerts.filter((a) => a.related_slots?.includes(slot));
              return (
                <PartCard
                  key={`${slot}-${bp.part.id}`}
                  buildPart={bp}
                  buildRiskTier={recommendation.risk_tier}
                  relatedAlerts={slotAlerts}
                  selected={selectedSlot === slot}
                  mounted={mountedSlots.includes(slot)}
                  isActivelyMounting={activeAssemblySlot === slot}
                  onSelect={handleSelectSlot}
                  cardRef={(el) => {
                    cardRefs.current[slot] = el;
                  }}
                />
              );
            })}
          </div>
        </section>

        {/* Alternatives */}
        {alternatives.length > 0 && (
          <section aria-label="Configurações alternativas" className="space-y-2">
            <h3 className="text-fg-muted font-mono text-xs uppercase">Alternativas sugeridas</h3>
            <div className="space-y-2">
              {alternatives.map((alt) => (
                <div
                  key={alt.id}
                  className="bg-surface/60 border-border-subtle rounded-sf-md space-y-2 border p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display text-fg-primary text-xs font-semibold">
                      {alt.label}
                    </span>
                    <div className="flex items-center gap-1">
                      <Chip tone={alt.risk_tier}>{RISK_TIER_LABELS[alt.risk_tier]}</Chip>
                      <Chip tone={alt.price_band}>{PRICE_BAND_LABELS[alt.price_band]}</Chip>
                    </div>
                  </div>
                  <p className="text-fg-secondary text-xs">{alt.highlight}</p>
                  {alt.key_parts && Object.keys(alt.key_parts).length > 0 && (
                    <ul className="text-fg-muted space-y-0.5 font-mono text-[11px]">
                      {Object.entries(alt.key_parts).map(([slotKey, name]) => (
                        <li key={slotKey}>
                          • {SLOT_LABELS_PT[slotKey as Slot] ?? slotKey}: {name}
                        </li>
                      ))}
                    </ul>
                  )}
                  {onSelectAlternative && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => onSelectAlternative(alt)}
                    >
                      Trocar para esta alternativa
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
