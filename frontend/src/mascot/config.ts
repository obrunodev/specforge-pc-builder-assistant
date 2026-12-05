import type { MascotState } from "@/contract";

export type MascotRendererKind = "placeholder" | "rive";

/**
 * Single configuration switch between the SVG/CSS PlaceholderRenderer and the final Rive asset.
 * Switching to Rive once `frontend/public/mascot/spark.riv` is produced requires changing ONLY
 * `renderer` below (or setting `NEXT_PUBLIC_MASCOT_RENDERER=rive`).
 *
 * Alternative renderer note (Lottie):
 * If Lottie is preferred later, add `"lottie"` to `MascotRendererKind`, load per-state JSON files
 * (`spark-idle.json`, `spark-thinking.json`, etc.) behind `MascotRendererProps`, and leave
 * `useMascotStore` and `<Mascot>` completely unchanged.
 */
export const MASCOT_CONFIG = {
  renderer: (process.env.NEXT_PUBLIC_MASCOT_RENDERER === "rive"
    ? "rive"
    : "placeholder") as MascotRendererKind,
  riveSrc: "/mascot/spark.riv",
  artboard: "SparkMain",
  stateMachine: "MascotSM",
  stateInput: "state",
} as const;

export const MASCOT_STATE_INDEX: Record<MascotState, number> = {
  idle: 0,
  thinking: 1,
  presenting_part: 2,
  warning_risk: 3,
  completed: 4,
};

export const MASCOT_STATE_LABELS_PT: Record<MascotState, string> = {
  idle: "Aguardando",
  thinking: "Analisando",
  presenting_part: "Apresentando peça",
  warning_risk: "Ponto de atenção",
  completed: "Montagem pronta",
};

export interface MascotRendererProps {
  state: MascotState;
  size?: number;
  className?: string;
}
