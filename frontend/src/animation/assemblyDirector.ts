import gsap from "gsap";
import type { Object3D } from "three";
import type { Slot } from "@/contract";
import type { CaseVariant } from "@/scene/CaseModel";
import { getSlotMountPoint } from "@/scene/slots";
import { useBuildStore, useMascotStore, useSceneStore } from "@/stores";
import { prefersReducedMotion } from "./gsapHelpers";

export type ExtraSlotStepHook = (timeline: gsap.core.Timeline, slot: Slot) => void;

export interface AssemblyDirectorCallbacks {
  onPartPresented?: (slot: Slot) => void;
  onSlotPulse?: (slot: Slot | null) => void;
  onSlotMounted?: (slot: Slot) => void;
  onAssemblyComplete?: () => void;
}

export interface AssemblyDirectorOptions {
  slots: readonly Slot[];
  caseVariant?: CaseVariant;
  slotObjects?: Partial<Record<Slot, Object3D | null>>;
  speed?: 1 | 2;
  reducedMotion?: boolean;
  /** Extension point for future screws (#33) and cables (#34) without rewriting the choreographer */
  extraSlotSteps?: Partial<Record<Slot, ExtraSlotStepHook>>;
  callbacks?: AssemblyDirectorCallbacks;
}

export interface AssemblyDirectorController {
  timeline: gsap.core.Timeline;
  skip: () => void;
  setPaused: (paused: boolean) => void;
  setSpeed: (speed: 1 | 2) => void;
  destroy: () => void;
}

const SLOT_APPROACH_DURATION_S = 0.65;
const SLOT_PULSE_DURATION_S = 0.45;
const SLOT_DWELL_DURATION_S = 0.95;

/**
 * Default store-bridge callbacks connecting assemblyDirector events to
 * useBuildStore, useSceneStore (auto-focus camera while respecting manual user orbit),
 * and useMascotStore (Spark cues).
 */
export function createStoreAssemblyCallbacks(
  onPulse?: (slot: Slot | null) => void,
): AssemblyDirectorCallbacks {
  return {
    onPartPresented: (slot) => {
      useBuildStore.getState().setActiveAssemblySlot(slot);
      useMascotStore.getState().presentSlotCue(slot);
      // Respect user manual orbit takeover: only auto-focus camera if user is not in "free" mode
      if (useSceneStore.getState().cameraMode !== "free") {
        useSceneStore.getState().focusSlot(slot);
      }
    },
    onSlotPulse: (slot) => {
      onPulse?.(slot);
    },
    onSlotMounted: (slot) => {
      useBuildStore.getState().markSlotMounted(slot);
    },
    onAssemblyComplete: () => {
      onPulse?.(null);
      useBuildStore.getState().markAllMounted();
      useMascotStore.getState().completeAssemblyCue();
      useSceneStore.getState().setAnimating(false);
      useSceneStore.getState().setPaused(false);
      if (useSceneStore.getState().cameraMode !== "free") {
        useSceneStore.getState().resetCamera();
      }
    },
  };
}

/**
 * Snap all slot objects directly to their mounted final positions.
 */
function snapAllObjects(
  slots: readonly Slot[],
  slotObjects: Partial<Record<Slot, Object3D | null>>,
  caseVariant: CaseVariant,
): void {
  for (const slot of slots) {
    const obj = slotObjects[slot];
    if (!obj) continue;
    const mp = getSlotMountPoint(slot, caseVariant);
    obj.position.set(mp.finalPosition[0], mp.finalPosition[1], mp.finalPosition[2]);
    obj.visible = true;
  }
}

/**
 * Master GSAP choreographer for PC hardware assembly (~17-19s for 8 parts at 1x speed).
 */
