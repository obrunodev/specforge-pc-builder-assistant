"use client";

import { useMemo } from "react";
import { threeTokens } from "../tokens";
import type { PartMeshProps } from "./PartModel";

export type RamVariant = "standard" | "heatspreader" | "rgb";

export function getRamStickOffsets(sticks: number): number[] {
  const count = Math.min(4, Math.max(1, sticks));
  if (count === 1) return [0];
  if (count === 2) return [-0.08, 0.18]; // Dual-channel A2 / B2 spacing
  const spacing = 0.13;
  const start = -((count - 1) * spacing) / 2;
  return Array.from({ length: count }, (_, idx) => start + idx * spacing);
}

export function RamModel({
  descriptor,
  rgbEnabled,
  rgbIntensity,
  highlightEmissive,
  highlightIntensity,
}: PartMeshProps) {
  const variant = descriptor.variant as RamVariant;
  const stickCount = descriptor.ramSticks ?? 2;
  const offsets = useMemo(() => getRamStickOffsets(stickCount), [stickCount]);

  const showRgb = variant === "rgb" && rgbEnabled && (descriptor.rgb.enabled ?? true);
  const rgbColor =
    descriptor.rgb.palette?.[0] || descriptor.accentColor || threeTokens.material.emissiveDefault;
  const bodyColor =
    variant === "standard"
      ? threeTokens.material.pcbDark
      : descriptor.primaryColor || threeTokens.material.mattePlastic;
  const stickDepth = variant === "standard" ? 0.24 : variant === "rgb" ? 0.34 : 0.3;

  return (
    <group name="mesh-ram">
      {offsets.map((xPos, idx) => (
        <group key={`ram-stick-${idx}`} position={[xPos, 0, stickDepth / 2]}>
          {/* Main PCB or Heatspreader body */}
          <mesh>
            <boxGeometry args={[0.052, 0.9, stickDepth]} />
            <meshStandardMaterial
              color={bodyColor}
              metalness={variant === "standard" ? 0.15 : 0.65}
              roughness={variant === "standard" ? 0.72 : 0.34}
              emissive={highlightEmissive}
              emissiveIntensity={highlightIntensity}
            />
          </mesh>

          {/* Standard bare-PCB IC memory chips */}
          {variant === "standard" &&
            [-0.28, -0.1, 0.1, 0.28].map((yChip, cIdx) => (
              <mesh key={cIdx} position={[0.03, yChip, 0.02]}>
                <boxGeometry args={[0.012, 0.12, 0.14]} />
                <meshStandardMaterial
                  color={threeTokens.material.caseInterior}
                  metalness={0.2}
                  roughness={0.75}
                />
              </mesh>
            ))}

          {/* Heatspreader metallic accent ridge */}
          {variant !== "standard" && (
            <mesh position={[0, 0, stickDepth * 0.15]}>
              <boxGeometry args={[0.06, 0.72, 0.07]} />
              <meshStandardMaterial
                color={descriptor.accentColor || threeTokens.material.brushedMetal}
                metalness={0.78}
                roughness={0.28}
              />
            </mesh>
          )}

          {/* Top RGB diffuser bar facing the side glass (+Z) */}
          {variant === "rgb" && (
            <mesh position={[0, 0, stickDepth / 2 + 0.024]}>
              <boxGeometry args={[0.056, 0.88, 0.05]} />
              <meshStandardMaterial
                color={showRgb ? rgbColor : threeTokens.material.brushedMetal}
                emissive={showRgb ? rgbColor : "#000000"}
                emissiveIntensity={showRgb ? rgbIntensity : 0}
                toneMapped={false}
                roughness={0.2}
              />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}
