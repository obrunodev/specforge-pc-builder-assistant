.PHONY: help setup dev dev-back dev-front test test-back test-front lint lint-back lint-front format types db-upgrade db-reset eval-llm

SHELL := /usr/bin/env bash

help:
	@echo "SpecForge — Comandos disponíveis:"
	@echo "  make setup      Instala dependências do backend e frontend"
	@echo "  make dev        Sobe backend (:8000) e frontend (:3000) juntos (Ctrl+C encerra ambos)"
	@echo "  make dev-back   Sobe apenas o backend FastAPI em :8000"
	@echo "  make dev-front  Sobe apenas o frontend Next.js em :3000"
	@echo "  make test       Roda pytest (backend) e vitest (frontend)"
	@echo "  make lint       Roda ruff, mypy, eslint, prettier check e typecheck"
	@echo "  make format     Formata código Python e TypeScript/CSS"
	@echo "  make types      Regenera JSON Schema, OpenAPI e tipos TypeScript (issue #9)"

setup:
	cd backend && uv sync
	cd frontend && npm install && npm run tokens:build

dev-back:
	cd backend && uv run uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

dev-front:
	cd frontend && npm run dev

dev:
	@set -euo pipefail; \
	trap 'kill 0' INT TERM EXIT; \
	(cd backend && uv run uvicorn app.main:app --reload --host 127.0.0.1 --port 8000) & \
	(cd frontend && npm run dev) & \
	wait

test-back:
	cd backend && uv run pytest

test-front:
	cd frontend && npm test

test: test-back test-front

lint-back:
	cd backend && uv run ruff check . && uv run ruff format --check . && uv run mypy app

lint-front:
	cd frontend && npm run lint && npm run typecheck && npm run format:check

lint: lint-back lint-front

format:
	cd backend && uv run ruff check --fix . && uv run ruff format .
	cd frontend && npm run format

types:
	cd backend && uv run python -m app.contract.export && uv run python -m app.contract.export_openapi
	cd frontend && npm run types:generate

db-upgrade:
	cd backend && uv run alembic upgrade head

db-reset:
	@read -r -p "Apagar backend/var/specforge.db e recriar tabelas? [s/N] " ans; \
	if [[ "$$ans" =~ ^[sSyY]$$ ]]; then \
		rm -f backend/var/specforge.db; \
		cd backend && uv run alembic upgrade head; \
	else \
		echo "Cancelado."; \
	fi

eval-llm:
	cd backend && PYTHONPATH=. uv run python evals/run_evals.py