export function createAssemblyDirector(
  options: AssemblyDirectorOptions,
): AssemblyDirectorController {
  const {
    slots,
    caseVariant = "mid_tower_glass",
    slotObjects = {},
    speed = 1,
    reducedMotion = prefersReducedMotion(),
    extraSlotSteps,
    callbacks = {},
  } = options;

  let completed = false;
  const finishOnce = () => {
    if (completed) return;
    completed = true;
    callbacks.onSlotPulse?.(null);
    callbacks.onAssemblyComplete?.();
  };

  if (slots.length === 0 || reducedMotion) {
    snapAllObjects(slots, slotObjects, caseVariant);
    for (const slot of slots) {
      callbacks.onSlotMounted?.(slot);
    }
    const emptyTl = gsap.timeline();
    finishOnce();
    return {
      timeline: emptyTl,
      skip: () => finishOnce(),
      setPaused: () => {},
      setSpeed: () => {},
      destroy: () => emptyTl.kill(),
    };
  }

  const timeline = gsap.timeline({
    paused: false,
    onComplete: finishOnce,
  });
  timeline.timeScale(speed);

  let cursor = 0;

  for (const slot of slots) {
    const mp = getSlotMountPoint(slot, caseVariant);
    const obj = slotObjects[slot];
    const startX = mp.finalPosition[0] + mp.entryOffset[0];
    const startY = mp.finalPosition[1] + mp.entryOffset[1];
    const startZ = mp.finalPosition[2] + mp.entryOffset[2];

    if (obj) {
      obj.visible = false;
      obj.position.set(startX, startY, startZ);
    }

    // 1. Focus camera + announce part to Spark mascot & floating label
    timeline.call(
      () => {
        callbacks.onPartPresented?.(slot);
        if (obj) {
          obj.position.set(startX, startY, startZ);
          obj.visible = true;
        }
      },
      [],
      cursor,
    );

    // 2. Part slides from entryOffset into finalPosition with subtle mechanical overshoot
    if (obj) {
      timeline.to(
        obj.position,
        {
          x: mp.finalPosition[0],
          y: mp.finalPosition[1],
          z: mp.finalPosition[2],
          duration: SLOT_APPROACH_DURATION_S,
          ease: "back.out(1.2)",
        },
        cursor + 0.15,
      );
    } else {
      // Reserve identical pacing even when testing headless or animating the case shell
      timeline.to({}, { duration: SLOT_APPROACH_DURATION_S }, cursor + 0.15);
    }

    const snapAt = cursor + 0.15 + SLOT_APPROACH_DURATION_S;

    // 3. Snap confirmation pulse + mark mounted
    timeline.call(
      () => {
        callbacks.onSlotPulse?.(slot);
        callbacks.onSlotMounted?.(slot);
      },
      [],
      snapAt,
    );

    // 4. Optional extension hook for screws (#33) & cables (#34)
    const hook = extraSlotSteps?.[slot];
    if (hook) {
      const subTl = gsap.timeline();
      hook(subTl, slot);
      timeline.add(subTl, snapAt + 0.05);
    }

    // 5. Clear pulse after confirmation glow
    timeline.call(
      () => {
        callbacks.onSlotPulse?.(null);
      },
      [],
      snapAt + SLOT_PULSE_DURATION_S,
    );

    // Advance cursor with readable dwell time
    cursor = snapAt + SLOT_PULSE_DURATION_S + SLOT_DWELL_DURATION_S;
  }

  // Ensure timeline reaches the final dwell before triggering onComplete
  timeline.to({}, { duration: 0.05 }, cursor);

  return {
    timeline,
    skip: () => {
      timeline.kill();
      snapAllObjects(slots, slotObjects, caseVariant);
      for (const slot of slots) {
        callbacks.onSlotMounted?.(slot);
      }
      finishOnce();
    },
    setPaused: (paused) => {
      timeline.paused(paused);
    },
    setSpeed: (nextSpeed) => {
      timeline.timeScale(nextSpeed);
    },
    destroy: () => {
      timeline.kill();
    },
  };
}

/**
 * Reverse unmount animation used when swapping/replacing parts on an updated recommendation.
 */
export function createUnmountTimeline(
  slots: readonly Slot[],
  slotObjects: Partial<Record<Slot, Object3D | null>>,
  caseVariant: CaseVariant = "mid_tower_glass",
  onComplete?: () => void,
): gsap.core.Timeline {
  const tl = gsap.timeline({ onComplete });
  if (prefersReducedMotion()) {
    for (const slot of slots) {
      const obj = slotObjects[slot];
      if (obj) obj.visible = false;
    }
    onComplete?.();
    return tl;
  }

  for (const slot of slots) {
    const obj = slotObjects[slot];
    if (!obj) continue;
    const mp = getSlotMountPoint(slot, caseVariant);
    tl.to(
      obj.position,
      {
        x: mp.finalPosition[0] + mp.entryOffset[0],
        y: mp.finalPosition[1] + mp.entryOffset[1],
        z: mp.finalPosition[2] + mp.entryOffset[2],
        duration: 0.35,
        ease: "power2.in",
        onComplete: () => {
          obj.visible = false;
        },
      },
      0,
    );
  }
  return tl;
}
