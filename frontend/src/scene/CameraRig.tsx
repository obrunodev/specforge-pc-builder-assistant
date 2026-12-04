"use client";

import { OrbitControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useRef } from "react";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { prefersReducedMotion } from "@/animation/gsapHelpers";
import { useSceneStore } from "@/stores";
import { CAMERA_PRESETS, ORBIT_LIMITS } from "./cameraPresets";

export function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const tweenRef = useRef<gsap.core.Timeline | null>(null);
  const isProgrammaticRef = useRef(false);

  const { camera } = useThree();
  const cameraTarget = useSceneStore((s) => s.cameraTarget);
  const cameraMode = useSceneStore((s) => s.cameraMode);
  const setCameraMode = useSceneStore((s) => s.setCameraMode);

  // Initialize target to overview on first mount
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const overview = CAMERA_PRESETS.overview;
    camera.position.set(overview.position[0], overview.position[1], overview.position[2]);
    controls.target.set(overview.target[0], overview.target[1], overview.target[2]);
    controls.update();
  }, [camera]);

  // Animate camera whenever store requests overview or slot focus
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || cameraMode === "free") return;

    const preset = CAMERA_PRESETS[cameraTarget] ?? CAMERA_PRESETS.overview;

    if (tweenRef.current) {
      tweenRef.current.kill();
      tweenRef.current = null;
    }

    if (prefersReducedMotion()) {
      camera.position.set(preset.position[0], preset.position[1], preset.position[2]);
      controls.target.set(preset.target[0], preset.target[1], preset.target[2]);
      controls.update();
      return;
    }

    isProgrammaticRef.current = true;
    const tl = gsap.timeline({
      onUpdate: () => {
        controls.update();
      },
      onComplete: () => {
        isProgrammaticRef.current = false;
        tweenRef.current = null;
      },
    });

    tl.to(
      camera.position,
      {
        x: preset.position[0],
        y: preset.position[1],
        z: preset.position[2],
        duration: 0.75,
        ease: "power3.inOut",
      },
      0,
    ).to(
      controls.target,
      {
        x: preset.target[0],
        y: preset.target[1],
        z: preset.target[2],
        duration: 0.75,
        ease: "power3.inOut",
      },
      0,
    );

    tweenRef.current = tl;

    return () => {
      tl.kill();
      isProgrammaticRef.current = false;
    };
  }, [camera, cameraTarget, cameraMode]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={ORBIT_LIMITS.dampingFactor}
      minDistance={ORBIT_LIMITS.minDistance}
      maxDistance={ORBIT_LIMITS.maxDistance}
      minPolarAngle={ORBIT_LIMITS.minPolarAngle}
      maxPolarAngle={ORBIT_LIMITS.maxPolarAngle}
      onStart={() => {
        // User manually grabbed orbit controls -> cancel active tween & switch to free mode
        if (tweenRef.current) {
          tweenRef.current.kill();
          tweenRef.current = null;
        }
        isProgrammaticRef.current = false;
        if (useSceneStore.getState().cameraMode !== "free") {
          setCameraMode("free");
        }
      }}
    />
  );
}
