import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MascotState } from "@/contract";
import { MASCOT_MIN_DURATION_MS, useMascotStore } from "@/stores";
import { Mascot, PlaceholderRenderer } from "../index";

describe("Spark Mascot component & anti-flicker queue (#28)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    useMascotStore.getState().reset();
    useMascotStore.getState().setMinimized(false);
    useMascotStore.getState().setMuted(false);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders all 5 canonical MascotState values with distinct data-state attributes", () => {
    const states: MascotState[] = [
      "idle",
      "thinking",
      "presenting_part",
      "warning_risk",
      "completed",
    ];

    for (const st of states) {
      const { unmount } = render(<PlaceholderRenderer state={st} />);
      const el = screen.getByTestId("spark-placeholder-renderer");
      expect(el).toHaveAttribute("data-state", st);
      unmount();
    }
  });

  it("prevents flicker by holding minimum state duration before draining queued cues", () => {
    render(<Mascot />);

    act(() => {
      useMascotStore.getState().enqueueCue({
        state: "presenting_part",
        message: "Encaixando placa-mãe...",
        atSlot: "motherboard",
      });
      useMascotStore.getState().enqueueCue({
        state: "presenting_part",
        message: "Encaixando processador...",
        atSlot: "cpu",
      });
    });

    // First cue is active immediately, second waits in queue
    expect(useMascotStore.getState().message).toBe("Encaixando placa-mãe...");
    expect(useMascotStore.getState().queue).toHaveLength(1);

    // Before min duration (900ms), should NOT have flickered to next cue yet
    act(() => {
      vi.advanceTimersByTime(MASCOT_MIN_DURATION_MS.presenting_part - 200);
    });
    expect(useMascotStore.getState().message).toBe("Encaixando placa-mãe...");

    // After min duration elapses, next cue advances cleanly
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(useMascotStore.getState().message).toBe("Encaixando processador...");
  });

  it("exposes speech bubble via aria-live='polite' and persists minimize & mute preferences", () => {
    render(<Mascot />);

    const liveRegion = screen.getByRole("status");
    expect(liveRegion).toHaveAttribute("aria-live", "polite");

    // Mute Spark -> speech bubble hides and preference persists
    fireEvent.click(screen.getByRole("button", { name: /Silenciar falas/i }));
    expect(useMascotStore.getState().muted).toBe(true);
    expect(screen.getByText(/Spark silenciado/i)).toBeInTheDocument();

    // Minimize Spark -> collapses into compact pill
    fireEvent.click(screen.getByRole("button", { name: /Minimizar Spark/i }));
    expect(useMascotStore.getState().minimized).toBe(true);
    expect(screen.getByLabelText(/Mascote Spark minimizado/i)).toBeInTheDocument();

    const stored = JSON.parse(window.localStorage.getItem("specforge-mascot-prefs-v1") ?? "{}");
    expect(stored).toEqual({ minimized: true, muted: true });
  });
});
