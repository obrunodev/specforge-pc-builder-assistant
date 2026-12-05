"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  BudgetSlider,
  Button,
  Chip,
  formatBrl,
  PRICE_BAND_LABELS,
  RISK_TIER_LABELS,
  Stepper,
} from "@/components/ui";
import type {
  BuildIntake,
  IntakeOptions,
  PriceBand,
  Resolution,
  RiskTier,
  UseCase,
} from "@/contract";
import { apiClient, type createSpecForgeClient } from "@/contract/client";
import { FIXTURE_INTAKE_OPTIONS } from "@/contract/fixtures";
import {
  draftToBuildIntake,
  getVisibleWizardSteps,
  useAssistantStore,
  useMascotStore,
} from "@/stores";
import { FreeTextIntakeCard } from "./FreeTextIntakeCard";

export interface AssistantWizardProps {
  onSubmit: (intake: BuildIntake) => void | Promise<void>;
  isSubmitting?: boolean;
  client?: ReturnType<typeof createSpecForgeClient>;
}

const BAND_SUGGESTED_BUDGET: Record<PriceBand, number> = {
  entry: 3200,
  mainstream: 5200,
  advanced: 8200,
  enthusiast: 13500,
};

const FPS_OPTIONS = [60, 120, 144, 240] as const;

const STORE_LABELS: Record<string, string> = {
  kabum: "KaBuM!",
  pichau: "Pichau",
  terabyte: "Terabyte",
  amazon: "Amazon",
  aliexpress: "AliExpress",
};

const RISK_MASCOT_LINES: Record<
  RiskTier,
  { state: "presenting_part" | "warning_risk"; text: string }
> = {
  max_performance: {
    state: "warning_risk",
    text: "Perfil Máximo Desempenho: entrega mais potência por real, podendo incluir kits importados com garantia reduzida.",
  },
  balanced: {
    state: "presenting_part",
    text: "Perfil Equilibrado: ótimo custo-benefício com foco em marcas confiáveis nos componentes críticos.",
  },
  zero_headache: {
    state: "presenting_part",
    text: "Perfil Sem Dor de Cabeça: somente marcas consolidadas, garantia nacional e lojas tradicionais no Brasil.",
  },
};

