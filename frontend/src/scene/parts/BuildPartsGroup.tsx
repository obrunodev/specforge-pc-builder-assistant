"use client";

import type { ReactNode, RefObject } from "react";
import type { Group } from "three";
import type { Slot } from "@/contract";
import { useBuildStore, useSceneStore } from "@/stores";
import { getSlotMountPoint } from "../slots";
import { PartModel, resolveHighlightState } from "./PartModel";
import { PartMeshRenderer } from "./partRegistry";

const INTERNAL_SLOTS: readonly Slot[] = [
  "motherboard",
  "cpu",
  "cpu_cooler",
  "ram",
  "storage",
  "gpu",
  "psu",
] as const;

export interface BuildPartsGroupProps {
  /** Optional map of refs per slot used by assemblyDirector (#26) to animate entries */
  slotRefs?: Partial<Record<Slot, RefObject<Group | null>>>;
  /** Optional slot currently pulsing after snapping into place */
  pulsingSlot?: Slot | null;
  /** Optional render prop to attach floating 3D labels (#27) per slot */
  renderSlotAddon?: (slot: Slot) => ReactNode;
}

export function BuildPartsGroup({
  slotRefs,
  pulsingSlot = null,
  renderSlotAddon,
}: BuildPartsGroupProps) {
  const sceneDescriptor = useBuildStore((s) => s.sceneDescriptor);
  const mountedSlots = useBuildStore((s) => s.mountedSlots);
  const selectedSlot = useBuildStore((s) => s.selectedSlot);
  const hoveredSlot = useBuildStore((s) => s.hoveredSlot);
  const selectPart = useBuildStore((s) => s.selectPart);
  const hoverPart = useBuildStore((s) => s.hoverPart);

  const resolvedQuality = useSceneStore((s) => s.resolvedQuality);
  const rgbEnabled = useSceneStore((s) => s.rgbEnabled);
  const focusSlot = useSceneStore((s) => s.focusSlot);

  if (!sceneDescriptor) return null;

  return (
    <group name="specforge-build-parts">
      {INTERNAL_SLOTS.map((slot) => {
        const descriptor = sceneDescriptor.parts[slot];
        if (!descriptor) return null;

        const isMounted = mountedSlots.includes(slot);
        const mountPoint = getSlotMountPoint(slot, sceneDescriptor.caseVariant);
        const isSelected = selectedSlot === slot;
        const isHovered = hoveredSlot === slot;
        const isPulsing = pulsingSlot === slot;
        const highlight = resolveHighlightState(descriptor, isSelected, isHovered, isPulsing);

        return (
          <PartModel
            key={`${slot}-${descriptor.partId}`}
            descriptor={descriptor}
            position={mountPoint.finalPosition}
            visible={isMounted || isPulsing}
            selected={isSelected}
            hovered={isHovered}
            pulsing={isPulsing}
            groupRef={slotRefs?.[slot]}
            onSelect={() => {
              selectPart(slot);
              focusSlot(slot);
            }}
            onHoverChange={(hovered) => {
              hoverPart(hovered ? slot : null);
            }}
          >
            <PartMeshRenderer
              descriptor={descriptor}
              quality={resolvedQuality}
              caseVariant={sceneDescriptor.caseVariant}
              rgbEnabled={rgbEnabled}
              rgbIntensity={sceneDescriptor.rgbIntensity}
              highlightEmissive={highlight.emissive}
              highlightIntensity={highlight.intensity}
            />
            {renderSlotAddon?.(slot)}
          </PartModel>
        );
      })}
    </group>
  );
}
