#!/usr/bin/env node
/**
 * Generates frontend/src/contract/generated.ts from contract/openapi.json
 * using openapi-typescript.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const frontendRoot = resolve(__dirname, "..");
const repoRoot = resolve(frontendRoot, "..");
const openapiPath = resolve(repoRoot, "contract/openapi.json");
const outPath = resolve(frontendRoot, "src/contract/generated.ts");
const binPath = resolve(frontendRoot, "node_modules/.bin/openapi-typescript");

mkdirSync(dirname(outPath), { recursive: true });
execFileSync(binPath, [openapiPath, "-o", outPath], { stdio: "inherit" });

const generated = readFileSync(outPath, "utf-8");
const header = `/* eslint-disable */
/* AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY.
 * Source: contract/openapi.json (exported from backend/app/contract/)
 * Run \`make types\` at the repository root to regenerate.
 */

`;

writeFileSync(outPath, header + generated, "utf-8");
console.log(`Generated TypeScript contract types -> ${outPath}`);
