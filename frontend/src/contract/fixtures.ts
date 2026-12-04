import buildBalancedJson from "../../../contract/fixtures/build_balanced.json";
import buildCriticalJson from "../../../contract/fixtures/build_critical_alerts.json";
import buildMaxJson from "../../../contract/fixtures/build_max_performance.json";
import buildSafeJson from "../../../contract/fixtures/build_zero_headache.json";
import intakesJson from "../../../contract/fixtures/intakes.json";
import {
  EXPECTED_CONTRACT_VERSION,
  type BuildIntake,
  type BuildRecommendation,
  type IntakeInterpretation,
  type IntakeOptions,
  type RiskTier,
} from "./index";

export const FIXTURE_BUILDS = {
  balanced: buildBalancedJson as BuildRecommendation,
  max_performance: buildMaxJson as BuildRecommendation,
  zero_headache: buildSafeJson as BuildRecommendation,
  critical_alerts: buildCriticalJson as BuildRecommendation,
} as const;

export const FIXTURE_INTAKES = intakesJson as BuildIntake[];

export const FIXTURE_INTAKE_OPTIONS: IntakeOptions = {
  contract_version: EXPECTED_CONTRACT_VERSION,
  risk_tiers: [
    {
      id: "max_performance",
      label: "Máximo Desempenho",
      description:
        "Prioriza o maior desempenho bruto possível no orçamento, aceitando marcas de entrada e importação.",
      pros: ["Mais FPS ou núcleos por real investido", "Acesso a kits custo-benefício"],
      cons: ["Garantia reduzida ou internacional", "Possível tributação e prazo maior"],
      allowed_stores: ["aliexpress", "kabum", "pichau", "terabyte", "amazon"],
    },
    {
      id: "balanced",
      label: "Equilibrado",
      description:
        "Combina excelente custo-benefício com marcas consolidadas nos componentes críticos (fonte, placa-mãe e SSD).",
      pros: ["Ótimo equilíbrio desempenho/confiança", "Lojas nacionais com entrega rápida"],
      cons: ["Menos agressivo que kits importados"],
      allowed_stores: ["kabum", "pichau", "terabyte", "amazon"],
    },
    {
      id: "zero_headache",
      label: "Sem Dor de Cabeça",
      description:
        "Apenas marcas estabelecidas ou premium, garantia nacional e lojas tradicionais brasileiras.",
      pros: ["RMA nacional simplificado", "Zero importação ou peças white-label"],
      cons: ["Custo um pouco mais alto por faixa"],
      allowed_stores: ["kabum", "pichau", "terabyte", "amazon"],
    },
  ],
  price_bands: [
    {
      id: "entry",
      label: "Entrada",
      min_brl: 2200,
      max_brl: 3799,
      description: "Jogos competitivos e uso geral fluido em 1080p.",
    },
    {
      id: "mainstream",
      label: "Intermediário",
      min_brl: 3800,
      max_brl: 6499,
      description: "Jogos AAA em 1080p alto/ultra e produtividade avançada.",
    },
    {
      id: "advanced",
      label: "Avançado",
      min_brl: 6500,
      max_brl: 10499,
      description: "1440p fluido, edição de vídeo e desenvolvimento pesado.",
    },
    {
      id: "enthusiast",
      label: "Entusiasta",
      min_brl: 10500,
      max_brl: null,
      description: "4K, renderização 3D e máxima longevidade de plataforma.",
    },
  ],
  use_cases: [
    {
      id: "gaming",
      label: "Jogos",
      description: "Jogos competitivos ou AAA em 1080p, 1440p ou 4K.",
    },
    {
      id: "productivity",
      label: "Produtividade",
      description: "Multitarefa, planilhas e escritório.",
    },
    {
      id: "content_creation",
      label: "Criação de conteúdo",
      description: "Edição de vídeo, design, 3D e streaming.",
    },
    {
      id: "development",
      label: "Desenvolvimento",
      description: "IDEs, containers Docker, compilação e IA local.",
    },
    { id: "general", label: "Uso geral", description: "Estudos, navegação e uso cotidiano." },
  ],
  resolutions: ["1080p", "1440p", "4k"],
  targets: [
    { id: "cs2", name: "Counter-Strike 2", category: "game" },
    { id: "valorant", name: "Valorant", category: "game" },
    { id: "gta_v", name: "Grand Theft Auto V", category: "game" },
    { id: "cyberpunk_2077", name: "Cyberpunk 2077", category: "game" },
    { id: "elden_ring", name: "Elden Ring", category: "game" },
    { id: "davinci_resolve", name: "DaVinci Resolve", category: "software" },
    { id: "blender", name: "Blender", category: "software" },
    { id: "docker_ide", name: "Docker + IDE", category: "software" },
  ],
};

export function getFixtureRecommendationForIntake(intake: BuildIntake): BuildRecommendation {
  const tier: RiskTier = intake.risk_tier ?? "balanced";
  const base = FIXTURE_BUILDS[tier] ?? FIXTURE_BUILDS.balanced;
  return {
    ...base,
    intake,
  };
}

export function interpretIntakeFromFixture(freeText: string): IntakeInterpretation {
  const lower = freeText.toLowerCase();
  const budgetMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(?:mil|k)/);
  const rawMatch = lower.match(/\b(\d{4,5})\b/);
  let budget = 5000;
  if (budgetMatch?.[1]) {
    budget = Math.round(Number(budgetMatch[1].replace(",", ".")) * 1000);
  } else if (rawMatch?.[1]) {
    budget = Number(rawMatch[1]);
  }
  budget = Math.min(25000, Math.max(2200, budget));

  const risk_tier: RiskTier =
    lower.includes("dor de cabeça") || lower.includes("garantia")
      ? "zero_headache"
      : lower.includes("máximo") || lower.includes("xeon") || lower.includes("aliexpress")
        ? "max_performance"
        : "balanced";

  const matchedTargets: string[] = [];
  if (lower.includes("cs2") || lower.includes("counter")) matchedTargets.push("cs2");
  if (lower.includes("valorant")) matchedTargets.push("valorant");
  if (lower.includes("cyberpunk")) matchedTargets.push("cyberpunk_2077");
  if (lower.includes("gta")) matchedTargets.push("gta_v");
  if (lower.includes("davinci")) matchedTargets.push("davinci_resolve");

  return {
    suggested_intake: {
      budget_brl: budget,
      price_band: null,
      use_cases:
        lower.includes("vídeo") || lower.includes("davinci") ? ["content_creation"] : ["gaming"],
      targets: matchedTargets,
      free_text: freeText,
      resolution: lower.includes("4k") ? "4k" : lower.includes("1440") ? "1440p" : "1080p",
      target_fps: lower.includes("144") ? 144 : 60,
      risk_tier,
      preferences: { rgb: "indifferent", case_size: "any", avoid_brands: [] },
    },
    understood_summary: `Entendi um orçamento aproximado de R$ ${budget.toLocaleString("pt-BR")} no perfil ${risk_tier}.`,
    uncertainties:
      matchedTargets.length === 0
        ? ["Quais jogos ou programas específicos você pretende rodar?"]
        : [],
    matched_targets: matchedTargets,
    ai_fallback: true,
  };
}
