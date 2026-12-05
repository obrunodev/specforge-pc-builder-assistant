"use client";

import { useRive } from "@rive-app/react-canvas";
import { useEffect, useState } from "react";
import { MASCOT_CONFIG, MASCOT_STATE_INDEX, type MascotRendererProps } from "./config";
import { PlaceholderRenderer } from "./PlaceholderRenderer";

/**
 * Rive renderer binding to `SparkMain` / `MascotSM` / numeric `state` input (0..4).
 * Automatically falls back to `PlaceholderRenderer` if `spark.riv` fails to load.
 */
export default function RiveRenderer({ state, size = 88, className }: MascotRendererProps) {
  const [loadFailed, setLoadFailed] = useState(false);

  const { rive, RiveComponent } = useRive({
    src: MASCOT_CONFIG.riveSrc,
    artboard: MASCOT_CONFIG.artboard,
    stateMachines: MASCOT_CONFIG.stateMachine,
    autoplay: true,
    onLoadError: () => setLoadFailed(true),
  });

  useEffect(() => {
    if (!rive) return;
    const inputs = rive.stateMachineInputs(MASCOT_CONFIG.stateMachine);
    const input = inputs?.find((item) => item.name === MASCOT_CONFIG.stateInput);
    if (input) {
      input.value = MASCOT_STATE_INDEX[state];
    }
  }, [rive, state]);

  if (loadFailed) {
    return <PlaceholderRenderer state={state} size={size} className={className} />;
  }

  return (
    <div
      data-testid="spark-rive-renderer"
      data-state={state}
      className={`relative shrink-0 ${className ?? ""}`}
      style={{ width: size, height: size }}
    >
      <RiveComponent />
    </div>
  );
}
