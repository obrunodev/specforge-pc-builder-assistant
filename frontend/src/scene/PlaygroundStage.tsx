"use client";

import SceneCanvasClient from "./SceneCanvasClient";
import { PlaygroundCubeScene } from "./PlaygroundCubeScene";

export default function PlaygroundStage() {
  return (
    <SceneCanvasClient showStats quality="medium" className="h-[460px] w-full">
      <PlaygroundCubeScene />
    </SceneCanvasClient>
  );
}
