"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Play, RotateCw, Sparkles } from "lucide-react";
import { Button, Chip, GlassPanel } from "@/components/ui";
import { usePlaygroundStore, type PlaygroundAccent } from "@/stores/usePlaygroundStore";

const RiveSample = dynamic(() => import("@/mascot/RiveSample"), { ssr: false });
const PlaygroundStage = dynamic(() => import("@/scene/PlaygroundStage"), {
  ssr: false,
  loading: () => (
    <div className="bg-surface/60 flex h-[460px] w-full items-center justify-center">
      <span className="text-fg-muted font-mono text-xs">Carregando cena 3D...</span>
    </div>
  ),
});

const ACCENT_OPTIONS: Array<{ id: PlaygroundAccent; label: string }> = [
  { id: "cyan", label: "Equilibrado" },
  { id: "rose", label: "Máximo Desempenho" },
  { id: "emerald", label: "Sem Dor de Cabeça" },
];

export function PlaygroundClient() {
  const accent = usePlaygroundStore((s) => s.accent);
  const autoRotate = usePlaygroundStore((s) => s.autoRotate);
  const pulseCount = usePlaygroundStore((s) => s.pulseCount);
  const setAccent = usePlaygroundStore((s) => s.setAccent);
  const toggleAutoRotate = usePlaygroundStore((s) => s.toggleAutoRotate);
  const triggerPulse = usePlaygroundStore((s) => s.triggerPulse);

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-6 px-4 py-8 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-accent-text font-mono text-xs tracking-wider uppercase">
            Playground 3D · R3F + drei + Zustand + GSAP + Rive
          </p>
          <h1 className="font-display text-fg-primary text-2xl font-bold">
            Validação da Stack de Cena, Estado e Animação
          </h1>
        </div>
        <Link
          href="/"
          className="bg-elevated border-border-strong text-fg-primary hover:border-accent rounded-sf-md border px-4 py-2 text-sm font-medium transition-colors"
        >
          ← Voltar ao estúdio
        </Link>
      </header>

      <div className="grid flex-1 grid-cols-1 gap-6 lg:grid-cols-[1fr_22rem]">
        <GlassPanel className="relative min-h-96 overflow-hidden p-0">
          <PlaygroundStage />
        </GlassPanel>

        <GlassPanel className="flex flex-col justify-between gap-6 p-6">
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-fg-primary text-base font-semibold">
                  Zustand + GSAP
                </h2>
                <Chip tone="neutral" mono>
                  Pulsos: {pulseCount}
                </Chip>
              </div>
              <p className="text-fg-secondary text-xs">
                Teste o estado reativo na cena 3D e dispare a animação mecânica GSAP.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-fg-muted text-xs font-medium">Paleta emissiva (tokens 3D)</p>
              <div className="flex flex-wrap gap-2">
                {ACCENT_OPTIONS.map((opt) => (
                  <Button
                    key={opt.id}
                    size="sm"
                    variant={accent === opt.id ? "primary" : "secondary"}
                    onClick={() => setAccent(opt.id)}
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Button
                variant="primary"
                leftIcon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
                onClick={triggerPulse}
              >
                Animar encaixe (GSAP)
              </Button>
              <Button
                variant="secondary"
                leftIcon={
                  autoRotate ? (
                    <RotateCw className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4" aria-hidden="true" />
                  )
                }
                onClick={toggleAutoRotate}
              >
                {autoRotate ? "Pausar rotação" : "Retomar rotação"}
              </Button>
            </div>
          </div>

          <RiveSample />
        </GlassPanel>
      </div>
    </div>
  );
}
