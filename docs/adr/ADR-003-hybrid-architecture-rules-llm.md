# ADR-003 — Arquitetura híbrida: catálogo curado + regras determinísticas + LLM para interpretar e explicar

- **Status:** Aceito
- **Data:** 2026-12-04

## Contexto

Delegar a montagem de um PC diretamente a um LLM causa alucinações frequentes: processadores incompatíveis com a placa-mãe, memórias DDR4 em placas DDR5, GPUs maiores que o gabinete, fontes subdimensionadas ou peças inexistentes. Por outro lado, um motor puramente rígido não interpreta pedidos em linguagem natural nem gera justificativas didáticas personalizadas em PT-BR.

## Decisão

Adotar uma **arquitetura híbrida em duas camadas**:
1. **Camada determinística (`backend/app/catalog/` + `backend/app/engine/`):** carrega catálogo curado em YAML, valida 100% da compatibilidade física/elétrica, calcula gargalos e adequação a jogos/programas, aplica regras de perfil de risco e gera um conjunto enxuto de configurações candidatas válidas.
2. **Camada de IA (`backend/app/ai/`):** atua apenas para (a) interpretar texto livre em `IntakeInterpretation` pedindo confirmação e (b) escolher entre candidatas **já validadas** e redigir justificativas, resumo e roteiro do mascote (`MascotCue`). Em caso de falha ou teto de orçamento da IA, um fallback determinístico garante o funcionamento completo (`ai_fallback=true`).

## Consequências

### Positivas
- Zero alucinação de peças ou incompatibilidades.
- Resultados testáveis de forma determinística em testes unitários sem custo de API.
- Experiência de linguagem natural acolhedora e educativa para iniciantes.

### Negativas / Trade-offs
- O catálogo curado precisa ser mantido e expandido periodicamente conforme novos lançamentos de hardware.
- A qualidade da recomendação depende da cobertura e calibração dos escores do catálogo.
