import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { MascotCue, MascotState, Slot } from "@/contract";

export const MASCOT_STATE_PRIORITY: Record<MascotState, number> = {
  warning_risk: 4,
  presenting_part: 3,
  thinking: 2,
  completed: 1,
  idle: 0,
};

export interface QueuedMascotCue {
  id: string;
  atSlot: Slot | null;
  state: MascotState;
  message: string;
  priority: number;
}

export interface MascotStoreState {
  state: MascotState;
  message: string;
  activeSlot: Slot | null;
  queue: QueuedMascotCue[];
  cuesBySlot: Partial<Record<Slot, MascotCue>>;
  completedCue: MascotCue | null;
  minimized: boolean;
  muted: boolean;
  lastTransitionAt: number;
  loadScript: (cues: MascotCue[], fallbackMessage?: string) => void;
  enqueueCue: (cue: { state: MascotState; message: string; atSlot?: Slot | null }) => void;
  triggerImmediate: (state: MascotState, message: string, atSlot?: Slot | null) => void;
  presentSlotCue: (slot: Slot) => void;
  completeAssemblyCue: () => void;
  advanceQueue: () => void;
  setMinimized: (minimized: boolean) => void;
  setMuted: (muted: boolean) => void;
  reset: () => void;
}

const DEFAULT_IDLE_MESSAGE =
  "Pronto quando você quiser! Responda passo a passo ou descreva o PC que procura.";

let cueSeq = 0;

function makeQueuedCue(cue: {
  state: MascotState;
  message: string;
  atSlot?: Slot | null;
}): QueuedMascotCue {
  cueSeq += 1;
  return {
    id: `cue-${cueSeq}`,
    atSlot: cue.atSlot ?? null,
    state: cue.state,
    message: cue.message,
    priority: MASCOT_STATE_PRIORITY[cue.state],
  };
}

export const useMascotStore = create<MascotStoreState>()(
  devtools(
    (set, get) => ({
      state: "idle",
      message: DEFAULT_IDLE_MESSAGE,
      activeSlot: null,
      queue: [],
      cuesBySlot: {},
      completedCue: null,
      minimized: false,
      muted: false,
      lastTransitionAt: 0,

      loadScript: (cues, fallbackMessage) => {
        const cuesBySlot: Partial<Record<Slot, MascotCue>> = {};
        let completedCue: MascotCue | null = null;
        for (const cue of cues) {
          if (cue.at_slot) {
            cuesBySlot[cue.at_slot] = cue;
          } else if (cue.state === "completed") {
            completedCue = cue;
          }
        }
        set(
          {
            cuesBySlot,
            completedCue,
            queue: [],
            ...(fallbackMessage ? { message: fallbackMessage } : {}),
          },
          false,
          "mascot/loadScript",
        );
      },

      enqueueCue: (cue) => {
        const incoming = makeQueuedCue(cue);
        const current = get();
        const currentPriority = MASCOT_STATE_PRIORITY[current.state];

        // Higher-priority cue (e.g., warning_risk interrupting presenting_part) preempts immediately
        if (incoming.priority > currentPriority || current.state === "idle") {
          set(
            {
              state: incoming.state,
              message: incoming.message,
              activeSlot: incoming.atSlot,
              lastTransitionAt: Date.now(),
            },
            false,
            "mascot/preempt",
          );
          return;
        }

        // Insert into priority-ordered queue, capping length to 3 to avoid stale backlog
        const nextQueue = [...current.queue, incoming]
          .sort((a, b) => b.priority - a.priority)
          .slice(0, 3);
        set({ queue: nextQueue }, false, "mascot/enqueue");
      },

      triggerImmediate: (state, message, atSlot = null) =>
        set(
          {
            state,
            message,
            activeSlot: atSlot,
            lastTransitionAt: Date.now(),
          },
          false,
          "mascot/triggerImmediate",
        ),

      presentSlotCue: (slot) => {
        const cue = get().cuesBySlot[slot];
        if (!cue) return;
        get().triggerImmediate(cue.state, cue.message, slot);
      },

      completeAssemblyCue: () => {
        const cue = get().completedCue;
        get().triggerImmediate(
          "completed",
          cue?.message ?? "Máquina pronta e validada! Clique em qualquer peça para ver detalhes.",
          null,
        );
      },

      advanceQueue: () => {
        const current = get();
        if (current.queue.length === 0) return;
        const [next, ...rest] = current.queue;
        if (!next) return;
        set(
          {
            state: next.state,
            message: next.message,
            activeSlot: next.atSlot,
            queue: rest,
            lastTransitionAt: Date.now(),
          },
          false,
          "mascot/advanceQueue",
        );
      },

      setMinimized: (minimized) => set({ minimized }, false, "mascot/setMinimized"),
      setMuted: (muted) => set({ muted }, false, "mascot/setMuted"),

      reset: () =>
        set(
          {
            state: "idle",
            message: DEFAULT_IDLE_MESSAGE,
            activeSlot: null,
            queue: [],
            cuesBySlot: {},
            completedCue: null,
            lastTransitionAt: Date.now(),
          },
          false,
          "mascot/reset",
        ),
    }),
    { name: "specforge-mascot-store" },
  ),
);
