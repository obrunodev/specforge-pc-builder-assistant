import type { components, paths } from "./generated";

export type { components, paths };

export type Alert = components["schemas"]["Alert"];
export type AlertKind = components["schemas"]["AlertKind"];
export type AlertSeverity = components["schemas"]["AlertSeverity"];
export type AlternativeSummary = components["schemas"]["AlternativeSummary"];
export type AssistantPayload = components["schemas"]["AssistantPayload"];
export type BuildIntake = components["schemas"]["BuildIntake"];
export type BuildListResponse = components["schemas"]["BuildListResponse"];
export type BuildPart = components["schemas"]["BuildPart"];
export type BuildPreferences = components["schemas"]["BuildPreferences"];
export type BuildRecommendation = components["schemas"]["BuildRecommendation"];
export type BuildSummary = components["schemas"]["BuildSummary"];
export type CaseSpecs = components["schemas"]["CaseSpecs"];
export type CpuCoolerSpecs = components["schemas"]["CpuCoolerSpecs"];
export type CpuSpecs = components["schemas"]["CpuSpecs"];
export type DimensionsMm = components["schemas"]["DimensionsMm"];
export type ErrorDetail = components["schemas"]["ErrorDetail"];
export type ErrorResponse = components["schemas"]["ErrorResponse"];
export type GpuSpecs = components["schemas"]["GpuSpecs"];
export type HealthResponse = components["schemas"]["HealthResponse"];
export type IntakeInterpretation = components["schemas"]["IntakeInterpretation"];
export type IntakeOptions = components["schemas"]["IntakeOptions"];
export type InterpretIntakeRequest = components["schemas"]["InterpretIntakeRequest"];
export type LlmUsageStatus = components["schemas"]["LlmUsageStatus"];
export type MascotCue = components["schemas"]["MascotCue"];
export type MascotState = components["schemas"]["MascotState"];
export type MotherboardSpecs = components["schemas"]["MotherboardSpecs"];
export type Part = components["schemas"]["Part"];
export type PriceBand = components["schemas"]["PriceBand"];
export type PriceBandRange = components["schemas"]["PriceBandRange"];
export type PsuSpecs = components["schemas"]["PsuSpecs"];
export type RamSpecs = components["schemas"]["RamSpecs"];
export type RequirementFit = components["schemas"]["RequirementFit"];
export type RequirementFitStatus = components["schemas"]["RequirementFitStatus"];
export type Resolution = components["schemas"]["Resolution"];
export type RgbConfig = components["schemas"]["RgbConfig"];
export type RgbMode = components["schemas"]["RgbMode"];
export type RiskTier = components["schemas"]["RiskTier"];
export type RiskTierOption = components["schemas"]["RiskTierOption"];
export type SaveBuildRequest = components["schemas"]["SaveBuildRequest"];
export type SavedBuild = components["schemas"]["SavedBuild"];
export type SearchLink = components["schemas"]["SearchLink"];
export type SessionHistory = components["schemas"]["SessionHistory"];
export type SessionMessageSchema = components["schemas"]["SessionMessageSchema"];
export type Slot = components["schemas"]["Slot"];
export type StorageSpecs = components["schemas"]["StorageSpecs"];
export type Store = components["schemas"]["Store"];
export type TargetOption = components["schemas"]["TargetOption"];
export type UseCase = components["schemas"]["UseCase"];
export type UseCaseOption = components["schemas"]["UseCaseOption"];
export type VisualStyle = components["schemas"]["VisualStyle"];

export const EXPECTED_CONTRACT_VERSION = "1.0.0";
export const EXPECTED_CONTRACT_MAJOR = 1;

export const CANONICAL_ASSEMBLY_ORDER: readonly Slot[] = [
  "case",
  "motherboard",
  "cpu",
  "cpu_cooler",
  "ram",
  "storage",
  "gpu",
  "psu",
] as const;

export function parseMajorVersion(version: string): number | null {
  const majorStr = version.split(".")[0];
  if (!majorStr) return null;
  const parsed = Number.parseInt(majorStr, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

export function isContractMajorCompatible(version: string): boolean {
  return parseMajorVersion(version) === EXPECTED_CONTRACT_MAJOR;
}

export function warnIfContractMismatch(version: string | undefined): boolean {
  if (!version) return false;
  const compatible = isContractMajorCompatible(version);
  if (!compatible && process.env.NODE_ENV !== "production") {
    console.warn(
      `[SpecForge Contract] Major version mismatch: expected ${EXPECTED_CONTRACT_MAJOR}.x, received "${version}".`,
    );
  }
  return !compatible;
}
