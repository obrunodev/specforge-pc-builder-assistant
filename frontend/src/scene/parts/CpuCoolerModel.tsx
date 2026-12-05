"use client";

import { useEffect, useMemo } from "react";
import { CatmullRomCurve3, TubeGeometry, Vector3 } from "three";
import { ChamferedBox, FanUnit, HeatsinkFins } from "../geometry";
import { threeTokens } from "../tokens";
import type { PartMeshProps } from "./PartModel";

export type CoolerVariant = "air_tower" | "air_low_profile" | "water_240" | "water_360";

export interface CoolerLayout {
  kind: "air_tower" | "air_low_profile" | "water";
  towerDepth: number;
  fanCount: number;
  radiatorLength: number;
}

export function getCoolerLayout(variant: string, heightMm?: number | null): CoolerLayout {
  if (variant === "air_low_profile") {
    return { kind: "air_low_profile", towerDepth: 0.44, fanCount: 1, radiatorLength: 0 };
  }
  if (variant === "water_240") {
    return { kind: "water", towerDepth: 0.36, fanCount: 2, radiatorLength: 2.35 };
  }
  if (variant === "water_360") {
    return { kind: "water", towerDepth: 0.36, fanCount: 3, radiatorLength: 3.15 };
  }
  // air_tower default: map 120-170 mm height to safe interior depth 0.85..1.20 units
  const mm = heightMm ?? 155;
  const clampedDepth = Math.min(1.2, Math.max(0.85, (mm / 155) * 1.05));
  const fanCount = mm >= 158 ? 2 : 1;
  return { kind: "air_tower", towerDepth: clampedDepth, fanCount, radiatorLength: 0 };
}

function WaterCoolerMesh({
  descriptor,
  quality,
  caseVariant,
  rgbEnabled,
  rgbIntensity,
  highlightEmissive,
  highlightIntensity,
  fanCount,
  radiatorLength,
}: PartMeshProps & { fanCount: number; radiatorLength: number }) {
  const showRgb = rgbEnabled && descriptor.rgb.enabled;
  const rgbColor =
    descriptor.rgb.palette?.[0] || descriptor.accentColor || threeTokens.material.emissiveDefault;
  const primary = descriptor.primaryColor || threeTokens.material.mattePlastic;

  // Radiator offset relative to cpu_cooler mount point so it tucks cleanly beneath case ceiling
  const radY = caseVariant === "compact_glass" ? 0.68 : 0.92;
  const radX = 0.56;
  const radZ = 0.36;

  const { tube1, tube2 } = useMemo(() => {
    const c1 = new CatmullRomCurve3([
      new Vector3(0.24, 0.08, 0.22),
      new Vector3(0.62, 0.25, 0.54),
      new Vector3(0.95, radY - 0.25, 0.5),
      new Vector3(radX + radiatorLength * 0.3, radY - 0.06, radZ),
    ]);
    const c2 = new CatmullRomCurve3([
      new Vector3(0.24, -0.06, 0.22),
      new Vector3(0.7, 0.14, 0.6),
      new Vector3(1.04, radY - 0.28, 0.55),
      new Vector3(radX + radiatorLength * 0.36, radY - 0.06, radZ),
    ]);
    return {
      tube1: new TubeGeometry(c1, 18, 0.042, 7, false),
      tube2: new TubeGeometry(c2, 18, 0.042, 7, false),
    };
  }, [radX, radY, radZ, radiatorLength]);

  useEffect(() => {
    return () => {
      tube1.dispose();
      tube2.dispose();
    };
  }, [tube1, tube2]);

  const fanOffsets = useMemo(() => {
    const spacing = radiatorLength / fanCount;
    const start = -radiatorLength / 2 + spacing / 2;
    return Array.from({ length: fanCount }, (_, idx) => start + idx * spacing);
  }, [fanCount, radiatorLength]);

  return (
    <group name="mesh-cpu-cooler-water">
      {/* Pump / coldplate housing on CPU */}
      <mesh position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.32, 0.34, 0.3, 24]} />
        <meshStandardMaterial
          color={primary}
          metalness={0.55}
          roughness={0.35}
          emissive={highlightEmissive}
          emissiveIntensity={highlightIntensity}
        />
      </mesh>
      {/* Pump infinity mirror / emissive RGB ring */}
      <mesh position={[0, 0, 0.335]}>
        <ringGeometry args={[0.16, 0.24, 24]} />
        <meshStandardMaterial
          color={showRgb ? rgbColor : threeTokens.material.brushedMetal}
          emissive={showRgb ? rgbColor : "#000000"}
          emissiveIntensity={showRgb ? rgbIntensity : 0}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0, 0.336]}>
        <circleGeometry args={[0.07, 16]} />
        <meshStandardMaterial
          color={showRgb ? rgbColor : descriptor.accentColor}
          emissive={showRgb ? rgbColor : "#000000"}
          emissiveIntensity={showRgb ? rgbIntensity * 0.8 : 0}
          toneMapped={false}
        />
      </mesh>

      {/* Stylized braided coolant tubes */}
      <mesh geometry={tube1}>
        <meshStandardMaterial
          color={threeTokens.material.mattePlastic}
          roughness={0.78}
          metalness={0.15}
        />
      </mesh>
      <mesh geometry={tube2}>
        <meshStandardMaterial
          color={threeTokens.material.mattePlastic}
          roughness={0.78}
          metalness={0.15}
        />
      </mesh>

      {/* Top radiator block + 2 or 3 downward-facing spinning fans */}
      <group position={[radX, radY, radZ]}>
        <mesh>
          <boxGeometry args={[radiatorLength, 0.22, 0.86]} />
          <meshStandardMaterial
            color={primary}
            metalness={0.62}
            roughness={0.38}
            emissive={highlightEmissive}
            emissiveIntensity={highlightIntensity}
          />
        </mesh>
        {fanOffsets.map((fx, idx) => (
          <FanUnit
            key={idx}
            radius={0.38}
            thickness={0.14}
            position={[fx, -0.18, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            rgbColor={rgbColor}
            rgbEnabled={showRgb}
            rgbIntensity={rgbIntensity}
            quality={quality}
          />
        ))}
      </group>
    </group>
  );
}

