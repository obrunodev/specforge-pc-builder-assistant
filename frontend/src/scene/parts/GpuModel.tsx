"use client";

import { useMemo } from "react";
import { ChamferedBox, FanUnit, HeatsinkFins } from "../geometry";
import { threeTokens } from "../tokens";
import type { PartMeshProps } from "./PartModel";

export type GpuVariant = "single_fan" | "dual_fan" | "triple_fan";

export interface GpuLayout {
  length: number;
  height: number;
  depth: number;
  fanCount: 1 | 2 | 3;
  powerConnectors: number;
}

/**
 * Computes proportional 3D GPU dimensions from contract `dimensions.length_mm` (1 unit = 100mm)
 * and `visual_style.variant`, clamped safely to fit inside the case interior.
 */
export function getGpuLayout(variant: string, lengthMm?: number | null): GpuLayout {
  const fanCount: 1 | 2 | 3 = variant === "single_fan" ? 1 : variant === "triple_fan" ? 3 : 2;
  const fallbackMm = fanCount === 1 ? 185 : fanCount === 3 ? 318 : 246;
  const mm = lengthMm ?? fallbackMm;
  const length = Math.min(3.38, Math.max(1.65, mm / 100));
  const height = fanCount === 3 ? 0.54 : fanCount === 2 ? 0.44 : 0.38;
  const depth = fanCount === 3 ? 1.18 : 1.06;
  const powerConnectors = fanCount === 3 ? 2 : 1;

  return { length, height, depth, fanCount, powerConnectors };
}

export function GpuModel({
  descriptor,
  quality,
  rgbEnabled,
  rgbIntensity,
  highlightEmissive,
  highlightIntensity,
}: PartMeshProps) {
  const layout = useMemo(
    () => getGpuLayout(descriptor.variant, descriptor.dimensions?.length_mm),
    [descriptor.variant, descriptor.dimensions?.length_mm],
  );
  const { length: L, height: H, depth: D, fanCount, powerConnectors } = layout;

  const showRgb = rgbEnabled && descriptor.rgb.enabled;
  const rgbColor =
    descriptor.rgb.palette?.[0] || descriptor.accentColor || threeTokens.material.emissiveDefault;
  const shroudColor = descriptor.primaryColor || threeTokens.material.mattePlastic;

  // Keep rear I/O bracket anchored at x = -1.35 so longer GPUs extend cleanly toward front (+X)
  const centerX = -1.35 + L / 2;

  const fanOffsets = useMemo(() => {
    const usable = L - 0.36;
    const step = usable / fanCount;
    const start = -usable / 2 + step / 2;
    return Array.from({ length: fanCount }, (_, idx) => start + idx * step);
  }, [L, fanCount]);

  return (
    <group name="mesh-gpu" position={[centerX, 0, 0]}>
      {/* Main GPU cooler shroud */}
      <ChamferedBox
        size={[L, H, D]}
        color={shroudColor}
        trimColor={threeTokens.material.caseFrame}
        metalness={0.48}
        roughness={0.38}
        emissive={highlightEmissive}
        emissiveIntensity={highlightIntensity}
        castShadow={quality === "high"}
      />

      {/* Brushed metal top backplate (+Y face visible through side glass) */}
      <mesh position={[0, H / 2 + 0.015, 0]}>
        <boxGeometry args={[L - 0.08, 0.025, D - 0.06]} />
        <meshStandardMaterial
          color={threeTokens.material.brushedMetal}
          metalness={0.8}
          roughness={0.28}
        />
      </mesh>
      {/* Backplate geometric cutout detail */}
      <mesh position={[L * 0.28, H / 2 + 0.03, 0]}>
        <boxGeometry args={[L * 0.24, 0.012, D * 0.52]} />
        <meshStandardMaterial
          color={threeTokens.material.caseInterior}
          metalness={0.35}
          roughness={0.65}
        />
      </mesh>

      {/* Side fin array visible on front +Z edge */}
      <HeatsinkFins
        width={L * 0.72}
        height={H * 0.42}
        depth={0.08}
        finCount={12}
        axis="x"
        position={[0, -H * 0.06, D / 2 + 0.01]}
      />

      {/* Optional glowing side RGB light bar facing viewer (+Z) */}
      <mesh position={[0, H * 0.24, D / 2 + 0.014]}>
        <boxGeometry args={[L * 0.72, 0.055, 0.025]} />
        <meshStandardMaterial
          color={showRgb ? rgbColor : descriptor.accentColor}
          emissive={showRgb ? rgbColor : "#000000"}
          emissiveIntensity={showRgb ? rgbIntensity : 0}
          toneMapped={false}
          roughness={0.22}
        />
      </mesh>

      {/* PCIe 8-pin / 12VHPWR power header(s) on +Z top edge */}
      {Array.from({ length: powerConnectors }).map((_, idx) => (
        <mesh key={idx} position={[L * 0.24 + idx * 0.22, H * 0.2, D / 2 + 0.04]}>
          <boxGeometry args={[0.16, 0.14, 0.1]} />
          <meshStandardMaterial
            color={threeTokens.material.caseInterior}
            metalness={0.25}
            roughness={0.7}
          />
        </mesh>
      ))}

      {/* Rear metallic PCIe I/O bracket (-X) */}
      <mesh position={[-L / 2 - 0.025, 0.04, -D * 0.05]}>
        <boxGeometry args={[0.04, H + 0.16, D * 0.75]} />
        <meshStandardMaterial
          color={threeTokens.material.brushedMetal}
          metalness={0.82}
          roughness={0.28}
        />
      </mesh>

      {/* PCIe x16 gold-finger edge tab plugging into motherboard (-Z) */}
      <mesh position={[-L * 0.12, 0.04, -D / 2 - 0.04]}>
        <boxGeometry args={[0.88, 0.04, 0.1]} />
        <meshStandardMaterial color="#D97706" metalness={0.88} roughness={0.24} />
      </mesh>

      {/* Downward-facing spinning GPU fans (1, 2, or 3) */}
      {fanOffsets.map((fx, idx) => (
        <FanUnit
          key={idx}
          radius={Math.min(0.42, (L - 0.24) / (fanCount * 2.25))}
          thickness={0.07}
          position={[fx, -H / 2 - 0.02, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          rgbColor={rgbColor}
          rgbEnabled={showRgb}
          rgbIntensity={rgbIntensity * 0.85}
          quality={quality}
          spinSpeed={3.4}
        />
      ))}
    </group>
  );
}
