# Guia de Curadoria do Catálogo de Peças (`backend/data/catalog/`)

O catálogo curado é a **única fonte de hardware** do SpecForge. O LLM nunca inventa peças e nunca altera especificações: toda recomendação seleciona IDs existentes nos arquivos YAML desta pasta.

## Arquivos

- Um arquivo por slot canônico (`case.yaml`, `motherboard.yaml`, `cpu.yaml`, `cpu_cooler.yaml`, `ram.yaml`, `storage.yaml`, `gpu.yaml`, `psu.yaml`).
- `../performance_scale.yaml`: escala relativa compartilhada entre catálogo de peças e requisitos de jogos/programas (#12).
- `../price_bands.yaml`: faixas indicativas em R$ (`entry`, `mainstream`, `advanced`, `enthusiast`) e proporções típicas por uso.

## Regras para Adicionar ou Revisar uma Peça

1. **ID estável:** use `<slot>-<modelo-curto>` em minúsculas com hífen (ex.: `cpu-ryzen-5-5600`). Nunca reutilize IDs removidos.
2. **Sem preços:** classifique apenas por `price_band` (`entry | mainstream | advanced | enthusiast`) e forneça um `search_query` limpo.
3. **Perfis de risco e marcas (`brand_tier`):**
   - `premium` / `established` com `national_warranty: true`: elegíveis para `zero_headache`, `balanced` e `max_performance`.
   - `value` / `white_label` ou `national_warranty: false` (ex.: kits Xeon/X99, SSDs/RAMs importadas): restritos a `max_performance` (ou `balanced` apenas em peças não críticas) e **devem** documentar claramente os riscos no campo `notes`.
4. **Escala de desempenho:** calibre `single_core_score`, `multi_core_score` e `performance_score` comparando com as âncoras em `performance_scale.yaml`.
5. **Visual 3D (`visual_style`):** use apenas `variant` permitidos pelo contrato (`SLOT_VARIANTS`) e cores hex válidas (`#RRGGBB`).
6. **Validação obrigatória:** rode `cd backend && uv run pytest tests/test_catalog.py`. A aplicação recusa subir se qualquer YAML falhar na validação.
