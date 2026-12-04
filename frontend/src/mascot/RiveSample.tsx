"use client";

import { useRive } from "@rive-app/react-canvas";
import { useState } from "react";
import { Chip } from "@/components/ui";

export interface RiveSampleProps {
  src?: string;
}

export default function RiveSample({ src }: RiveSampleProps) {
  const [status, setStatus] = useState<"idle" | "loaded" | "fallback">(src ? "idle" : "fallback");

  const { RiveComponent } = useRive(
    src
      ? {
          src,
          autoplay: true,
          onLoad: () => setStatus("loaded"),
          onLoadError: () => setStatus("fallback"),
        }
      : null,
  );

  return (
    <div className="bg-surface border-border-subtle rounded-sf-md flex items-center gap-4 border p-4">
      <div className="bg-elevated border-border-subtle rounded-sf-md relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden border">
        {src && status !== "fallback" ? (
          <RiveComponent className="h-full w-full" />
        ) : (
          <svg
            viewBox="0 0 64 64"
            className="h-12 w-12"
            role="img"
            aria-label="Spark placeholder Rive"
          >
            <rect
              x="12"
              y="16"
              width="40"
              height="34"
              rx="10"
              fill="var(--sf-color-bg-surface)"
              stroke="var(--sf-color-accent-primary)"
              strokeWidth="2.5"
            />
            <circle cx="25" cy="33" r="4" fill="var(--sf-color-accent-primary)" />
            <circle cx="39" cy="33" r="4" fill="var(--sf-color-accent-primary)" />
            <line
              x1="32"
              y1="8"
              x2="32"
              y2="16"
              stroke="var(--sf-color-accent-primary)"
              strokeWidth="2.5"
            />
            <circle cx="32" cy="7" r="3" fill="var(--sf-color-accent-secondary)" />
          </svg>
        )}
      </div>
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <p className="font-display text-fg-primary text-sm font-semibold">Integração Rive</p>
          <Chip tone={status === "loaded" ? "success" : "info"} mono>
            {status === "loaded" ? "Rive ativo" : "SDK pronto (fallback SVG)"}
          </Chip>
        </div>
        <p className="text-fg-secondary text-xs">
          <code>@rive-app/react-canvas</code> carregado apenas no cliente, pronto para receber{" "}
          <code>spark.riv</code> na issue #28.
        </p>
      </div>
    </div>
  );
}
