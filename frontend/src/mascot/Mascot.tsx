"use client";

import { useEffect, useState } from "react";
import { MASCOT_MIN_DURATION_MS, useMascotStore } from "@/stores";
import { MASCOT_STATE_LABELS_PT } from "./config";
import { MascotRenderer } from "./MascotRenderer";

const COMPLETED_TO_IDLE_TIMEOUT_MS = 8000;
const SHORT_MESSAGE_LIMIT = 140;

export interface MascotProps {
  size?: number;
  className?: string;
}

/**
 * Interactive Spark mascot widget anchored to the bottom-left of the 3D stage.
 * Enforces minimum state duration timers to prevent flickering on rapid cue bursts,
 * announces messages via `aria-live="polite"`, and persists minimize/mute preferences.
 */
export function Mascot({ size = 84, className }: MascotProps) {
  const state = useMascotStore((s) => s.state);
  const message = useMascotStore((s) => s.message);
  const queue = useMascotStore((s) => s.queue);
  const minimized = useMascotStore((s) => s.minimized);
  const muted = useMascotStore((s) => s.muted);
  const lastTransitionAt = useMascotStore((s) => s.lastTransitionAt);
  const advanceQueue = useMascotStore((s) => s.advanceQueue);
  const setMinimized = useMascotStore((s) => s.setMinimized);
  const setMuted = useMascotStore((s) => s.setMuted);
  const triggerImmediate = useMascotStore((s) => s.triggerImmediate);

  const [bubbleClosed, setBubbleClosed] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // Reopen speech bubble automatically whenever a new message arrives (unless muted)
  const [prevMessage, setPrevMessage] = useState(message);
  if (message !== prevMessage) {
    setPrevMessage(message);
    if (!muted) {
      setBubbleClosed(false);
      setExpanded(false);
    }
  }

  // Drain queued cues strictly after minimum state duration (anti-flicker)
  useEffect(() => {
    if (queue.length === 0) return;
    const minDuration = MASCOT_MIN_DURATION_MS[state];
    const elapsed = lastTransitionAt > 0 ? Date.now() - lastTransitionAt : minDuration;
    const remaining = Math.max(0, minDuration - elapsed);

    const timer = window.setTimeout(() => {
      advanceQueue();
    }, remaining);

    return () => window.clearTimeout(timer);
  }, [queue, state, lastTransitionAt, advanceQueue]);

  // Gently return from `completed` to `idle` after inactivity when queue is empty
  useEffect(() => {
    if (state !== "completed" || queue.length > 0) return;
    const timer = window.setTimeout(() => {
      triggerImmediate(
        "idle",
        "Máquina pronta! Clique em qualquer peça no gabinete ou no painel para explorar.",
      );
    }, COMPLETED_TO_IDLE_TIMEOUT_MS);

    return () => window.clearTimeout(timer);
  }, [state, queue.length, triggerImmediate]);

  const isLongMessage = message.length > SHORT_MESSAGE_LIMIT;
  const displayedMessage =
    isLongMessage && !expanded ? `${message.slice(0, SHORT_MESSAGE_LIMIT).trimEnd()}…` : message;

  const badgeToneClass =
    state === "warning_risk"
      ? "text-status-warning"
      : state === "completed"
        ? "text-status-success"
        : state === "thinking"
          ? "text-accent-secondary"
          : "text-accent-text";

  if (minimized) {
    return (
      <aside
        aria-label="Mascote Spark minimizado"
        className={`flex items-center gap-2 ${className ?? ""}`}
      >
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="sf-glass-elevated rounded-sf-full border-border-strong hover:border-accent flex items-center gap-2 border px-3 py-1.5 text-xs transition-colors"
        >
          <MascotRenderer state={state} size={28} />
          <span className="text-fg-primary font-mono font-semibold">Spark</span>
          <span className={`font-mono text-[11px] ${badgeToneClass}`}>
            · {MASCOT_STATE_LABELS_PT[state]}
          </span>
        </button>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Assistente Spark"
      className={`flex max-w-md items-end gap-2.5 ${className ?? ""}`}
    >
      {/* Spark Drone Avatar */}
      <button
        type="button"
        onClick={() => setBubbleClosed(false)}
        aria-label="Mostrar fala do mascote Spark"
        className="sf-glass rounded-sf-lg border-border-subtle hover:border-accent shrink-0 border p-1 transition-colors"
      >
        <MascotRenderer state={state} size={size} />
      </button>

      {/* Speech Bubble */}
      {!muted && !bubbleClosed && (
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sf-glass-elevated rounded-sf-lg border-border-strong relative flex max-w-xs flex-col gap-1.5 border px-3.5 py-2.5 shadow-lg"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-fg-primary font-mono text-xs font-semibold">Spark</span>
              <span className={`font-mono text-[10px] uppercase ${badgeToneClass}`}>
                {MASCOT_STATE_LABELS_PT[state]}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMuted(true)}
                aria-label="Silenciar falas do Spark"
                title="Silenciar falas"
                className="text-fg-muted hover:text-fg-primary rounded-sf-xs px-1.5 py-0.5 text-[11px] transition-colors"
              >
                Silenciar
              </button>
              <button
                type="button"
                onClick={() => setMinimized(true)}
                aria-label="Minimizar Spark"
                title="Minimizar"
                className="text-fg-muted hover:text-fg-primary rounded-sf-xs px-1 py-0.5 text-xs transition-colors"
              >
                —
              </button>
              <button
                type="button"
                onClick={() => setBubbleClosed(true)}
                aria-label="Fechar balão do Spark"
                title="Fechar balão"
                className="text-fg-muted hover:text-fg-primary rounded-sf-xs px-1 py-0.5 text-xs transition-colors"
              >
                ×
              </button>
            </div>
          </div>

          <p className="text-fg-primary text-xs leading-relaxed">{displayedMessage}</p>

          {isLongMessage && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="text-accent-text self-start text-[11px] font-medium hover:underline"
            >
              {expanded ? "Ver menos" : "Ver mais"}
            </button>
          )}
        </div>
      )}

      {/* Muted compact control */}
      {muted && (
        <div className="sf-glass rounded-sf-md border-border-subtle flex items-center gap-2 border px-2.5 py-1.5 text-[11px]">
          <span className="text-fg-muted font-mono">Spark silenciado</span>
          <button
            type="button"
            onClick={() => setMuted(false)}
            className="text-accent-text font-medium hover:underline"
          >
            Ativar falas
          </button>
          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-label="Minimizar Spark"
            className="text-fg-muted hover:text-fg-primary"
          >
            —
          </button>
        </div>
      )}
    </aside>
  );
}
