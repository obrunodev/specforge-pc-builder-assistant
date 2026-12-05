import { createElement, type ComponentType } from "react";
import type { Slot } from "@/contract";
import { CpuCoolerModel } from "./CpuCoolerModel";
import { CpuModel } from "./CpuModel";
import { GpuModel } from "./GpuModel";
import { MotherboardModel } from "./MotherboardModel";
import type { PartMeshProps } from "./PartModel";
import { PlaceholderPartModel } from "./PlaceholderPartModel";
import { PsuModel } from "./PsuModel";
import { RamModel } from "./RamModel";
import { StorageModel } from "./StorageModel";

/**
 * Central slot -> procedural 3D mesh registry.
 *
 * Adding a new 3D hardware part requires ONLY two steps:
 * 1. Create `<NewPartModel />` implementing `PartMeshProps` in `src/scene/parts/`.
 * 2. Register it under its canonical `Slot` key in `PART_REGISTRY` below.
 *
 * The `case` slot is rendered directly by `<CaseModel />` inside `<StudioScene />`.
 */
export const PART_REGISTRY: Partial<Record<Slot, ComponentType<PartMeshProps>>> = {
  motherboard: MotherboardModel,
  cpu: CpuModel,
  cpu_cooler: CpuCoolerModel,
  ram: RamModel,
  storage: StorageModel,
  gpu: GpuModel,
  psu: PsuModel,
};

export function resolvePartComponent(slot: Slot): ComponentType<PartMeshProps> {
  return PART_REGISTRY[slot] ?? PlaceholderPartModel;
}

/**
 * Static renderer component wrapping PART_REGISTRY lookup via `createElement`
 * so React Compiler / `react-hooks/static-components` stays satisfied.
 */
export function PartMeshRenderer(props: PartMeshProps) {
  return createElement(resolvePartComponent(props.descriptor.slot), props);
}
