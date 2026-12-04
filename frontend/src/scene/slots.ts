import type { Slot } from "@/contract";
import { CAMERA_PRESETS, type CameraPreset } from "./cameraPresets";
import type { CaseVariant } from "./CaseModel";

export type Vec3 = readonly [number, number, number];

export interface CableAnchor {
  name: string;
  position: Vec3;
}

export interface SlotMountPoint {
  slot: Slot;
  /** Target world coordinate inside the mid-tower case */
  finalPosition: Vec3;
  /** Relative offset from finalPosition where the part enters during assembly animation */
  entryOffset: Vec3;
  /** Unit vector indicating insertion direction */
  direction: Vec3;
  /** Dedicated camera framing preset */
  cameraPreset: CameraPreset;
  /** Relative offset from finalPosition for floating 3D label (#27) */
  labelOffset: Vec3;
  /** Local screw anchor coordinates reserved for #33 */
  screwPoints: readonly Vec3[];
  /** Local power/data cable connector anchors reserved for #34 */
  cableAnchors: readonly CableAnchor[];
}

export const SLOT_MOUNT_POINTS: Record<Slot, SlotMountPoint> = {
  case: {
    slot: "case",
    finalPosition: [0, 0, 0],
    entryOffset: [0, 0.65, 0],
    direction: [0, -1, 0],
    cameraPreset: CAMERA_PRESETS.case,
    labelOffset: [1.6, 4.35, 0.8],
    screwPoints: [],
    cableAnchors: [],
  },
  motherboard: {
    slot: "motherboard",
    finalPosition: [-0.46, 2.78, -0.62],
    entryOffset: [0, 0, 1.85],
    direction: [0, 0, -1],
    cameraPreset: CAMERA_PRESETS.motherboard,
    labelOffset: [-1.15, 1.35, 0.35],
    screwPoints: [
      [-1.08, 1.35, 0.04],
      [0.0, 1.35, 0.04],
      [1.08, 1.35, 0.04],
      [-1.08, 0.0, 0.04],
      [0.0, 0.0, 0.04],
      [1.08, 0.0, 0.04],
      [-1.08, -1.35, 0.04],
      [0.0, -1.35, 0.04],
      [1.08, -1.35, 0.04],
    ],
    cableAnchors: [
      { name: "atx_24pin", position: [1.14, 0.32, 0.08] },
      { name: "eps_8pin", position: [-0.95, 1.38, 0.08] },
    ],
  },
  cpu: {
    slot: "cpu",
    finalPosition: [-0.62, 3.22, -0.55],
    entryOffset: [0, 0.25, 1.45],
    direction: [0, 0, -1],
    cameraPreset: CAMERA_PRESETS.cpu,
    labelOffset: [-0.55, 0.55, 0.45],
    screwPoints: [],
    cableAnchors: [],
  },
  cpu_cooler: {
    slot: "cpu_cooler",
    finalPosition: [-0.62, 3.22, -0.45],
    entryOffset: [0, 0.3, 1.65],
    direction: [0, 0, -1],
    cameraPreset: CAMERA_PRESETS.cpu_cooler,
    labelOffset: [-0.45, 0.92, 0.85],
    screwPoints: [
      [-0.28, 0.28, 0.08],
      [0.28, 0.28, 0.08],
      [-0.28, -0.28, 0.08],
      [0.28, -0.28, 0.08],
    ],
    cableAnchors: [{ name: "cpu_fan", position: [0.18, 0.38, 0.05] }],
  },
  ram: {
    slot: "ram",
    finalPosition: [0.18, 3.22, -0.46],
    entryOffset: [0, 0, 1.45],
    direction: [0, 0, -1],
    cameraPreset: CAMERA_PRESETS.ram,
    labelOffset: [0.68, 0.62, 0.42],
    screwPoints: [],
    cableAnchors: [],
  },
  storage: {
    slot: "storage",
    finalPosition: [-0.36, 2.46, -0.55],
    entryOffset: [0, 0, 1.35],
    direction: [0, 0, -1],
    cameraPreset: CAMERA_PRESETS.storage,
    labelOffset: [0.85, -0.05, 0.48],
    screwPoints: [[0.38, 0, 0.04]],
    cableAnchors: [{ name: "sata_power", position: [0.35, -0.15, 0.04] }],
  },
  gpu: {
    slot: "gpu",
    finalPosition: [-0.28, 2.04, 0.02],
    entryOffset: [0, 0, 1.95],
    direction: [0, 0, -1],
    cameraPreset: CAMERA_PRESETS.gpu,
    labelOffset: [1.1, -0.32, 0.72],
    screwPoints: [
      [-1.55, 0.14, -0.45],
      [-1.55, -0.12, -0.45],
    ],
    cableAnchors: [{ name: "pcie_power", position: [0.85, 0.22, 0.45] }],
  },
  psu: {
    slot: "psu",
    finalPosition: [-1.06, 0.68, -0.04],
    entryOffset: [0, 0, 1.85],
    direction: [0, 0, -1],
    cameraPreset: CAMERA_PRESETS.psu,
    labelOffset: [-0.15, -0.35, 0.95],
    screwPoints: [
      [-0.86, 0.36, -0.35],
      [-0.86, 0.36, 0.35],
      [-0.86, -0.36, -0.35],
      [-0.86, -0.36, 0.35],
    ],
    cableAnchors: [
      { name: "psu_out_24pin", position: [0.86, 0.12, -0.25] },
      { name: "psu_out_pcie", position: [0.86, 0.12, 0.15] },
    ],
  },
};

/**
 * Computes adjusted world mount coordinates for `mid_tower_glass` vs `compact_glass` cases.
 */
export function getSlotMountPoint(
  slot: Slot,
  caseVariant: CaseVariant = "mid_tower_glass",
): SlotMountPoint {
  const base = SLOT_MOUNT_POINTS[slot];
  if (caseVariant === "mid_tower_glass" || slot === "case") {
    return base;
  }

  // Compact case is shorter in Y (-0.34 in upper chamber) and slightly shallower in Z (+0.06 tray)
  const yShift = slot === "psu" ? -0.04 : -0.34;
  const xShift = slot === "psu" ? 0.22 : 0.1;
  const zShift = slot === "gpu" || slot === "psu" ? 0.0 : 0.06;

  return {
    ...base,
    finalPosition: [
      base.finalPosition[0] + xShift,
      base.finalPosition[1] + yShift,
      base.finalPosition[2] + zShift,
    ],
  };
}
