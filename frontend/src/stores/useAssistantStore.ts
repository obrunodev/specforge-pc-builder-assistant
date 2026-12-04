import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import type {
  BuildIntake,
  BuildPreferences,
  IntakeInterpretation,
  PriceBand,
  Resolution,
  RiskTier,
  UseCase,
} from "@/contract";
import { budgetToPriceBand } from "@/components/ui";

export type WizardStepId =
  "budget" | "use_cases" | "targets" | "resolution" | "risk_tier" | "preferences" | "review";

export const ALL_WIZARD_STEPS: ReadonlyArray<{ id: WizardStepId; label: string }> = [
  { id: "budget", label: "Orçamento" },
  { id: "use_cases", label: "Uso" },
  { id: "targets", label: "Jogos/Apps" },
  { id: "resolution", label: "Resolução" },
  { id: "risk_tier", label: "Perfil" },
  { id: "preferences", label: "Preferências" },
  { id: "review", label: "Revisão" },
];

export interface AssistantDraft {
  budget_brl: number | null;
  price_band: PriceBand | null;
  use_cases: UseCase[];
  targets: string[];
  free_text: string | null;
  resolution: Resolution | null;
  target_fps: number | null;
  risk_tier: RiskTier;
  preferences: {
    rgb: "yes" | "no" | "indifferent";
    case_size: "mid_tower_glass" | "compact_glass" | "any";
    avoid_brands: string[];
  };
}

export const DEFAULT_ASSISTANT_DRAFT: AssistantDraft = {
  budget_brl: 5000,
  price_band: "mainstream",
  use_cases: ["gaming"],
  targets: [],
  free_text: null,
  resolution: "1080p",
  target_fps: 144,
  risk_tier: "balanced",
  preferences: {
    rgb: "indifferent",
    case_size: "any",
    avoid_brands: [],
  },
};

export function getVisibleWizardSteps(useCases: UseCase[]) {
  const hasGaming = useCases.includes("gaming");
  return hasGaming ? [...ALL_WIZARD_STEPS] : ALL_WIZARD_STEPS.filter((s) => s.id !== "resolution");
}

export function validateStep(stepId: WizardStepId, draft: AssistantDraft): string | null {
  if (stepId === "budget") {
    if (draft.budget_brl === null && draft.price_band === null) {
      return "Informe um orçamento em R$ ou selecione uma faixa de investimento.";
    }
    if (draft.budget_brl !== null && (draft.budget_brl < 1500 || draft.budget_brl > 50000)) {
      return "O orçamento deve ficar entre R$ 1.500 e R$ 50.000.";
    }
  }
  if (stepId === "use_cases" && draft.use_cases.length === 0) {
    return "Selecione pelo menos um uso principal para o computador.";
  }
  return null;
}

export function draftToBuildIntake(draft: AssistantDraft): BuildIntake {
  const isGaming = draft.use_cases.includes("gaming");
  return {
    budget_brl: draft.budget_brl,
    price_band:
      draft.price_band ?? (draft.budget_brl ? budgetToPriceBand(draft.budget_brl) : "mainstream"),
    use_cases: draft.use_cases.length > 0 ? draft.use_cases : ["general"],
    targets: draft.targets,
    free_text: draft.free_text?.trim() ? draft.free_text.trim() : null,
    resolution: isGaming ? (draft.resolution ?? "1080p") : null,
    target_fps: isGaming ? (draft.target_fps ?? 60) : null,
    risk_tier: draft.risk_tier,
    preferences: {
      rgb: draft.preferences.rgb,
      case_size: draft.preferences.case_size,
      avoid_brands: draft.preferences.avoid_brands,
    },
  };
}

export interface AssistantState {
  draft: AssistantDraft;
  currentStepIndex: number;
  maxVisitedIndex: number;
  freeTextInput: string;
  interpretation: IntakeInterpretation | null;
  interpreting: boolean;
  stepError: string | null;
  updateDraft: (patch: Partial<AssistantDraft>) => void;
  updatePreferences: (patch: Partial<BuildPreferences>) => void;
  setStepIndex: (index: number) => void;
  nextStep: () => boolean;
  prevStep: () => void;
  setFreeTextInput: (text: string) => void;
  setInterpreting: (loading: boolean) => void;
  setInterpretation: (interpretation: IntakeInterpretation | null) => void;
  applyInterpretation: () => void;
  resetDraft: () => void;
}

