import type { Slot } from "@/contract";

export interface CameraPreset {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
}

export const ORBIT_LIMITS = {
  minDistance: 2.2,
  maxDistance: 9.0,
  minPolarAngle: 0.35,
  maxPolarAngle: 1.52,
  dampingFactor: 0.08,
} as const;

/**
 * Camera framing presets following docs/design-system/3d-visual-language.md.
 * Coordinate convention: 1 Three.js unit = 100 mm; case sits on y = 0;
 * +Z is the side glass panel facing the viewer, +X is the front panel.
 */
export const CAMERA_PRESETS: Record<Slot | "overview", CameraPreset> = {
  overview: {
    position: [4.6, 2.6, 5.4],
    target: [0, 2.05, 0],
  },
  case: {
    position: [4.8, 2.5, 5.2],
    target: [0, 2.1, 0],
  },
  motherboard: {
    position: [-0.2, 2.85, 3.7],
    target: [-0.35, 2.65, -0.55],
  },
  cpu: {
    position: [-0.45, 3.25, 2.65],
    target: [-0.6, 3.05, -0.45],
  },
  cpu_cooler: {
    position: [0.35, 3.35, 2.9],
    target: [-0.55, 3.15, -0.15],
  },
  ram: {
    position: [0.65, 3.15, 2.65],
    target: [0.15, 3.0, -0.4],
  },
  storage: {
    position: [0.25, 2.45, 2.9],
    target: [-0.2, 2.35, -0.45],
  },
  gpu: {
    position: [0.95, 2.15, 3.25],
    target: [-0.1, 1.95, 0.05],
  },
  psu: {
    position: [-1.1, 1.25, 3.45],
    target: [-0.85, 0.72, -0.1],
  },
};
