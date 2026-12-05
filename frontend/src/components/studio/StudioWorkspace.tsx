"use client";

import { RefreshCw, SlidersHorizontal, Wrench } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/animation/gsapHelpers";
import { AssistantWizard } from "@/components/assistant";
import { BuildPanel } from "@/components/build";
import { Alert, Button, Chip } from "@/components/ui";
import type { AlternativeSummary, BuildIntake, BuildRecommendation, MascotCue } from "@/contract";
import { apiClient, type createSpecForgeClient } from "@/contract/client";
import { Mascot } from "@/mascot";
import { StudioStage } from "@/scene/StudioStage";
import { detectWebGLSupport } from "@/scene/StudioStageClient";
import {
  draftToBuildIntake,
  useAssistantStore,
  useBuildStore,
  useMascotStore,
  useSceneStore,
} from "@/stores";

const THINKING_MESSAGES = [
  "Validando compatibilidade entre placa-mãe, processador, memórias e gabinete...",
  "Calculando equilíbrio CPU/GPU e adequação para seus jogos e programas...",
  "Aplicando seu perfil de risco e gerando links de busca atualizados...",
] as const;

type SidePanelTab = "assistant" | "build";

export interface StudioWorkspaceProps {
  client?: ReturnType<typeof createSpecForgeClient>;
  /** Override instant mount in tests when needed */
  forceInstantMount?: boolean;
}

/**
 * Ensures any slot referenced by a `warning` or `critical` alert in the recommendation
 * triggers Spark's `warning_risk` state on that exact slot during assembly.
 */
export function buildEnrichedMascotCues(rec: BuildRecommendation): MascotCue[] {
  const riskySlots = new Set<string>();
  for (const alert of rec.alerts ?? []) {
    if (alert.severity === "warning" || alert.severity === "critical") {
      for (const slot of alert.related_slots ?? []) {
        riskySlots.add(slot);
      }
    }
  }

  return (rec.assistant.cues ?? []).map((cue) => {
    if (cue.at_slot && riskySlots.has(cue.at_slot) && cue.state !== "warning_risk") {
      return { ...cue, state: "warning_risk" as const };
    }
    return cue;
  });
}

