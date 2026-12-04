import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { Slot } from "@/contract";
import { threeTokens, type QualityLevel } from "@/scene/tokens";

export type CameraMode = "overview" | "focus" | "free";
export type QualitySetting = QualityLevel | "auto";
export type AssemblySpeed = 1 | 2;

export interface SceneState {
  cameraTarget: Slot | "overview";
  cameraMode: CameraMode;
  quality: QualitySetting;
  resolvedQuality: QualityLevel;
  isAnimating: boolean;
  assemblyPaused: boolean;
  assemblySpeed: AssemblySpeed;
  showAllLabels: boolean;
  rgbEnabled: boolean;
  rgbAccentHex: string;
  focusSlot: (slot: Slot) => void;
  resetCamera: () => void;
  setCameraMode: (mode: CameraMode) => void;
  setQuality: (quality: QualitySetting) => void;
  setResolvedQuality: (quality: QualityLevel) => void;
  setAnimating: (isAnimating: boolean) => void;
  togglePause: () => void;
  setPaused: (paused: boolean) => void;
  setAssemblySpeed: (speed: AssemblySpeed) => void;
  toggleAllLabels: () => void;
  setRgbConfig: (enabled: boolean, accentHex?: string) => void;
}

export const useSceneStore = create<SceneState>()(
  devtools(
    (set) => ({
      cameraTarget: "overview",
      cameraMode: "overview",
      quality: "auto",
      resolvedQuality: "medium",
      isAnimating: false,
      assemblyPaused: false,
      assemblySpeed: 1,
      showAllLabels: false,
      rgbEnabled: true,
      rgbAccentHex: threeTokens.material.emissiveDefault,

      focusSlot: (slot) =>
        set({ cameraTarget: slot, cameraMode: "focus" }, false, "scene/focusSlot"),

      resetCamera: () =>
        set({ cameraTarget: "overview", cameraMode: "overview" }, false, "scene/resetCamera"),

      setCameraMode: (cameraMode) => set({ cameraMode }, false, "scene/setCameraMode"),

      setQuality: (quality) =>
        set(
          (state) => ({
            quality,
            resolvedQuality: quality === "auto" ? state.resolvedQuality : quality,
          }),
          false,
          "scene/setQuality",
        ),

      setResolvedQuality: (resolvedQuality) =>
        set({ resolvedQuality }, false, "scene/setResolvedQuality"),

      setAnimating: (isAnimating) => set({ isAnimating }, false, "scene/setAnimating"),

      togglePause: () =>
        set((s) => ({ assemblyPaused: !s.assemblyPaused }), false, "scene/togglePause"),

      setPaused: (assemblyPaused) => set({ assemblyPaused }, false, "scene/setPaused"),

      setAssemblySpeed: (assemblySpeed) => set({ assemblySpeed }, false, "scene/setAssemblySpeed"),

      toggleAllLabels: () =>
        set((s) => ({ showAllLabels: !s.showAllLabels }), false, "scene/toggleAllLabels"),

      setRgbConfig: (rgbEnabled, accentHex) =>
        set(
          (s) => ({ rgbEnabled, rgbAccentHex: accentHex ?? s.rgbAccentHex }),
          false,
          "scene/setRgbConfig",
        ),
    }),
    { name: "specforge-scene-store" },
  ),
);
