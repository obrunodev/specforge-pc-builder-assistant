"use client";

import type { ThreeElements } from "@react-three/fiber";

export interface ChamferedBoxProps {
  size: readonly [number, number, number];
  position?: readonly [number, number, number];
  rotation?: readonly [number, number, number];
  color: string;
  trimColor?: string;
  metalness?: number;
  roughness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

/**
 * Stylized chamfered hardware volume built procedurally with a core box and inset bevel plates.
 * Zero external geometry files and minimal triangle budget.
 */
export function ChamferedBox({
  size,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  color,
  trimColor,
  metalness = 0.45,
  roughness = 0.42,
  emissive = "#000000",
  emissiveIntensity = 0,
  castShadow = false,
  receiveShadow = true,
}: ChamferedBoxProps) {
  const [w, h, d] = size;
  const bevel = Math.min(w, h, d) * 0.08;
  const groupProps: ThreeElements["group"] = {
    position: [position[0], position[1], position[2]],
    rotation: [rotation[0], rotation[1], rotation[2]],
  };

  return (
    <group {...groupProps}>
      <mesh castShadow={castShadow} receiveShadow={receiveShadow}>
        <boxGeometry args={[w - bevel, h - bevel, d]} />
        <meshStandardMaterial
          color={color}
          metalness={metalness}
          roughness={roughness}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      <mesh castShadow={castShadow} receiveShadow={receiveShadow}>
        <boxGeometry args={[w, h - bevel * 2, d - bevel]} />
        <meshStandardMaterial
          color={trimColor ?? color}
          metalness={metalness + 0.1}
          roughness={Math.max(0.2, roughness - 0.06)}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
    </group>
  );
}
