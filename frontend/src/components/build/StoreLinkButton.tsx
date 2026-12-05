"use client";

import { ExternalLink } from "lucide-react";
import type { SearchLink } from "@/contract";

export interface StoreLinkButtonProps {
  link: SearchLink;
  partName: string;
}

export function StoreLinkButton({ link, partName }: StoreLinkButtonProps) {
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Buscar ${partName} na loja ${link.label} (abre em nova aba)`}
      onClick={(e) => e.stopPropagation()}
      className="bg-elevated border-border-subtle hover:border-accent hover:text-accent-text text-fg-primary rounded-sf-sm inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-medium transition-colors"
    >
      <span>{link.label}</span>
      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
    </a>
  );
}

export function StoreLinksDisclaimer() {
  return (
    <p className="text-fg-muted text-[11px] leading-snug">
      Links de busca nas lojas — preços, frete e disponibilidade variam em tempo real.
    </p>
  );
}
