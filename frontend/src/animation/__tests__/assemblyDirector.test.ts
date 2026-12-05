import { Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CANONICAL_ASSEMBLY_ORDER, type Slot } from "@/contract";
import { FIXTURE_BUILDS } from "@/contract/fixtures";
import { getSlotMountPoint } from "@/scene/slots";
import { useBuildStore, useMascotStore, useSceneStore } from "@/stores";
import {
  createAssemblyDirector,
  createStoreAssemblyCallbacks,
  createUnmountTimeline,
} from "../assemblyDirector";

describe("assemblyDirector choreography (#26)", () => {
  beforeEach(() => {
    useBuildStore.getState().reset();
    useSceneStore.getState().resetCamera();
    useMascotStore.getState().reset();
  });

  it("fires onPartPresented and onSlotMounted in canonical order and completes within 15-25s at 1x", () => {
    const presented: Slot[] = [];
    const mounted: Slot[] = [];
    const extraHooksCalled: Slot[] = [];
    const onComplete = vi.fn();

    const objects: Partial<Record<Slot, Object3D>> = {};
    for (const slot of CANONICAL_ASSEMBLY_ORDER) {
      if (slot !== "case") objects[slot] = new Object3D();
    }

    const controller = createAssemblyDirector({
      slots: CANONICAL_ASSEMBLY_ORDER,
      slotObjects: objects,
      reducedMotion: false,
      extraSlotSteps: {
        motherboard: (_tl, slot) => extraHooksCalled.push(slot),
        gpu: (_tl, slot) => extraHooksCalled.push(slot),
      },
      callbacks: {
        onPartPresented: (slot) => presented.push(slot),
        onSlotMounted: (slot) => mounted.push(slot),
        onAssemblyComplete: onComplete,
      },
    });

    // Total duration at 1x speed must fall within 15-25s
    const totalSeconds = controller.timeline.duration();
    expect(totalSeconds).toBeGreaterThanOrEqual(15);
    expect(totalSeconds).toBeLessThanOrEqual(25);

    // Deterministically step timeline to completion
    controller.timeline.progress(1);

    expect(presented).toEqual([...CANONICAL_ASSEMBLY_ORDER]);
    expect(mounted).toEqual([...CANONICAL_ASSEMBLY_ORDER]);
    expect(extraHooksCalled).toEqual(["motherboard", "gpu"]);
    expect(onComplete).toHaveBeenCalledTimes(1);

    // Every object rests at its final mount position
    const gpuMp = getSlotMountPoint("gpu");
    expect(objects.gpu!.position.x).toBeCloseTo(gpuMp.finalPosition[0], 3);
    expect(objects.gpu!.position.y).toBeCloseTo(gpuMp.finalPosition[1], 3);
    expect(objects.gpu!.position.z).toBeCloseTo(gpuMp.finalPosition[2], 3);

    controller.destroy();
  });

  it("updates Zustand stores in order and never overrides manual user 'free' camera mode", () => {
    const rec = FIXTURE_BUILDS.balanced;
    useBuildStore.getState().loadRecommendation(rec);
    useMascotStore.getState().loadScript(rec.assistant.cues ?? []);
    useSceneStore.getState().setCameraMode("free");

    const controller = createAssemblyDirector({
      slots: CANONICAL_ASSEMBLY_ORDER,
      reducedMotion: false,
      callbacks: createStoreAssemblyCallbacks(),
    });

    controller.timeline.progress(1);

    expect(useBuildStore.getState().status).toBe("ready");
    expect(useBuildStore.getState().mountedSlots).toEqual([...CANONICAL_ASSEMBLY_ORDER]);
    expect(useMascotStore.getState().state).toBe("completed");
    // Camera stayed in manual "free" mode instead of hijacking user control
    expect(useSceneStore.getState().cameraMode).toBe("free");

    controller.destroy();
  });

  it("mounts immediately with zero animation under reducedMotion or skip()", () => {
    const gpuObj = new Object3D();
    const onComplete = vi.fn();

    const reducedCtrl = createAssemblyDirector({
      slots: ["gpu"],
      slotObjects: { gpu: gpuObj },
      reducedMotion: true,
      callbacks: { onAssemblyComplete: onComplete },
    });

    const gpuMp = getSlotMountPoint("gpu");
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(gpuObj.visible).toBe(true);
    expect(gpuObj.position.z).toBeCloseTo(gpuMp.finalPosition[2], 3);
    reducedCtrl.destroy();

    // Also test explicit skip()
    const onSkipComplete = vi.fn();
    const ramObj = new Object3D();
    const skipCtrl = createAssemblyDirector({
      slots: ["ram"],
      slotObjects: { ram: ramObj },
      reducedMotion: false,
      callbacks: { onAssemblyComplete: onSkipComplete },
    });
    skipCtrl.skip();
    expect(onSkipComplete).toHaveBeenCalledTimes(1);
    expect(ramObj.visible).toBe(true);
    skipCtrl.destroy();
  });

  it("animates reverse unmount back to entry offset", () => {
    const gpuObj = new Object3D();
    const mp = getSlotMountPoint("gpu");
    gpuObj.position.set(mp.finalPosition[0], mp.finalPosition[1], mp.finalPosition[2]);
    gpuObj.visible = true;

    const tl = createUnmountTimeline(["gpu"], { gpu: gpuObj });
    tl.progress(1);

    expect(gpuObj.position.z).toBeCloseTo(mp.finalPosition[2] + mp.entryOffset[2], 3);
    expect(gpuObj.visible).toBe(false);
    tl.kill();
  });
});