export function StudioWorkspace({ client = apiClient, forceInstantMount }: StudioWorkspaceProps) {
  const recommendation = useBuildStore((s) => s.recommendation);
  const status = useBuildStore((s) => s.status);
  const errorMessage = useBuildStore((s) => s.errorMessage);
  const mountedCount = useBuildStore((s) => s.mountedSlots.length);
  const loadRecommendation = useBuildStore((s) => s.loadRecommendation);
  const setBuildStatus = useBuildStore((s) => s.setStatus);
  const setBuildError = useBuildStore((s) => s.setError);

  const loadMascotScript = useMascotStore((s) => s.loadScript);
  const triggerMascot = useMascotStore((s) => s.triggerImmediate);
  const completeAssemblyCue = useMascotStore((s) => s.completeAssemblyCue);

  const setRgbConfig = useSceneStore((s) => s.setRgbConfig);
  const resetCamera = useSceneStore((s) => s.resetCamera);

  const updateDraft = useAssistantStore((s) => s.updateDraft);

  const [activeTab, setActiveTab] = useState<SidePanelTab>(recommendation ? "build" : "assistant");
  const [lastIntake, setLastIntake] = useState<BuildIntake | null>(null);
  const thinkingTimerRef = useRef<number | null>(null);

  const stopThinkingRotation = useCallback(() => {
    if (thinkingTimerRef.current !== null) {
      window.clearInterval(thinkingTimerRef.current);
      thinkingTimerRef.current = null;
    }
  }, []);

  useEffect(() => stopThinkingRotation, [stopThinkingRotation]);

  const requestRecommendation = useCallback(
    async (intake: BuildIntake) => {
      setLastIntake(intake);
      setActiveTab("build");
      setBuildStatus("loading");

      // Rotate PT-BR Spark progress messages while awaiting API response
      let msgIdx = 0;
      triggerMascot("thinking", THINKING_MESSAGES[0]);
      stopThinkingRotation();
      thinkingTimerRef.current = window.setInterval(() => {
        msgIdx = (msgIdx + 1) % THINKING_MESSAGES.length;
        triggerMascot("thinking", THINKING_MESSAGES[msgIdx]!);
      }, 2200);

      try {
        const rec = await client.createRecommendation(intake);
        stopThinkingRotation();

        const enrichedCues = buildEnrichedMascotCues(rec);
        loadMascotScript(enrichedCues, rec.assistant.message);

        const webglOk = detectWebGLSupport();
        const instant = forceInstantMount ?? (!webglOk || prefersReducedMotion());

        loadRecommendation(rec, { instant });

        const desc = useBuildStore.getState().sceneDescriptor;
        if (desc) {
          const rgbWanted = intake.preferences?.rgb !== "no";
          setRgbConfig(rgbWanted, desc.rgbAccentHex);
        }

        if (instant) {
          // If WebGL is unavailable or reduced motion is on, show risk cue if any or completed right away
          const riskCue = enrichedCues.find((c) => c.state === "warning_risk");
          if (riskCue) {
            triggerMascot("warning_risk", riskCue.message, riskCue.at_slot ?? null);
          } else {
            completeAssemblyCue();
          }
          resetCamera();
        }
      } catch (err) {
        stopThinkingRotation();
        const message =
          err instanceof Error
            ? err.message
            : "Não foi possível gerar a recomendação agora. Verifique sua conexão e tente novamente.";
        setBuildError(message);
        triggerMascot(
          "warning_risk",
          "Ops! Não consegui falar com o servidor agora. Suas respostas continuam salvas — clique em tentar novamente.",
        );
      }
    },
    [
      client,
      completeAssemblyCue,
      forceInstantMount,
      loadMascotScript,
      loadRecommendation,
      resetCamera,
      setBuildError,
      setBuildStatus,
      setRgbConfig,
      stopThinkingRotation,
      triggerMascot,
    ],
  );

  const handleSelectAlternative = useCallback(
    (alt: AlternativeSummary) => {
      updateDraft({
        risk_tier: alt.risk_tier,
        price_band: alt.price_band,
      });
      const updatedIntake = draftToBuildIntake(useAssistantStore.getState().draft);
      void requestRecommendation(updatedIntake);
    },
    [requestRecommendation, updateDraft],
  );

  const isLoading = status === "loading";

  return (
    <main className="grid flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-[1fr_29rem] lg:p-6">
      {/* 3D Scene Stage + Spark Mascot Corner */}
      <section
        aria-label="Palco da cena 3D"
        className="relative flex min-h-[28rem] flex-col lg:min-h-[calc(100dvh-6.5rem)]"
      >
        <StudioStage overlayBottomLeft={<Mascot size={80} />} />
      </section>

      {/* Side Panel: Assistant Wizard <-> Build Parts Panel */}
      <aside
        aria-label="Painel do assistente e peças"
        className="sf-glass rounded-sf-lg flex max-h-[calc(100dvh-6.5rem)] min-h-[34rem] flex-col overflow-hidden p-4 lg:p-5"
      >
        {/* Mode Switcher */}
        <div
          role="tablist"
          aria-label="Alternar entre assistente e build"
          className="bg-surface/80 border-border-subtle rounded-sf-md mb-4 grid grid-cols-2 gap-1 border p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "assistant"}
            onClick={() => setActiveTab("assistant")}
            className={`rounded-sf-sm inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "assistant"
                ? "bg-accent text-bg-canvas"
                : "text-fg-secondary hover:text-fg-primary"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Assistente</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "build"}
            onClick={() => setActiveTab("build")}
            className={`rounded-sf-sm inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "build"
                ? "bg-accent text-bg-canvas"
                : "text-fg-secondary hover:text-fg-primary"
            }`}
          >
            <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Minha Build</span>
            {recommendation && (
              <span className="font-mono text-[10px] opacity-85">({mountedCount}/8)</span>
            )}
          </button>
        </div>

        {/* Fixtures Dev Indicator (only visible if NEXT_PUBLIC_USE_FIXTURES=true) */}
        {client.useFixtures && (
          <div className="mb-3 flex items-center justify-between gap-2">
            <Chip tone="warning" mono>
              Modo exemplos (offline)
            </Chip>
          </div>
        )}

        {/* Active Panel Content */}
        <div className="min-h-0 flex-1 overflow-hidden">
          {activeTab === "assistant" ? (
            <AssistantWizard
              client={client}
              isSubmitting={isLoading}
              onSubmit={requestRecommendation}
            />
          ) : status === "error" && errorMessage ? (
            <div className="flex h-full flex-col justify-center gap-4">
              <Alert
                severity="critical"
                title="Falha ao obter recomendação"
                message={errorMessage}
                suggestion="Verifique se o backend FastAPI está em execução ou tente novamente em instantes."
              />
              <div className="flex flex-wrap items-center gap-2">
                {lastIntake && (
                  <Button type="button" onClick={() => void requestRecommendation(lastIntake)}>
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    <span>Tentar novamente</span>
                  </Button>
                )}
                <Button type="button" variant="secondary" onClick={() => setActiveTab("assistant")}>
                  Voltar ao assistente
                </Button>
              </div>
            </div>
          ) : (
            <BuildPanel
              onEditIntake={() => setActiveTab("assistant")}
              onSelectAlternative={handleSelectAlternative}
            />
          )}
        </div>
      </aside>
    </main>
  );
}
