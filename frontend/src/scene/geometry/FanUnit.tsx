"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group } from "three";
import { prefersReducedMotion } from "@/animation/gsapHelpers";
import { threeTokens, type QualityLevel } from "../tokens";

export interface FanUnitProps {
  radius?: number;
  thickness?: number;
  position?: readonly [number, number, number];
  rotation?: readonly [number, number, number];
  frameColor?: string;
  bladeColor?: string;
  rgbColor?: string;
  rgbEnabled?: boolean;
  rgbIntensity?: number;
  quality?: QualityLevel;
  spinSpeed?: number;
}

/**
 * Reusable stylized PC fan with housing ring, angled blades, optional RGB halo,
 * and gentle rotation (automatically disabled in `low` quality or prefers-reduced-motion).
 */
export function FanUnit({
  radius = 0.46,
  thickness = 0.16,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  frameColor = threeTokens.material.mattePlastic,
  bladeColor = threeTokens.material.brushedMetal,
  rgbColor = threeTokens.material.emissiveDefault,
  rgbEnabled = false,
  rgbIntensity = 0.9,
  quality = "medium",
  spinSpeed = 2.8,
}: FanUnitProps) {
  const rotorRef = useRef<Group | null>(null);
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);

  useFrame((_, delta) => {
    if (!rotorRef.current || quality === "low" || reducedMotion) return;
    rotorRef.current.rotation.z -= delta * spinSpeed;
  });

  const blades = useMemo(() => Array.from({ length: 7 }, (_, i) => (i * Math.PI * 2) / 7), []);

  return (
    <group
      position={[position[0], position[1], position[2]]}
      rotation={[rotation[0], rotation[1], rotation[2]]}
    >
      {/* Square outer shroud */}
      <mesh>
        <boxGeometry args={[radius * 2.08, radius * 2.08, thickness]} />
        <meshStandardMaterial color={frameColor} metalness={0.2} roughness={0.68} />
      </mesh>

      {/* Circular inner ring / optional RGB diffuser */}
      <mesh position={[0, 0, thickness / 2 + 0.004]}>
        <ringGeometry args={[radius * 0.82, radius * 0.94, 24]} />
        <meshStandardMaterial
          color={rgbEnabled ? rgbColor : threeTokens.material.caseInterior}
          emissive={rgbEnabled ? rgbColor : "#000000"}
          emissiveIntensity={rgbEnabled ? rgbIntensity : 0}
          toneMapped={false}
          roughness={0.3}
        />
      </mesh>

      {/* Spinning rotor hub + 7 stylized blades */}
      <group ref={rotorRef} position={[0, 0, thickness * 0.12]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius * 0.28, radius * 0.28, thickness * 0.75, 16]} />
          <meshStandardMaterial color={frameColor} metalness={0.35} roughness={0.45} />
        </mesh>
        {blades.map((angle, idx) => (
          <group key={idx} rotation={[0, 0, angle]}>
            <mesh position={[radius * 0.5, 0, 0]} rotation={[0.45, 0, 0]}>
              <boxGeometry args={[radius * 0.56, radius * 0.22, 0.018]} />
              <meshStandardMaterial color={bladeColor} metalness={0.45} roughness={0.45} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
