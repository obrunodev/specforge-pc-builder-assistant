import { describe, expect, it } from "vitest";
import type { Slot } from "@/contract";
import { getGpuLayout } from "../parts/GpuModel";
import { PART_REGISTRY } from "../parts/partRegistry";

describe("3D GPU, PSU, and Storage procedural models (#25)", () => {
  it("registers all 7 internal hardware slots in PART_REGISTRY", () => {
    const internalSlots: Slot[] = [
      "motherboard",
      "cpu",
      "cpu_cooler",
      "ram",
      "storage",
      "gpu",
      "psu",
    ];
    for (const slot of internalSlots) {
      expect(PART_REGISTRY[slot]).toBeDefined();
    }
  });

  it("scales GPU length proportionally to dimensions.length_mm across single/dual/triple fan variants", () => {
    const single = getGpuLayout("single_fan", 180);
    const dual = getGpuLayout("dual_fan", 250);
    const triple = getGpuLayout("triple_fan", 325);

    expect(single.fanCount).toBe(1);
    expect(dual.fanCount).toBe(2);
    expect(triple.fanCount).toBe(3);

    expect(single.length).toBeCloseTo(1.8, 2);
    expect(dual.length).toBeCloseTo(2.5, 2);
    expect(triple.length).toBeCloseTo(3.25, 2);
    expect(triple.length).toBeGreaterThan(dual.length);
    expect(dual.length).toBeGreaterThan(single.length);
  });
});
