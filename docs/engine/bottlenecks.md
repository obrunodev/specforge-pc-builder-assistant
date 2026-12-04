# Heurísticas de Gargalo e Adequação a Requisitos (`backend/app/engine/bottlenecks.py`)

As análises produzidas pelo motor do SpecForge são **estimativas heurísticas** baseadas na escala relativa compartilhada (`backend/data/performance_scale.yaml`) — **nunca benchmarks reais nem promessas de FPS exato**.

## 1. Equilíbrio CPU ↔ GPU por Resolução

- **1080p / competitivo (`target_fps >= 120`):** maior sensibilidade ao `single_core_score` da CPU. Se `gpu_score / cpu_single > 1.45` (ou CPU de entrada com GPU avançada/entusiasta), emite alerta `bottleneck` (`warning`) explicando que a CPU pode limitar taxas muito altas de quadros.
- **1440p:** equilíbrio com leve peso na GPU (`gpu_score * 0.80` ajustado).
- **4K:** fortemente limitado pela GPU (`gpu_score * 0.65` efetivo); GPUs de entrada/intermediárias em 4K recebem alerta explicando a limitação.

## 2. Memória RAM, VRAM e Armazenamento

- **Dual-channel:** 1 único pente (`sticks == 1`) gera alerta `warning` por perda de largura de banda.
- **Capacidade RAM:** `< 16 GB` em jogos gera `warning`; `< 32 GB` em `content_creation` ou `development` gera `info`/`warning`.
- **VRAM por resolução:** `< 8 GB` em 1080p para jogos AAA ou `< 12 GB` em 1440p/4K emite `warning`.
- **Desequilíbrio de faixa:** placa-mãe duas faixas acima da GPU em build de jogos emite `warning` sugerindo realocar investimento para a placa de vídeo.

## 3. Adequação a Jogos e Programas (`RequirementFit`)

Para cada alvo em `intake.targets`, compara `cpu_single`, `cpu_multi`, `gpu` (ajustado pelo multiplicador de resolução do catálogo), `ram_gb` e `vram_gb` contra `minimum` e `recommended`:
- `exceeds`: supera todos os eixos recomendados com margem ≥ 20%
- `meets_recommended`: atende a todos os eixos recomendados
- `meets_minimum`: atende aos mínimos, mas fica abaixo de algum recomendado
- `below_minimum`: fica abaixo de algum requisito mínimo

## Limitações Assumidas
- Otimizações específicas por engine, patches, drivers e tecnologias de upscaling (DLSS/FSR) variam por jogo; por isso nenhuma nota promete número exato de FPS.
