"use client";

import type { ReactNode, RefObject } from "react";
import type { Group } from "three";
import type { ScenePartDescriptor } from "@/stores";
import type { CaseVariant } from "../CaseModel";
import { threeTokens, type QualityLevel } from "../tokens";

export interface PartMeshProps {
  descriptor: ScenePartDescriptor;
  quality: QualityLevel;
  caseVariant: CaseVariant;
  rgbEnabled: boolean;
  rgbIntensity: number;
  highlightEmissive: string;
  highlightIntensity: number;
}

export interface PartModelProps {
  descriptor: ScenePartDescriptor;
  position: readonly [number, number, number];
  visible?: boolean;
  selected?: boolean;
  hovered?: boolean;
  pulsing?: boolean;
  groupRef?: RefObject<Group | null>;
  onSelect?: () => void;
  onHoverChange?: (hovered: boolean) => void;
  children: ReactNode;
}

/**
 * Base interactive wrapper for all procedural 3D hardware parts.
 * Handles world placement, pointer hover/click selection, and visual state cues.
 */
export function PartModel({
  descriptor,
  position,
  visible = true,
  selected = false,
  hovered = false,
  pulsing = false,
  groupRef,
  onSelect,
  onHoverChange,
  children,
}: PartModelProps) {
  return (
    <group
      ref={groupRef}
      name={`part-${descriptor.slot}`}
      position={[position[0], position[1], position[2]]}
      visible={visible}
      onClick={(e) => {
        if (!onSelect) return;
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        if (!onHoverChange) return;
        e.stopPropagation();
        onHoverChange(true);
        if (typeof document !== "undefined") {
          document.body.style.cursor = "pointer";
        }
      }}
      onPointerOut={() => {
        onHoverChange?.(false);
        if (typeof document !== "undefined") {
          document.body.style.cursor = "auto";
        }
      }}
    >
      {children}

      {/* Subtle selection / confirmation halo ring when selected, hovered, or pulsing */}
      {(selected || hovered || pulsing) && (
        <mesh position={[0, 0, 0.25]}>
          <ringGeometry args={[0.38, 0.42, 28]} />
          <meshBasicMaterial
            color={
              descriptor.hasAlert && descriptor.alertSeverity === "critical"
                ? "#F43F5E"
                : threeTokens.material.emissiveDefault
            }
            transparent
            opacity={pulsing ? 0.85 : selected ? 0.6 : 0.35}
          />
        </mesh>
      )}
    </group>
  );
}

export function resolveHighlightState(
  descriptor: ScenePartDescriptor,
  selected: boolean,
  hovered: boolean,
  pulsing: boolean,
): { emissive: string; intensity: number } {
  if (pulsing) {
    return { emissive: threeTokens.material.emissiveDefault, intensity: 0.65 };
  }
  if (selected) {
    return { emissive: threeTokens.material.emissiveDefault, intensity: 0.28 };
  }
  if (hovered) {
    return { emissive: threeTokens.material.emissiveDefault, intensity: 0.16 };
  }
  if (descriptor.hasAlert && descriptor.alertSeverity === "critical") {
    return { emissive: "#F43F5E", intensity: 0.14 };
  }
  return { emissive: "#000000", intensity: 0 };
}
