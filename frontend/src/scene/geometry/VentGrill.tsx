"use client";

import { useMemo } from "react";
import { threeTokens } from "../tokens";

export interface VentGrillProps {
  width: number;
  height: number;
  slats?: number;
  position?: readonly [number, number, number];
  rotation?: readonly [number, number, number];
  color?: string;
}

/**
 * Stylized ventilation grill used on PSU faces, radiator cores, and case panels.
 */
export function VentGrill({
  width,
  height,
  slats = 7,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  color = threeTokens.material.caseInterior,
}: VentGrillProps) {
  const offsets = useMemo(() => {
    const count = Math.max(2, slats);
    const step = height / (count + 1);
    return Array.from({ length: count }, (_, idx) => -height / 2 + step * (idx + 1));
  }, [height, slats]);

  return (
    <group
      position={[position[0], position[1], position[2]]}
      rotation={[rotation[0], rotation[1], rotation[2]]}
    >
      {offsets.map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]}>
          <boxGeometry args={[width, 0.025, 0.02]} />
          <meshStandardMaterial color={color} metalness={0.5} roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}
