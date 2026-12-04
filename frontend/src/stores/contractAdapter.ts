import {
  CANONICAL_ASSEMBLY_ORDER,
  type AlertSeverity,
  type BuildPart,
  type BuildRecommendation,
  type DimensionsMm,
  type PriceBand,
  type RgbConfig,
  type RiskTier,
  type Slot,
} from "@/contract";
import { threeTokens } from "@/scene/tokens";

export type PartSpecsUnion = BuildPart["part"]["specs"];

export interface ScenePartDescriptor {
  slot: Slot;
  partId: string;
  name: string;
  brand: string;
  variant: string;
  primaryColor: string;
  accentColor: string;
  rgb: RgbConfig;
  dimensions: DimensionsMm | null;
  assemblyOrder: number;
  priceBand: PriceBand;
  riskTier: RiskTier;
  hasAlert: boolean;
  alertSeverity: AlertSeverity | null;
  specsSummary: string;
  ramSticks?: number;
  cpuSocket?: string;
}

export interface SceneDescriptor {
  riskTier: RiskTier;
  priceBand: PriceBand;
  caseVariant: "mid_tower_glass" | "compact_glass";
  rgbAccentHex: string;
  rgbIntensity: number;
  parts: Record<Slot, ScenePartDescriptor>;
  orderedSlots: Slot[];
}

export const SLOT_LABELS_PT: Record<Slot, string> = {
  case: "Gabinete",
  motherboard: "Placa-mãe",
  cpu: "Processador",
  cpu_cooler: "Cooler",
  ram: "Memória RAM",
  storage: "Armazenamento",
  gpu: "Placa de vídeo",
  psu: "Fonte",
};

const SEVERITY_RANK: Record<AlertSeverity, number> = {
  critical: 3,
  warning: 2,
  info: 1,
};

export function summarizePartSpecs(specs: PartSpecsUnion): string {
  switch (specs.kind) {
    case "cpu":
      return `${specs.socket} · ${specs.cores}C/${specs.threads}T · ${specs.tdp_w}W`;
    case "gpu":
      return `${specs.vram_gb} GB VRAM · ${specs.tdp_w}W · ${specs.length_mm}mm`;
    case "motherboard":
      return `${specs.socket} · ${specs.chipset} · ${specs.ram_type} · ${specs.form_factor.toUpperCase()}`;
    case "ram":
      return `${specs.capacity_gb} GB (${specs.sticks}x) · ${specs.ram_type} ${specs.speed_mhz}MHz`;
    case "storage":
      return `${specs.capacity_gb} GB · ${specs.interface.toUpperCase()}`;
    case "psu":
      return `${specs.wattage_w}W · ${specs.efficiency} · Tier ${specs.quality_tier}`;
    case "cpu_cooler":
      return specs.cooler_type === "liquid"
        ? `AIO ${specs.radiator_mm ?? 240}mm · até ${specs.max_tdp_w}W`
        : `Air ${specs.height_mm ?? 150}mm · até ${specs.max_tdp_w}W`;
    case "case":
      return `GPU até ${specs.max_gpu_length_mm}mm · ${specs.form_factors.map((f) => f.toUpperCase()).join("/")}`;
    default:
      return "";
  }
}

/**
 * Single translation boundary between the API contract (BuildRecommendation)
 * and the 3D scene descriptors consumed by React Three Fiber components.
 */
export function recommendationToScene(rec: BuildRecommendation): SceneDescriptor {
  const alertBySlot = new Map<Slot, AlertSeverity>();
  for (const alert of rec.alerts ?? []) {
    for (const slot of alert.related_slots ?? []) {
      const current = alertBySlot.get(slot);
      if (!current || SEVERITY_RANK[alert.severity] > SEVERITY_RANK[current]) {
        alertBySlot.set(slot, alert.severity);
      }
    }
  }

  const partsMap = {} as Record<Slot, ScenePartDescriptor>;
  const sorted = [...rec.parts].sort((a, b) => a.assembly_order - b.assembly_order);

  for (const bp of sorted) {
    const { part } = bp;
    const severity = alertBySlot.get(part.slot) ?? null;
    const specs = part.specs;
    partsMap[part.slot] = {
      slot: part.slot,
      partId: part.id,
      name: part.name,
      brand: part.brand,
      variant: part.visual_style.variant,
      primaryColor: part.visual_style.primary_color,
      accentColor: part.visual_style.accent_color,
      rgb: part.visual_style.rgb,
      dimensions: part.visual_style.dimensions ?? null,
      assemblyOrder: bp.assembly_order,
      priceBand: part.price_band,
      riskTier: rec.risk_tier,
      hasAlert: severity !== null,
      alertSeverity: severity,
      specsSummary: summarizePartSpecs(specs),
      ramSticks: specs.kind === "ram" ? specs.sticks : undefined,
      cpuSocket: specs.kind === "cpu" ? specs.socket : undefined,
    };
  }

  const casePart = partsMap.case;
  const caseVariant: "mid_tower_glass" | "compact_glass" =
    casePart?.variant === "compact_glass" ? "compact_glass" : "mid_tower_glass";

  const tierRgb = threeTokens.rgbByRiskTier[rec.risk_tier];
  const bandRgb = threeTokens.rgbByPriceBand[rec.price_band];

  return {
    riskTier: rec.risk_tier,
    priceBand: rec.price_band,
    caseVariant,
    rgbAccentHex: tierRgb.primary,
    rgbIntensity: bandRgb.intensity,
    parts: partsMap,
    orderedSlots:
      sorted.length === CANONICAL_ASSEMBLY_ORDER.length
        ? sorted.map((bp) => bp.part.slot)
        : [...CANONICAL_ASSEMBLY_ORDER],
  };
}
