"use client";

import dynamic from "next/dynamic";
import { MASCOT_CONFIG, type MascotRendererKind, type MascotRendererProps } from "./config";
import { PlaceholderRenderer } from "./PlaceholderRenderer";

const RiveRendererDynamic = dynamic(() => import("./RiveRenderer"), {
  ssr: false,
  loading: () => null,
});

export interface MascotRendererAdapterProps extends MascotRendererProps {
  renderer?: MascotRendererKind;
}

export function MascotRenderer({
  renderer = MASCOT_CONFIG.renderer,
  ...props
}: MascotRendererAdapterProps) {
  if (renderer === "rive") {
    return <RiveRendererDynamic {...props} />;
  }
  return <PlaceholderRenderer {...props} />;
}
