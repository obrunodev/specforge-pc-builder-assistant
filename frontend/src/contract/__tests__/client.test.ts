import { describe, expect, it, vi } from "vitest";
import { createSpecForgeClient } from "../client";
import { FIXTURE_BUILDS, FIXTURE_INTAKES } from "../fixtures";
import {
  CANONICAL_ASSEMBLY_ORDER,
  isContractMajorCompatible,
  warnIfContractMismatch,
} from "../index";

describe("SpecForge contract & fixtures mode", () => {
  it("works completely offline in fixtures mode without backend", async () => {
    const client = createSpecForgeClient({ useFixtures: true });

    const health = await client.getHealth();
    expect(health.status).toBe("ok");

    const options = await client.getIntakeOptions();
    expect(options.risk_tiers).toHaveLength(3);
    expect(options.price_bands).toHaveLength(4);

    const interpreted = await client.interpretIntake(
      "Quero gastar 5 mil pra jogar CS2 sem dor de cabeça",
    );
    expect(interpreted.suggested_intake.risk_tier).toBe("zero_headache");
    expect(interpreted.matched_targets).toContain("cs2");

    const rec = await client.createRecommendation(FIXTURE_INTAKES[0]!);
    expect(rec.parts).toHaveLength(8);
    expect(new Set(rec.parts.map((p) => p.part.slot))).toEqual(new Set(CANONICAL_ASSEMBLY_ORDER));
  });

  it("loads all 4 build fixtures matching generated TypeScript types", () => {
    expect(FIXTURE_BUILDS.balanced.risk_tier).toBe("balanced");
    expect(FIXTURE_BUILDS.max_performance.risk_tier).toBe("max_performance");
    expect(FIXTURE_BUILDS.zero_headache.risk_tier).toBe("zero_headache");
    expect(FIXTURE_BUILDS.critical_alerts.alerts?.some((a) => a.severity === "critical")).toBe(
      true,
    );
  });

  it("detects contract_version major mismatch and warns in dev", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(isContractMajorCompatible("1.2.3")).toBe(true);
    expect(isContractMajorCompatible("2.0.0")).toBe(false);
    expect(warnIfContractMismatch("2.0.0")).toBe(true);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    warnSpy.mockRestore();
  });
});
