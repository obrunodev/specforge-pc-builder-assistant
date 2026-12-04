"use client";

import dynamic from "next/dynamic";
import type { SceneCanvasProps } from "./SceneCanvasClient";

const DynamicSceneCanvas = dynamic(() => import("./SceneCanvasClient"), {
  ssr: false,
  loading: () => (
    <div className="bg-surface/60 rounded-sf-lg flex h-full min-h-64 w-full items-center justify-center">
      <span className="text-fg-muted font-mono text-xs">Carregando palco 3D...</span>
    </div>
  ),
});

export function SceneCanvas(props: SceneCanvasProps) {
  return <DynamicSceneCanvas {...props} />;
}

export type { SceneCanvasProps };
