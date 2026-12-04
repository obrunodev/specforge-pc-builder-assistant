# SpecForge Backend

API FastAPI do **SpecForge**, gerenciada com `uv` e Python 3.12+.

## Requisitos

- Python 3.12+
- [`uv`](https://docs.astral.sh/uv/)

## Configuração

```bash
cd backend
cp .env.example .env   # opcional; os padrões funcionam localmente com LLM_PROVIDER=mock
uv sync
```

## Comandos

| Ação | Comando |
|---|---|
| Instalar dependências | `uv sync` |
| Rodar servidor dev (`:8000`) | `uv run uvicorn app.main:app --reload` |
| Documentação OpenAPI | `http://localhost:8000/docs` |
| Rodar testes | `uv run pytest` |
| Lint (`ruff`) | `uv run ruff check .` |
| Checar formatação | `uv run ruff format --check .` |
| Formatar código | `uv run ruff format .` |
| Checar tipos (`mypy`) | `uv run mypy app` |

## Estrutura

- `app/core/` — configurações (`Settings`) e logging estruturado
- `app/api/` — rotas HTTP (`/health` e futuras rotas REST)
- `app/contract/` — fonte única do contrato JSON (Pydantic v2)
- `app/db/` — conexão SQLite (`backend/var/specforge.db`), modelos e repositórios
- `app/catalog/` — loaders dos catálogos YAML em `data/`
- `app/engine/` — regras determinísticas de compatibilidade, gargalos, risco e candidatas
- `app/ai/` — camada LLM (Vertex AI + mock) com teto mensal de gasto
