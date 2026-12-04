# Registros de Decisão de Arquitetura (ADRs)

Este diretório documenta as decisões arquiteturais estruturantes do **SpecForge** no formato **Contexto → Decisão → Consequências**.

| ADR | Título | Status |
|---|---|---|
| [ADR-001](./ADR-001-monorepo-fastapi-nextjs.md) | Monorepo local com backend FastAPI e frontend Next.js | Aceito |
| [ADR-002](./ADR-002-pydantic-contract-source-of-truth.md) | Pydantic como fonte única do contrato, com tipos TS gerados | Aceito |
| [ADR-003](./ADR-003-hybrid-architecture-rules-llm.md) | Arquitetura híbrida: catálogo curado + regras determinísticas + LLM para interpretar e explicar | Aceito |
| [ADR-004](./ADR-004-no-prices-price-bands.md) | Sem preços em tempo real: orçamento convertido em faixas (`price_band`) | Aceito |
| [ADR-005](./ADR-005-sqlite-sqlmodel-alembic.md) | SQLite + SQLModel + Alembic | Aceito |
| [ADR-006](./ADR-006-gsap-animations.md) | GSAP para animações e coreografia 3D | Aceito |
| [ADR-007](./ADR-007-rive-mascot-adapter.md) | Rive para o mascote com camada de adaptação e Lottie como alternativa | Aceito |
| [ADR-008](./ADR-008-vertex-claude-haiku-budget-cap.md) | Claude Haiku 5.5 via Google Cloud Vertex AI com teto mensal (US$ 2) e provedor simulado padrão | Aceito |

Para registrar uma nova decisão, copie [`template.md`](./template.md).
