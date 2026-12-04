# CLAUDE.md — Guia de Referência do SpecForge

Este documento é a referência obrigatória para pessoas e agentes de IA que trabalham no repositório **SpecForge**.

---

## 1. Visão do Produto

**SpecForge** é um assistente interativo de montagem de computadores que combina **regras determinísticas de compatibilidade e perfil de risco**, **curadoria de peças sem preços voláteis**, **explicações em linguagem clara geradas por IA** e uma **cena 3D estilizada com o mascote Spark** montando a máquina peça por peça.

- **Fonte única visual e de experiência:** [`docs/design-system/README.md`](./docs/design-system/README.md) (tokens DTCG em [`docs/design-system/tokens/tokens.json`](./docs/design-system/tokens/tokens.json)).
- **Decisões técnicas registradas:** [`docs/adr/README.md`](./docs/adr/README.md).

---

## 2. Mapa do Monorepo

```text
specforge-pc-builder-assistant/
├── CLAUDE.md                  # Este arquivo (regras e arquitetura)
├── Makefile                   # Comandos unificados na raiz (issue #7)
├── backend/                   # API FastAPI, SQLite, catálogos YAML, motor e IA
│   ├── app/
│   │   ├── main.py
│   │   ├── core/              # Configurações (pydantic-settings), logging
│   │   ├── api/               # Rotas REST
│   │   ├── contract/          # FONTE ÚNICA do contrato JSON (Pydantic v2)
│   │   ├── db/                # SQLModel, Alembic e repositórios SQLite
│   │   ├── catalog/           # Loaders e validação dos catálogos YAML
│   │   ├── engine/            # Compatibilidade, gargalos, perfis de risco, links, candidatas
│   │   └── ai/                # Camada LLM (Vertex AI + mock) e teto de gasto mensal
│   ├── data/                  # Catálogo curado de peças e requisitos (YAML)
│   ├── tests/
│   └── var/                   # Banco SQLite local (fora do git)
├── frontend/                  # Next.js (App Router), Tailwind, Zustand, R3F, GSAP, Rive
│   ├── src/
│   │   ├── app/               # Rotas Next.js
│   │   ├── components/        # Componentes UI do DS e componentes de domínio
│   │   ├── contract/          # Tipos TS GERADOS e cliente HTTP tipado (nunca editar gerados)
│   │   ├── scene/             # Cena 3D, peças procedurais, iluminação e câmera
│   │   ├── stores/            # Stores Zustand (build, scene, mascot, assistant)
│   │   ├── animation/         # Coreografia GSAP da montagem e câmera
│   │   ├── mascot/            # Adaptador Rive + Placeholder SVG/CSS do Spark
│   │   └── styles/            # tokens.css gerado a partir do Design System
│   └── public/
├── contract/                  # Artefatos compartilhados do contrato
│   ├── schema/                # JSON Schema e OpenAPI GERADOS
│   └── fixtures/              # Exemplos validados usados em testes e modo dev
└── docs/
    ├── design-system/         # Identidade visual, tokens DTCG, UX, 3D e mascote
    └── adr/                   # Architecture Decision Records (ADR-001..008)
```

---

## 3. Fluxo da Arquitetura

```text
Pedido do usuário (BuildIntake / texto livre)
  │
  ▼
Regras determinísticas (backend/app/engine/)
  • catálogo curado + compatibilidade + gargalos + perfis de risco + candidatas válidas
  │
  ▼
Camada de IA (backend/app/ai/)
  • escolhe entre candidatas válidas e escreve justificativas + cues do mascote
  • fallback determinístico automático se teto mensal ou erro de provedor ocorrer
  │
  ▼
Resposta validada no Contrato JSON (BuildRecommendation, extra="forbid")
  │
  ▼
Frontend (cliente tipado → stores Zustand)
  • useBuildStore / useSceneStore / useMascotStore / useAssistantStore
  │
  ▼
Cena 3D (R3F + GSAP) + Mascote Spark (Rive/SVG) + Painel de Peças
```

---

## 4. Regras Invioláveis do Contrato

