"use client";

import { ChamferedBox } from "../geometry";
import { threeTokens } from "../tokens";
import type { PartMeshProps } from "./PartModel";

export type StorageVariant = "m2" | "sata_2_5";

export function StorageModel({ descriptor, highlightEmissive, highlightIntensity }: PartMeshProps) {
  const isSata = descriptor.variant === "sata_2_5";
  const bodyColor = descriptor.primaryColor || threeTokens.material.pcbDark;
  const accent = descriptor.accentColor || threeTokens.material.emissiveDefault;

  if (isSata) {
    // Mounted neatly in the 2.5" side bay to the right of the motherboard tray
    return (
      <group name="mesh-storage-sata" position={[1.38, 0.06, -0.02]}>
        <ChamferedBox
          size={[0.7, 1.0, 0.085]}
          color={bodyColor}
          trimColor={threeTokens.material.brushedMetal}
          metalness={0.62}
          roughness={0.34}
          emissive={highlightEmissive}
          emissiveIntensity={highlightIntensity}
        />
        {/* Metallic SSD front branding band */}
        <mesh position={[0, 0.12, 0.048]}>
          <boxGeometry args={[0.52, 0.22, 0.012]} />
          <meshStandardMaterial color={accent} metalness={0.65} roughness={0.32} />
        </mesh>
        {/* SATA power + data bottom edge connector block */}
        <mesh position={[-0.08, -0.52, 0]}>
          <boxGeometry args={[0.38, 0.06, 0.05]} />
          <meshStandardMaterial
            color={threeTokens.material.caseInterior}
            roughness={0.75}
            metalness={0.2}
          />
        </mesh>
      </group>
    );
  }

  // Standard M.2 2280 NVMe stick seated flat on motherboard M.2 slot
  return (
    <group name="mesh-storage-m2">
      {/* PCB stick */}
      <mesh>
        <boxGeometry args={[0.8, 0.22, 0.028]} />
        <meshStandardMaterial
          color={bodyColor}
          metalness={0.25}
          roughness={0.6}
          emissive={highlightEmissive}
          emissiveIntensity={highlightIntensity}
        />
      </mesh>
      {/* Brushed aluminum NVMe heatsink label */}
      <mesh position={[0.02, 0, 0.022]}>
        <boxGeometry args={[0.66, 0.19, 0.022]} />
        <meshStandardMaterial
          color={threeTokens.material.brushedMetal}
          metalness={0.78}
          roughness={0.3}
        />
      </mesh>
      {/* Accent thermal stripe */}
      <mesh position={[0.04, 0, 0.036]}>
        <boxGeometry args={[0.48, 0.045, 0.008]} />
        <meshStandardMaterial color={accent} metalness={0.5} roughness={0.35} />
      </mesh>
      {/* Gold M-key contact pins (-X edge) */}
      <mesh position={[-0.39, 0, 0]}>
        <boxGeometry args={[0.04, 0.18, 0.032]} />
        <meshStandardMaterial color="#D97706" metalness={0.88} roughness={0.24} />
      </mesh>
      {/* Retention screw (+X edge) */}
      <mesh position={[0.38, 0, 0.028]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.024, 0.024, 0.03, 12]} />
        <meshStandardMaterial
          color={threeTokens.material.brushedMetal}
          metalness={0.85}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}
