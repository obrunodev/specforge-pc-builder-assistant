import createClient from "openapi-fetch";
import {
  FIXTURE_INTAKE_OPTIONS,
  getFixtureRecommendationForIntake,
  interpretIntakeFromFixture,
} from "./fixtures";
import {
  EXPECTED_CONTRACT_VERSION,
  warnIfContractMismatch,
  type BuildIntake,
  type BuildListResponse,
  type BuildRecommendation,
  type ErrorResponse,
  type HealthResponse,
  type IntakeInterpretation,
  type IntakeOptions,
  type LlmUsageStatus,
  type paths,
  type SaveBuildRequest,
  type SavedBuild,
  type SessionHistory,
} from "./index";

export class ApiClientError extends Error {
  status: number;
  code: string;
  details: ErrorResponse["details"];

  constructor(
    status: number,
    message: string,
    code = "api_error",
    details: ErrorResponse["details"] = [],
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface SpecForgeClientConfig {
  baseUrl?: string;
  useFixtures?: boolean;
  timeoutMs?: number;
}

export function isFixturesModeEnabled(override?: boolean): boolean {
  if (typeof override === "boolean") return override;
  return process.env.NEXT_PUBLIC_USE_FIXTURES === "true";
}

export function getApiBaseUrl(override?: string): string {
  return override ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
}

async function requestJson<T>(url: string, init: RequestInit = {}, timeoutMs = 20000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      let errPayload: Partial<ErrorResponse> | null = null;
      try {
        errPayload = (await response.json()) as Partial<ErrorResponse>;
      } catch {
        errPayload = null;
      }
      throw new ApiClientError(
        response.status,
        errPayload?.message ?? `Erro na API (HTTP ${response.status}).`,
        errPayload?.code ?? "http_error",
        errPayload?.details ?? [],
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const data = (await response.json()) as T & { contract_version?: string };
    warnIfContractMismatch(data?.contract_version);
    return data;
  } catch (err) {
    if (err instanceof ApiClientError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new ApiClientError(
        408,
        "A requisição demorou mais que o esperado. Tente novamente.",
        "timeout",
      );
    }
    throw new ApiClientError(
      0,
      "Não foi possível conectar ao servidor SpecForge. Verifique se o backend está ativo.",
      "network_error",
    );
  } finally {
    clearTimeout(timer);
  }
}

export function createSpecForgeClient(config: SpecForgeClientConfig = {}) {
  const baseUrl = getApiBaseUrl(config.baseUrl);
  const useFixtures = isFixturesModeEnabled(config.useFixtures);
  const timeoutMs = config.timeoutMs ?? 20000;
  const openApiClient = createClient<paths>({ baseUrl });

  return {
    useFixtures,
    baseUrl,
    raw: openApiClient,

    async getHealth(): Promise<HealthResponse> {
      if (useFixtures) {
        return {
          status: "ok",
          version: "0.1.0-fixtures",
          contract_version: EXPECTED_CONTRACT_VERSION,
        };
      }
      const result = await openApiClient.GET("/health");
      if (!result.data) {
        throw new ApiClientError(result.response.status, "Falha ao consultar /health.");
      }
      warnIfContractMismatch(result.data.contract_version);
      return result.data;
    },

    async getIntakeOptions(): Promise<IntakeOptions> {
      if (useFixtures) return FIXTURE_INTAKE_OPTIONS;
      return requestJson<IntakeOptions>(`${baseUrl}/api/v1/intake/options`, {}, timeoutMs);
    },

    async interpretIntake(freeText: string): Promise<IntakeInterpretation> {
      if (useFixtures) return interpretIntakeFromFixture(freeText);
      return requestJson<IntakeInterpretation>(
        `${baseUrl}/api/v1/intake/interpret`,
        {
          method: "POST",
          body: JSON.stringify({ free_text: freeText }),
        },
        timeoutMs,
      );
    },

    async createRecommendation(intake: BuildIntake): Promise<BuildRecommendation> {
      if (useFixtures) return getFixtureRecommendationForIntake(intake);
      return requestJson<BuildRecommendation>(
        `${baseUrl}/api/v1/recommendations`,
        {
          method: "POST",
          body: JSON.stringify(intake),
        },
        timeoutMs,
      );
    },

    async saveBuild(payload: SaveBuildRequest): Promise<SavedBuild> {
      return requestJson<SavedBuild>(
        `${baseUrl}/api/v1/builds`,
        { method: "POST", body: JSON.stringify(payload) },
        timeoutMs,
      );
    },

    async listBuilds(limit = 20, offset = 0): Promise<BuildListResponse> {
      if (useFixtures) return { items: [], total: 0, limit, offset };
      return requestJson<BuildListResponse>(
        `${baseUrl}/api/v1/builds?limit=${limit}&offset=${offset}`,
        {},
        timeoutMs,
      );
    },

    async getBuild(id: string): Promise<SavedBuild> {
      return requestJson<SavedBuild>(
        `${baseUrl}/api/v1/builds/${encodeURIComponent(id)}`,
        {},
        timeoutMs,
      );
    },

    async deleteBuild(id: string): Promise<void> {
      await requestJson<void>(
        `${baseUrl}/api/v1/builds/${encodeURIComponent(id)}`,
        { method: "DELETE" },
        timeoutMs,
      );
    },

    async duplicateBuild(id: string): Promise<SavedBuild> {
      return requestJson<SavedBuild>(
        `${baseUrl}/api/v1/builds/${encodeURIComponent(id)}/duplicate`,
        { method: "POST" },
        timeoutMs,
      );
    },

    async getSessionHistory(id: string): Promise<SessionHistory> {
      return requestJson<SessionHistory>(
        `${baseUrl}/api/v1/sessions/${encodeURIComponent(id)}`,
        {},
        timeoutMs,
      );
    },

    async getLlmUsage(): Promise<LlmUsageStatus> {
      if (useFixtures) {
        return {
          month: "2026-12",
          provider: "mock",
          model: "fixtures",
          monthly_budget_usd: 2.0,
          spent_usd: 0,
          remaining_usd: 2.0,
          budget_reached: false,
          total_calls: 0,
        };
      }
      return requestJson<LlmUsageStatus>(`${baseUrl}/api/v1/llm/usage`, {}, timeoutMs);
    },
  };
}

export const apiClient = createSpecForgeClient();