export function CpuCoolerModel(props: PartMeshProps) {
  const { descriptor, quality, rgbEnabled, rgbIntensity, highlightEmissive, highlightIntensity } =
    props;

  const layout = useMemo(
    () => getCoolerLayout(descriptor.variant, descriptor.dimensions?.height_mm),
    [descriptor.variant, descriptor.dimensions?.height_mm],
  );
  const showRgb = rgbEnabled && descriptor.rgb.enabled;
  const rgbColor =
    descriptor.rgb.palette?.[0] || descriptor.accentColor || threeTokens.material.emissiveDefault;
  const primary = descriptor.primaryColor || threeTokens.material.mattePlastic;

  if (layout.kind === "water") {
    return (
      <WaterCoolerMesh
        {...props}
        fanCount={layout.fanCount}
        radiatorLength={layout.radiatorLength}
      />
    );
  }

  if (layout.kind === "air_low_profile") {
    return (
      <group name="mesh-cpu-cooler-low-profile">
        {/* Copper base plate */}
        <mesh position={[0, 0, 0.05]}>
          <boxGeometry args={[0.42, 0.42, 0.08]} />
          <meshStandardMaterial
            color={threeTokens.material.copperAccent}
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>
        {/* Low-profile aluminum fin stack */}
        <HeatsinkFins
          width={0.82}
          height={0.82}
          depth={0.22}
          finCount={9}
          axis="y"
          position={[0, 0, 0.2]}
          copperPipes={2}
        />
        {/* Top-down blowing fan */}
        <FanUnit
          radius={0.38}
          thickness={0.14}
          position={[0, 0, 0.38]}
          rgbColor={rgbColor}
          rgbEnabled={showRgb}
          rgbIntensity={rgbIntensity}
          quality={quality}
        />
      </group>
    );
  }

  // Standard air tower (1 or 2 fans depending on height/size)
  const depth = layout.towerDepth;
  return (
    <group name="mesh-cpu-cooler-tower">
      {/* Copper coldplate */}
      <mesh position={[0, 0, 0.06]}>
        <boxGeometry args={[0.42, 0.42, 0.1]} />
        <meshStandardMaterial
          color={threeTokens.material.copperAccent}
          metalness={0.85}
          roughness={0.25}
        />
      </mesh>

      {/* Main brushed aluminum heatsink fin stack */}
      <HeatsinkFins
        width={0.62}
        height={0.88}
        depth={depth * 0.78}
        finCount={12}
        axis="y"
        position={[0, 0, 0.14 + depth * 0.42]}
        color={threeTokens.material.brushedMetal}
        copperPipes={4}
      />

      {/* Top decorative cover plate facing the side glass (+Z) */}
      <ChamferedBox
        size={[0.66, 0.92, 0.07]}
        position={[0, 0, 0.14 + depth * 0.84]}
        color={primary}
        trimColor={descriptor.accentColor || threeTokens.material.brushedMetal}
        metalness={0.55}
        roughness={0.35}
        emissive={highlightEmissive}
        emissiveIntensity={highlightIntensity}
      />

      {/* Optional top RGB trim bar */}
      {showRgb && (
        <mesh position={[0, 0, 0.185 + depth * 0.84]}>
          <boxGeometry args={[0.44, 0.08, 0.02]} />
          <meshStandardMaterial
            color={rgbColor}
            emissive={rgbColor}
            emissiveIntensity={rgbIntensity}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Intake fan mounted on +X side of tower */}
      <FanUnit
        radius={0.42}
        thickness={0.16}
        position={[0.41, 0, 0.14 + depth * 0.45]}
        rotation={[0, Math.PI / 2, 0]}
        rgbColor={rgbColor}
        rgbEnabled={showRgb}
        rgbIntensity={rgbIntensity}
        quality={quality}
      />

      {/* Second push-pull fan for tall dual-fan towers */}
      {layout.fanCount >= 2 && (
        <FanUnit
          radius={0.42}
          thickness={0.16}
          position={[-0.41, 0, 0.14 + depth * 0.45]}
          rotation={[0, -Math.PI / 2, 0]}
          rgbColor={rgbColor}
          rgbEnabled={showRgb}
          rgbIntensity={rgbIntensity}
          quality={quality}
        />
      )}
    </group>
  );
}
