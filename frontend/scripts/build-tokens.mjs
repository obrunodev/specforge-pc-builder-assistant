#!/usr/bin/env node
/**
 * Reads docs/design-system/tokens/tokens.json (W3C DTCG) and generates:
 *   1. frontend/src/styles/tokens.css (CSS custom properties + Tailwind v4 @theme inline)
 *   2. frontend/src/styles/tokens.generated.ts (Typed UI + 3D token constants)
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const tokensPath = resolve(repoRoot, "docs/design-system/tokens/tokens.json");
const outCssPath = resolve(repoRoot, "frontend/src/styles/tokens.css");
const outTsPath = resolve(repoRoot, "frontend/src/styles/tokens.generated.ts");

const raw = JSON.parse(readFileSync(tokensPath, "utf-8"));

function lookupPath(root, dottedPath) {
  let cur = root;
  for (const part of dottedPath.split(".")) {
    if (cur == null || !(part in cur)) {
      throw new Error(`Token alias not found: {${dottedPath}}`);
    }
    cur = cur[part];
  }
  return cur;
}

function resolveValue(node) {
  const val = node.$value;
  if (typeof val === "string" && val.startsWith("{") && val.endsWith("}")) {
    const target = lookupPath(raw, val.slice(1, -1));
    return resolveValue(target);
  }
  return val;
}

function toKebab(str) {
  return str
    .replaceAll("_", "-")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase();
}

function formatCssValue(type, value) {
  if (type === "cubicBezier" && Array.isArray(value)) {
    return `cubic-bezier(${value.join(", ")})`;
  }
  if (type === "fontFamily" && Array.isArray(value)) {
    return value.map((f) => (f.includes(" ") ? `"${f}"` : f)).join(", ");
  }
  return String(value);
}

const cssVars = [];
const resolvedTree = {};

function walk(obj, pathParts, outTarget) {
  for (const [key, val] of Object.entries(obj)) {
    if (key.startsWith("$")) continue;
    const nextPath = [...pathParts, key];
    if (val && typeof val === "object" && "$value" in val) {
      const resolved = resolveValue(val);
      outTarget[key] = resolved;
      if (pathParts[0] !== "meta" && pathParts[0] !== "primitive" && pathParts[0] !== "three") {
        const varParts =
          pathParts[0] === "semantic" && pathParts[1] === "color"
            ? ["color", ...nextPath.slice(2)]
            : nextPath;
        const varName = `--sf-${varParts.map(toKebab).join("-")}`;
        cssVars.push(`  ${varName}: ${formatCssValue(val.$type, resolved)};`);
      }
    } else if (val && typeof val === "object") {
      outTarget[key] = {};
      walk(val, nextPath, outTarget[key]);
    }
  }
}

walk(raw, [], resolvedTree);

const c = resolvedTree.semantic.color;
const radius = resolvedTree.radius;
const spacing = resolvedTree.spacing;
const shadow = resolvedTree.shadow;
const blur = resolvedTree.blur;
const motion = resolvedTree.motion;

const cssHeader = `/* AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY.
 * Source: docs/design-system/tokens/tokens.json
 * Run \`npm run tokens:build\` to regenerate.
 */`;

const cssOutput = `${cssHeader}

:root {
${cssVars.join("\n")}
}

