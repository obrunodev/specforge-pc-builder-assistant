# Componentes de Interface e Layout

Todos os componentes abaixo consomem exclusivamente tokens semânticos de [`tokens/tokens.json`](./tokens/tokens.json) e garantem acessibilidade **WCAG 2.2 AA**, navegação por teclado e anel de foco consistente (`shadow.focusRing`).

---

## 1. Estados Globais de Interação

| Estado | Comportamento visual padrão |
|---|---|
| `default` | Superfície e borda conforme variante |
| `hover` | Elevação sutil de luminosidade ou borda `border.strong`; transição `180ms` |
| `focus-visible` | `outline: none; box-shadow: 0 0 0 2px #07090F, 0 0 0 4px #22D3EE` |
| `active` | Escala sutil `0.98` (desligada em `prefers-reduced-motion`) |
| `disabled` | `opacity: 0.45`, `cursor: not-allowed`, sem eventos de ponteiro |
| `loading` | Spinner discreto ou `Skeleton`; `aria-busy="true"` e largura preservada |
| `error` | Borda `status.danger`, ícone de alerta e mensagem associada via `aria-describedby` |

---

## 2. Componentes Base

### 2.1 `Button`
- **Anatomia:** container arredondado (`radius.md`), ícone opcional à esquerda/direita, rótulo sem quebra, estado de carregamento opcional.
- **Variantes:** `primary` (fundo `accent.primary`, texto `text.inverse`), `secondary` (vidro + borda `border.strong`, texto `text.primary`), `ghost` (transparente, hover `bg.elevated`), `danger` (fundo `status.dangerBg`, borda/texto `status.danger`).
- **Tamanhos:** `sm` (32 px), `md` (40 px), `lg` (48 px).
- **Acessibilidade:** `<button type="button">` explícito, mínimo `40×40 px` em alvos principais, `aria-disabled` / `aria-busy`.
- **Faça / Não faça:** Faça usar verbos claros ("Montar recomendação"). Não faça usar mais de um botão `primary` competindo na mesma seção.

### 2.2 `IconButton`
- **Anatomia:** botão quadrado/circular contendo apenas ícone Lucide (`16–20 px`).
- **Variantes:** `ghost`, `glass`, `subtle`.
- **Acessibilidade:** `aria-label` obrigatório e `Tooltip` correspondente. Alvo mínimo `36×36 px` (desktop) / `44×44 px` (mobile).
- **Faça / Não faça:** Não faça omitir rótulo acessível ou usar ícones ambíguos sem tooltip.

### 2.3 `GlassPanel` / `Card`
- **Anatomia:** container com `glass.surface`, `backdrop-filter: blur(16px)` (fallback sólido `bg.surface` em modo `low` ou quando blur não é suportado), borda `1px solid border.subtle`, `radius.lg`, `shadow.glass`.
- **Variantes:** `glass` (sobre 3D), `solid` (painéis densos), `interactive` (hover com `border.strong`, estado selecionado com borda `accent.primary` + `shadow.glowCyan`).
- **Faça / Não faça:** Faça limitar painéis de vidro simultâneos a no máximo 2–3 zonas. Não faça empilhar vidro sobre vidro sem contraste de fundo.

### 2.4 `Input`
- **Anatomia:** label visível acima, campo de texto (`bg.surface`, borda `border.subtle`, altura 40–44 px), prefixo/sufixo opcional (ex.: `R$`), texto de ajuda ou erro abaixo.
- **Estados:** default, focus (`border.focus`), preenchido, erro (`status.danger`), disabled.
- **Acessibilidade:** `<label htmlFor>` vinculado, `aria-invalid`, `aria-describedby` para erro/ajuda.
- **Faça / Não faça:** Não faça usar `placeholder` como substituto de `<label>`.

