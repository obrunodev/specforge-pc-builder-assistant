"use client";

import { ContactShadows, Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import type { ReactNode } from "react";
import { useBuildStore, useSceneStore } from "@/stores";
import { CameraRig } from "./CameraRig";
import { CaseModel, type CaseVariant } from "./CaseModel";
import { AssemblyStageParts } from "./parts/AssemblyStageParts";
import { PartLabel, shouldShowPartLabel } from "./parts/PartLabel";
import { getSlotMountPoint } from "./slots";
import { threeTokens, type QualityLevel } from "./tokens";

export interface StudioSceneProps {
  children?: ReactNode;
  overrideCaseVariant?: CaseVariant;
}

const NEXT_LOWER_QUALITY: Record<QualityLevel, QualityLevel> = {
  high: "medium",
  medium: "low",
  low: "low",
};

const NEXT_HIGHER_QUALITY: Record<QualityLevel, QualityLevel> = {
  low: "medium",
  medium: "high",
  high: "high",
};

export function StudioScene({ children, overrideCaseVariant }: StudioSceneProps) {
  const qualitySetting = useSceneStore((s) => s.quality);
  const resolvedQuality = useSceneStore((s) => s.resolvedQuality);
  const setResolvedQuality = useSceneStore((s) => s.setResolvedQuality);
  const cameraMode = useSceneStore((s) => s.cameraMode);
  const cameraTarget = useSceneStore((s) => s.cameraTarget);
  const rgbEnabled = useSceneStore((s) => s.rgbEnabled);
  const rgbAccentHex = useSceneStore((s) => s.rgbAccentHex);

  const sceneDescriptor = useBuildStore((s) => s.sceneDescriptor);
  const buildStatus = useBuildStore((s) => s.status);
  const activeAssemblySlot = useBuildStore((s) => s.activeAssemblySlot);
  const selectedSlot = useBuildStore((s) => s.selectedSlot);
  const hoveredSlot = useBuildStore((s) => s.hoveredSlot);
  const selectPart = useBuildStore((s) => s.selectPart);
  const hoverPart = useBuildStore((s) => s.hoverPart);
  const showAllLabels = useSceneStore((s) => s.showAllLabels);
  const focusSlot = useSceneStore((s) => s.focusSlot);

  const caseVariant: CaseVariant =
    overrideCaseVariant ?? sceneDescriptor?.caseVariant ?? "mid_tower_glass";
  const caseDescriptor = sceneDescriptor?.parts.case;
  const focusedInside = cameraMode === "focus" && cameraTarget !== "case";

  const activeAccent = sceneDescriptor?.rgbAccentHex ?? rgbAccentHex;
  const activeRgbIntensity = sceneDescriptor?.rgbIntensity ?? 0.85;

  return (
    <>
      <color attach="background" args={[threeTokens.scene.background]} />
      <fog
        attach="fog"
        args={[threeTokens.scene.background, threeTokens.scene.fogNear, threeTokens.scene.fogFar]}
      />

      {/* Automatic performance degradation when quality === "auto" */}
      {qualitySetting === "auto" && (
        <PerformanceMonitor
          bounds={(refreshrate) => (refreshrate > 90 ? [45, 75] : [26, 52])}
          onDecline={() => {
            const next = NEXT_LOWER_QUALITY[useSceneStore.getState().resolvedQuality];
            setResolvedQuality(next);
          }}
          onIncline={() => {
            const current = useSceneStore.getState().resolvedQuality;
            if (current === "low") {
              setResolvedQuality(NEXT_HIGHER_QUALITY[current]);
            }
          }}
        />
      )}

      {/* 3-Point Studio Lighting from docs/design-system/3d-visual-language.md */}
      <ambientLight intensity={threeTokens.light.ambientIntensity} />
      <directionalLight
        position={[5, 7, 6]}
        intensity={threeTokens.light.keyIntensity}
        color={threeTokens.light.keyColor}
        castShadow={resolvedQuality === "high"}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0005}
      />
      <directionalLight
        position={[-6, 3, 4]}
        intensity={threeTokens.light.fillIntensity}
        color={threeTokens.light.fillColor}
      />
      <directionalLight
        position={[-2, 5, -6]}
        intensity={threeTokens.light.rimIntensity}
        color={threeTokens.light.rimColor}
      />

      {/* Lightweight synthetic Environment with Lightformers (disabled in low) */}
      {resolvedQuality !== "low" && (
        <Environment resolution={resolvedQuality === "high" ? 128 : 64}>
          <Lightformer
            form="rect"
            intensity={1.6}
            color={threeTokens.light.keyColor}
            position={[4, 6, 4]}
            scale={[6, 3, 1]}
            target={[0, 2, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color={threeTokens.light.rimColor}
            position={[-5, 4, -4]}
            scale={[5, 4, 1]}
            target={[0, 2, 0]}
          />
          <Lightformer
            form="ring"
            intensity={0.7}
            color={threeTokens.light.fillColor}
            position={[0, 8, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[6, 6, 1]}
          />
        </Environment>
      )}

      {/* Matte Studio Floor + Subtle Pedestal Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[14, 48]} />
        <meshStandardMaterial
          color={threeTokens.scene.floorColor}
          roughness={0.88}
          metalness={0.08}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[3.05, 3.1, 64]} />
        <meshStandardMaterial
          color={activeAccent}
          emissive={activeAccent}
          emissiveIntensity={rgbEnabled ? 0.45 : 0.1}
          transparent
          opacity={0.35}
          toneMapped={false}
        />
      </mesh>

      {/* Grounding Contact Shadows (disabled in low) */}
      {resolvedQuality !== "low" && (
        <ContactShadows
          position={[0, 0.008, 0]}
          opacity={0.5}
          scale={10}
          blur={2.1}
          far={4.5}
          frames={1}
        />
      )}

      {/* Parametric Glass PC Case */}
      <CaseModel
        variant={caseVariant}
        quality={resolvedQuality}
        primaryColor={caseDescriptor?.primaryColor ?? threeTokens.material.caseFrame}
        accentColor={caseDescriptor?.accentColor ?? activeAccent}
        rgbEnabled={rgbEnabled}
        rgbIntensity={activeRgbIntensity}
        focusedInside={focusedInside}
        highlighted={selectedSlot === "case" || hoveredSlot === "case"}
        onSelect={
          sceneDescriptor
            ? () => {
                selectPart("case");
                focusSlot("case");
              }
            : undefined
        }
        onHoverChange={
          sceneDescriptor
            ? (hovered) => {
                hoverPart(hovered ? "case" : null);
              }
            : undefined
        }
      />

      {/* Floating 3D label for the case slot */}
      {caseDescriptor &&
        shouldShowPartLabel({
          slot: "case",
          status: buildStatus,
          activeAssemblySlot,
          selectedSlot,
          hoveredSlot,
          showAllLabels,
        }) && (
          <PartLabel
            descriptor={caseDescriptor}
            offset={getSlotMountPoint("case", caseVariant).labelOffset}
            selected={selectedSlot === "case" || activeAssemblySlot === "case"}
            onSelect={() => {
              selectPart("case");
              focusSlot("case");
            }}
          />
        )}

      {/* Mounted internal parts (default AssemblyStageParts or custom choreography wrapper) */}
      {children ?? <AssemblyStageParts />}

      {/* OrbitControls + GSAP camera focus transitions */}
      <CameraRig />
    </>
  );
}
