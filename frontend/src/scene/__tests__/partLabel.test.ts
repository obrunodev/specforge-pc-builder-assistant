import { describe, expect, it } from "vitest";
import { CANONICAL_ASSEMBLY_ORDER } from "@/contract";
import { shouldShowPartLabel } from "../parts/PartLabel";
import { getSlotMountPoint } from "../slots";

describe("Floating 3D PartLabel visibility and layout (#27)", () => {
  it("shows only the active part during assembly", () => {
    expect(
      shouldShowPartLabel({
        slot: "gpu",
        status: "assembling",
        activeAssemblySlot: "gpu",
        selectedSlot: null,
        hoveredSlot: null,
        showAllLabels: false,
      }),
    ).toBe(true);

    expect(
      shouldShowPartLabel({
        slot: "ram",
        status: "assembling",
        activeAssemblySlot: "gpu",
        selectedSlot: null,
        hoveredSlot: "ram",
        showAllLabels: true,
      }),
    ).toBe(false);
  });

  it("hides labels in overview once ready unless hovered, selected, or showAllLabels is enabled", () => {
    expect(
      shouldShowPartLabel({
        slot: "cpu",
        status: "ready",
        activeAssemblySlot: null,
        selectedSlot: null,
        hoveredSlot: null,
        showAllLabels: false,
      }),
    ).toBe(false);

    expect(
      shouldShowPartLabel({
        slot: "cpu",
        status: "ready",
        activeAssemblySlot: null,
        selectedSlot: "cpu",
        hoveredSlot: null,
        showAllLabels: false,
      }),
    ).toBe(true);

    expect(
      shouldShowPartLabel({
        slot: "cpu",
        status: "ready",
        activeAssemblySlot: null,
        selectedSlot: null,
        hoveredSlot: "cpu",
        showAllLabels: false,
      }),
    ).toBe(true);

    expect(
      shouldShowPartLabel({
        slot: "cpu",
        status: "ready",
        activeAssemblySlot: null,
        selectedSlot: null,
        hoveredSlot: null,
        showAllLabels: true,
      }),
    ).toBe(true);
  });

  it("gives all 8 slots spatially separated world label anchor points to prevent overlap", () => {
    const anchors = CANONICAL_ASSEMBLY_ORDER.map((slot) => {
      const mp = getSlotMountPoint(slot, "mid_tower_glass");
      return {
        slot,
        x: mp.finalPosition[0] + mp.labelOffset[0],
        y: mp.finalPosition[1] + mp.labelOffset[1],
        z: mp.finalPosition[2] + mp.labelOffset[2],
      };
    });

    for (let i = 0; i < anchors.length; i++) {
      for (let j = i + 1; j < anchors.length; j++) {
        const a = anchors[i]!;
        const b = anchors[j]!;
        const dist = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
        expect(dist).toBeGreaterThan(0.35);
      }
    }
  });
});
