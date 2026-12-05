"use client";

import { useMemo } from "react";
import { threeTokens, type QualityLevel } from "./tokens";

export type CaseVariant = "mid_tower_glass" | "compact_glass";

export interface CaseDimensions {
  /** Total X width from rear (-X) to front (+X), in 100mm units */
  length: number;
  /** Total Y height above feet, in 100mm units */
  bodyHeight: number;
  /** Total Z depth from right panel (-Z) to left glass (+Z), in 100mm units */
  depth: number;
  /** Rubber feet height */
  footHeight: number;
  /** PSU shroud height above case floor */
  shroudHeight: number;
  /** Z coordinate of motherboard tray interior face */
  trayZ: number;
}

export const CASE_DIMENSIONS: Record<CaseVariant, CaseDimensions> = {
  mid_tower_glass: {
    length: 4.2,
    bodyHeight: 4.32,
    depth: 2.1,
    footHeight: 0.18,
    shroudHeight: 0.96,
    trayZ: -0.68,
  },
  compact_glass: {
    length: 3.6,
    bodyHeight: 3.62,
    depth: 2.0,
    footHeight: 0.18,
    shroudHeight: 0.9,
    trayZ: -0.62,
  },
};

export interface CaseModelProps {
  variant?: CaseVariant;
  quality?: QualityLevel;
  primaryColor?: string;
  accentColor?: string;
  rgbEnabled?: boolean;
  rgbIntensity?: number;
  /** When true (camera focused inside case), dims side glass opacity for clarity */
  focusedInside?: boolean;
  highlighted?: boolean;
  onSelect?: () => void;
  onHoverChange?: (hovered: boolean) => void;
}

