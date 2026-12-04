# Guia de Curadoria de Requisitos (`backend/data/requirements/`)

Este diretório armazena os requisitos estimados de jogos (`games.yaml`) e programas (`software.yaml`) expressos na **mesma escala de desempenho relativa** definida em `../performance_scale.yaml`.

## Como Adicionar ou Atualizar um Item

1. **ID estável:** `snake_case` em minúsculas (ex.: `cyberpunk_2077`, `davinci_resolve`).
2. **Aliases:** inclua grafias comuns em PT-BR, abreviações e erros frequentes de digitação (ex.: `"cs"`, `"cs 2"`, `"counter strike"`).
3. **Escala compartilhada:** calibre `minimum` e `recommended` (`cpu_single`, `cpu_multi`, `gpu`) usando as referências oficiais em `performance_scale.yaml` (ex.: GTX 1060 = 48, RTX 4060 = 105).
4. **Perfil de carga:** escolha `cpu_bound`, `gpu_bound`, `balanced` ou `memory_heavy` e informe `core_sensitivity` (`single_core`, `multi_core`, `balanced`).
5. **Fonte e data:** todo item deve informar `source` (Steam, site do fabricante ou documentação oficial) e `last_reviewed`.
6. **Validação:** execute `cd backend && uv run pytest tests/test_requirements.py`.
