"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { Button, Chip, GlassPanel } from "@/components/ui";
import type { ScenePartDescriptor } from "@/stores";

const PartsPreviewCanvas = dynamic(() => import("./PartsPreviewCanvas"), {
  ssr: false,
  loading: () => (
    <div className="sf-glass rounded-sf-lg flex h-[28rem] w-full items-center justify-center">
      <p className="text-fg-secondary font-mono text-xs">Carregando preview da peça...</p>
    </div>
  ),
});

export interface PartSamplePreset {
  id: string;
  label: string;
  descriptor: ScenePartDescriptor;
}

export const PART_SAMPLE_PRESETS: PartSamplePreset[] = [
  {
    id: "mobo-atx",
    label: "Placa-mãe · ATX",
    descriptor: {
      slot: "motherboard",
      partId: "sample-mobo-atx",
      name: "B650E Steel ATX",
      brand: "SpecForge Ref",
      variant: "atx",
      primaryColor: "#151C2C",
      accentColor: "#22D3EE",
      rgb: { enabled: true, mode: "static", palette: ["#22D3EE"] },
      dimensions: null,
      assemblyOrder: 2,
      priceBand: "advanced",
      riskTier: "balanced",
      hasAlert: false,
      alertSeverity: null,
      specsSummary: "AM5 · B650E · DDR5 · ATX",
    },
  },
  {
    id: "mobo-matx",
    label: "Placa-mãe · mATX",
    descriptor: {
      slot: "motherboard",
      partId: "sample-mobo-matx",
      name: "B550M Pro mATX",
      brand: "SpecForge Ref",
      variant: "matx",
      primaryColor: "#1A2233",
      accentColor: "#38BDF8",
      rgb: { enabled: false, mode: "off", palette: [] },
      dimensions: null,
      assemblyOrder: 2,
      priceBand: "mainstream",
      riskTier: "zero_headache",
      hasAlert: false,
      alertSeverity: null,
      specsSummary: "AM4 · B550 · DDR4 · MATX",
    },
  },
  {
    id: "mobo-itx",
    label: "Placa-mãe · ITX",
    descriptor: {
      slot: "motherboard",
      partId: "sample-mobo-itx",
      name: "B760I Edge ITX",
      brand: "SpecForge Ref",
      variant: "itx",
      primaryColor: "#111827",
      accentColor: "#A78BFA",
      rgb: { enabled: true, mode: "breathing", palette: ["#A78BFA"] },
      dimensions: null,
      assemblyOrder: 2,
      priceBand: "advanced",
      riskTier: "balanced",
      hasAlert: false,
      alertSeverity: null,
      specsSummary: "LGA1700 · B760 · DDR5 · ITX",
    },
  },
  {
    id: "cpu-am5",
    label: "CPU · AM5",
    descriptor: {
      slot: "cpu",
      partId: "sample-cpu-am5",
      name: "Ryzen 7 7800X3D",
      brand: "AMD",
      variant: "standard",
      primaryColor: "#94A3B8",
      accentColor: "#F97316",
      rgb: { enabled: false, mode: "off", palette: [] },
      dimensions: null,
      assemblyOrder: 3,
      priceBand: "enthusiast",
      riskTier: "balanced",
      hasAlert: false,
      alertSeverity: null,
      specsSummary: "AM5 · 8C/16T · 120W",
      cpuSocket: "AM5",
    },
  },
  {
    id: "cpu-am4",
    label: "CPU · AM4",
    descriptor: {
      slot: "cpu",
      partId: "sample-cpu-am4",
      name: "Ryzen 5 5600",
      brand: "AMD",
      variant: "standard",
      primaryColor: "#94A3B8",
      accentColor: "#EA580C",
      rgb: { enabled: false, mode: "off", palette: [] },
      dimensions: null,
      assemblyOrder: 3,
      priceBand: "mainstream",
      riskTier: "zero_headache",
      hasAlert: false,
      alertSeverity: null,
      specsSummary: "AM4 · 6C/12T · 65W",
      cpuSocket: "AM4",
    },
  },
  {
    id: "cpu-lga1700",
    label: "CPU · LGA1700",
    descriptor: {
      slot: "cpu",
      partId: "sample-cpu-lga",
      name: "Core i5-14600K",
      brand: "Intel",
      variant: "standard",
      primaryColor: "#94A3B8",
      accentColor: "#38BDF8",
      rgb: { enabled: false, mode: "off", palette: [] },
      dimensions: null,
      assemblyOrder: 3,
      priceBand: "advanced",
      riskTier: "balanced",
      hasAlert: false,
      alertSeverity: null,
      specsSummary: "LGA1700 · 14C/20T · 125W",
      cpuSocket: "LGA1700",
    },
  },
  {
    id: "cpu-xeon",
    label: "CPU · Xeon LGA2011-3",
    descriptor: {
      slot: "cpu",
      partId: "sample-cpu-xeon",
      name: "Xeon E5-2680 v4",
      brand: "Intel",
      variant: "standard",
      primaryColor: "#94A3B8",
      accentColor: "#F59E0B",
      rgb: { enabled: false, mode: "off", palette: [] },
      dimensions: null,
      assemblyOrder: 3,
      priceBand: "entry",
      riskTier: "max_performance",
      hasAlert: true,
      alertSeverity: "warning",
      specsSummary: "LGA2011-3 · 14C/28T · 120W",
      cpuSocket: "LGA2011-3",
    },
  },
];

export function PartsPlaygroundClient() {
  const [selectedId, setSelectedId] = useState(PART_SAMPLE_PRESETS[0]!.id);
  const [rgbEnabled, setRgbEnabled] = useState(true);

  const active =
    PART_SAMPLE_PRESETS.find((preset) => preset.id === selectedId) ?? PART_SAMPLE_PRESETS[0]!;

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-accent-text font-mono text-xs uppercase">Playground · Peças 3D</p>
          <h1 className="font-display text-fg-primary text-2xl font-bold">
            Inspetor isolado de peças procedurais
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setRgbEnabled((v) => !v)}>
            RGB: {rgbEnabled ? "Ligado" : "Desligado"}
          </Button>
          <Link
            href="/"
            className="text-fg-secondary hover:text-accent-text rounded-sf-sm px-3 py-1.5 text-sm transition-colors"
          >
            ← Estúdio principal
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]">
        <PartsPreviewCanvas descriptor={active.descriptor} rgbEnabled={rgbEnabled} />

        <GlassPanel className="flex flex-col gap-4 p-4">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-fg-primary text-base font-semibold">
                {active.descriptor.name}
              </span>
              <Chip tone="info" mono>
                {active.descriptor.variant}
              </Chip>
            </div>
            <p className="text-fg-secondary font-mono text-xs">{active.descriptor.specsSummary}</p>
          </div>

          <div className="space-y-2">
            <p className="text-fg-muted font-mono text-xs uppercase">Selecionar variação</p>
            <div className="flex flex-col gap-1.5">
              {PART_SAMPLE_PRESETS.map((preset) => {
                const isSelected = preset.id === active.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedId(preset.id)}
                    className={
                      isSelected
                        ? "bg-accent/20 border-accent text-fg-primary rounded-sf-sm border px-3 py-2 text-left text-sm font-medium"
                        : "bg-surface/60 border-border-subtle text-fg-secondary hover:text-fg-primary rounded-sf-sm border px-3 py-2 text-left text-sm transition-colors"
                    }
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </GlassPanel>
      </div>
    </div>
  );
}
