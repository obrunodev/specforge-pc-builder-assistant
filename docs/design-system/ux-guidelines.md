# Diretrizes de UX, Microinterações e Acessibilidade

---

## 1. Fluxo de Perguntas do Assistente (`BuildIntake`)

O assistente guia o usuário com **revelação progressiva** — uma decisão clara por passo, mantendo rascunho local e permitindo voltar/editar sem perder respostas.

### Ordem e Valores Padrão

| Passo | Campo | Tom & Revelação | Valor padrão sugerido |
|---|---|---|---|
| **0 (atalho)** | Texto livre (`free_text`) | *"Prefere descrever com suas palavras?"* Chama `/intake/interpret`, preenche os passos e pede confirmação explícita do que foi entendido e de eventuais dúvidas. | Opcional |
| **1** | Orçamento (`budget_brl` / `price_band`) | Slider + campo em R$ exibindo imediatamente a faixa (`Entrada`, `Intermediário`, `Avançado`, `Entusiasta`) + atalho *"Não sei, me ajude"*. | `R$ 5.000` (`mainstream`) |
| **2** | Uso principal (`use_cases`) | Múltipla escolha visual com ícones (`Jogos`, `Produtividade`, `Criação de Conteúdo`, `Desenvolvimento`, `Uso Geral`). | `gaming` |
| **3** | Jogos e programas (`targets`) | Busca com autocompletar alimentada por `/intake/options` + chips rápidos populares. | Opcional |
| **4** | Resolução e FPS (`resolution`, `target_fps`) | Exibido **somente se `gaming` estiver selecionado** (revelação progressiva). | `1080p` · `60+ FPS` |
| **5** | Perfil de risco (`risk_tier`) | 3 cartões lado a lado com cor dedicada, resumo de prós, contras e exemplo real de lojas/marcas. | `balanced` |
| **6** | Preferências opcionais (`preferences`) | RGB (`sim/não/indiferente`), tamanho do gabinete (`mid_tower_glass`/`compact_glass`), marcas a evitar. | Tudo indiferente |
| **7** | Revisão | Resumo editável de todas as escolhas antes de acionar *"Gerar e montar meu PC"*. | — |

### Como Explicar os 3 Perfis de Risco
- **`max_performance` (Máximo Desempenho):** *"Foca no maior desempenho bruto possível dentro do seu orçamento. Pode sugerir marcas emergentes ou opções de importação com garantia mais curta."*
- **`balanced` (Equilibrado — Recomendado):** *"Combina excelente custo-benefício com marcas conhecidas e lojas nacionais consolidadas."*
- **`zero_headache` (Sem Dor de Cabeça):** *"Prioriza marcas Tier 1, garantia nacional e lojas tradicionais para máxima tranquilidade no pós-venda."*

---

## 2. Apresentação da Recomendação, Gargalos e Alertas

### Hierarquia do Painel de Resultado
1. **Cabeçalho da Build:** badges de `RiskTier` e `PriceBand`, aviso discreto se `ai_fallback=true`, ações rápidas (Salvar, Copiar lista, Editar respostas).
2. **Resumo Executivo:** `summary` + bloco `bottleneck_summary` explicando em 1–2 frases o equilíbrio CPU/GPU/RAM.
3. **Adequação aos Jogos e Programas (`requirement_fits`):** lista objetiva com badge semântico:
   - `exceeds` (verde): *"Acima do recomendado"*
   - `meets_recommended` (ciano/verde): *"Atende ao recomendado"*
   - `meets_minimum` (âmbar): *"Atende ao mínimo"*
   - `below_minimum` (vermelho): *"Abaixo do mínimo"*
4. **Alertas Agrupados por Severidade:** ordenados sempre `critical` → `warning` → `info`, cada um com **título + impacto + sugestão prática** (`suggestion`) e clique para focar os `related_slots` na cena 3D.
5. **Lista de 8 Peças (`PartCard`):** na ordem de montagem, com justificativa, specs em mono e botões de busca nas lojas.
6. **Alternativas (`alternatives`):** cartões compactos quando o motor encontrar opções complementares (ex.: subir para o próximo perfil ou reduzir orçamento).

---

## 3. Estados da Aplicação

- **Espera (IA pensando):** Spark entra em `thinking` com mensagens rotativas honestas (*"Verificando compatibilidade entre placa-mãe, CPU e memória..."*, *"Comparando combinações para os jogos escolhidos..."*), painel exibe `Skeleton`, botão permite cancelar se demorar.
- **Erro (rede / backend offline / timeout):** nunca quebra a tela nem apaga as respostas do usuário; exibe `Alert` claro com ação **"Tentar novamente"** e (em desenvolvimento) acesso ao modo de exemplos.
- **Fallback determinístico (`ai_fallback=true`):** badge discreto informativo (*"Recomendação gerada pelo motor de regras (modo offline da IA)"*) sem alarme, pois a build continua 100% compatível.
- **Vazio:** gabinete iluminado em estúdio + `EmptyState` convidando a iniciar o assistente ou carregar uma build salva.
- **Sucesso:** montagem coreografada concluída, Spark em `completed`, resumo e lista prontos para interação bidirecional com o 3D.

---

## 4. Acessibilidade (WCAG 2.2 AA)

- **Navegação por teclado:** 100% do fluxo de perguntas, lista de peças, modais, troca de qualidade e controles de câmera acessíveis via `Tab`, `Shift+Tab`, `Enter`, `Space`, setas e `Escape`.
- **Foco visível:** anel de foco de alto contraste (`#22D3EE` com espaçador `#07090F`) obrigatório em todos os controles interativos.
- **Alternativa textual à cena 3D:** `<canvas>` acompanhado de resumo acessível (`sr-only` / `aria-describedby`) descrevendo o status da montagem e a peça atualmente selecionada; nenhuma informação existe exclusivamente dentro do 3D.
- **Leitores de tela:** falas do mascote anunciadas via `aria-live="polite"`; alertas críticos via `role="alert"`; progresso da montagem anunciado de forma resumida sem flood.
- **Redução de movimento (`prefers-reduced-motion: reduce`):** peças aparecem com transição curta de opacidade (sem voo/rotação), câmera corta suavemente sem deslocamento amplo, Spark troca poses de forma estática e animações de shimmer são desativadas.
