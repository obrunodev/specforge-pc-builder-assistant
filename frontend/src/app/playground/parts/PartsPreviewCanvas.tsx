"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { PartMeshRenderer } from "@/scene/parts";
import { threeTokens } from "@/scene/tokens";
import type { ScenePartDescriptor } from "@/stores";

export interface PartsPreviewCanvasProps {
  descriptor: ScenePartDescriptor;
  rgbEnabled: boolean;
}

export default function PartsPreviewCanvas({ descriptor, rgbEnabled }: PartsPreviewCanvasProps) {
  return (
    <div className="border-border-subtle rounded-sf-lg bg-canvas relative h-[28rem] w-full overflow-hidden border">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [2.4, 1.4, 3.2], fov: 36, near: 0.1, far: 30 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={[threeTokens.scene.background]} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[4, 6, 5]} intensity={2.2} color={threeTokens.light.keyColor} />
        <directionalLight
          position={[-4, 2, 4]}
          intensity={1.0}
          color={threeTokens.light.fillColor}
        />
        <directionalLight
          position={[-2, 4, -5]}
          intensity={1.4}
          color={threeTokens.light.rimColor}
        />

        <Suspense fallback={null}>
          <PartMeshRenderer
            descriptor={descriptor}
            quality="medium"
            caseVariant="mid_tower_glass"
            rgbEnabled={rgbEnabled}
            rgbIntensity={1.0}
            highlightEmissive="#000000"
            highlightIntensity={0}
          />
        </Suspense>

        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.08}
          minDistance={1.2}
          maxDistance={7}
        />
      </Canvas>
    </div>
  );
}
