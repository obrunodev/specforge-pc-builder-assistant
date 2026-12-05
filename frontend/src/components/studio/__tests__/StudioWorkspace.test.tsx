import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BuildRecommendation } from "@/contract";
import { ApiClientError, createSpecForgeClient } from "@/contract/client";
import { FIXTURE_BUILDS, FIXTURE_INTAKE_OPTIONS } from "@/contract/fixtures";
import { useAssistantStore, useBuildStore, useMascotStore, useSceneStore } from "@/stores";
import { buildEnrichedMascotCues, StudioWorkspace } from "../StudioWorkspace";

describe("StudioWorkspace E2E API + Assembly + Mascot integration (#31)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAssistantStore.getState().resetDraft();
    useBuildStore.getState().reset();
    useMascotStore.getState().reset();
    useSceneStore.getState().resetCamera();
  });

  function walkWizardAndSubmit(riskLabelRegex: RegExp) {
    // 1: Budget -> Next
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
    // 2: Use cases -> Next
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
    // 3: Targets -> Next
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
    // 4: Resolution -> Next
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
    // 5: Risk tier -> select requested tier -> Next
    fireEvent.click(screen.getByRole("button", { name: riskLabelRegex }));
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
    // 6: Preferences -> Next
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
    // 7: Review -> Submit
    fireEvent.click(screen.getByRole("button", { name: /Gerar recomendação/i }));
  }

  it("completes the full flow from wizard to recommendation across risk tiers, firing warning_risk on risky slots", async () => {
    const client = createSpecForgeClient({ useFixtures: false });
    vi.spyOn(client, "getIntakeOptions").mockResolvedValue(FIXTURE_INTAKE_OPTIONS);
    const createRecSpy = vi
      .spyOn(client, "createRecommendation")
      .mockResolvedValue({ ...FIXTURE_BUILDS.max_performance, ai_fallback: true });

    render(<StudioWorkspace client={client} forceInstantMount />);

    walkWizardAndSubmit(/Máximo Desempenho/i);

    await waitFor(() => expect(createRecSpy).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByText(FIXTURE_BUILDS.max_performance.summary)).toBeInTheDocument(),
    );

    // Discrete ai_fallback indicator shown
    expect(screen.getByText(/Modo determinístico/i)).toBeInTheDocument();
    // Enriched cues ensure warning_risk is triggered for risky slots
    expect(useMascotStore.getState().state).toBe("warning_risk");
    expect(useBuildStore.getState().status).toBe("ready");
  });

  it("handles offline backend / network errors gracefully with retry without crashing or losing answers", async () => {
    const client = createSpecForgeClient({ useFixtures: false });
    vi.spyOn(client, "getIntakeOptions").mockResolvedValue(FIXTURE_INTAKE_OPTIONS);
    const createRecSpy = vi
      .spyOn(client, "createRecommendation")
      .mockRejectedValueOnce(
        new ApiClientError(
          0,
          "Não foi possível conectar ao servidor SpecForge. Verifique se o backend está ativo.",
          "network_error",
        ),
      )
      .mockResolvedValueOnce(FIXTURE_BUILDS.balanced);

    render(<StudioWorkspace client={client} forceInstantMount />);

    walkWizardAndSubmit(/Equilibrado/i);

    // Error alert rendered with retry button and Spark switches to warning_risk
    await waitFor(() =>
      expect(screen.getByText(/Falha ao obter recomendação/i)).toBeInTheDocument(),
    );
    expect(useMascotStore.getState().state).toBe("warning_risk");

    // Clicking "Tentar novamente" retries with preserved intake and succeeds
    fireEvent.click(screen.getByRole("button", { name: /Tentar novamente/i }));
    await waitFor(() => expect(createRecSpy).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(screen.getByText(FIXTURE_BUILDS.balanced.summary)).toBeInTheDocument(),
    );
  });

  it("flags divergent contract_version and enriches warning_risk cues for critical alerts", async () => {
    const mismatchedRec: BuildRecommendation = {
      ...FIXTURE_BUILDS.critical_alerts,
      contract_version: "2.0.0",
    };
    const cues = buildEnrichedMascotCues(mismatchedRec);
    const psuCue = cues.find((c) => c.at_slot === "psu");
    expect(psuCue?.state).toBe("warning_risk");

    const client = createSpecForgeClient({ useFixtures: false });
    vi.spyOn(client, "getIntakeOptions").mockResolvedValue(FIXTURE_INTAKE_OPTIONS);
    vi.spyOn(client, "createRecommendation").mockResolvedValue(mismatchedRec);

    render(<StudioWorkspace client={client} forceInstantMount />);
    walkWizardAndSubmit(/Sem Dor de Cabeça/i);

    await waitFor(() =>
      expect(screen.getByText(/Versão de contrato divergente/i)).toBeInTheDocument(),
    );
  });
});
