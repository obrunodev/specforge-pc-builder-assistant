"use client";

import { useMemo } from "react";
import { HeatsinkFins } from "../geometry";
import { threeTokens } from "../tokens";
import type { PartMeshProps } from "./PartModel";

export interface MotherboardDimensions {
  width: number;
  height: number;
  dimmSlots: number;
  pcieSlots: number;
}

export function getMotherboardDimensions(variant: string): MotherboardDimensions {
  switch (variant) {
    case "itx":
      return { width: 1.72, height: 1.72, dimmSlots: 2, pcieSlots: 1 };
    case "matx":
      return { width: 2.34, height: 2.36, dimmSlots: 4, pcieSlots: 2 };
    case "atx":
    default:
      return { width: 2.42, height: 2.98, dimmSlots: 4, pcieSlots: 3 };
  }
}

export function MotherboardModel({
  descriptor,
  rgbEnabled,
  rgbIntensity,
  highlightEmissive,
  highlightIntensity,
}: PartMeshProps) {
  const dims = useMemo(() => getMotherboardDimensions(descriptor.variant), [descriptor.variant]);
  const pcbColor = descriptor.primaryColor || threeTokens.material.pcbDark;
  const accent = descriptor.accentColor || threeTokens.material.emissiveDefault;
  const showRgb = rgbEnabled && descriptor.rgb.enabled;

  const dimmOffsets = useMemo(() => {
    const startX = dims.width * 0.12;
    return Array.from({ length: dims.dimmSlots }, (_, idx) => startX + idx * 0.13);
  }, [dims.dimmSlots, dims.width]);

  const pcieOffsets = useMemo(
    () => Array.from({ length: dims.pcieSlots }, (_, idx) => -dims.height * 0.16 - idx * 0.34),
    [dims.height, dims.pcieSlots],
  );

  return (
    <group name="mesh-motherboard">
      {/* Main PCB board */}
      <mesh receiveShadow>
        <boxGeometry args={[dims.width, dims.height, 0.045]} />
        <meshStandardMaterial
          color={pcbColor}
          metalness={0.18}
          roughness={0.68}
          emissive={highlightEmissive}
          emissiveIntensity={highlightIntensity}
        />
      </mesh>

      {/* Rear I/O shield shroud (left edge) */}
      <mesh position={[-dims.width / 2 + 0.2, dims.height * 0.24, 0.12]}>
        <boxGeometry args={[0.34, dims.height * 0.36, 0.2]} />
        <meshStandardMaterial
          color={threeTokens.material.mattePlastic}
          metalness={0.32}
          roughness={0.48}
        />
      </mesh>

      {/* Left & Top VRM Heatsinks */}
      <HeatsinkFins
        width={0.22}
        height={dims.height * 0.28}
        depth={0.14}
        finCount={8}
        axis="y"
        position={[-dims.width * 0.3, dims.height * 0.18, 0.09]}
        color={threeTokens.material.brushedMetal}
      />
      <HeatsinkFins
        width={dims.width * 0.4}
        height={0.2}
        depth={0.14}
        finCount={10}
        axis="x"
        position={[-dims.width * 0.04, dims.height * 0.38, 0.09]}
        color={threeTokens.material.brushedMetal}
      />

      {/* CPU Socket retention plate */}
      <mesh position={[-dims.width * 0.06, dims.height * 0.15, 0.036]}>
        <boxGeometry args={[0.52, 0.52, 0.03]} />
        <meshStandardMaterial
          color={threeTokens.material.brushedMetal}
          metalness={0.78}
          roughness={0.32}
        />
      </mesh>
      <mesh position={[-dims.width * 0.06, dims.height * 0.15, 0.052]}>
        <boxGeometry args={[0.42, 0.42, 0.015]} />
        <meshStandardMaterial
          color={threeTokens.material.caseInterior}
          metalness={0.2}
          roughness={0.75}
        />
      </mesh>

      {/* RAM DIMM slots */}
      {dimmOffsets.map((xPos, idx) => (
        <mesh key={`dimm-${idx}`} position={[xPos, dims.height * 0.15, 0.052]}>
          <boxGeometry args={[0.06, 0.92, 0.06]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? threeTokens.material.mattePlastic : accent}
            metalness={0.25}
            roughness={0.6}
          />
        </mesh>
      ))}

      {/* Reinforced PCIe x16 slots */}
      {pcieOffsets.map((yPos, idx) => (
        <mesh key={`pcie-${idx}`} position={[-dims.width * 0.12, yPos, 0.055]}>
          <boxGeometry args={[1.08, 0.09, 0.075]} />
          <meshStandardMaterial
            color={
              idx === 0 ? threeTokens.material.brushedMetal : threeTokens.material.mattePlastic
            }
            metalness={idx === 0 ? 0.8 : 0.25}
            roughness={0.32}
          />
        </mesh>
      ))}

      {/* Primary M.2 NVMe mounting rail */}
      <mesh position={[-dims.width * 0.05, -dims.height * 0.04, 0.042]}>
        <boxGeometry args={[0.84, 0.22, 0.03]} />
        <meshStandardMaterial
          color={threeTokens.material.caseInterior}
          metalness={0.45}
          roughness={0.5}
        />
      </mesh>

      {/* Chipset heatsink block (bottom right) */}
      <mesh position={[dims.width * 0.26, -dims.height * 0.26, 0.075]}>
        <boxGeometry args={[0.62, 0.52, 0.1]} />
        <meshStandardMaterial
          color={threeTokens.material.mattePlastic}
          metalness={0.55}
          roughness={0.38}
        />
      </mesh>
      {/* Chipset accent stripe */}
      <mesh position={[dims.width * 0.26, -dims.height * 0.26, 0.13]}>
        <boxGeometry args={[0.48, 0.07, 0.015]} />
        <meshStandardMaterial
          color={accent}
          emissive={showRgb ? accent : "#000000"}
          emissiveIntensity={showRgb ? rgbIntensity : 0}
          toneMapped={false}
        />
      </mesh>

      {/* 24-pin ATX header block */}
      <mesh position={[dims.width / 2 - 0.12, dims.height * 0.12, 0.07]}>
        <boxGeometry args={[0.12, 0.56, 0.1]} />
        <meshStandardMaterial
          color={threeTokens.material.mattePlastic}
          metalness={0.15}
          roughness={0.75}
        />
      </mesh>

      {/* Subtle right-edge RGB glow strip */}
      {showRgb && (
        <mesh position={[dims.width / 2 - 0.01, -dims.height * 0.08, 0.02]}>
          <boxGeometry args={[0.025, dims.height * 0.65, 0.03]} />
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={rgbIntensity * 0.85}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}
