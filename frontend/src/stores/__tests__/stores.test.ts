import { beforeEach, describe, expect, it } from "vitest";
import { FIXTURE_BUILDS } from "@/contract/fixtures";
import { CANONICAL_ASSEMBLY_ORDER } from "@/contract";
import {
  draftToBuildIntake,
  getVisibleWizardSteps,
  recommendationToScene,
  useAssistantStore,
  useBuildStore,
  useMascotStore,
  useSceneStore,
} from "../index";

describe("contractAdapter (recommendationToScene)", () => {
  it("converts all 4 contract fixtures into valid 8-slot 3D scene descriptors", () => {
    for (const rec of Object.values(FIXTURE_BUILDS)) {
      const desc = recommendationToScene(rec);
      expect(desc.riskTier).toBe(rec.risk_tier);
      expect(desc.priceBand).toBe(rec.price_band);
      expect(desc.orderedSlots).toHaveLength(8);
      expect(new Set(desc.orderedSlots)).toEqual(new Set(CANONICAL_ASSEMBLY_ORDER));
      for (const slot of CANONICAL_ASSEMBLY_ORDER) {
        const partDesc = desc.parts[slot];
        expect(partDesc.partId).toBeTruthy();
        expect(partDesc.variant).toBeTruthy();
        expect(partDesc.specsSummary.length).toBeGreaterThan(2);
      }
    }

    const critDesc = recommendationToScene(FIXTURE_BUILDS.critical_alerts);
    expect(critDesc.parts.psu.hasAlert).toBe(true);
    expect(critDesc.parts.psu.alertSeverity).toBe("critical");
  });
});

describe("useBuildStore", () => {
  beforeEach(() => {
    useBuildStore.getState().reset();
  });

  it("loads recommendation, computes diff queue on re-recommendation, and tracks mounted slots", () => {
    const queue1 = useBuildStore.getState().loadRecommendation(FIXTURE_BUILDS.balanced);
    expect(queue1).toHaveLength(8);
    expect(useBuildStore.getState().status).toBe("assembling");

    useBuildStore.getState().markAllMounted();
    expect(useBuildStore.getState().status).toBe("ready");
    expect(useBuildStore.getState().mountedSlots).toHaveLength(8);

    // Loading a different build returns only changed slots
    const queue2 = useBuildStore.getState().loadRecommendation(FIXTURE_BUILDS.zero_headache);
    expect(queue2.length).toBeGreaterThan(0);
    expect(useBuildStore.getState().recommendation?.risk_tier).toBe("zero_headache");
  });
});

describe("useMascotStore priority queue", () => {
  beforeEach(() => {
    useMascotStore.getState().reset();
  });

  it("allows warning_risk to preempt presenting_part immediately and respects priority ordering", () => {
    useMascotStore.getState().enqueueCue({
      state: "presenting_part",
      message: "Instalando placa-mãe...",
      atSlot: "motherboard",
    });
    expect(useMascotStore.getState().state).toBe("presenting_part");

    // warning_risk has higher priority -> preempts immediately
    useMascotStore.getState().enqueueCue({
      state: "warning_risk",
      message: "Atenção: peça importada sem garantia nacional!",
      atSlot: "motherboard",
    });
    expect(useMascotStore.getState().state).toBe("warning_risk");

    // Lower priority cues wait in queue ordered by priority (presenting_part > thinking > completed > idle)
    useMascotStore.getState().enqueueCue({
      state: "completed",
      message: "Concluído!",
    });
    useMascotStore.getState().enqueueCue({
      state: "thinking",
      message: "Analisando alternativas...",
    });
    useMascotStore.getState().enqueueCue({
      state: "presenting_part",
      message: "Próxima peça",
      atSlot: "cpu",
    });
    expect(useMascotStore.getState().queue.map((c) => c.state)).toEqual([
      "presenting_part",
      "thinking",
      "completed",
    ]);
    useMascotStore.getState().advanceQueue();
    expect(useMascotStore.getState().state).toBe("presenting_part");
  });
});

describe("useAssistantStore & useSceneStore", () => {
  beforeEach(() => {
    useAssistantStore.getState().resetDraft();
    useSceneStore.getState().resetCamera();
  });

  it("hides resolution step when gaming is not selected and validates empty use cases", () => {
    expect(getVisibleWizardSteps(["gaming"]).some((s) => s.id === "resolution")).toBe(true);
    expect(getVisibleWizardSteps(["development"]).some((s) => s.id === "resolution")).toBe(false);

    useAssistantStore.getState().setStepIndex(1);
    useAssistantStore.getState().updateDraft({ use_cases: [] });
    expect(useAssistantStore.getState().nextStep()).toBe(false);
    expect(useAssistantStore.getState().stepError).toBeTruthy();

    useAssistantStore.getState().updateDraft({ use_cases: ["development"], budget_brl: 8500 });
    expect(useAssistantStore.getState().nextStep()).toBe(true);
    const intake = draftToBuildIntake(useAssistantStore.getState().draft);
    expect(intake.price_band).toBe("advanced");
    expect(intake.resolution).toBeNull();
  });

  it("updates camera focus and quality in useSceneStore", () => {
    useSceneStore.getState().focusSlot("gpu");
    expect(useSceneStore.getState().cameraTarget).toBe("gpu");
    expect(useSceneStore.getState().cameraMode).toBe("focus");

    useSceneStore.getState().setQuality("low");
    expect(useSceneStore.getState().resolvedQuality).toBe("low");
  });
});
