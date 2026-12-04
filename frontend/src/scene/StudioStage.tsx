"use client";

import dynamic from "next/dynamic";
import type { StudioStageProps } from "./StudioStageClient";

const StudioStageDynamic = dynamic(() => import("./StudioStageClient"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      aria-label="Carregando estúdio 3D"
      className="sf-glass rounded-sf-lg flex h-full min-h-[28rem] w-full flex-col items-center justify-center gap-2 p-6 text-center"
    >
      <div className="border-accent h-7 w-7 animate-spin rounded-full border-2 border-t-transparent" />
      <p className="text-fg-secondary font-mono text-xs">Inicializando estúdio 3D...</p>
    </div>
  ),
});

export function StudioStage(props: StudioStageProps) {
  return <StudioStageDynamic {...props} />;
}
