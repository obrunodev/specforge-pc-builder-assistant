"use client";

import { ChamferedBox, FanUnit, VentGrill } from "../geometry";
import { threeTokens } from "../tokens";
import type { PartMeshProps } from "./PartModel";

export type PsuVariant = "standard" | "modular";

export function PsuModel({
  descriptor,
  quality,
  highlightEmissive,
  highlightIntensity,
}: PartMeshProps) {
  const isModular = descriptor.variant === "modular";
  const bodyColor = descriptor.primaryColor || threeTokens.material.mattePlastic;
  const accent = descriptor.accentColor || threeTokens.material.brushedMetal;

  const W = 1.52;
  const H = 0.84;
  const D = 1.38;

  return (
    <group name="mesh-psu">
      {/* Main PSU steel enclosure */}
      <ChamferedBox
        size={[W, H, D]}
        color={bodyColor}
        trimColor={threeTokens.material.caseFrame}
        metalness={0.45}
        roughness={0.48}
        emissive={highlightEmissive}
        emissiveIntensity={highlightIntensity}
        castShadow={quality === "high"}
      />

      {/* Side branding label plate facing viewer (+Z) */}
      <mesh position={[0, 0, D / 2 + 0.008]}>
        <boxGeometry args={[W * 0.72, H * 0.44, 0.015]} />
        <meshStandardMaterial
          color={threeTokens.material.caseInterior}
          metalness={0.35}
          roughness={0.55}
        />
      </mesh>
      <mesh position={[0, 0.06, D / 2 + 0.018]}>
        <boxGeometry args={[W * 0.56, 0.065, 0.012]} />
        <meshStandardMaterial color={accent} metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Rear exhaust ventilation grill + AC power socket (-X) */}
      <VentGrill
        width={D * 0.52}
        height={H * 0.62}
        slats={6}
        position={[-W / 2 - 0.01, 0, -0.18]}
        rotation={[0, -Math.PI / 2, 0]}
      />
      {/* AC C14 inlet socket */}
      <mesh position={[-W / 2 - 0.015, -0.08, 0.36]}>
        <boxGeometry args={[0.03, 0.22, 0.3]} />
        <meshStandardMaterial
          color={threeTokens.material.caseInterior}
          metalness={0.2}
          roughness={0.75}
        />
      </mesh>
      {/* Power rocker switch */}
      <mesh position={[-W / 2 - 0.018, 0.16, 0.36]}>
        <boxGeometry args={[0.04, 0.14, 0.12]} />
        <meshStandardMaterial color="#EF4444" roughness={0.5} />
      </mesh>

      {/* Top/Bottom cooling fan */}
      <FanUnit
        radius={0.52}
        thickness={0.05}
        position={[0, H / 2 + 0.01, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        quality={quality}
        spinSpeed={1.8}
      />

      {/* Inner cable exit (+X face): Modular socket panel vs fixed non-modular grommet */}
      {isModular ? (
        <group position={[W / 2 + 0.015, 0, 0]}>
          {/* Modular connector grid sockets */}
          {[
            [-0.18, -0.36, 0.34, 0.18],
            [0.16, -0.36, 0.24, 0.18],
            [-0.18, 0.08, 0.26, 0.18],
            [0.16, 0.08, 0.26, 0.18],
            [-0.18, 0.4, 0.22, 0.16],
            [0.16, 0.4, 0.22, 0.16],
          ].map(([y, z, dz, dy], idx) => (
            <mesh key={idx} position={[0, y!, z!]}>
              <boxGeometry args={[0.04, dy!, dz!]} />
              <meshStandardMaterial
                color={idx < 2 ? accent : threeTokens.material.caseInterior}
                metalness={0.45}
                roughness={0.5}
              />
            </mesh>
          ))}
        </group>
      ) : (
        /* Fixed non-modular braided cable exit collar */
        <mesh position={[W / 2 + 0.06, -0.1, -0.25]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.16, 0.14, 12]} />
          <meshStandardMaterial
            color={threeTokens.material.caseInterior}
            roughness={0.82}
            metalness={0.1}
          />
        </mesh>
      )}
    </group>
  );
}