export function CaseModel({
  variant = "mid_tower_glass",
  quality = "medium",
  primaryColor = threeTokens.material.caseFrame,
  accentColor = threeTokens.material.emissiveDefault,
  rgbEnabled = true,
  rgbIntensity = 0.85,
  focusedInside = false,
  highlighted = false,
  onSelect,
  onHoverChange,
}: CaseModelProps) {
  const dims = CASE_DIMENSIONS[variant];
  const { length: L, bodyHeight: H, depth: D, footHeight: FH, shroudHeight: SH, trayZ } = dims;

  const t = 0.08; // structural frame thickness
  const centerY = FH + H / 2;
  const glassOpacity = focusedInside ? 0.06 : threeTokens.material.glassOpacity;

  const feetPositions = useMemo<[number, number, number][]>(
    () => [
      [-L / 2 + 0.32, FH / 2, -D / 2 + 0.25],
      [L / 2 - 0.32, FH / 2, -D / 2 + 0.25],
      [-L / 2 + 0.32, FH / 2, D / 2 - 0.25],
      [L / 2 - 0.32, FH / 2, D / 2 - 0.25],
    ],
    [L, D, FH],
  );

  const neonEmissiveIntensity = rgbEnabled ? Math.max(0.35, rgbIntensity) : 0;
  const frameEmissive = highlighted ? threeTokens.material.emissiveDefault : "#000000";
  const frameEmissiveIntensity = highlighted ? 0.22 : 0;

  return (
    <group
      name="specforge-pc-case"
      onClick={(e) => {
        if (!onSelect) return;
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        if (!onHoverChange) return;
        e.stopPropagation();
        onHoverChange(true);
      }}
      onPointerOut={() => {
        onHoverChange?.(false);
      }}
    >
      {/* 4 rubberized feet */}
      {feetPositions.map((pos, idx) => (
        <mesh key={idx} position={pos} castShadow={quality === "high"} receiveShadow>
          <cylinderGeometry args={[0.16, 0.18, FH, 14]} />
          <meshStandardMaterial
            color={threeTokens.material.mattePlastic}
            roughness={0.85}
            metalness={0.15}
          />
        </mesh>
      ))}

      {/* Bottom steel plate */}
      <mesh position={[0, FH + t / 2, 0]} castShadow={quality === "high"} receiveShadow>
        <boxGeometry args={[L, t, D]} />
        <meshStandardMaterial
          color={primaryColor}
          metalness={0.55}
          roughness={0.42}
          emissive={frameEmissive}
          emissiveIntensity={frameEmissiveIntensity}
        />
      </mesh>

      {/* Top steel panel with subtle mesh vent strip */}
      <mesh position={[0, FH + H - t / 2, 0]} castShadow={quality === "high"} receiveShadow>
        <boxGeometry args={[L, t, D]} />
        <meshStandardMaterial
          color={primaryColor}
          metalness={0.55}
          roughness={0.4}
          emissive={frameEmissive}
          emissiveIntensity={frameEmissiveIntensity}
        />
      </mesh>
      <mesh position={[-0.1, FH + H + 0.006, 0.06]}>
        <boxGeometry args={[L * 0.68, 0.015, D * 0.56]} />
        <meshStandardMaterial
          color={threeTokens.material.caseInterior}
          metalness={0.4}
          roughness={0.75}
        />
      </mesh>

      {/* Rear steel panel (-X) */}
      <mesh position={[-L / 2 + t / 2, centerY, 0]} castShadow={quality === "high"} receiveShadow>
        <boxGeometry args={[t, H - t * 2, D]} />
        <meshStandardMaterial
          color={primaryColor}
          metalness={0.5}
          roughness={0.45}
          emissive={frameEmissive}
          emissiveIntensity={frameEmissiveIntensity}
        />
      </mesh>

      {/* Rear brushed metal I/O & PCIe bracket trim */}
      <mesh position={[-L / 2 - 0.005, FH + SH + 1.55, -0.15]}>
        <boxGeometry args={[0.02, 1.35, 0.52]} />
        <meshStandardMaterial
          color={threeTokens.material.brushedMetal}
          metalness={0.78}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[-L / 2 - 0.005, FH + SH + 0.45, 0.1]}>
        <boxGeometry args={[0.02, 0.72, 0.78]} />
        <meshStandardMaterial
          color={threeTokens.material.brushedMetal}
          metalness={0.78}
          roughness={0.32}
        />
      </mesh>

      {/* Right opaque steel back panel (-Z) */}
      <mesh position={[0, centerY, -D / 2 + t / 2]} castShadow={quality === "high"} receiveShadow>
        <boxGeometry args={[L - t, H - t * 2, t]} />
        <meshStandardMaterial color={primaryColor} metalness={0.48} roughness={0.46} />
      </mesh>

      {/* Motherboard interior mounting tray */}
      <mesh position={[-0.12, FH + SH + (H - SH - t) / 2, trayZ - 0.02]} receiveShadow>
        <boxGeometry args={[L - 0.34, H - SH - t * 2, 0.04]} />
        <meshStandardMaterial
          color={threeTokens.material.caseInterior}
          metalness={0.35}
          roughness={0.62}
        />
      </mesh>

      {/* Cable management rubber grommets beside motherboard tray */}
      {[1.55, 2.35, 3.15].map((yPos, i) => (
        <mesh key={i} position={[L / 2 - 0.75, Math.min(yPos, FH + H - 0.5), trayZ + 0.01]}>
          <boxGeometry args={[0.24, 0.42, 0.03]} />
          <meshStandardMaterial
            color={threeTokens.material.mattePlastic}
            metalness={0.1}
            roughness={0.85}
          />
        </mesh>
      ))}

      {/* PSU shroud bottom chamber */}
      <mesh position={[-0.25, FH + t + SH / 2, 0.02]} castShadow={quality === "high"} receiveShadow>
        <boxGeometry args={[L - 0.65, SH, D - 0.24]} />
        <meshStandardMaterial
          color={threeTokens.material.caseInterior}
          metalness={0.45}
          roughness={0.5}
        />
      </mesh>
      {/* PSU shroud top brushed metallic accent trim */}
      <mesh position={[-0.25, FH + t + SH + 0.01, D / 2 - 0.16]}>
        <boxGeometry args={[L - 0.68, 0.03, 0.08]} />
        <meshStandardMaterial
          color={threeTokens.material.brushedMetal}
          metalness={0.78}
          roughness={0.3}
        />
      </mesh>

      {/* Structural front-left & front-right corner pillars */}
      <mesh position={[L / 2 - t / 2, centerY, -D / 2 + t / 2]}>
        <boxGeometry args={[t, H - t * 2, t]} />
        <meshStandardMaterial color={primaryColor} metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[L / 2 - t / 2, centerY, D / 2 - t / 2]}>
        <boxGeometry args={[t, H - t * 2, t]} />
        <meshStandardMaterial color={primaryColor} metalness={0.6} roughness={0.35} />
      </mesh>

      {/* Subtle Neon / RGB trim strips (front vertical + bottom side accent) */}
      <mesh position={[L / 2 + 0.008, centerY, D / 2 - 0.09]}>
        <boxGeometry args={[0.024, H - 0.36, 0.03]} />
        <meshStandardMaterial
          color={rgbEnabled ? accentColor : threeTokens.material.mattePlastic}
          emissive={rgbEnabled ? accentColor : "#000000"}
          emissiveIntensity={neonEmissiveIntensity}
          toneMapped={false}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, FH + 0.09, D / 2 + 0.008]}>
        <boxGeometry args={[L - 0.32, 0.026, 0.024]} />
        <meshStandardMaterial
          color={rgbEnabled ? accentColor : threeTokens.material.mattePlastic}
          emissive={rgbEnabled ? accentColor : "#000000"}
          emissiveIntensity={neonEmissiveIntensity * 0.85}
          toneMapped={false}
          roughness={0.2}
        />
      </mesh>

      {/* Translucent side glass panel (+Z) — pass-through raycast so inner parts & labels stay interactive */}
      <mesh position={[0, centerY, D / 2 - 0.02]} renderOrder={4} raycast={() => null}>
        <boxGeometry args={[L - t * 2.2, H - t * 2.4, 0.025]} />
        {quality === "high" ? (
          <meshPhysicalMaterial
            color={threeTokens.material.glassTint}
            transparent
            opacity={glassOpacity}
            roughness={0.08}
            metalness={0.1}
            ior={1.5}
            reflectivity={0.65}
            depthWrite={false}
          />
        ) : (
          <meshStandardMaterial
            color={threeTokens.material.glassTint}
            transparent
            opacity={glassOpacity}
            roughness={0.1}
            metalness={0.12}
            depthWrite={false}
          />
        )}
      </mesh>

      {/* Translucent front glass panel (+X) */}
      <mesh position={[L / 2 - 0.02, centerY, 0]} renderOrder={4} raycast={() => null}>
        <boxGeometry args={[0.025, H - t * 2.4, D - t * 2.2]} />
        {quality === "high" ? (
          <meshPhysicalMaterial
            color={threeTokens.material.glassTint}
            transparent
            opacity={threeTokens.material.glassOpacity}
            roughness={0.08}
            metalness={0.1}
            ior={1.5}
            reflectivity={0.65}
            depthWrite={false}
          />
        ) : (
          <meshStandardMaterial
            color={threeTokens.material.glassTint}
            transparent
            opacity={threeTokens.material.glassOpacity}
            roughness={0.1}
            metalness={0.12}
            depthWrite={false}
          />
        )}
      </mesh>
    </group>
  );
}
