# ADR-007 — Rive para o mascote com camada de adaptação e Lottie como alternativa

- **Status:** Aceito
- **Data:** 2026-12-04

## Contexto

O mascote **Spark** precisa transitar fluidamente entre 5 estados (`idle`, `thinking`, `presenting_part`, `warning_risk`, `completed`) em resposta a eventos de montagem e alertas. O asset vetorial final pode ainda não estar pronto no início do desenvolvimento, e a equipe quer liberdade para evoluir ou trocar a tecnologia de renderização sem reescrever a lógica do produto.

## Decisão

Adotar **Rive (`@rive-app/react-canvas`)** como renderizador principal para o asset final (`spark.riv`, state machine `MascotSM` com input `state`), isolado atrás de uma interface de adaptação `MascotRenderer` em `frontend/src/mascot/`:
1. `PlaceholderRenderer` (SVG + CSS animado) entregue por padrão enquanto `spark.riv` não existir.
2. `RiveRenderer` ativado por configuração única quando o asset `.riv` estiver presente.
3. **Lottie** documentado como alternativa plugável na mesma interface, caso a produção do asset migre para After Effects/Lottie.

## Consequências

### Positivas
- State machines nativas do Rive oferecem transições leves, interativas e de baixo consumo de CPU/memória.
- O produto funciona 100% desde o MVP com o `PlaceholderRenderer` sem depender de arte final pronta.
- Trocar o renderer exige alterar uma única configuração sem tocar em `useMascotStore` ou no coreógrafo.

### Negativas / Trade-offs
- Exige manter o contrato de estados (`MascotState`) sincronizado entre código e artboard/state machine do Rive.
- `@rive-app/react-canvas` deve ser carregado apenas no cliente para evitar problemas de SSR no Next.js.
