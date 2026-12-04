# Mascote do SpecForge — **Spark**

---

## 1. Conceito, Nome e Personalidade

- **Nome:** **Spark**
- **Conceito:** Um pequeno drone-assistente de bancada modular, inspirado em um prisma de vidro e metal escovado com visor expressivo neon. Ele parece pertencer ao mesmo estúdio que o gabinete 3D — técnico, simpático e nunca infantilizado.
- **Tom de voz:** Parceiro, curioso, objetivo e transparente em PT-BR.
- **O que Spark faz:**
  - Apresenta cada peça durante a montagem com uma frase curta e útil.
  - Explica os perfis de risco e aponta compromissos sem dramatizar.
  - Sinaliza claramente quando está pensando ou quando encontrou ponto de atenção.
- **O que Spark NÃO faz:**
  - Não fala gírias forçadas nem faz piadas que atrasem a leitura.
  - Não cobre o gabinete 3D nem interrompe a digitação do usuário.
  - Não inventa dados de preço ou especificações fora do contrato.

---

## 2. Ficha Visual

- **Silhueta:** Cabeça/chassi hexagonal-arredondado (`aspect 1:1`) em metal escuro (`#161D2E`), aro chanfrado (`#33415E`), visor frontal de vidro escuro (`#07090F`) com dois olhos geométricos luminosos + micro-antena superior com ponta emissiva.
- **Paleta (tokens):**
  - Corpo: `bg.elevated` (`#161D2E`) e `bg.surface` (`#0E131F`)
  - Contorno/brilho: `border.strong` e `accent.primary` (`#22D3EE`)
  - Visor por estado: ciano (`idle`/`presenting_part`), violeta (`thinking`), âmbar/coral (`warning_risk`), esmeralda (`completed`)
- **Legibilidade por tamanho:**
  - `120–160 px` (playground / landing): detalhes de chanfro, visor com expressão rica e aura suave.
  - `88–104 px` (desktop no app): leitura imediata dos olhos e cor de estado ao lado do balão de fala.
  - `64 px` (tablet/mobile compacto): silhueta simplificada mantendo olhos geométricos e anel de cor de alto contraste.

---

## 3. Os 5 Estados Canônicos (`MascotState`)

| Estado | Gatilho | Animação | Duração / Mínimo | Expressão Visual | Falas de Exemplo (PT-BR) | Transições Permitidas |
|---|---|---|---|---|---|---|
| `idle` | App aberto, sem ação há > 8 s após conclusão ou silêncio | Flutuação vertical suave (`±4px`, loop `3.2s`) + piscada a cada `4–6s` | Loop contínuo (mín. `900ms`) | Olhos ciano neutros e relaxados | *"Pronto quando você quiser! Pode responder passo a passo ou me contar o que quer jogar."* | `thinking`, `presenting_part`, `warning_risk` |
| `thinking` | Requisição ativa (`/intake/interpret` ou `/recommendations`) | Órbita/pulsação nos olhos + antena pulsando violeta (loop `1.2s`) | Loop enquanto requisição durar (mín. `900ms`) | Olhos em ritmo de carregamento, luz violeta (`#A78BFA`) | *"Testando combinações compatíveis para o seu orçamento..."* | `presenting_part`, `warning_risk`, `idle` |
| `presenting_part` | Evento de encaixe de peça no coreógrafo ou clique em uma peça | Inclinação leve (`6°`) na direção da cena + brilho no visor (única `600ms` + hold) | Mín. `900ms` por peça | Olhos atentos e inclinados, luz ciano (`#22D3EE`) | *"Encaixando o Ryzen 5 5600 — ótimo equilíbrio para rodar seus jogos em 1080p."* | `presenting_part`, `warning_risk`, `completed`, `idle` |
| `warning_risk` | Alerta `warning`/`critical` na peça em foco ou escolha de perfil arriscado | Vibração horizontal sutil (`±3px`, única `350ms`) + ícone `!` no visor | Mín. `1400ms` (prioridade alta) | Olhos em formato de atenção, aro âmbar (`#FBBF24`) ou coral (`#FB7185`) | *"Atenção nesta peça: ela entrega muito desempenho, mas depende de importação e garantia reduzida."* | `presenting_part`, `completed`, `idle`, `thinking` |
| `completed` | Todas as 8 peças montadas com sucesso | Pequeno salto comemorativo (`-8px`, única `550ms`) + anel esmeralda | Hold `4000ms` (depois retorna a `idle` se sem interação) | Olhos em arco sorridente, luz esmeralda (`#34D399`) | *"Máquina pronta e validada! Clique em qualquer peça para ver detalhes e links de compra."* | `presenting_part`, `warning_risk`, `thinking`, `idle` |

---

## 4. Máquina de Estados e Prioridades

Regras de prioridade para evitar "piscar" em sequências rápidas:
1. **`warning_risk`** tem prioridade máxima: pode interromper `presenting_part` imediatamente.
2. **`thinking`** interrompe `idle`, `presenting_part` e `completed` ao iniciar nova requisição.
3. Mensagens consecutivas de `presenting_part` respeitam duração mínima (`900ms`) usando fila compacta (descartando cues intermediários antigos se a fila passar de 2 itens).

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> thinking: Envia pergunta / recomendacao
    idle --> presenting_part: Usuario seleciona peca
    idle --> warning_risk: Alerta de risco imediato

    thinking --> presenting_part: Resposta OK / inicia montagem
    thinking --> warning_risk: Erro ou alerta critico
    thinking --> idle: Cancelado / vazio

    presenting_part --> presenting_part: Proxima peca (fila >= 900ms)
    presenting_part --> warning_risk: Alerta no slot (INTERROMPE)
    presenting_part --> completed: Ultima peca encaixada
    presenting_part --> thinking: Nova requisicao

    warning_risk --> presenting_part: Proxima peca apos >= 1400ms
    warning_risk --> completed: Fim da montagem
    warning_risk --> thinking: Usuario ajusta perfil
    warning_risk --> idle: Inatividade

    completed --> presenting_part: Usuario inspeciona peca
    completed --> warning_risk: Usuario abre alerta
    completed --> thinking: Nova recomendacao
    completed --> idle: Timeout 8s sem interacao
```

---

## 5. Especificação de Produção do Asset

### 5.1 Rive (Asset Principal)
- **Arquivo:** `frontend/public/mascot/spark.riv`
- **Artboard:** `SparkMain` (`256 × 256 px`, fundo transparente, vetor limpo)
- **State Machine:** `MascotSM`
- **Input numérico/enum:** `state` (`0 = idle`, `1 = thinking`, `2 = presenting_part`, `3 = warning_risk`, `4 = completed`) + input booleano opcional `reducedMotion`
- **Orçamento de arquivo:** `< 120 KB`, sem imagens raster embutidas.

### 5.2 Lottie (Alternativa Documentada)
Caso o time opte por Lottie no futuro, manter 1 arquivo JSON por estado (`spark-idle.json`, `spark-thinking.json`, etc.) consumidos pela mesma interface `MascotRenderer`, sem alterar o `useMascotStore`.

### 5.3 Versão Provisória (SVG + CSS — Issue #28)
Enquanto `spark.riv` não existir, o `PlaceholderRenderer` renderiza o personagem **Spark** em SVG vetorial limpo com animações CSS controladas por `data-state="<MascotState>"`, alternando cor do visor, formato dos olhos, antena e movimento conforme a tabela da seção 3 — e respeitando `prefers-reduced-motion` com troca estática de pose.
