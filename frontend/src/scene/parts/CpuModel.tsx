"use client";

import { useMemo } from "react";
import { ChamferedBox } from "../geometry";
import { threeTokens } from "../tokens";
import type { PartMeshProps } from "./PartModel";

export interface CpuPlatformStyle {
  substrateColor: string;
  accentColor: string;
  width: number;
  height: number;
  notchedIhs: boolean;
}

export function getCpuPlatformStyle(socket?: string): CpuPlatformStyle {
  const normalized = (socket ?? "").toUpperCase();
  if (normalized.includes("AM5")) {
    return {
      substrateColor: "#14532D",
      accentColor: "#F97316",
      width: 0.42,
      height: 0.42,
      notchedIhs: true,
    };
  }
  if (normalized.includes("AM4")) {
    return {
      substrateColor: "#166534",
      accentColor: "#EA580C",
      width: 0.42,
      height: 0.42,
      notchedIhs: false,
    };
  }
  if (normalized.includes("2011")) {
    return {
      substrateColor: "#1E3A5F",
      accentColor: "#F59E0B",
      width: 0.5,
      height: 0.54,
      notchedIhs: false,
    };
  }
  // Default LGA1700 / LGA1851 Intel rectangular profile
  return {
    substrateColor: "#1E3A5F",
    accentColor: "#38BDF8",
    width: 0.39,
    height: 0.47,
    notchedIhs: false,
  };
}

export function CpuModel({ descriptor, highlightEmissive, highlightIntensity }: PartMeshProps) {
  const platform = useMemo(() => getCpuPlatformStyle(descriptor.cpuSocket), [descriptor.cpuSocket]);
  const accent = descriptor.accentColor || platform.accentColor;

  return (
    <group name="mesh-cpu">
      {/* Green/Blue organic substrate PCB */}
      <mesh>
        <boxGeometry args={[platform.width, platform.height, 0.025]} />
        <meshStandardMaterial
          color={platform.substrateColor}
          metalness={0.25}
          roughness={0.62}
          emissive={highlightEmissive}
          emissiveIntensity={highlightIntensity}
        />
      </mesh>

      {/* Brushed nickel Integrated Heat Spreader (IHS) */}
      <ChamferedBox
        size={[platform.width * 0.82, platform.height * 0.82, 0.048]}
        position={[0, 0, 0.032]}
        color={threeTokens.material.brushedMetal}
        trimColor="#CBD5E1"
        metalness={0.82}
        roughness={0.24}
        emissive={highlightEmissive}
        emissiveIntensity={highlightIntensity}
      />

      {/* AM5 signature side tabs on IHS */}
      {platform.notchedIhs && (
        <>
          <mesh position={[-platform.width * 0.42, 0, 0.032]}>
            <boxGeometry args={[0.04, 0.14, 0.038]} />
            <meshStandardMaterial
              color={threeTokens.material.brushedMetal}
              metalness={0.82}
              roughness={0.24}
            />
          </mesh>
          <mesh position={[platform.width * 0.42, 0, 0.032]}>
            <boxGeometry args={[0.04, 0.14, 0.038]} />
            <meshStandardMaterial
              color={threeTokens.material.brushedMetal}
              metalness={0.82}
              roughness={0.24}
            />
          </mesh>
        </>
      )}

      {/* Stylized laser-etched SpecForge core glyph + platform accent stripe */}
      <mesh position={[0, 0.04, 0.058]}>
        <boxGeometry args={[platform.width * 0.45, 0.035, 0.008]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={0.35}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[0, -0.05, 0.058]}>
        <boxGeometry args={[platform.width * 0.3, 0.022, 0.008]} />
        <meshStandardMaterial
          color={threeTokens.material.caseInterior}
          metalness={0.5}
          roughness={0.45}
        />
      </mesh>

      {/* Golden Pin-1 orientation triangle indicator */}
      <mesh position={[-platform.width * 0.38, -platform.height * 0.38, 0.018]}>
        <boxGeometry args={[0.045, 0.045, 0.008]} />
        <meshStandardMaterial color="#F59E0B" metalness={0.85} roughness={0.25} />
      </mesh>
    </group>
  );
}
