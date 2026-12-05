import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FIXTURE_BUILDS } from "@/contract/fixtures";
import { useBuildStore, useMascotStore, useSceneStore } from "@/stores";
import { BuildPanel, formatBuildAsShareText } from "../BuildPanel";

describe("BuildPanel (#30)", () => {
  beforeEach(() => {
    useBuildStore.getState().reset();
    useSceneStore.getState().resetCamera();
    useMascotStore.getState().reset();
  });

  it("renders all 4 contract fixtures cleanly with zero axe accessibility violations", async () => {
    for (const [key, rec] of Object.entries(FIXTURE_BUILDS)) {
      useBuildStore.getState().loadRecommendation(rec, { instant: true });
      const { container, unmount } = render(<BuildPanel />);

      expect(screen.getByText(rec.summary)).toBeInTheDocument();
      expect(screen.getByText(/Links de busca nas lojas/i)).toBeInTheDocument();

      // All external links enforce safe new-tab attributes
      const links = container.querySelectorAll("a[href]");
      expect(links.length).toBeGreaterThan(0);
      links.forEach((link) => {
        expect(link).toHaveAttribute("target", "_blank");
        expect(link).toHaveAttribute("rel", "noopener noreferrer");
      });

      const axeResults = await axe.run(container);
      expect(axeResults.violations, `axe violations for fixture ${key}`).toHaveLength(0);
      unmount();
    }
  });

  it("synchronizes selection bidirectionally between BuildPanel cards and 3D scene store", () => {
    useBuildStore.getState().loadRecommendation(FIXTURE_BUILDS.balanced, { instant: true });
    const scrollMock = vi.fn();
    Element.prototype.scrollIntoView = scrollMock;

    render(<BuildPanel />);

    // Panel -> Scene: clicking GPU card selects GPU and focuses camera on GPU
    const gpuPart = FIXTURE_BUILDS.balanced.parts.find((p) => p.part.slot === "gpu")!;
    fireEvent.click(screen.getByText(gpuPart.part.name));
    expect(useBuildStore.getState().selectedSlot).toBe("gpu");
    expect(useSceneStore.getState().cameraTarget).toBe("gpu");
    expect(useSceneStore.getState().cameraMode).toBe("focus");

    // Scene -> Panel: externally selecting CPU in store highlights card and scrolls to it
    act(() => {
      useBuildStore.getState().selectPart("cpu");
    });
    expect(scrollMock).toHaveBeenCalled();
  });

  it("copies formatted PT-BR build list to clipboard and renders loading/empty states", async () => {
    // Empty state
    const { rerender } = render(<BuildPanel />);
    expect(screen.getByText(/Nenhuma build montada ainda/i)).toBeInTheDocument();

    // Loading state
    act(() => {
      useBuildStore.getState().setStatus("loading");
    });
    rerender(<BuildPanel />);
    expect(screen.getByLabelText(/Gerando recomendação de build/i)).toBeInTheDocument();

    // Loaded state + copy
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    act(() => {
      useBuildStore.getState().loadRecommendation(FIXTURE_BUILDS.zero_headache, { instant: true });
    });
    rerender(<BuildPanel />);

    fireEvent.click(screen.getByRole("button", { name: /Copiar lista da build/i }));
    expect(writeText).toHaveBeenCalledWith(formatBuildAsShareText(FIXTURE_BUILDS.zero_headache));
  });
});
