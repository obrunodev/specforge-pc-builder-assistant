# ADR-005 — SQLite + SQLModel + Alembic

- **Status:** Aceito
- **Data:** 2026-12-04

## Contexto

O SpecForge roda localmente como aplicação full-stack de desenvolvimento e demonstração, precisando persistir builds salvas (`SavedBuild`), sessões/histórico de conversa e controle de uso/gasto mensal do LLM. Subir um banco externo (PostgreSQL em Docker) aumentaria o consumo de memória local (máquinas de 8 GB) e a fricção de setup sem ganho imediato.

## Decisão

Usar **SQLite** (arquivo em `backend/var/specforge.db`, ignorado pelo git) acessado via **SQLModel** (integração nativa com SQLAlchemy + Pydantic v2) e versionamento de schema gerenciado pelo **Alembic**. Os repositórios em `backend/app/db/` isolam a persistência para permitir migração futura para PostgreSQL se o projeto evoluir para deploy multiusuário.

## Consequências

### Positivas
- Zero containers ou serviços externos obrigatórios; `make dev` funciona imediatamente.
- Consumo de RAM desprezível e testes isolados com SQLite em memória (`:memory:`).
- Migrações rastreáveis e reproduzíveis com Alembic desde o início.

### Negativas / Trade-offs
- Concorrência de escrita alta não é o foco do SQLite (aceitável para uso local/single-instance).
- Alterações de coluna em SQLite exigem `render_as_batch=True` nas migrações do Alembic.