export function AssistantWizard({
  onSubmit,
  isSubmitting = false,
  client = apiClient,
}: AssistantWizardProps) {
  const draft = useAssistantStore((s) => s.draft);
  const currentStepIndex = useAssistantStore((s) => s.currentStepIndex);
  const maxVisitedIndex = useAssistantStore((s) => s.maxVisitedIndex);
  const stepError = useAssistantStore((s) => s.stepError);
  const updateDraft = useAssistantStore((s) => s.updateDraft);
  const updatePreferences = useAssistantStore((s) => s.updatePreferences);
  const setStepIndex = useAssistantStore((s) => s.setStepIndex);
  const nextStep = useAssistantStore((s) => s.nextStep);
  const prevStep = useAssistantStore((s) => s.prevStep);
  const resetDraft = useAssistantStore((s) => s.resetDraft);

  const triggerMascot = useMascotStore((s) => s.triggerImmediate);

  const [options, setOptions] = useState<IntakeOptions>(FIXTURE_INTAKE_OPTIONS);
  const [showBandHelper, setShowBandHelper] = useState(false);
  const [targetQuery, setTargetQuery] = useState("");
  const [avoidBrandsText, setAvoidBrandsText] = useState(draft.preferences.avoid_brands.join(", "));

  useEffect(() => {
    let active = true;
    client
      .getIntakeOptions()
      .then((loaded) => {
        if (active) setOptions(loaded);
      })
      .catch(() => {
        // Keep FIXTURE_INTAKE_OPTIONS seamlessly when offline or in fixtures mode
      });
    return () => {
      active = false;
    };
  }, [client]);

  const visibleSteps = useMemo(() => getVisibleWizardSteps(draft.use_cases), [draft.use_cases]);
  const safeIndex = Math.min(currentStepIndex, visibleSteps.length - 1);
  const currentStep = visibleSteps[safeIndex] ?? visibleSteps[0]!;
  const isFirstStep = safeIndex === 0;
  const isLastStep = safeIndex === visibleSteps.length - 1;

  const filteredTargets = useMemo(() => {
    const q = targetQuery.trim().toLowerCase();
    const list = options.targets;
    if (!q) return list.slice(0, 10);
    return list
      .filter((t) => t.name.toLowerCase().includes(q) || t.id.toLowerCase().includes(q))
      .slice(0, 12);
  }, [options.targets, targetQuery]);

  const toggleUseCase = (id: UseCase) => {
    const exists = draft.use_cases.includes(id);
    const next = exists ? draft.use_cases.filter((u) => u !== id) : [...draft.use_cases, id];
    updateDraft({ use_cases: next });
  };

  const toggleTarget = (id: string) => {
    const exists = draft.targets.includes(id);
    const next = exists ? draft.targets.filter((t) => t !== id) : [...draft.targets, id];
    updateDraft({ targets: next });
  };

  const handleFinalSubmit = async () => {
    const intake = draftToBuildIntake(draft);
    await onSubmit(intake);
  };

  const jumpToStepId = (id: string) => {
    const idx = visibleSteps.findIndex((s) => s.id === id);
    if (idx >= 0) setStepIndex(idx);
  };

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="space-y-1">
        <p className="text-accent-text font-mono text-xs tracking-wider uppercase">
          Assistente SpecForge
        </p>
        <h1 className="font-display text-fg-primary text-lg font-bold">
          Configure seu PC passo a passo
        </h1>
      </div>

      {/* Free-text AI intake card */}
      <FreeTextIntakeCard client={client} />

      {/* DS Stepper */}
      <Stepper
        steps={visibleSteps}
        currentIndex={safeIndex}
        maxVisitedIndex={maxVisitedIndex}
        onStepSelect={setStepIndex}
      />

      {stepError && <Alert severity="critical" title="Verifique este passo" message={stepError} />}

      {/* Active Step Content */}
      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        {/* STEP 1: BUDGET */}
        {currentStep.id === "budget" && (
          <div className="space-y-4">
            <BudgetSlider
              value={draft.budget_brl ?? BAND_SUGGESTED_BUDGET[draft.price_band ?? "mainstream"]}
              onChange={(val) => updateDraft({ budget_brl: val })}
              onHelpClick={() => setShowBandHelper((v) => !v)}
            />

            {showBandHelper && (
              <div className="bg-surface/80 border-border-subtle rounded-sf-md space-y-2 border p-3">
                <p className="text-fg-primary text-xs font-semibold">
                  Escolha uma faixa de referência:
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {options.price_bands.map((band) => {
                    const selected = draft.price_band === band.id;
                    return (
                      <button
                        key={band.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          updateDraft({
                            price_band: band.id,
                            budget_brl: BAND_SUGGESTED_BUDGET[band.id],
                          });
                          setShowBandHelper(false);
                        }}
                        className={`rounded-sf-sm border p-2.5 text-left transition-colors ${
                          selected
                            ? "border-accent bg-accent/15"
                            : "border-border-subtle bg-elevated/50 hover:border-border-strong"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-fg-primary text-xs font-semibold">
                            {band.label}
                          </span>
                          <Chip tone={band.id} mono>
                            {band.max_brl
                              ? `${formatBrl(band.min_brl)}–${formatBrl(band.max_brl)}`
                              : `${formatBrl(band.min_brl)}+`}
                          </Chip>
                        </div>
                        <p className="text-fg-secondary mt-1 text-[11px]">{band.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: USE CASES */}
        {currentStep.id === "use_cases" && (
          <div className="space-y-2.5">
            <p className="text-fg-secondary text-xs">
              Selecione um ou mais usos principais para equilibrarmos CPU, placa de vídeo e memória:
            </p>
            <div className="grid grid-cols-1 gap-2">
              {options.use_cases.map((uc) => {
                const active = draft.use_cases.includes(uc.id);
                return (
                  <button
                    key={uc.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleUseCase(uc.id)}
                    className={`rounded-sf-md border px-3.5 py-2.5 text-left transition-colors ${
                      active
                        ? "border-accent bg-accent/15 text-fg-primary"
                        : "border-border-subtle bg-surface/60 text-fg-secondary hover:border-border-strong"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-fg-primary text-sm font-semibold">{uc.label}</span>
                      {active && <Chip tone="info">Selecionado</Chip>}
                    </div>
                    <p className="text-fg-secondary mt-0.5 text-xs">{uc.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 3: GAMES & SOFTWARE TARGETS */}
        {currentStep.id === "targets" && (
          <div className="space-y-3">
            <div>
              <label
                htmlFor="sf-target-search"
                className="text-fg-primary mb-1.5 block text-xs font-medium"
              >
                Buscar jogos ou programas (opcional)
              </label>
              <input
                id="sf-target-search"
                type="search"
                value={targetQuery}
                onChange={(e) => setTargetQuery(e.target.value)}
                placeholder="Ex.: CS2, Cyberpunk, DaVinci Resolve, Blender..."
                className="bg-surface border-border-subtle focus:border-accent text-fg-primary placeholder:text-fg-muted rounded-sf-md h-10 w-full border px-3 text-sm focus:outline-none"
              />
            </div>

            {draft.targets.length > 0 && (
              <div className="flex flex-wrap gap-1.5" aria-label="Alvos selecionados">
                {draft.targets.map((tid) => {
                  const found = options.targets.find((t) => t.id === tid);
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => toggleTarget(tid)}
                      className="bg-accent/20 border-accent text-fg-primary rounded-sf-full inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-medium"
                    >
                      <span>{found?.name ?? tid}</span>
                      <span aria-hidden="true">×</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              {filteredTargets.map((target) => {
                const selected = draft.targets.includes(target.id);
                return (
                  <button
                    key={target.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleTarget(target.id)}
                    className={`rounded-sf-sm border px-2.5 py-1.5 text-left text-xs transition-colors ${
                      selected
                        ? "border-accent bg-accent/15 text-fg-primary font-medium"
                        : "border-border-subtle bg-surface/60 text-fg-secondary hover:border-border-strong"
                    }`}
                  >
                    <span className="block truncate">{target.name}</span>
                    <span className="text-fg-muted font-mono text-[10px]">
                      {target.category === "game" ? "Jogo" : "Programa"}
                    </span>
                  </button>
                );
              })}
            </div>

            <div>
              <label htmlFor="sf-target-notes" className="text-fg-secondary mb-1 block text-xs">
                Observação extra ou outro título (opcional)
              </label>
              <input
                id="sf-target-notes"
                type="text"
                value={draft.free_text ?? ""}
                onChange={(e) => updateDraft({ free_text: e.target.value || null })}
                placeholder="Ex.: quero gravar gameplay ao mesmo tempo"
                className="bg-surface border-border-subtle focus:border-accent text-fg-primary placeholder:text-fg-muted rounded-sf-md h-9 w-full border px-3 text-xs focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* STEP 4: RESOLUTION & TARGET FPS (CONDITIONAL ON GAMING) */}
        {currentStep.id === "resolution" && (
          <div className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="text-fg-primary text-xs font-semibold">
                Resolução do monitor
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {options.resolutions.map((res: Resolution) => {
                  const active = (draft.resolution ?? "1080p") === res;
                  return (
                    <button
                      key={res}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateDraft({ resolution: res })}
                      className={`rounded-sf-md border px-3 py-2.5 font-mono text-sm font-semibold uppercase transition-colors ${
                        active
                          ? "border-accent bg-accent/15 text-accent-text"
                          : "border-border-subtle bg-surface/60 text-fg-secondary hover:border-border-strong"
                      }`}
                    >
                      {res}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-fg-primary text-xs font-semibold">
                Taxa de quadros alvo (FPS)
              </legend>
              <div className="grid grid-cols-4 gap-2">
                {FPS_OPTIONS.map((fps) => {
                  const active = (draft.target_fps ?? 144) === fps;
                  return (
                    <button
                      key={fps}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateDraft({ target_fps: fps })}
                      className={`rounded-sf-md border px-2 py-2 font-mono text-xs font-semibold transition-colors ${
                        active
                          ? "border-accent bg-accent/15 text-accent-text"
                          : "border-border-subtle bg-surface/60 text-fg-secondary hover:border-border-strong"
                      }`}
                    >
                      {fps} FPS
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>
        )}

        {/* STEP 5: RISK TIER */}
        {currentStep.id === "risk_tier" && (
          <div className="space-y-2.5">
            <p className="text-fg-secondary text-xs">
              Escolha o equilíbrio entre potência bruta, marcas e garantia:
            </p>
            <div className="space-y-2.5">
              {options.risk_tiers.map((tier) => {
                const active = draft.risk_tier === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      updateDraft({ risk_tier: tier.id });
                      const cue = RISK_MASCOT_LINES[tier.id];
                      triggerMascot(cue.state, cue.text);
                    }}
                    className={`rounded-sf-md w-full border p-3.5 text-left transition-colors ${
                      active
                        ? "border-accent bg-accent/15"
                        : "border-border-subtle bg-surface/60 hover:border-border-strong"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Chip tone={tier.id} dot>
                        {tier.label}
                      </Chip>
                      {active && (
                        <span className="text-accent-text font-mono text-[11px] font-semibold">
                          Ativo
                        </span>
                      )}
                    </div>
                    <p className="text-fg-secondary mt-2 text-xs">{tier.description}</p>
                    <div className="mt-2 grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2">
                      <ul className="text-status-success space-y-0.5">
                        {tier.pros.map((pro, idx) => (
                          <li key={idx}>+ {pro}</li>
                        ))}
                      </ul>
                      <ul className="text-fg-muted space-y-0.5">
                        {tier.cons.map((con, idx) => (
                          <li key={idx}>• {con}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {tier.allowed_stores.map((store) => (
                        <span
                          key={store}
                          className="bg-elevated text-fg-muted rounded-sf-full px-2 py-0.5 font-mono text-[10px]"
                        >
                          {STORE_LABELS[store] ?? store}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 6: OPTIONAL PREFERENCES */}
        {currentStep.id === "preferences" && (
          <div className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="text-fg-primary text-xs font-semibold">Iluminação RGB</legend>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["yes", "Quero RGB"],
                    ["indifferent", "Tanto faz"],
                    ["no", "Discreto / sem RGB"],
                  ] as const
                ).map(([val, label]) => {
                  const active = draft.preferences.rgb === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updatePreferences({ rgb: val })}
                      className={`rounded-sf-md border px-2.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? "border-accent bg-accent/15 text-fg-primary"
                          : "border-border-subtle bg-surface/60 text-fg-secondary hover:border-border-strong"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-fg-primary text-xs font-semibold">Tamanho do gabinete</legend>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["any", "Qualquer"],
                    ["mid_tower_glass", "Mid Tower"],
                    ["compact_glass", "Compacto"],
                  ] as const
                ).map(([val, label]) => {
                  const active = draft.preferences.case_size === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updatePreferences({ case_size: val })}
                      className={`rounded-sf-md border px-2.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? "border-accent bg-accent/15 text-fg-primary"
                          : "border-border-subtle bg-surface/60 text-fg-secondary hover:border-border-strong"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label
                htmlFor="sf-avoid-brands"
                className="text-fg-primary mb-1 block text-xs font-semibold"
              >
                Marcas que prefere evitar (opcional)
              </label>
              <input
                id="sf-avoid-brands"
                type="text"
                value={avoidBrandsText}
                onChange={(e) => {
                  const text = e.target.value;
                  setAvoidBrandsText(text);
                  const brands = text
                    .split(",")
                    .map((b) => b.trim())
                    .filter(Boolean);
                  updatePreferences({ avoid_brands: brands });
                }}
                placeholder="Ex.: Mancer, Pichau (separadas por vírgula)"
                className="bg-surface border-border-subtle focus:border-accent text-fg-primary placeholder:text-fg-muted rounded-sf-md h-9 w-full border px-3 text-xs focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* STEP 7: REVIEW */}
        {currentStep.id === "review" && (
          <div className="space-y-3">
            <p className="text-fg-secondary text-xs">
              Confira suas respostas antes de gerar a build compatível e iniciar a montagem 3D:
            </p>
            <dl className="divide-border-subtle bg-surface/70 border-border-subtle rounded-sf-md divide-y border text-xs">
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div>
                  <dt className="text-fg-muted">Orçamento</dt>
                  <dd className="text-fg-primary font-mono font-medium">
                    {draft.budget_brl ? formatBrl(draft.budget_brl) : "Por faixa"} ·{" "}
                    {PRICE_BAND_LABELS[draft.price_band ?? "mainstream"]}
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() => jumpToStepId("budget")}
                  className="text-accent-text hover:underline"
                >
                  Editar
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div>
                  <dt className="text-fg-muted">Uso principal</dt>
                  <dd className="text-fg-primary font-medium">
                    {draft.use_cases
                      .map((id) => options.use_cases.find((u) => u.id === id)?.label ?? id)
                      .join(", ")}
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() => jumpToStepId("use_cases")}
                  className="text-accent-text hover:underline"
                >
                  Editar
                </button>
              </div>

              {draft.use_cases.includes("gaming") && (
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div>
                    <dt className="text-fg-muted">Resolução e FPS</dt>
                    <dd className="text-fg-primary font-mono font-medium uppercase">
                      {draft.resolution ?? "1080p"} · {draft.target_fps ?? 144} FPS
                    </dd>
                  </div>
                  <button
                    type="button"
                    onClick={() => jumpToStepId("resolution")}
                    className="text-accent-text hover:underline"
                  >
                    Editar
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div>
                  <dt className="text-fg-muted">Perfil de risco</dt>
                  <dd className="mt-0.5">
                    <Chip tone={draft.risk_tier} dot>
                      {RISK_TIER_LABELS[draft.risk_tier]}
                    </Chip>
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() => jumpToStepId("risk_tier")}
                  className="text-accent-text hover:underline"
                >
                  Editar
                </button>
              </div>

              {draft.targets.length > 0 && (
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div>
                    <dt className="text-fg-muted">Jogos / Programas</dt>
                    <dd className="text-fg-primary">
                      {draft.targets
                        .map((id) => options.targets.find((t) => t.id === id)?.name ?? id)
                        .join(", ")}
                    </dd>
                  </div>
                  <button
                    type="button"
                    onClick={() => jumpToStepId("targets")}
                    className="text-accent-text hover:underline"
                  >
                    Editar
                  </button>
                </div>
              )}
            </dl>
          </div>
        )}
      </div>

      {/* Footer Navigation Actions */}
      <div className="border-border-subtle flex items-center justify-between gap-2 border-t pt-3">
        <div className="flex items-center gap-1.5">
          {!isFirstStep ? (
            <Button type="button" variant="secondary" size="sm" onClick={prevStep}>
              Voltar
            </Button>
          ) : (
            <Button type="button" variant="ghost" size="sm" onClick={resetDraft}>
              Limpar
            </Button>
          )}
        </div>

        {isLastStep ? (
          <Button type="button" disabled={isSubmitting} onClick={handleFinalSubmit}>
            {isSubmitting ? "Montando build..." : "Gerar recomendação"}
          </Button>
        ) : (
          <Button type="button" onClick={() => nextStep()}>
            Próximo
          </Button>
        )}
      </div>
    </div>
  );
}
