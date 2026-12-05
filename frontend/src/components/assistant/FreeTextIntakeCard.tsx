"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";
import { Alert, Button } from "@/components/ui";
import { apiClient, type createSpecForgeClient } from "@/contract/client";
import { useAssistantStore, useMascotStore } from "@/stores";

export interface FreeTextIntakeCardProps {
  client?: ReturnType<typeof createSpecForgeClient>;
}

export function FreeTextIntakeCard({ client = apiClient }: FreeTextIntakeCardProps) {
  const freeTextInput = useAssistantStore((s) => s.freeTextInput);
  const interpretation = useAssistantStore((s) => s.interpretation);
  const interpreting = useAssistantStore((s) => s.interpreting);
  const setFreeTextInput = useAssistantStore((s) => s.setFreeTextInput);
  const setInterpreting = useAssistantStore((s) => s.setInterpreting);
  const setInterpretation = useAssistantStore((s) => s.setInterpretation);
  const applyInterpretation = useAssistantStore((s) => s.applyInterpretation);
  const triggerMascot = useMascotStore((s) => s.triggerImmediate);

  const [open, setOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleInterpret = async () => {
    const trimmed = freeTextInput.trim();
    if (trimmed.length < 4) {
      setErrorMsg("Descreva em pelo menos algumas palavras o PC que você procura.");
      return;
    }

    setErrorMsg(null);
    setInterpreting(true);
    triggerMascot(
      "thinking",
      "Lendo sua descrição para identificar orçamento, jogos e perfil de risco...",
    );

    try {
      const result = await client.interpretIntake(trimmed);
      setInterpretation(result);
      triggerMascot(
        "presenting_part",
        "Entendi o seu pedido! Confira o resumo no painel e clique em confirmar para preencher os passos.",
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Não foi possível interpretar o texto agora. Você pode seguir pelo passo a passo.";
      setErrorMsg(message);
      triggerMascot(
        "warning_risk",
        "Não consegui conectar para interpretar o texto livre, mas você pode preencher passo a passo normalmente.",
      );
    } finally {
      setInterpreting(false);
    }
  };

  return (
    <div className="bg-surface/70 border-border-subtle rounded-sf-md border p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="text-accent h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="text-fg-primary text-xs font-semibold">Descreva com suas palavras</span>
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="text-accent-text text-xs font-medium hover:underline"
        >
          {open ? "Ocultar" : "Abrir texto livre"}
        </button>
      </div>

      {open && (
        <div className="mt-3 space-y-2.5">
          <label htmlFor="sf-free-text-intake" className="text-fg-secondary block text-xs">
            Ex.: &ldquo;PC até R$ 6.000 para jogar CS2 e Cyberpunk em 1080p sem dor de cabeça&rdquo;
          </label>
          <textarea
            id="sf-free-text-intake"
            rows={2}
            value={freeTextInput}
            onChange={(e) => setFreeTextInput(e.target.value)}
            placeholder="Conte seu orçamento, jogos/programas e preferências..."
            className="bg-canvas border-border-subtle focus:border-accent text-fg-primary placeholder:text-fg-muted rounded-sf-sm w-full resize-none border px-3 py-2 text-xs focus:outline-none"
          />

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={interpreting || freeTextInput.trim().length === 0}
              onClick={handleInterpret}
            >
              {interpreting ? "Interpretando..." : "Interpretar descrição"}
            </Button>
          </div>

          {errorMsg && (
            <Alert severity="warning" title="Texto livre indisponível" message={errorMsg} />
          )}

          {interpretation && (
            <div
              role="region"
              aria-label="Resumo interpretado"
              className="bg-elevated border-accent/40 rounded-sf-sm space-y-2 border p-3 text-xs"
            >
              <p className="text-fg-primary font-medium">{interpretation.understood_summary}</p>
              {interpretation.uncertainties && interpretation.uncertainties.length > 0 && (
                <ul className="text-fg-secondary list-disc space-y-0.5 pl-4 text-[11px]">
                  {interpretation.uncertainties.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    applyInterpretation();
                    setOpen(false);
                    triggerMascot(
                      "presenting_part",
                      "Passos pré-preenchidos! Revise cada detalhe ou avance direto para montar.",
                    );
                  }}
                >
                  Confirmar e preencher passos
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setInterpretation(null)}
                >
                  Descartar
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
