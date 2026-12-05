"use client";

import { Html } from "@react-three/drei";
import { PRICE_BAND_LABELS } from "@/components/ui/Chip";
import type { Slot } from "@/contract";
import { SLOT_LABELS_PT, type BuildStatus, type ScenePartDescriptor } from "@/stores";
import type { Vec3 } from "../slots";

export interface PartLabelVisibilityInput {
  slot: Slot;
  status: BuildStatus;
  activeAssemblySlot: Slot | null;
  selectedSlot: Slot | null;
  hoveredSlot: Slot | null;
  showAllLabels: boolean;
}

/**
 * Determines whether a slot's floating 3D label should be rendered:
 * - During active assembly: only the part currently being installed.
 * - Once mounted/ready: when hovered, selected, or when the global "Mostrar etiquetas" toggle is on.
 */
export function shouldShowPartLabel({
  slot,
  status,
  activeAssemblySlot,
  selectedSlot,
  hoveredSlot,
  showAllLabels,
}: PartLabelVisibilityInput): boolean {
  if (status === "assembling") {
    return activeAssemblySlot === slot;
  }
  if (status !== "ready") {
    return false;
  }
  return showAllLabels || selectedSlot === slot || hoveredSlot === slot;
}

export interface PartLabelProps {
  descriptor: ScenePartDescriptor;
  offset: Vec3;
  selected?: boolean;
  onSelect: () => void;
}

export function PartLabel({ descriptor, offset, selected = false, onSelect }: PartLabelProps) {
  const borderClass =
    descriptor.hasAlert && descriptor.alertSeverity === "critical"
      ? "border-status-danger"
      : descriptor.hasAlert && descriptor.alertSeverity === "warning"
        ? "border-status-warning"
        : selected
          ? "border-accent"
          : "border-border-subtle";

  return (
    <Html
      position={[offset[0], offset[1], offset[2]]}
      center
      occlude
      distanceFactor={6.2}
      zIndexRange={[10, 0]}
    >
      <div aria-hidden="true" className="pointer-events-auto select-none">
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          className={`sf-glass rounded-sf-md flex max-w-[13rem] min-w-[9.5rem] flex-col gap-0.5 border px-2.5 py-1.5 text-left shadow-md transition-transform hover:scale-[1.03] ${borderClass}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-fg-muted text-[10px] font-semibold tracking-wide uppercase">
              {SLOT_LABELS_PT[descriptor.slot]}
            </span>
            <div className="flex items-center gap-1">
              <span className="bg-elevated text-fg-secondary rounded-sf-full px-1.5 py-0.5 font-mono text-[9px]">
                {PRICE_BAND_LABELS[descriptor.priceBand]}
              </span>
              {descriptor.hasAlert && (
                <span
                  title="Slot com alerta"
                  className={
                    descriptor.alertSeverity === "critical"
                      ? "bg-status-danger-bg text-status-danger rounded-sf-full px-1 font-mono text-[10px] font-bold"
                      : "bg-status-warning-bg text-status-warning rounded-sf-full px-1 font-mono text-[10px] font-bold"
                  }
                >
                  !
                </span>
              )}
            </div>
          </div>

          <span className="text-fg-primary truncate font-mono text-[11px] font-medium">
            {descriptor.name}
          </span>
        </button>
      </div>
    </Html>
  );
}
