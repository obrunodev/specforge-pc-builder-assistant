"use client";

import Link from "next/link";
import { Button, Chip, GlassPanel } from "@/components/ui";
import type { MascotState } from "@/contract";
import { MASCOT_STATE_LABELS_PT, Mascot, MascotRenderer } from "@/mascot";
import { useMascotStore } from "@/stores";

const DEMO_CUES: Record<MascotState, string> = {
  idle: "Pronto quando você quiser! Pode responder passo a passo ou me contar o que quer jogar.",
  thinking: "Testando combinações compatíveis para o seu orçamento e perfil de risco...",
  presenting_part:
    "Encaixando o Ryzen 5 5600 — excelente equilíbrio para rodar jogos competitivos em 1080p.",
  warning_risk:
    "Atenção nesta peça: entrega muito desempenho por real, mas depende de importação e garantia reduzida.",
  completed:
    "Máquina pronta e validada! Clique em qualquer peça no gabinete para ver detalhes e links de busca.",
};

const ALL_STATES: MascotState[] = [
  "idle",
  "thinking",
  "presenting_part",
  "warning_risk",
  "completed",
];

export function MascotPlaygroundClient() {
  const currentState = useMascotStore((s) => s.state);
  const queueLen = useMascotStore((s) => s.queue.length);
  const triggerImmediate = useMascotStore((s) => s.triggerImmediate);
  const enqueueCue = useMascotStore((s) => s.enqueueCue);
  const setMinimized = useMascotStore((s) => s.setMinimized);
  const setMuted = useMascotStore((s) => s.setMuted);

  const runBurstTest = () => {
    setMinimized(false);
    setMuted(false);
    enqueueCue({
      state: "presenting_part",
      message: "1/3 — Instalando placa-mãe B550M...",
      atSlot: "motherboard",
    });
    enqueueCue({
      state: "presenting_part",
      message: "2/3 — Instalando processador Ryzen 5...",
      atSlot: "cpu",
    });
    enqueueCue({
      state: "warning_risk",
      message: "Alerta prioritário: verificando margem térmica do cooler!",
      atSlot: "cpu_cooler",
    });
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-accent-text font-mono text-xs uppercase">Playground · Mascote</p>
          <h1 className="font-display text-fg-primary text-2xl font-bold">
            Spark — 5 estados canônicos e fila de eventos
          </h1>
        </div>
        <Link
          href="/"
          className="text-fg-secondary hover:text-accent-text rounded-sf-sm px-3 py-1.5 text-sm transition-colors"
        >
          ← Estúdio principal
        </Link>
      </header>

      {/* Live state triggers */}
      <GlassPanel className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-fg-muted font-mono text-xs uppercase">Disparar estado manualmente</p>
          <div className="flex items-center gap-2">
            <Chip tone="info" mono>
              Estado: {currentState}
            </Chip>
            <Chip tone="neutral" mono>
              Fila: {queueLen}
            </Chip>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {ALL_STATES.map((st) => (
            <Button
              key={st}
              variant={currentState === st ? "primary" : "secondary"}
              size="sm"
              onClick={() => {
                setMinimized(false);
                setMuted(false);
                triggerImmediate(st, DEMO_CUES[st]);
              }}
            >
              {MASCOT_STATE_LABELS_PT[st]} ({st})
            </Button>
          ))}
          <Button variant="ghost" size="sm" onClick={runBurstTest}>
            Testar rajada (anti-flicker + warning_risk)
          </Button>
        </div>
      </GlassPanel>

      {/* All 5 states side by side */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {ALL_STATES.map((st) => (
          <GlassPanel key={st} className="flex flex-col items-center gap-2 p-4 text-center">
            <MascotRenderer state={st} size={96} />
            <p className="text-fg-primary text-sm font-semibold">{MASCOT_STATE_LABELS_PT[st]}</p>
            <p className="text-fg-muted font-mono text-[11px]">{st}</p>
          </GlassPanel>
        ))}
      </div>

      {/* Live widget preview stage */}
      <GlassPanel className="relative flex min-h-52 items-end p-5">
        <Mascot size={88} />
      </GlassPanel>
    </div>
  );
}
