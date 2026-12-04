# ADR-001 — Monorepo local com backend FastAPI e frontend Next.js

- **Status:** Aceito
- **Data:** 2026-12-04

## Contexto

O SpecForge possui duas responsabilidades distintas com ecossistemas ideais diferentes:
1. Motor de curadoria, validação determinística, catálogo em YAML, persistência SQLite e integração com IA (onde Python oferece Pydantic v2, ecossistema de IA maduro e tipagem clara).
2. Experiência interativa com React Three Fiber (Three.js), Tailwind CSS, Zustand, GSAP e Rive (onde TypeScript + Next.js App Router são padrão de mercado).

Manter dois repositórios separados dificultaria sincronizar o contrato JSON, fixtures, Design System e CI.

## Decisão

Adotar um **monorepo local** organizado em `backend/` (Python 3.12 + FastAPI + `uv`), `frontend/` (Node 22 + Next.js App Router + TypeScript strict), `contract/` (JSON Schema e fixtures compartilhadas) e `docs/` (Design System e ADRs), orquestrado na raiz por um `Makefile` e GitHub Actions com jobs separados.

## Consequências

### Positivas
- Mudanças de contrato, backend e frontend podem ser revisadas e testadas no mesmo PR.
- Facilita verificação automática de divergência de tipos entre Pydantic e TypeScript na CI.
- Setup unificado com `make setup` e `make dev`.

### Negativas / Trade-offs
- Requer Python (`uv`) e Node (`npm`) instalados no ambiente local.
- Em máquinas com 8 GB de RAM, deve-se evitar rodar builds pesados em paralelo desnecessariamente.