@theme inline {
  /* Semantic background & glass colors */
  --color-canvas: var(--sf-color-bg-canvas);
  --color-surface: var(--sf-color-bg-surface);
  --color-elevated: var(--sf-color-bg-elevated);
  --color-interactive: var(--sf-color-bg-interactive);
  --color-glass: var(--sf-color-glass-surface);
  --color-glass-elevated: var(--sf-color-glass-elevated);

  /* Borders */
  --color-border-subtle: var(--sf-color-border-subtle);
  --color-border-strong: var(--sf-color-border-strong);
  --color-border-focus: var(--sf-color-border-focus);

  /* Text */
  --color-fg-primary: var(--sf-color-text-primary);
  --color-fg-secondary: var(--sf-color-text-secondary);
  --color-fg-muted: var(--sf-color-text-muted);
  --color-fg-inverse: var(--sf-color-text-inverse);

  /* Accents */
  --color-accent: var(--sf-color-accent-primary);
  --color-accent-hover: var(--sf-color-accent-primary-hover);
  --color-accent-text: var(--sf-color-accent-primary-text);
  --color-accent-secondary: var(--sf-color-accent-secondary);

  /* Semantic statuses */
  --color-status-success: var(--sf-color-status-success);
  --color-status-success-bg: var(--sf-color-status-success-bg);
  --color-status-warning: var(--sf-color-status-warning);
  --color-status-warning-bg: var(--sf-color-status-warning-bg);
  --color-status-danger: var(--sf-color-status-danger);
  --color-status-danger-bg: var(--sf-color-status-danger-bg);
  --color-status-info: var(--sf-color-status-info);
  --color-status-info-bg: var(--sf-color-status-info-bg);

  /* Risk tiers */
  --color-risk-max: var(--sf-color-risk-tier-max-performance-main);
  --color-risk-max-bg: var(--sf-color-risk-tier-max-performance-bg);
  --color-risk-max-border: var(--sf-color-risk-tier-max-performance-border);
  --color-risk-balanced: var(--sf-color-risk-tier-balanced-main);
  --color-risk-balanced-bg: var(--sf-color-risk-tier-balanced-bg);
  --color-risk-balanced-border: var(--sf-color-risk-tier-balanced-border);
  --color-risk-safe: var(--sf-color-risk-tier-zero-headache-main);
  --color-risk-safe-bg: var(--sf-color-risk-tier-zero-headache-bg);
  --color-risk-safe-border: var(--sf-color-risk-tier-zero-headache-border);

  /* Price bands */
  --color-band-entry: var(--sf-color-price-band-entry);
  --color-band-mainstream: var(--sf-color-price-band-mainstream);
  --color-band-advanced: var(--sf-color-price-band-advanced);
  --color-band-enthusiast: var(--sf-color-price-band-enthusiast);

  /* Fonts (wired to next/font variables in layout.tsx) */
  --font-display: var(--font-space-grotesk), system-ui, sans-serif;
  --font-sans: var(--font-plus-jakarta), Inter, system-ui, sans-serif;
  --font-mono: var(--font-jetbrains-mono), ui-monospace, monospace;

  /* Radii */
${Object.keys(radius)
  .map((k) => `  --radius-sf-${toKebab(k)}: var(--sf-radius-${toKebab(k)});`)
  .join("\n")}

  /* Spacing helpers */
${Object.keys(spacing)
  .map((k) => `  --spacing-sf-${k}: var(--sf-spacing-${k});`)
  .join("\n")}

  /* Shadows */
${Object.keys(shadow)
  .map((k) => `  --shadow-sf-${toKebab(k)}: var(--sf-shadow-${toKebab(k)});`)
  .join("\n")}

  /* Blurs */
${Object.keys(blur)
  .map((k) => `  --blur-sf-${toKebab(k)}: var(--sf-blur-${toKebab(k)});`)
  .join("\n")}

  /* Motion */
${Object.keys(motion.duration)
  .map((k) => `  --duration-sf-${toKebab(k)}: var(--sf-motion-duration-${toKebab(k)});`)
  .join("\n")}
${Object.keys(motion.easing)
  .map((k) => `  --ease-sf-${toKebab(k)}: var(--sf-motion-easing-${toKebab(k)});`)
  .join("\n")}
}
`;

const tsOutput = `/* AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY.
 * Source: docs/design-system/tokens/tokens.json
 * Run \`npm run tokens:build\` to regenerate.
 */

export const designTokens = ${JSON.stringify(
  {
    meta: resolvedTree.meta,
    semantic: { color: c },
    typography: resolvedTree.typography,
    spacing,
    radius,
    shadow,
    blur,
    opacity: resolvedTree.opacity,
    zIndex: resolvedTree.zIndex,
    breakpoint: resolvedTree.breakpoint,
    motion,
    three: resolvedTree.three,
  },
  null,
  2,
)} as const;

export type DesignTokens = typeof designTokens;
`;

mkdirSync(dirname(outCssPath), { recursive: true });
writeFileSync(outCssPath, cssOutput, "utf-8");
writeFileSync(outTsPath, tsOutput, "utf-8");
console.log(
  `Generated ${cssVars.length} CSS tokens -> src/styles/tokens.css & src/styles/tokens.generated.ts`,
);
