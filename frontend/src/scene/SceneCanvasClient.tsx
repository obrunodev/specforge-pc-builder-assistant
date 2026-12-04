"use client";

import { ContactShadows, Stats } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { threeTokens, type QualityLevel } from "./tokens";

export interface SceneCanvasProps {
  children: ReactNode;
  quality?: QualityLevel;
  showStats?: boolean;
  cameraPosition?: [number, number, number];
  fov?: number;
  className?: string;
}

const DPR_BY_QUALITY: Record<QualityLevel, [number, number]> = {
  low: [1, 1],
  medium: [1, 1.5],
  high: [1, 2],
};

function hasWebGLSupport(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext && (canvas.getContext("webgl2") || canvas.getContext("webgl")),
    );
  } catch {
    return false;
  }
}

export default function SceneCanvasClient({
  children,
  quality = "medium",
  showStats = false,
  cameraPosition = [3.6, 2.4, 4.2],
  fov = 38,
  className,
}: SceneCanvasProps) {
  if (!hasWebGLSupport()) {
    return (
      <div
        role="status"
        className="sf-glass rounded-sf-lg flex h-full min-h-64 w-full flex-col items-center justify-center gap-2 p-6 text-center"
      >
        <p className="font-display text-fg-primary text-base font-semibold">
          Visualização 3D indisponível neste dispositivo
        </p>
        <p className="text-fg-secondary max-w-md text-sm">
          Seu navegador não habilitou WebGL. Todos os detalhes, justificativas e links das peças
          continuam disponíveis normalmente na lista textual.
        </p>
      </div>
    );
  }

  return (
    <div className={className ?? "relative h-full w-full"}>
      <Canvas
        shadows={quality === "high"}
        dpr={DPR_BY_QUALITY[quality]}
        camera={{ position: cameraPosition, fov, near: 0.1, far: 40 }}
        gl={{ antialias: quality !== "low", powerPreference: "high-performance" }}
      >
        <color attach="background" args={[threeTokens.scene.background]} />
        <ambientLight intensity={threeTokens.light.ambientIntensity} />
        <directionalLight
          position={[5, 7, 6]}
          intensity={threeTokens.light.keyIntensity}
          color={threeTokens.light.keyColor}
          castShadow={quality === "high"}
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

        <Suspense fallback={null}>
          {children}
          {quality !== "low" && (
            <ContactShadows
              position={[0, -0.01, 0]}
              opacity={0.45}
              scale={10}
              blur={2.2}
              far={5}
              frames={1}
            />
          )}
        </Suspense>

        {showStats && process.env.NODE_ENV !== "production" && <Stats />}
      </Canvas>
    </div>
  );
}
