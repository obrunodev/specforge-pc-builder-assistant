import Link from "next/link";
import { StudioWorkspace } from "@/components/studio";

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

        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Navegação principal">
          {isDev && (
            <>
              <Link
                href="/design-system"
                className="text-fg-secondary hover:text-accent-text rounded-sf-sm px-2.5 py-1.5 text-xs transition-colors sm:text-sm"
              >
                Design System
              </Link>
              <Link
                href="/playground/parts"
                className="text-fg-secondary hover:text-accent-text rounded-sf-sm px-2.5 py-1.5 text-xs transition-colors sm:text-sm"
              >
                Peças 3D
              </Link>
              <Link
                href="/playground/mascot"
                className="text-fg-secondary hover:text-accent-text rounded-sf-sm px-2.5 py-1.5 text-xs transition-colors sm:text-sm"
              >
                Mascote
              </Link>
            </>
          )}
        </nav>
      </header>

      {/* End-to-End Studio Workspace (3D Stage + Spark Mascot + Assistant Wizard + Build Panel) */}
      <StudioWorkspace />
    </div>
  );
}
