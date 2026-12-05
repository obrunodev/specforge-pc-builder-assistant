"use client";

import { SLOT_LABELS_PT, useBuildStore, useSceneStore } from "@/stores";

export function AssemblyControlsHud() {
  const status = useBuildStore((s) => s.status);
  const mountedCount = useBuildStore((s) => s.mountedSlots.length);
  const activeSlot = useBuildStore((s) => s.activeAssemblySlot);
  const replayAssembly = useBuildStore((s) => s.replayAssembly);

  const assemblyPaused = useSceneStore((s) => s.assemblyPaused);
  const assemblySpeed = useSceneStore((s) => s.assemblySpeed);
  const showAllLabels = useSceneStore((s) => s.showAllLabels);
  const togglePause = useSceneStore((s) => s.togglePause);
  const setAssemblySpeed = useSceneStore((s) => s.setAssemblySpeed);
  const requestSkipAssembly = useSceneStore((s) => s.requestSkipAssembly);
  const toggleAllLabels = useSceneStore((s) => s.toggleAllLabels);
  const resetCamera = useSceneStore((s) => s.resetCamera);

  if (status !== "assembling" && status !== "ready") {
    return null;
  }

  return (
    <div
      role="toolbar"
      aria-label="Controles da montagem 3D"
      className="sf-glass border-border-subtle rounded-sf-full flex flex-wrap items-center gap-1.5 border px-2.5 py-1.5 shadow-lg"
    >
      {status === "assembling" ? (
        <>
          <span className="text-fg-secondary px-2 font-mono text-xs">
            Montando {mountedCount}/8
            {activeSlot ? ` · ${SLOT_LABELS_PT[activeSlot]}` : ""}
          </span>

          <button
            type="button"
            onClick={togglePause}
            className="bg-elevated hover:border-accent text-fg-primary border-border-subtle rounded-sf-full border px-2.5 py-1 text-xs font-medium transition-colors"
          >
            {assemblyPaused ? "Continuar" : "Pausar"}
          </button>

          <button
            type="button"
            aria-pressed={assemblySpeed === 2}
            onClick={() => setAssemblySpeed(assemblySpeed === 1 ? 2 : 1)}
            className="bg-elevated hover:border-accent text-fg-primary border-border-subtle rounded-sf-full border px-2.5 py-1 font-mono text-xs font-medium transition-colors"
          >
            {assemblySpeed}×
          </button>

          <button
            type="button"
            onClick={requestSkipAssembly}
            className="bg-accent text-bg-canvas rounded-sf-full px-3 py-1 text-xs font-semibold transition-opacity hover:opacity-90"
          >
            Pular
          </button>
        </>
      ) : (
        <>
          <span className="text-status-success px-2 font-mono text-xs">Build montada (8/8)</span>

          <button
            type="button"
            onClick={() => {
              resetCamera();
              replayAssembly();
            }}
            className="bg-elevated hover:border-accent text-fg-primary border-border-subtle rounded-sf-full border px-2.5 py-1 text-xs font-medium transition-colors"
          >
            Rever montagem
          </button>

          <button
            type="button"
            aria-pressed={showAllLabels}
            onClick={toggleAllLabels}
            className={
              showAllLabels
                ? "bg-accent text-bg-canvas rounded-sf-full px-2.5 py-1 text-xs font-semibold transition-colors"
                : "bg-elevated hover:border-accent text-fg-primary border-border-subtle rounded-sf-full border px-2.5 py-1 text-xs font-medium transition-colors"
            }
          >
            {showAllLabels ? "Ocultar etiquetas" : "Mostrar etiquetas"}
          </button>
        </>
      )}
    </div>
  );
}
