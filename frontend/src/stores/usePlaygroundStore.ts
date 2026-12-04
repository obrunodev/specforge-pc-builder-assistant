import { create } from "zustand";
import { threeTokens } from "@/scene/tokens";

export type PlaygroundAccent = "cyan" | "rose" | "emerald";

const ACCENT_HEX: Record<PlaygroundAccent, string> = {
  cyan: threeTokens.rgbByRiskTier.balanced.primary,
  rose: threeTokens.rgbByRiskTier.max_performance.primary,
  emerald: threeTokens.rgbByRiskTier.zero_headache.primary,
};

interface PlaygroundState {
  accent: PlaygroundAccent;
  accentHex: string;
  autoRotate: boolean;
  pulseCount: number;
  setAccent: (accent: PlaygroundAccent) => void;
  toggleAutoRotate: () => void;
  triggerPulse: () => void;
}

export const usePlaygroundStore = create<PlaygroundState>((set) => ({
  accent: "cyan",
  accentHex: ACCENT_HEX.cyan,
  autoRotate: true,
  pulseCount: 0,
  setAccent: (accent) => set({ accent, accentHex: ACCENT_HEX[accent] }),
  toggleAutoRotate: () => set((s) => ({ autoRotate: !s.autoRotate })),
  triggerPulse: () => set((s) => ({ pulseCount: s.pulseCount + 1 })),
}));
