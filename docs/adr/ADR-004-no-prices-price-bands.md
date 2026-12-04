# ADR-004 — Sem preços em tempo real: orçamento convertido em faixas (`price_band`)

- **Status:** Aceito
- **Data:** 2026-12-04

## Contexto

Preços de hardware no Brasil oscilam diariamente por promoções relâmpago, câmbio e estoque. Implementar scraping em lojas como KaBuM!, Pichau, Terabyte, Amazon e AliExpress é juridicamente sensível, tecnicamente frágil (anti-bots, mudanças de HTML) e induz o usuário ao erro quando o valor exibido não bate no carrinho.

## Decisão

**Não realizar scraping nem armazenar/exibir preços em tempo real.** Em vez disso:
1. O orçamento informado pelo usuário (`budget_brl`) é convertido em quatro faixas semânticas (`PriceBand`): `entry`, `mainstream`, `advanced`, `enthusiast`.
2. Cada peça do catálogo curado pertence a uma `price_band` e declara `search_query`.
3. O motor gera links diretos de busca (`SearchLink`) para as lojas compatíveis com o `risk_tier` do usuário, informando explicitamente na interface que preços e disponibilidade variam nas lojas.

## Consequências

### Positivas
- Zero fragilidade de scraping, sem bloqueios de IP ou manutenção contínua de parsers.
- Arquitetura rápida, previsível e 100% funcional offline em desenvolvimento.
- Transparência honesta com o usuário sobre o momento de compra.

### Negativas / Trade-offs
- O app não exibe um "total exato em R$" da configuração (apenas a faixa de investimento correspondente).
- A calibração das faixas `price_band` no catálogo precisa de revisão periódica em grandes viradas de geração.
