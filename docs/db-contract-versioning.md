# Estratégia de Versionamento de Contrato em Builds Salvas

As builds persistidas em SQLite armazenam o snapshot completo de `BuildRecommendation` em `build.recommendation_json` junto da coluna `build.contract_version` (semver).

## Regra de Compatibilidade

1. **Mesmo `MAJOR` (ex.: `1.0.0` → `1.1.0`):** compatível automaticamente. Campos opcionais novos recebem seus valores padrão na desserialização Pydantic (`BuildRecommendation.model_validate`).
2. **`MAJOR` diferente (ex.: `0.9.0` ou `1.0.0` quando o app estiver na `2.0.0`):**
   - O repositório (`BuildRepository`) marca `is_legacy_contract = True` tanto em `BuildSummary` quanto em `SavedBuild`.
   - Quando houver breaking change futura (`MAJOR` incrementado), deve ser registrado um conversor explícito em `backend/app/db/migrations_contract.py` antes da validação Pydantic, **ou** a build antiga é sinalizada como legado na UI com a opção de gerar nova recomendação a partir do `intake` salvo.
   - Nenhuma build salva antiga é descartada silenciosamente do banco.
