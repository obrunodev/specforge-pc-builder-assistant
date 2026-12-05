import { create } from "zustand";
import { devtools } from "zustand/middleware";
import {
  CANONICAL_ASSEMBLY_ORDER,
  isContractMajorCompatible,
  type BuildPart,
  type BuildRecommendation,
  type Slot,
} from "@/contract";
import { recommendationToScene, type SceneDescriptor } from "./contractAdapter";

export type BuildStatus = "idle" | "loading" | "assembling" | "ready" | "error";

export interface BuildState {
  recommendation: BuildRecommendation | null;
  previousPartIds: Partial<Record<Slot, string>>;
  partsBySlot: Partial<Record<Slot, BuildPart>>;
  sceneDescriptor: SceneDescriptor | null;
  selectedSlot: Slot | null;
  hoveredSlot: Slot | null;
  status: BuildStatus;
  errorMessage: string | null;
  contractMismatch: boolean;
  assemblyQueue: Slot[];
  mountedSlots: Slot[];
  activeAssemblySlot: Slot | null;
  loadRecommendation: (rec: BuildRecommendation, options?: { instant?: boolean }) => Slot[];
  selectPart: (slot: Slot | null) => void;
  hoverPart: (slot: Slot | null) => void;
  setStatus: (status: BuildStatus) => void;
  setError: (message: string) => void;
  setActiveAssemblySlot: (slot: Slot | null) => void;
  markSlotMounted: (slot: Slot) => void;
  markAllMounted: () => void;
  unmountSlots: (slots: Slot[]) => void;
  replayAssembly: () => void;
  reset: () => void;
}

const initialState = {
  recommendation: null as BuildRecommendation | null,
  previousPartIds: {} as Partial<Record<Slot, string>>,
  partsBySlot: {} as Partial<Record<Slot, BuildPart>>,
  sceneDescriptor: null as SceneDescriptor | null,
  selectedSlot: null as Slot | null,
  hoveredSlot: null as Slot | null,
  status: "idle" as BuildStatus,
  errorMessage: null as string | null,
  contractMismatch: false,
  assemblyQueue: [] as Slot[],
  mountedSlots: [] as Slot[],
  activeAssemblySlot: null as Slot | null,
};

export const useBuildStore = create<BuildState>()(
  devtools(
    (set, get) => ({
      ...initialState,

      loadRecommendation: (rec, options) => {
        const prevParts = get().partsBySlot;
        const prevIds: Partial<Record<Slot, string>> = {};
        for (const slot of CANONICAL_ASSEMBLY_ORDER) {
          const bp = prevParts[slot];
          if (bp) prevIds[slot] = bp.part.id;
        }

        const sceneDescriptor = recommendationToScene(rec);
        const partsBySlot: Partial<Record<Slot, BuildPart>> = {};
        for (const bp of rec.parts) {
          partsBySlot[bp.part.slot] = bp;
        }

        const ordered = sceneDescriptor.orderedSlots;
        const hasPrevious = Object.keys(prevIds).length === CANONICAL_ASSEMBLY_ORDER.length;
        const changedSlots = hasPrevious
          ? ordered.filter((slot) => prevIds[slot] !== partsBySlot[slot]?.part.id)
          : ordered;

        const queue = changedSlots.length > 0 ? changedSlots : ordered;
        const keptMounted = hasPrevious ? ordered.filter((slot) => !queue.includes(slot)) : [];

        const instant = Boolean(options?.instant);
        const mismatch = !isContractMajorCompatible(rec.contract_version);

        set(
          {
            recommendation: rec,
            previousPartIds: prevIds,
            partsBySlot,
            sceneDescriptor,
            selectedSlot: null,
            hoveredSlot: null,
            errorMessage: null,
            contractMismatch: mismatch,
            assemblyQueue: instant ? [] : queue,
            mountedSlots: instant ? [...ordered] : keptMounted,
            activeAssemblySlot: null,
            status: instant ? "ready" : "assembling",
          },
          false,
          "build/loadRecommendation",
        );

        return instant ? [] : queue;
      },

      selectPart: (slot) => set({ selectedSlot: slot }, false, "build/selectPart"),
      hoverPart: (slot) => set({ hoveredSlot: slot }, false, "build/hoverPart"),
      setStatus: (status) =>
        set(
          { status, errorMessage: status === "error" ? get().errorMessage : null },
          false,
          "build/setStatus",
        ),
      setError: (message) =>
        set({ status: "error", errorMessage: message }, false, "build/setError"),
      setActiveAssemblySlot: (slot) => set({ activeAssemblySlot: slot }, false, "build/activeSlot"),

      markSlotMounted: (slot) =>
        set(
          (state) => ({
            mountedSlots: state.mountedSlots.includes(slot)
              ? state.mountedSlots
              : [...state.mountedSlots, slot],
          }),
          false,
          "build/markSlotMounted",
        ),

      markAllMounted: () =>
        set(
          (state) => ({
            mountedSlots: state.sceneDescriptor
              ? [...state.sceneDescriptor.orderedSlots]
              : [...CANONICAL_ASSEMBLY_ORDER],
            activeAssemblySlot: null,
            assemblyQueue: [],
            status: "ready",
          }),
          false,
          "build/markAllMounted",
        ),

      unmountSlots: (slots) =>
        set(
          (state) => ({
            mountedSlots: state.mountedSlots.filter((s) => !slots.includes(s)),
          }),
          false,
          "build/unmountSlots",
        ),

      replayAssembly: () =>
        set(
          (state) => {
            if (!state.recommendation || !state.sceneDescriptor) return state;
            return {
              mountedSlots: [],
              assemblyQueue: [...state.sceneDescriptor.orderedSlots],
              activeAssemblySlot: null,
              selectedSlot: null,
              status: "assembling",
            };
          },
          false,
          "build/replayAssembly",
        ),

      reset: () => set({ ...initialState }, false, "build/reset"),
    }),
    { name: "specforge-build-store" },
  ),
);
