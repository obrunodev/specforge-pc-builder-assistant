# ADR-008 — Claude Haiku 5.5 via Google Cloud Vertex AI com teto mensal (US$ 2) e provedor simulado padrão

- **Status:** Aceito
- **Data:** 2026-12-04

## Contexto

O SpecForge precisa de um modelo de linguagem rápido, econômico e bom em seguir saídas estruturadas (JSON) e escrever explicações claras em português do Brasil. Ao mesmo tempo, em desenvolvimento local, testes automatizados e CI, não pode haver custo acidental de API nem dependência de credenciais de nuvem — e em uso real, é essencial impedir gastos inesperados.

## Decisão

1. **Provedor real:** utilizar **Claude Haiku 5.5 via Google Cloud Vertex AI** (`LLM_PROVIDER=vertex`, `GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_REGION=global`, `LLM_MODEL` e `LLM_EFFORT` configuráveis via `Settings`).
2. **Provedor padrão (`mock`):** manter `LLM_PROVIDER=mock` como padrão em desenvolvimento local e testes, entregando interpretações e explicações estruturadas determinísticas sem rede nem custo.
3. **Teto de gasto mensal no app (`LLM_MONTHLY_BUDGET_USD=2.0`):** toda chamada de LLM passa exclusivamente por `backend/app/ai/`, que estima e contabiliza custo acumulado no mês em SQLite; ao atingir o teto ou em caso de indisponibilidade, aciona automaticamente fallback determinístico sinalizado por `ai_fallback=true`.

## Consequências

### Positivas
- Desenvolvimento, testes e CI rodam 100% offline, rápidos e a custo zero.
- Proteção rígida contra estouro de fatura diretamente no código da aplicação.
- Degradação graciosa: mesmo sem crédito ou sem acesso ao Vertex AI, o usuário ainda recebe uma build compatível e completa.

### Negativas / Trade-offs
- O uso do provedor real requer autenticação GCP (Application Default Credentials / conta de serviço) e habilitação do modelo no projeto Vertex AI.
- A estimativa local de custo baseada em tokens de entrada/saída deve manter a tabela de preços do modelo atualizada.
