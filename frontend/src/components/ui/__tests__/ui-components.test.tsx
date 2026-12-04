import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ComponentShowcase } from "@/app/design-system/ComponentShowcase";
import {
  Alert,
  BudgetSlider,
  Button,
  budgetToPriceBand,
  Stepper,
  ToastProvider,
  useToast,
} from "../index";

describe("BudgetSlider", () => {
  it("maps budgets to the canonical PriceBand tiers", () => {
    expect(budgetToPriceBand(2800)).toBe("entry");
    expect(budgetToPriceBand(5000)).toBe("mainstream");
    expect(budgetToPriceBand(8000)).toBe("advanced");
    expect(budgetToPriceBand(14000)).toBe("enthusiast");
  });

  it("updates budget and price band chip via numeric input and help callback", async () => {
    const user = userEvent.setup();
    const onHelp = vi.fn();

    function Wrapper() {
      const [val, setVal] = useState(3000);
      return <BudgetSlider value={val} onChange={setVal} onHelpClick={onHelp} />;
    }

    render(<Wrapper />);
    expect(screen.getByTestId("budget-price-band")).toHaveTextContent("Entrada");

    const numInput = screen.getByLabelText("Orçamento estimado");
    await user.clear(numInput);
    await user.type(numInput, "8500");
    expect(screen.getByTestId("budget-price-band")).toHaveTextContent("Avançado");

    await user.click(screen.getByRole("button", { name: /Não sei, me ajude/i }));
    expect(onHelp).toHaveBeenCalledTimes(1);
  });
});

describe("Stepper", () => {
  const steps = [
    { id: "s1", label: "Orçamento" },
    { id: "s2", label: "Uso" },
    { id: "s3", label: "Perfil" },
  ];

  it("marks active step with aria-current and only allows selecting visited steps", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(<Stepper steps={steps} currentIndex={1} maxVisitedIndex={1} onStepSelect={onSelect} />);

    const buttons = screen.getAllByRole("button");
    expect(buttons[1]).toHaveAttribute("aria-current", "step");
    expect(buttons[2]).toBeDisabled();

    await user.click(buttons[0]!);
    expect(onSelect).toHaveBeenCalledWith(0);
  });
});

describe("Alert", () => {
  it("uses role='alert' for critical severity and renders suggestion & slots", () => {
    render(
      <Alert
        severity="critical"
        title="GPU não cabe no gabinete"
        message="A placa selecionada excede o comprimento máximo do gabinete."
        suggestion="Escolha um gabinete mid-tower com suporte a 340 mm."
        relatedSlots={["gpu", "case"]}
      />,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText(/Sugestão:/i)).toBeInTheDocument();
    expect(screen.getByText("gpu")).toBeInTheDocument();
    expect(screen.getByText("case")).toBeInTheDocument();
  });

  it("uses role='status' for info and warning severities", () => {
    render(<Alert severity="warning" title="Atenção" message="Verifique atualização de BIOS." />);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });
});

describe("ToastProvider & Accessibility (axe)", () => {
  it("shows toast notifications and has zero axe violations", async () => {
    const user = userEvent.setup();

    function Trigger() {
      const { pushToast } = useToast();
      return (
        <main>
          <Button onClick={() => pushToast({ tone: "success", title: "Salvo", description: "OK" })}>
            Salvar
          </Button>
          <Alert severity="info" title="Info" message="Texto acessível." />
        </main>
      );
    }

    const { container } = render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(screen.getByText("Salvo")).toBeInTheDocument();

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });

  it("renders the full /design-system ComponentShowcase with zero axe violations", async () => {
    const { container } = render(
      <main>
        <h1>Design System</h1>
        <ComponentShowcase />
      </main>,
    );
    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });
});
