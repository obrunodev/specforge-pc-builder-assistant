import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { CANONICAL_ASSEMBLY_ORDER } from "@/contract";
import { FIXTURE_BUILDS } from "@/contract/fixtures";
import { useBuildStore, useSceneStore } from "@/stores";
import { CAMERA_PRESETS, ORBIT_LIMITS } from "../cameraPresets";
import { CASE_DIMENSIONS } from "../CaseModel";
import StudioStageClient from "../StudioStageClient";

describe("3D base scene presets & case geometry", () => {
  it("defines valid camera presets for overview and all 8 slots respecting floor & orbit limits", () => {
    const keys = ["overview", ...CANONICAL_ASSEMBLY_ORDER] as const;
    for (const key of keys) {
      const preset = CAMERA_PRESETS[key];
      expect(preset).toBeDefined();
      // Camera never dips below floor
      expect(preset.position[1]).toBeGreaterThan(0.5);
      expect(preset.target[1]).toBeGreaterThan(0.3);

      // Distance between camera and target respects ORBIT_LIMITS
      const dx = preset.position[0] - preset.target[0];
      const dy = preset.position[1] - preset.target[1];
      const dz = preset.position[2] - preset.target[2];
      const dist = Math.hypot(dx, dy, dz);
      expect(dist).toBeGreaterThanOrEqual(ORBIT_LIMITS.minDistance);
      expect(dist).toBeLessThanOrEqual(ORBIT_LIMITS.maxDistance);
    }
  });

  it("defines compact_glass strictly smaller than mid_tower_glass", () => {
    expect(CASE_DIMENSIONS.compact_glass.length).toBeLessThan(
      CASE_DIMENSIONS.mid_tower_glass.length,
    );
    expect(CASE_DIMENSIONS.compact_glass.bodyHeight).toBeLessThan(
      CASE_DIMENSIONS.mid_tower_glass.bodyHeight,
    );
  });
});

describe("StudioStageClient WebGL fallback", () => {
  beforeEach(() => {
    useBuildStore.getState().reset();
    useSceneStore.getState().resetCamera();
  });

  it("renders accessible WebGL fallback notice and text list of build parts when WebGL is unavailable", () => {
    useBuildStore.getState().loadRecommendation(FIXTURE_BUILDS.balanced);
    render(<StudioStageClient />);

    expect(screen.getByText(/Visualização 3D indisponível neste navegador/i)).toBeInTheDocument();
    // Verifies the textual fallback lists parts from the loaded build
    const firstPartName = FIXTURE_BUILDS.balanced.parts[0]?.part.name ?? "";
    expect(screen.getByText(firstPartName)).toBeInTheDocument();
  });
});
