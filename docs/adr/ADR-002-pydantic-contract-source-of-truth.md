# ADR-002 — Pydantic como fonte única do contrato, com tipos TS gerados

- **Status:** Aceito
- **Data:** 2026-12-04

## Contexto

O SpecForge trafega estruturas ricas (`BuildIntake`, `BuildRecommendation`, `VisualStyle`, `Alert`, `MascotCue`) entre API, LLM, stores Zustand, cena 3D e mascote. Manter interfaces TypeScript escritas à mão em paralelo aos schemas Python inevitavelmente gera drift, bugs silenciosos na renderização 3D e regressões de integração.

## Decisão

Definir os modelos **Pydantic v2** (`extra="forbid"`, campos descritos com `Field(description=...)`) em `backend/app/contract/` como **fonte única de verdade**. Um script exporta o JSON Schema em `contract/schema/`, e o frontend gera automaticamente `frontend/src/contract/generated.ts` a partir desse schema. A CI executa verificação de divergência (`drift check`) para garantir que artefatos gerados estejam sempre atualizados.

## Consequências

### Positivas
- Garantia estática e em runtime de que API, fixtures, cena 3D e mascote falam exatamente o mesmo contrato.
- OpenAPI e JSON Schema usados para estruturar prompts e saídas do LLM derivam dos mesmos modelos.
- Elimina erros de digitação em enums (`Slot`, `RiskTier`, `PriceBand`, `MascotState`).

### Negativas / Trade-offs
- Qualquer mudança no contrato exige rodar o comando de geração (`make types`) e atualizar fixtures antes do merge.
- Arquivos gerados jamais devem ser editados manualmente.
