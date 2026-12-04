import { describe, expect, it } from "vitest";
import { CANONICAL_ASSEMBLY_ORDER } from "@/contract";
import { getCpuPlatformStyle } from "../parts/CpuModel";
import { getMotherboardDimensions } from "../parts/MotherboardModel";
import { PART_REGISTRY, resolvePartComponent } from "../parts/partRegistry";
import { getSlotMountPoint, SLOT_MOUNT_POINTS } from "../slots";

describe("3D parts foundation, mount points, motherboard, and CPU (#23)", () => {
  it("defines complete mount points for all 8 slots including screwPoints, cableAnchors, and compact adjustment", () => {
    for (const slot of CANONICAL_ASSEMBLY_ORDER) {
      const mid = getSlotMountPoint(slot, "mid_tower_glass");
      const compact = getSlotMountPoint(slot, "compact_glass");
      expect(mid.slot).toBe(slot);
      expect(mid.finalPosition).toHaveLength(3);
      expect(mid.entryOffset).toHaveLength(3);
      expect(mid.labelOffset).toHaveLength(3);
      expect(Array.isArray(mid.screwPoints)).toBe(true);
      expect(Array.isArray(mid.cableAnchors)).toBe(true);
      if (slot !== "case") {
        expect(compact.finalPosition[1]).toBeLessThan(mid.finalPosition[1]);
      }
    }
    expect(SLOT_MOUNT_POINTS.motherboard.screwPoints.length).toBeGreaterThanOrEqual(4);
    expect(SLOT_MOUNT_POINTS.motherboard.cableAnchors.length).toBeGreaterThanOrEqual(2);
  });

  it("registers motherboard and cpu in PART_REGISTRY and resolves safe component for every slot", () => {
    expect(PART_REGISTRY.motherboard).toBeDefined();
    expect(PART_REGISTRY.cpu).toBeDefined();
    for (const slot of CANONICAL_ASSEMBLY_ORDER) {
      expect(resolvePartComponent(slot)).toBeTypeOf("function");
    }
  });

  it("computes distinct motherboard dimensions for atx, matx, and itx", () => {
    const atx = getMotherboardDimensions("atx");
    const matx = getMotherboardDimensions("matx");
    const itx = getMotherboardDimensions("itx");

    expect(atx.height).toBeGreaterThan(matx.height);
    expect(matx.height).toBeGreaterThan(itx.height);
    expect(itx.dimmSlots).toBe(2);
    expect(atx.dimmSlots).toBe(4);
  });

  it("differentiates CPU platform styling for AM4, AM5, LGA1700, and LGA2011-3", () => {
    const am5 = getCpuPlatformStyle("AM5");
    const am4 = getCpuPlatformStyle("AM4");
    const lga1700 = getCpuPlatformStyle("LGA1700");
    const xeon = getCpuPlatformStyle("LGA2011-3");

    expect(am5.notchedIhs).toBe(true);
    expect(am4.notchedIhs).toBe(false);
    expect(lga1700.height).toBeGreaterThan(lga1700.width);
    expect(xeon.width).toBeGreaterThan(am4.width);
  });
});
