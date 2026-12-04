"use client";

import { useMemo } from "react";
import { threeTokens } from "../tokens";

export interface HeatsinkFinsProps {
  width: number;
  height: number;
  depth: number;
  finCount?: number;
  axis?: "x" | "y";
  position?: readonly [number, number, number];
  color?: string;
  copperPipes?: number;
}

/**
 * Reusable procedural array of brushed-metal heatsink fins with optional copper heatpipe tips.
 */
export function HeatsinkFins({
  width,
  height,
  depth,
  finCount = 10,
  axis = "y",
  position = [0, 0, 0],
  color = threeTokens.material.brushedMetal,
  copperPipes = 0,
}: HeatsinkFinsProps) {
  const offsets = useMemo(() => {
    const span = axis === "y" ? height : width;
    const count = Math.max(2, finCount);
    const step = span / (count - 1);
    return Array.from({ length: count }, (_, idx) => -span / 2 + idx * step);
  }, [axis, finCount, height, width]);

  const pipeOffsets = useMemo(() => {
    if (copperPipes <= 0) return [];
    const span = width * 0.65;
    if (copperPipes === 1) return [0];
    const step = span / (copperPipes - 1);
    return Array.from({ length: copperPipes }, (_, idx) => -span / 2 + idx * step);
  }, [copperPipes, width]);

  return (
    <group position={[position[0], position[1], position[2]]}>
      {offsets.map((offset, idx) => (
        <mesh key={idx} position={axis === "y" ? [0, offset, 0] : [offset, 0, 0]}>
          <boxGeometry args={axis === "y" ? [width, 0.018, depth] : [0.018, height, depth]} />
          <meshStandardMaterial color={color} metalness={0.78} roughness={0.3} />
        </mesh>
      ))}
      {pipeOffsets.map((px, idx) => (
        <mesh key={`pipe-${idx}`} position={[px, 0, depth * 0.15]}>
          <cylinderGeometry args={[0.022, 0.022, height + 0.06, 8]} />
          <meshStandardMaterial
            color={threeTokens.material.copperAccent}
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>
      ))}
    </group>
  );
}
