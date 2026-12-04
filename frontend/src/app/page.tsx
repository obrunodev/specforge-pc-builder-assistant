import Link from "next/link";

export default function HomePage() {
  const isDev = process.env.NODE_ENV !== "production";

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Top HUD Bar */}
      <header className="sf-glass z-20 flex h-14 items-center justify-between border-x-0 border-t-0 px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <span
            className="font-display text-fg-primary text-lg font-bold tracking-tight"
            aria-label="SpecForge"
          >
            ◈ SPEC<span className="text-accent font-semibold">FORGE</span>
          </span>
          <span className="bg-elevated text-fg-muted border-border-subtle rounded-sf-full border px-2.5 py-0.5 font-mono text-xs">
            Estúdio 3D
          </span>
        </div>

        <nav className="flex items-center gap-3" aria-label="Navegação principal">
          {isDev && (
            <>
              <Link
                href="/design-system"
                className="text-fg-secondary hover:text-accent-text rounded-sf-sm px-3 py-1.5 text-sm transition-colors"
              >
                Design System
              </Link>
              <Link
                href="/playground"
                className="text-fg-secondary hover:text-accent-text rounded-sf-sm px-3 py-1.5 text-sm transition-colors"
              >
                Playground 3D
              </Link>
            </>
          )}
        </nav>
      </header>

      {/* Main Studio Shell (zones from docs/design-system/components.md) */}
      <main className="grid flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-[1fr_28rem] lg:p-6">
        {/* 3D Scene Stage + Mascot Corner */}
        <section
          aria-label="Palco da cena 3D"
          className="sf-glass rounded-sf-lg relative flex min-h-72 flex-col items-center justify-center p-6"
        >
          <div className="max-w-md space-y-2 text-center">
            <p className="text-accent-text font-mono text-xs tracking-wider uppercase">
              Palco 3D · Estúdio
            </p>
            <h1 className="font-display text-fg-primary text-2xl font-bold">
              Gabinete interativo em preparação
            </h1>
            <p className="text-fg-secondary text-sm">
              A cena 3D estilizada e o assistente de montagem serão conectados nas próximas etapas
              do roadmap.
            </p>
          </div>

          {/* Mascot Anchor Zone */}
          <aside
            aria-label="Área do mascote Spark"
            className="bg-surface/80 border-border-subtle rounded-sf-md absolute bottom-4 left-4 border px-3 py-2 text-xs"
          >
            <span className="text-accent font-mono">Spark</span>
            <span className="text-fg-muted"> · aguardando ativação</span>
          </aside>
        </section>

        {/* Assistant / Parts Side Panel */}
        <aside
          aria-label="Painel do assistente e peças"
          className="sf-glass rounded-sf-lg flex flex-col justify-between p-6"
        >
          <div className="space-y-3">
            <p className="text-fg-muted font-mono text-xs tracking-wider uppercase">
              Assistente SpecForge
            </p>
            <h2 className="font-display text-fg-primary text-xl font-semibold">
              Painel do Assistente e Peças
            </h2>
            <p className="text-fg-secondary text-sm">
              Estrutura base do frontend configurada com Next.js, Tailwind CSS e tokens W3C DTCG do
              Design System.
            </p>
          </div>

          <div className="border-border-subtle text-fg-muted mt-6 border-t pt-4 font-mono text-xs">
            API configurada: {process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}
          </div>
        </aside>
      </main>
    </div>
  );
}
