import { describe, expect, it } from "vitest";
import { getCoolerLayout } from "../parts/CpuCoolerModel";
import { PART_REGISTRY } from "../parts/partRegistry";
import { getRamStickOffsets } from "../parts/RamModel";

describe("3D CPU Cooler and RAM procedural models (#24)", () => {
  it("registers cpu_cooler and ram in PART_REGISTRY", () => {
    expect(PART_REGISTRY.cpu_cooler).toBeDefined();
    expect(PART_REGISTRY.ram).toBeDefined();
  });

  it("handles all 4 contract cooler variants (air_tower, air_low_profile, water_240, water_360)", () => {
    const towerSingle = getCoolerLayout("air_tower", 148);
    const towerDual = getCoolerLayout("air_tower", 162);
    const lp = getCoolerLayout("air_low_profile", 55);
    const aio240 = getCoolerLayout("water_240");
    const aio360 = getCoolerLayout("water_360");

    expect(towerSingle.kind).toBe("air_tower");
    expect(towerSingle.fanCount).toBe(1);
    expect(towerDual.fanCount).toBe(2);
    expect(lp.kind).toBe("air_low_profile");
    expect(lp.towerDepth).toBeLessThan(towerSingle.towerDepth);
    expect(aio240.kind).toBe("water");
    expect(aio240.fanCount).toBe(2);
    expect(aio360.fanCount).toBe(3);
    expect(aio360.radiatorLength).toBeGreaterThan(aio240.radiatorLength);
  });

  it("computes non-overlapping stick offsets for 1, 2, and 4 RAM modules", () => {
    expect(getRamStickOffsets(1)).toHaveLength(1);
    expect(getRamStickOffsets(2)).toHaveLength(2);
    expect(getRamStickOffsets(4)).toHaveLength(4);
    const four = getRamStickOffsets(4);
    for (let i = 1; i < four.length; i++) {
      expect(four[i]!).toBeGreaterThan(four[i - 1]!);
    }
  });
});
