import Link from "next/link";
import { notFound } from "next/navigation";
import { designTokens } from "@/styles/tokens.generated";
import { ComponentShowcase } from "./ComponentShowcase";

export const dynamic = "force-dynamic";

const colorGroups = [
  {
    title: "Superfícies e Base de Estúdio",
    items: [
      { label: "bg.canvas", tokenVar: "--sf-color-bg-canvas", className: "bg-canvas" },
      { label: "bg.surface", tokenVar: "--sf-color-bg-surface", className: "bg-surface" },
      { label: "bg.elevated", tokenVar: "--sf-color-bg-elevated", className: "bg-elevated" },
      {
        label: "bg.interactive",
        tokenVar: "--sf-color-bg-interactive",
        className: "bg-interactive",
      },
    ],
  },
  {
    title: "Acentos e Semântica",
    items: [
      { label: "accent.primary", tokenVar: "--sf-color-accent-primary", className: "bg-accent" },
      {
        label: "accent.secondary",
        tokenVar: "--sf-color-accent-secondary",
        className: "bg-accent-secondary",
      },
      {
        label: "status.success",
        tokenVar: "--sf-color-status-success",
        className: "bg-status-success",
      },
      {
        label: "status.warning",
        tokenVar: "--sf-color-status-warning",
        className: "bg-status-warning",
      },
      {
        label: "status.danger",
        tokenVar: "--sf-color-status-danger",
        className: "bg-status-danger",
      },
      { label: "status.info", tokenVar: "--sf-color-status-info", className: "bg-status-info" },
    ],
  },
  {
    title: "Perfis de Risco (RiskTier)",
    items: [
      {
        label: "max_performance",
        tokenVar: "--sf-color-risk-tier-max-performance-main",
        className: "bg-risk-max",
      },
      {
        label: "balanced",
        tokenVar: "--sf-color-risk-tier-balanced-main",
        className: "bg-risk-balanced",
      },
      {
        label: "zero_headache",
        tokenVar: "--sf-color-risk-tier-zero-headache-main",
        className: "bg-risk-safe",
      },
    ],
  },
  {
    title: "Faixas de Investimento (PriceBand)",
    items: [
      { label: "entry", tokenVar: "--sf-color-price-band-entry", className: "bg-band-entry" },
      {
        label: "mainstream",
        tokenVar: "--sf-color-price-band-mainstream",
        className: "bg-band-mainstream",
      },
      {
        label: "advanced",
        tokenVar: "--sf-color-price-band-advanced",
        className: "bg-band-advanced",
      },
      {
        label: "enthusiast",
        tokenVar: "--sf-color-price-band-enthusiast",
        className: "bg-band-enthusiast",
      },
    ],
  },
] as const;

export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const spacingEntries = Object.entries(designTokens.spacing);
  const radiusEntries = Object.entries(designTokens.radius);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-accent-text font-mono text-xs tracking-wider uppercase">
            {designTokens.meta.name} · v{designTokens.meta.version}
          </p>
          <h1 className="font-display text-fg-primary text-3xl font-bold tracking-tight">
            Tokens e Fundamentos do Design System
          </h1>
          <p className="text-fg-secondary text-sm">
            Renderizado diretamente de <code>docs/design-system/tokens/tokens.json</code> via{" "}
            <code>npm run tokens:build</code>.
          </p>
        </div>
        <Link
          href="/"
          className="bg-elevated border-border-strong text-fg-primary hover:border-accent rounded-sf-md border px-4 py-2 text-sm font-medium transition-colors"
        >
          ← Voltar ao estúdio
        </Link>
      </header>

      {/* Palette */}
      <section className="space-y-6">
        <h2 className="font-display text-fg-primary text-2xl font-semibold">Paleta Semântica</h2>
        <div className="space-y-6">
          {colorGroups.map((group) => (
            <div key={group.title} className="sf-glass rounded-sf-lg space-y-4 p-6">
              <h3 className="font-display text-fg-primary text-lg font-semibold">{group.title}</h3>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {group.items.map((item) => (
                  <div
                    key={item.label}
                    className="bg-surface border-border-subtle rounded-sf-md overflow-hidden border"
                  >
                    <div className={`${item.className} h-16 w-full`} />
                    <div className="space-y-0.5 p-3">
                      <p className="text-fg-primary text-xs font-semibold">{item.label}</p>
                      <p className="text-fg-muted truncate font-mono text-xs">{item.tokenVar}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Typography */}
      <section className="sf-glass rounded-sf-lg space-y-5 p-6">
        <h2 className="font-display text-fg-primary text-2xl font-semibold">Tipografia</h2>
        <div className="space-y-4">
          <div>
            <p className="text-fg-muted font-mono text-xs">font-display · Space Grotesk</p>
            <p className="font-display text-fg-primary text-4xl font-bold tracking-tight">
              SpecForge Studio 3D
            </p>
          </div>
          <div>
            <p className="text-fg-muted font-mono text-xs">font-sans · Plus Jakarta Sans</p>
            <p className="text-fg-secondary text-base">
              Clareza antes de espetáculo: toda peça recomendada explica o porquê em português
              acessível.
            </p>
          </div>
          <div>
            <p className="text-fg-muted font-mono text-xs">font-mono · JetBrains Mono (tabular)</p>
            <p className="text-accent-text sf-tabular font-mono text-sm">
              Ryzen 5 5600 · AM4 · 6C/12T · 65W · R$ 5.000 · v1.0.0
            </p>
          </div>
        </div>
      </section>

      {/* Spacing & Radii & Glass Shadows */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="sf-glass rounded-sf-lg space-y-4 p-6">
          <h2 className="font-display text-fg-primary text-xl font-semibold">
            Espaçamento (base 4 px)
          </h2>
          <div className="space-y-2.5">
            {spacingEntries.map(([key, value]) => (
              <div key={key} className="flex items-center gap-3">
                <span className="text-fg-muted sf-tabular w-20 font-mono text-xs">
                  sf-{key} ({value})
                </span>
                <div
                  className="bg-accent rounded-sf-xs h-3"
                  style={{ width: `var(--sf-spacing-${key})` }}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="sf-glass rounded-sf-lg space-y-6 p-6">
          <div className="space-y-4">
            <h2 className="font-display text-fg-primary text-xl font-semibold">Raios de Borda</h2>
            <div className="flex flex-wrap gap-3">
              {radiusEntries.map(([key, value]) => (
                <div
                  key={key}
                  className="bg-elevated border-border-strong flex h-16 w-20 flex-col items-center justify-center border text-center"
                  style={{ borderRadius: `var(--sf-radius-${key})` }}
                >
                  <span className="text-fg-primary font-mono text-xs">{key}</span>
                  <span className="text-fg-muted font-mono text-xs">{value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-fg-primary text-xl font-semibold">
              Sombras e Superfícies de Vidro
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="sf-glass rounded-sf-md p-4 text-xs">
                <p className="text-fg-primary font-semibold">sf-glass</p>
                <p className="text-fg-muted">Painel translúcido padrão</p>
              </div>
              <div className="sf-glass-elevated rounded-sf-md p-4 text-xs">
                <p className="text-fg-primary font-semibold">sf-glass-elevated</p>
                <p className="text-fg-muted">Modal, drawer e balão</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ComponentShowcase />
    </div>
  );
}