export const useAssistantStore = create<AssistantState>()(
  devtools(
    persist(
      (set, get) => ({
        draft: DEFAULT_ASSISTANT_DRAFT,
        currentStepIndex: 0,
        maxVisitedIndex: 0,
        freeTextInput: "",
        interpretation: null,
        interpreting: false,
        stepError: null,

        updateDraft: (patch) =>
          set(
            (state) => {
              const merged: AssistantDraft = { ...state.draft, ...patch };
              if (patch.budget_brl !== undefined && patch.budget_brl !== null) {
                merged.price_band = budgetToPriceBand(patch.budget_brl);
              }
              return { draft: merged, stepError: null };
            },
            false,
            "assistant/updateDraft",
          ),

        updatePreferences: (patch) =>
          set(
            (state) => ({
              draft: {
                ...state.draft,
                preferences: {
                  ...state.draft.preferences,
                  ...patch,
                  avoid_brands: patch.avoid_brands ?? state.draft.preferences.avoid_brands,
                },
              },
              stepError: null,
            }),
            false,
            "assistant/updatePreferences",
          ),

        setStepIndex: (index) =>
          set(
            (state) => {
              const steps = getVisibleWizardSteps(state.draft.use_cases);
              const clamped = Math.min(Math.max(0, index), steps.length - 1);
              return {
                currentStepIndex: clamped,
                maxVisitedIndex: Math.max(state.maxVisitedIndex, clamped),
                stepError: null,
              };
            },
            false,
            "assistant/setStepIndex",
          ),

        nextStep: () => {
          const state = get();
          const steps = getVisibleWizardSteps(state.draft.use_cases);
          const current = steps[state.currentStepIndex];
          if (!current) return false;
          const err = validateStep(current.id, state.draft);
          if (err) {
            set({ stepError: err }, false, "assistant/stepError");
            return false;
          }
          const nextIdx = Math.min(state.currentStepIndex + 1, steps.length - 1);
          set(
            {
              currentStepIndex: nextIdx,
              maxVisitedIndex: Math.max(state.maxVisitedIndex, nextIdx),
              stepError: null,
            },
            false,
            "assistant/nextStep",
          );
          return true;
        },

        prevStep: () =>
          set(
            (state) => ({
              currentStepIndex: Math.max(0, state.currentStepIndex - 1),
              stepError: null,
            }),
            false,
            "assistant/prevStep",
          ),

        setFreeTextInput: (freeTextInput) => set({ freeTextInput }, false, "assistant/freeText"),
        setInterpreting: (interpreting) => set({ interpreting }, false, "assistant/interpreting"),
        setInterpretation: (interpretation) =>
          set({ interpretation }, false, "assistant/setInterpretation"),

        applyInterpretation: () => {
          const interp = get().interpretation;
          if (!interp) return;
          const s = interp.suggested_intake;
          const nextDraft: AssistantDraft = {
            budget_brl: s.budget_brl ?? null,
            price_band:
              s.price_band ?? (s.budget_brl ? budgetToPriceBand(s.budget_brl) : "mainstream"),
            use_cases: s.use_cases.length > 0 ? s.use_cases : ["gaming"],
            targets: s.targets ?? [],
            free_text: s.free_text ?? get().freeTextInput,
            resolution: s.resolution ?? "1080p",
            target_fps: s.target_fps ?? 60,
            risk_tier: s.risk_tier ?? "balanced",
            preferences: {
              rgb: s.preferences?.rgb ?? "indifferent",
              case_size: s.preferences?.case_size ?? "any",
              avoid_brands: s.preferences?.avoid_brands ?? [],
            },
          };
          const steps = getVisibleWizardSteps(nextDraft.use_cases);
          set(
            {
              draft: nextDraft,
              currentStepIndex: steps.length - 1,
              maxVisitedIndex: steps.length - 1,
              stepError: null,
            },
            false,
            "assistant/applyInterpretation",
          );
        },

        resetDraft: () =>
          set(
            {
              draft: DEFAULT_ASSISTANT_DRAFT,
              currentStepIndex: 0,
              maxVisitedIndex: 0,
              freeTextInput: "",
              interpretation: null,
              interpreting: false,
              stepError: null,
            },
            false,
            "assistant/resetDraft",
          ),
      }),
      {
        name: "specforge-assistant-draft-v1",
        partialize: (state) => ({
          draft: state.draft,
          freeTextInput: state.freeTextInput,
        }),
      },
    ),
    { name: "specforge-assistant-store" },
  ),
);
