import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import axe from "axe-core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSpecForgeClient } from "@/contract/client";
import { useAssistantStore, useMascotStore } from "@/stores";
import { AssistantWizard } from "../AssistantWizard";

describe("AssistantWizard (#29)", () => {
  const fixtureClient = createSpecForgeClient({ useFixtures: true });

  beforeEach(() => {
    window.localStorage.clear();
    useAssistantStore.getState().resetDraft();
    useMascotStore.getState().reset();
  });

  it("completes the full multi-step wizard and submits a valid BuildIntake", async () => {
    const onSubmit = vi.fn();
    render(<AssistantWizard onSubmit={onSubmit} client={fixtureClient} />);

    // Step 1: Budget -> Next
    expect(screen.getByText(/Passo 1 de 7/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));

    // Step 2: Use cases (gaming selected by default) -> Next
    expect(screen.getByText(/Passo 2 de 7/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));

    // Step 3: Targets -> pick Counter-Strike 2 -> Next
    const cs2Btn = await screen.findByRole("button", { name: /Counter-Strike 2/i });
    fireEvent.click(cs2Btn);
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));

    // Step 4: Resolution -> pick 1440p -> Next
    fireEvent.click(screen.getByRole("button", { name: "1440p" }));
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));

    // Step 5: Risk tier -> pick Sem Dor de Cabeça -> Next
    fireEvent.click(screen.getByRole("button", { name: /Sem Dor de Cabeça/i }));
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));

    // Step 6: Preferences -> Next
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));

    // Step 7: Review -> Submit
    expect(screen.getByText(/Passo 7 de 7/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Gerar recomendação/i }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const intake = onSubmit.mock.calls[0]?.[0];
    expect(intake.risk_tier).toBe("zero_headache");
    expect(intake.resolution).toBe("1440p");
    expect(intake.targets).toContain("cs2");
    expect(intake.price_band).toBeTruthy();
  });

  it("interprets free text, shows summary, and applies fields only after user confirmation", async () => {
    const onSubmit = vi.fn();
    render(<AssistantWizard onSubmit={onSubmit} client={fixtureClient} />);

    fireEvent.click(screen.getByRole("button", { name: /Abrir texto livre/i }));
    const textarea = screen.getByLabelText(/PC até R\$ 6\.000/i);
    fireEvent.change(textarea, {
      target: { value: "PC gamer 1440p até 8000 reais para Cyberpunk sem dor de cabeça" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Interpretar descrição/i }));

    const confirmBtn = await screen.findByRole("button", {
      name: /Confirmar e preencher passos/i,
    });
    expect(screen.getByRole("region", { name: /Resumo interpretado/i })).toBeInTheDocument();

    fireEvent.click(confirmBtn);
    expect(useAssistantStore.getState().draft.risk_tier).toBe("zero_headache");
  });

  it("blocks advancing when no use case is selected and passes axe accessibility checks", async () => {
    const onSubmit = vi.fn();
    const { container } = render(<AssistantWizard onSubmit={onSubmit} client={fixtureClient} />);

    const results = await axe.run(container);
    expect(results.violations).toHaveLength(0);

    // Go to Step 2 and deselect gaming
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
    fireEvent.click(screen.getByRole("button", { name: /Jogos competitivos/i }));
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));

    expect(screen.getByText(/Selecione pelo menos um uso principal/i)).toBeInTheDocument();
  });
});
