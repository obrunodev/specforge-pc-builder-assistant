"use client";

import type gsap from "gsap";
import type { ReactNode, RefObject } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Group } from "three";
import {
  createAssemblyDirector,
  createStoreAssemblyCallbacks,
  createUnmountTimeline,
  type AssemblyDirectorController,
} from "@/animation/assemblyDirector";
import type { Slot } from "@/contract";
import { useBuildStore, useSceneStore } from "@/stores";
import { getSlotMountPoint } from "../slots";
import { BuildPartsGroup } from "./BuildPartsGroup";
import { PartLabel, shouldShowPartLabel } from "./PartLabel";

export interface AssemblyStagePartsProps {
  /** Optional render prop to attach floating 3D labels (#27) per slot */
  renderSlotAddon?: (slot: Slot) => ReactNode;
}

export function AssemblyStageParts({ renderSlotAddon }: AssemblyStagePartsProps) {
  const status = useBuildStore((s) => s.status);
  const assemblyQueue = useBuildStore((s) => s.assemblyQueue);
  const previousPartIds = useBuildStore((s) => s.previousPartIds);
  const sceneDescriptor = useBuildStore((s) => s.sceneDescriptor);
  const activeAssemblySlot = useBuildStore((s) => s.activeAssemblySlot);
  const selectedSlot = useBuildStore((s) => s.selectedSlot);
  const hoveredSlot = useBuildStore((s) => s.hoveredSlot);
  const selectPart = useBuildStore((s) => s.selectPart);

  const assemblyPaused = useSceneStore((s) => s.assemblyPaused);
  const assemblySpeed = useSceneStore((s) => s.assemblySpeed);
  const skipSignal = useSceneStore((s) => s.skipSignal);
  const showAllLabels = useSceneStore((s) => s.showAllLabels);
  const focusSlot = useSceneStore((s) => s.focusSlot);
  const setAnimating = useSceneStore((s) => s.setAnimating);

  const [pulsingSlot, setPulsingSlot] = useState<Slot | null>(null);

  const moboRef = useRef<Group | null>(null);
  const cpuRef = useRef<Group | null>(null);
  const coolerRef = useRef<Group | null>(null);
  const ramRef = useRef<Group | null>(null);
  const storageRef = useRef<Group | null>(null);
  const gpuRef = useRef<Group | null>(null);
  const psuRef = useRef<Group | null>(null);

  const slotRefs = useMemo<Partial<Record<Slot, RefObject<Group | null>>>>(
    () => ({
      motherboard: moboRef,
      cpu: cpuRef,
      cpu_cooler: coolerRef,
      ram: ramRef,
      storage: storageRef,
      gpu: gpuRef,
      psu: psuRef,
    }),
    [],
  );

  const directorRef = useRef<AssemblyDirectorController | null>(null);
  const lastSkipSignalRef = useRef(skipSignal);

  // Start GSAP assembly timeline whenever build enters "assembling" with a non-empty queue
  useEffect(() => {
    if (status !== "assembling" || assemblyQueue.length === 0 || !sceneDescriptor) {
      return;
    }

    setAnimating(true);

    const slotObjects: Partial<Record<Slot, Group | null>> = {
      motherboard: moboRef.current,
      cpu: cpuRef.current,
      cpu_cooler: coolerRef.current,
      ram: ramRef.current,
      storage: storageRef.current,
      gpu: gpuRef.current,
      psu: psuRef.current,
    };

    let cancelled = false;
    let unmountTl: gsap.core.Timeline | null = null;

    const startAssembly = () => {
      if (cancelled) return;
      const controller = createAssemblyDirector({
        slots: assemblyQueue,
        caseVariant: sceneDescriptor.caseVariant,
        slotObjects,
        speed: useSceneStore.getState().assemblySpeed,
        callbacks: createStoreAssemblyCallbacks((slot) => setPulsingSlot(slot)),
      });
      directorRef.current = controller;
    };

    const hasPreviousBuild = Object.keys(previousPartIds).length > 0;
    const replacedInternalSlots = hasPreviousBuild
      ? assemblyQueue.filter((slot) => slot !== "case" && Boolean(previousPartIds[slot]))
      : [];

    if (replacedInternalSlots.length > 0) {
      unmountTl = createUnmountTimeline(
        replacedInternalSlots,
        slotObjects,
        sceneDescriptor.caseVariant,
        startAssembly,
      );
    } else {
      startAssembly();
    }

    return () => {
      cancelled = true;
      unmountTl?.kill();
      directorRef.current?.destroy();
      directorRef.current = null;
      setPulsingSlot(null);
    };
  }, [status, assemblyQueue, previousPartIds, sceneDescriptor, setAnimating]);

  // Sync Pause / Resume
  useEffect(() => {
    directorRef.current?.setPaused(assemblyPaused);
  }, [assemblyPaused]);

  // Sync Speed (1x / 2x)
  useEffect(() => {
    directorRef.current?.setSpeed(assemblySpeed);
  }, [assemblySpeed]);

  // Trigger instant Skip when user clicks "Pular"
  useEffect(() => {
    if (skipSignal === lastSkipSignalRef.current) return;
    lastSkipSignalRef.current = skipSignal;
    directorRef.current?.skip();
  }, [skipSignal]);

  const defaultRenderSlotAddon = (slot: Slot) => {
    if (!sceneDescriptor) return null;
    const descriptor = sceneDescriptor.parts[slot];
    if (!descriptor) return null;
    const visible = shouldShowPartLabel({
      slot,
      status,
      activeAssemblySlot,
      selectedSlot,
      hoveredSlot,
      showAllLabels,
    });
    if (!visible) return null;
    const mp = getSlotMountPoint(slot, sceneDescriptor.caseVariant);
    return (
      <PartLabel
        descriptor={descriptor}
        offset={mp.labelOffset}
        selected={selectedSlot === slot || activeAssemblySlot === slot}
        onSelect={() => {
          selectPart(slot);
          focusSlot(slot);
        }}
      />
    );
  };

  return (
    <BuildPartsGroup
      slotRefs={slotRefs}
      pulsingSlot={pulsingSlot}
      renderSlotAddon={renderSlotAddon ?? defaultRenderSlotAddon}
    />
  );
}