1. **Fonte única:** os modelos Pydantic v2 em `backend/app/contract/` são a única fonte de verdade.
2. **Artefatos gerados não são editados à mão:** `contract/schema/` (JSON Schema) e `frontend/src/contract/generated.ts` (tipos TypeScript) são sempre gerados automaticamente e validados contra divergência na CI (#9).
3. **Rigor total:** todos os modelos do contrato usam `extra="forbid"` e `Field(description=...)`.
4. **Mudança no contrato exige obrigatoriamente:**
   - atualizar fixtures em `contract/fixtures/`
   - regenerar JSON Schema e tipos TypeScript (`make types`)
   - subir `CONTRACT_VERSION` (semver) quando houver mudança estrutural
   - atualizar o resumo do contrato nesta seção

> **Resumo do Contrato JSON v1 (`CONTRACT_VERSION = "1.0.0"`):**
> - **Enums (`backend/app/contract/enums.py`):** `Slot`, `RiskTier`, `PriceBand`, `UseCase`, `Resolution`, `MascotState`, `AlertKind`, `AlertSeverity`, `Store`, `RgbMode`, `RequirementFitStatus`, `BrandTier`.
> - **Modelos principais (`backend/app/contract/models.py` e `specs.py`):** `BuildIntake`, `IntakeOptions`, `IntakeInterpretation`, `Part` (com `PartSpecs` discriminado por `slot` e `VisualStyle` com `variant` validado por `slot`), `BuildPart`, `SearchLink`, `Alert`, `RequirementFit`, `MascotCue`, `AssistantPayload`, `BuildRecommendation` (exatamente 1 peça por cada um dos 8 slots obrigatórios), `SavedBuild`, `BuildSummary`, `SessionHistory`, `LlmUsageStatus`, `ErrorResponse`.
> - **Exportação:** `cd backend && uv run python -m app.contract.export` gera JSON Schemas em `contract/schema/`; fixtures validadas vivem em `contract/fixtures/`.

---

## 5. Regras Invioláveis da IA

1. **O LLM nunca inventa peças:** toda peça recomendada deve existir no catálogo curado em `backend/data/`.
2. **Compatibilidade é decidida pelo código, nunca pelo LLM:** socket, DDR4/DDR5, altura de cooler, comprimento de GPU, form factor e potência de fonte são validados por regras determinísticas em `backend/app/engine/`.
3. **Sem scraping e sem preços em tempo real:** o sistema converte orçamento em `price_band` e gera links de busca para as lojas permitidas pelo perfil de risco.
4. **Canal único com teto de gasto:** toda chamada de LLM passa exclusivamente por `backend/app/ai/`, que aplica o teto mensal configurado (`LLM_MONTHLY_BUDGET_USD`, padrão `2.0` USD) e usa o provedor `mock` por padrão em desenvolvimento e testes.

---

## 6. Identificadores de Domínio Canônicos

Devem permanecer **100% idênticos** entre Design System (`docs/design-system/`), `CLAUDE.md`, backend (`backend/app/contract/`) e frontend (`frontend/src/contract/`):

- **Slots (`Slot`):** `case`, `motherboard`, `cpu`, `cpu_cooler`, `ram`, `storage`, `gpu`, `psu`
- **Perfis de risco (`RiskTier`):** `max_performance`, `balanced`, `zero_headache`
- **Faixas de investimento (`PriceBand`):** `entry`, `mainstream`, `advanced`, `enthusiast`
- **Estados do mascote (`MascotState`):** `idle`, `thinking`, `presenting_part`, `warning_risk`, `completed`

---

## 7. Convenções de Código e Git

- **Idioma:**
  - Código, nomes de arquivos, variáveis, funções, tipos, testes e mensagens de commit em **inglês**.
  - Interface do usuário (UI, textos do mascote, alertas, justificativas) e documentação (`docs/`, `CLAUDE.md`, PRs) em **PT-BR**.
- **Python (`backend/`):** Python 3.12+, `uv` para ambiente e lockfile, `ruff` (lint + format), `mypy`, `pytest` + `pytest-asyncio`, type hints obrigatórios em funções públicas.
- **TypeScript (`frontend/`):** TypeScript `strict: true`, ESLint, Prettier (com ordenação de classes Tailwind), componentes UI consumindo exclusivamente tokens do Design System.
- **Conventional Commits:** `<type>(<scope>): <subject>` — tipos: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`, `perf`, `style`.
- **Nomes de branch:** `<type>/<issue-number>-<short-slug>` (ex.: `docs/2-claude-md-and-adrs`, `feat/8-json-contract-v1`, `chore/7-dx-and-ci`).

---

## 8. Comandos do Projeto

### Raiz (`Makefile`)
- `make setup` — instala dependências do backend (`uv sync`) e frontend (`npm install` + `tokens:build`)
- `make dev` — sobe backend (`:8000`) e frontend (`:3000`) em paralelo (`Ctrl+C` encerra ambos)
- `make dev-back` / `make dev-front` — sobe apenas um dos serviços
- `make test` — executa `pytest` (backend) e `vitest` (frontend)
- `make lint` — executa `ruff check`, `ruff format --check`, `mypy`, `eslint`, `tsc --noEmit` e `prettier --check`
- `make format` — formata backend (`ruff`) e frontend (`prettier`)
- `make types` — regenera JSON Schema, OpenAPI e tipos TypeScript (implementado na #9)

### Backend (`backend/`)
- `uv run uvicorn app.main:app --reload` — servidor local em `http://127.0.0.1:8000` (`/docs` para OpenAPI)
- `uv run pytest` — testes automatizados
- `uv run ruff check . && uv run ruff format --check . && uv run mypy app` — lint, formatação e tipos

### Frontend (`frontend/`)
- `npm run dev` — servidor local em `http://localhost:3000` (`/design-system` e `/playground` em dev)
- `npm run tokens:build` — regenera `src/styles/tokens.css` e `src/styles/tokens.generated.ts` a partir de `docs/design-system/tokens/tokens.json`
- `npm run lint && npm run typecheck && npm run format:check && npm test && npm run build` — validação completa

---

## 9. Orçamento de Performance 3D e Memória Local

- **Alvo 3D:** GPU integrada de notebook de entrada (classe AMD Radeon Vega 5 / Intel Iris Xe, 1080p) — meta `≥ 30 FPS` em `low`, `≥ 45–60 FPS` em `medium`/`high`, `< 120` draw calls, `< 60k` triângulos, sem pós-processamento pesado (ver [`docs/design-system/3d-visual-language.md`](./docs/design-system/3d-visual-language.md)).
- **Cuidado com memória no ambiente local:** não subir múltiplos builds pesados, servidores duplicados ou processos concorrentes desnecessários em paralelo (evitar exaustão de RAM/swap em máquinas com 8 GB). Por isso usamos a rota `/design-system` no próprio Next.js em vez de Storybook.

---

## 10. Definition of Done (DoD)

Uma issue só está pronta para merge quando cumprir todos os itens aplicáveis:

- [ ] Todos os critérios de aceite da issue foram verificados
- [ ] Testes automatizados novos/existentes passam (`pytest` / `vitest`)
- [ ] Lint, formatação e checagem de tipos passam sem erros (`ruff`, `mypy`, `eslint`, `tsc`)
- [ ] Quando o contrato ou os tokens mudarem, os artefatos derivados foram regenerados e commitados
- [ ] Documentação impactada (`CLAUDE.md`, `README.md`, `docs/`) foi atualizada
- [ ] Quando houver mudança visual relevante, conferência visual/captura registrada no PR
- [ ] Nenhum segredo, `.env` ou banco local (`backend/var/`) foi commitado

---

## 11. Como Atualizar Este Arquivo

- Mantenha o `CLAUDE.md` conciso, objetivo e sempre fiel ao estado atual do repositório.
- Atualizações obrigatórias previstas no roadmap:
  - **#3 / #4 / #7:** atualizar a seção **8. Comandos do Projeto** com comandos exatos e verificados.
  - **#8:** adicionar resumo final do Contrato JSON v1 (modelos principais, enums e `CONTRACT_VERSION`).
- Novas decisões arquiteturais relevantes devem gerar um novo ADR numerado em `docs/adr/` seguindo [`docs/adr/template.md`](./docs/adr/template.md) e ser linkadas no índice [`docs/adr/README.md`](./docs/adr/README.md).
