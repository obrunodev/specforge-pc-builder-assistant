"use client";

import { Canvas } from "@react-three/fiber";
import type { ReactNode } from "react";
import { Suspense, useMemo } from "react";
import { CANONICAL_ASSEMBLY_ORDER } from "@/contract";
import { SLOT_LABELS_PT, useBuildStore, useSceneStore, type QualitySetting } from "@/stores";
import { AssemblyControlsHud } from "./AssemblyControlsHud";
import { CAMERA_PRESETS } from "./cameraPresets";
import { StudioScene } from "./StudioScene";
import type { QualityLevel } from "./tokens";

export interface StudioStageProps {
  /** Extra 3D elements rendered inside StudioScene (mounted parts, labels) */
  sceneChildren?: ReactNode;
  /** Bottom-left overlay zone (reserved for Spark mascot) */
  overlayBottomLeft?: ReactNode;
  /** Bottom-center overlay zone (reserved for assembly playback controls) */
  overlayBottomCenter?: ReactNode;
  className?: string;
}

const DPR_BY_QUALITY: Record<QualityLevel, [number, number]> = {
  low: [1, 1],
  medium: [1, 1.5],
  high: [1, 2],
};

const QUALITY_OPTIONS: { value: QualitySetting; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "low", label: "Baixa" },
  { value: "medium", label: "Média" },
  { value: "high", label: "Alta" },
];

export function detectWebGLSupport(): boolean {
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

function WebGLFallback() {
  const recommendation = useBuildStore((s) => s.recommendation);
  const sceneDescriptor = useBuildStore((s) => s.sceneDescriptor);

  return (
    <div
      role="region"
      aria-label="Fallback textual da visualização 3D"
      className="sf-glass rounded-sf-lg flex h-full min-h-80 w-full flex-col items-center justify-center gap-4 p-6 text-center"
    >
      <div className="max-w-md space-y-1.5">
        <p className="text-accent-text font-mono text-xs tracking-wider uppercase">
          Modo compatível · Sem WebGL
        </p>
        <h2 className="font-display text-fg-primary text-lg font-semibold">
          Visualização 3D indisponível neste navegador
        </h2>
        <p className="text-fg-secondary text-sm">
          Seu dispositivo não habilitou aceleração WebGL. Você continua com acesso completo à
          recomendação, justificativas, alertas e links de busca.
        </p>
      </div>

      {recommendation && sceneDescriptor && (
        <div className="bg-surface/80 border-border-subtle rounded-sf-md w-full max-w-lg border p-4 text-left">
          <p className="text-fg-muted mb-2 font-mono text-xs uppercase">
            Resumo das peças da build ({recommendation.risk_tier})
          </p>
          <ul className="divide-border-subtle divide-y text-sm">
            {CANONICAL_ASSEMBLY_ORDER.map((slot) => {
              const part = sceneDescriptor.parts[slot];
              if (!part) return null;
              return (
                <li key={slot} className="flex items-baseline justify-between gap-3 py-1.5">
                  <span className="text-fg-muted text-xs font-medium">{SLOT_LABELS_PT[slot]}</span>
                  <span className="text-fg-primary truncate font-mono text-xs">{part.name}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function StudioStageClient({
  sceneChildren,
  overlayBottomLeft,
  overlayBottomCenter,
  className,
}: StudioStageProps) {
  const quality = useSceneStore((s) => s.quality);
  const resolvedQuality = useSceneStore((s) => s.resolvedQuality);
  const setQuality = useSceneStore((s) => s.setQuality);
  const cameraMode = useSceneStore((s) => s.cameraMode);
  const cameraTarget = useSceneStore((s) => s.cameraTarget);
  const resetCamera = useSceneStore((s) => s.resetCamera);

  const webglAvailable = useMemo(() => detectWebGLSupport(), []);

  if (!webglAvailable) {
    return (
      <div className={className ?? "relative h-full min-h-80 w-full"}>
        <WebGLFallback />
        {overlayBottomLeft && (
          <div className="pointer-events-auto absolute bottom-4 left-4 z-30">
            {overlayBottomLeft}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={
        className ??
        "border-border-subtle rounded-sf-lg bg-canvas relative h-full min-h-[28rem] w-full overflow-hidden border"
      }
    >
      {/* Interactive 3D Studio Canvas */}
      <Canvas
        shadows={resolvedQuality === "high"}
        dpr={DPR_BY_QUALITY[resolvedQuality]}
        camera={{
          position: [...CAMERA_PRESETS.overview.position],
          fov: 38,
          near: 0.1,
          far: 40,
        }}
        gl={{
          antialias: resolvedQuality !== "low",
          powerPreference: "high-performance",
        }}
      >
        <Suspense fallback={null}>
          <StudioScene>{sceneChildren}</StudioScene>
        </Suspense>
      </Canvas>

      {/* Top-Left Stage Indicator */}
      <div className="pointer-events-none absolute top-3 left-3 z-20 flex items-center gap-2">
        <span className="sf-glass rounded-sf-full text-fg-secondary border-border-subtle border px-3 py-1 font-mono text-xs">
          Estúdio 3D
          {cameraTarget !== "overview" ? ` · ${SLOT_LABELS_PT[cameraTarget]}` : ""}
        </span>
      </div>

      {/* Top-Right Quality Selector HUD */}
      <div
        role="group"
        aria-label="Qualidade gráfica da cena 3D"
        className="sf-glass rounded-sf-full border-border-subtle absolute top-3 right-3 z-20 flex items-center gap-1 border p-1"
      >
        {QUALITY_OPTIONS.map((opt) => {
          const active = quality === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              onClick={() => setQuality(opt.value)}
              className={
                active
                  ? "bg-accent text-bg-canvas rounded-sf-full px-2.5 py-1 text-xs font-semibold transition-colors"
                  : "text-fg-secondary hover:text-fg-primary rounded-sf-full px-2.5 py-1 text-xs transition-colors"
              }
            >
              {opt.label}
              {opt.value === "auto" && active ? ` (${resolvedQuality})` : ""}
            </button>
          );
        })}
      </div>

      {/* Bottom-Right Reset Camera Control */}
      {cameraMode !== "overview" && (
        <div className="absolute right-3 bottom-3 z-20">
          <button
            type="button"
            onClick={resetCamera}
            className="sf-glass rounded-sf-md border-border-subtle text-fg-primary hover:border-accent hover:text-accent-text border px-3 py-1.5 text-xs font-medium transition-colors"
          >
            Resetar câmera
          </button>
        </div>
      )}

      {/* Bottom-Center Assembly Controls Slot (#26) */}
      <div className="pointer-events-auto absolute bottom-3 left-1/2 z-20 -translate-x-1/2">
        {overlayBottomCenter ?? <AssemblyControlsHud />}
      </div>

      {/* Bottom-Left Mascot Anchor Slot (#28) */}
      {overlayBottomLeft && (
        <div className="pointer-events-auto absolute bottom-3 left-3 z-30">{overlayBottomLeft}</div>
      )}
    </div>
  );
}
