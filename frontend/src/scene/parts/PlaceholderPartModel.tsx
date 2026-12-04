"use client";

import { ChamferedBox } from "../geometry";
import { threeTokens } from "../tokens";
import type { PartMeshProps } from "./PartModel";

const FALLBACK_SIZES: Record<string, readonly [number, number, number]> = {
  cpu_cooler: [0.85, 0.95, 0.72],
  ram: [0.42, 0.92, 0.24],
  storage: [0.82, 0.22, 0.05],
  gpu: [2.45, 0.46, 1.05],
  psu: [1.5, 0.86, 1.4],
};

/**
 * Clean stylized placeholder rendered only for slots whose dedicated procedural mesh
 * has not yet been registered in PART_REGISTRY.
 */
export function PlaceholderPartModel({
  descriptor,
  highlightEmissive,
  highlightIntensity,
}: PartMeshProps) {
  const size = FALLBACK_SIZES[descriptor.slot] ?? [0.8, 0.6, 0.5];
  return (
    <ChamferedBox
      size={size}
      color={descriptor.primaryColor || threeTokens.material.mattePlastic}
      trimColor={descriptor.accentColor || threeTokens.material.brushedMetal}
      emissive={highlightEmissive}
      emissiveIntensity={highlightIntensity}
    />
  );
}