### 2.5 `Select`
- **Anatomia:** trigger estilizado como `Input` + chevron, menu flutuante em `glass.elevated` (`zIndex.drawer`), lista com busca opcional e indicação do item selecionado.
- **Acessibilidade:** `combobox`/`listbox` com navegação `ArrowUp`/`ArrowDown`, `Enter`, `Escape`.
- **Faça / Não faça:** Faça mostrar a opção selecionada claramente. Não faça esconder opções essenciais em listas sem rótulo.

### 2.6 `BudgetSlider` (Slider de Orçamento)
- **Anatomia:** cabeçalho com valor em `JetBrains Mono` (`tabular-nums`) + `Chip` dinâmico da `PriceBand` (`entry`, `mainstream`, `advanced`, `enthusiast`), trilho com barra ativa em `accent.primary`, thumb acessível (`20×20 px`), campo numérico em R$ sincronizado e atalho `"Não sei, me ajude"`.
- **Acessibilidade:** `role="slider"`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext` (ex.: `"R$ 5.000 — faixa Intermediário"`), suporte a setas e `PageUp`/`PageDown`.
- **Faça / Não faça:** Faça sincronizar slider e input numérico em tempo real. Não faça exibir valores quebrados irrelevantes (usar passo de R$ 250).

### 2.7 `Chip` / `Badge`
- **Anatomia:** pílula compacta (`radius.full`, altura 24–28 px), ícone/ponto opcional + texto curto (`caption` ou `monoSm`).
- **Variantes:**
  - `riskTier`: usa paleta dedicada (`max_performance`, `balanced`, `zero_headache`) com borda e fundo tintado.
  - `priceBand`: `entry`, `mainstream`, `advanced`, `enthusiast`.
  - `status`: `success`, `warning`, `danger`, `info`.
  - `neutral`: metadados de specs.
- **Acessibilidade:** nunca depender apenas de cor; incluir texto explícito (e ícone quando semântico).

### 2.8 `Tabs`
- **Anatomia:** lista horizontal em `bg.surface` com borda `border.subtle`, aba ativa destacada com `bg.elevated` e indicador `accent.primary`.
- **Acessibilidade:** padrão WAI-ARIA Tabs (`role="tablist"`, `role="tab"`, `aria-selected`, `role="tabpanel"`, navegação com setas esquerda/direita).

### 2.9 `Tooltip`
- **Anatomia:** balão compacto (`glass.elevated`, `zIndex.tooltip`, max-width 240 px, texto `caption`).
- **Comportamento:** delay de entrada `250ms`, fecha com `Escape`, aparece também em `focus-visible`.
- **Faça / Não faça:** Não faça colocar links, botões ou informações críticas dentro de tooltip.

### 2.10 `Toast`
- **Anatomia:** notificação no canto superior direito (`zIndex.toast`) com ícone de status, título curto, descrição opcional e botão fechar.
- **Acessibilidade:** `role="status"` (`aria-live="polite"`) para confirmações; `role="alert"` para erros críticos. Duração padrão `4000ms`, pausa no hover/focus.

### 2.11 `Alert` (`info` / `warning` / `critical`)
- **Anatomia:** faixa estruturada com barra lateral semântica de 3 px, ícone, título, explicação direta, `Chip` dos slots relacionados (`related_slots`) e bloco destacado **"Sugestão"** (`suggestion`).
- **Variantes:** `info` (`status.info`), `warning` (`status.warning`), `critical` (`status.danger`).
- **Acessibilidade:** ícones distintos por severidade; severidade crítica utiliza `role="alert"`.

### 2.12 `Stepper`
- **Anatomia:** barra de progresso + etapas numeradas clicáveis (para etapas já visitadas), título da etapa atual e contador (`Passo 2 de 7`).
- **Acessibilidade:** `<nav aria-label="Etapas do assistente">`, etapa ativa com `aria-current="step"`.

### 2.13 `Modal` / `Drawer`
- **Anatomia:** backdrop escuro (`rgba(7, 9, 15, 0.72)`), container em `glass.elevated`, cabeçalho com título e botão fechar (`IconButton`), corpo rolável, rodapé de ações.
- **Uso:** `Drawer` lateral para "Minhas builds" / histórico; `Modal` central para confirmações (ex.: excluir build, sem `window.confirm()`).
- **Acessibilidade:** `role="dialog"`, `aria-modal="true"`, focus trap, fecha no `Escape` e devolve foco ao elemento disparador.

### 2.14 `Skeleton`
- **Anatomia:** blocos com `bg.elevated` e shimmer sutil (`1.6s`, estático em `prefers-reduced-motion`), espelhando a estrutura de `PartCard` ou resumo para evitar layout shift.

### 2.15 `EmptyState`
- **Anatomia:** ícone discreto, título claro, descrição curta de 1–2 linhas e ação principal (ex.: "Começar nova recomendação").

---

## 3. Componentes de Domínio

### 3.1 `PartCard`
- **Anatomia:**
  1. Cabeçalho: ícone do `Slot` + nome do slot (`Processador`, `Placa de vídeo`) + chips (`PriceBand`, status de alerta se houver).
  2. Título: nome real do modelo (`Ryzen 5 5600`) + marca em `text.muted`.
  3. Linha de specs técnicas em `JetBrains Mono` (ex.: `AM4 · 6C/12T · 65W`).
  4. Bloco de justificativa (`reason`) em linguagem clara (`text.secondary`).
  5. Alertas relacionados ao slot (se existirem).
  6. Linha de ações: botões `StoreLinkButton` por loja permitida no perfil.
- **Estados:** padrão, hover, **selecionado/focado** (sincronizado com a cena 3D — borda `accent.primary`, `shadow.glowCyan` e scroll automático suave), em montagem (`loading`/highlight).
- **Acessibilidade:** cartão selecionável via teclado (`Enter`/`Space`), links de loja independentes sem aninhamento inválido de elementos interativos.

### 3.2 `StoreLinkButton`
- **Anatomia:** botão compacto `secondary` com nome da loja (`KaBuM!`, `Pichau`, `Terabyte`, `Amazon`, `AliExpress`) e ícone `ExternalLink` (`14 px`).
- **Segurança & UX:** abre em nova aba com `target="_blank" rel="noopener noreferrer"`; o bloco de links exibe aviso discreto: *"Links de busca — preços e estoque variam nas lojas"*.

### 3.3 `MascotSpeechBubble` (Balão de Fala do Mascote)
- **Anatomia:** balão `glass.elevated` ancorado próximo ao mascote **Spark**, seta apontando para o personagem, badge de estado quando `warning_risk`, texto curto (máx. 2–3 linhas visíveis com opção "ver mais"), botão de fechar/minimizar.
- **Acessibilidade:** região `aria-live="polite"` (ou `assertive` apenas em `warning_risk` crítico), foco não roubado durante digitação progressiva.

---

## 4. Layout e Comportamento Responsivo

### Grade e Áreas da Tela

| Breakpoint | Disposição das Zonas |
|---|---|
| **Desktop (`≥ 1280 px`, foco principal)** | Layout de tela cheia (`100dvh`): **Cena 3D** ocupando o palco central/esquerdo (~58–62% da largura), **Painel lateral direito** (`420–480 px`) em `GlassPanel` alternando entre *Assistente (perguntas)* e *Peças & Análise*, barra superior fina (`56 px`) com wordmark, perfil ativo, qualidade 3D e histórico; **Mascote Spark** fixo no canto inferior esquerdo da área 3D (`zIndex.mascot`). |
| **Tablet (`768–1279 px`)** | Cena 3D no topo (~45% da altura) + painel do assistente/peças abaixo com abas; mascote compacto (`72 px`) no canto inferior direito do palco 3D. |
| **Mobile (`< 768 px`)** | Cena 3D reduzida em cabeçalho colapsável (`240 px`, qualidade padrão `low` para economia de bateria/GPU) + fluxo de perguntas e lista de peças em coluna única; mascote recolhido em pill expansível no rodapé. |
