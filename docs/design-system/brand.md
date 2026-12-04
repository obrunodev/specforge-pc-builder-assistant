# Identidade Visual, Marca, Tipografia e Contraste

## 1. Conceito e Atributos da Marca

**SpecForge** une **precisão técnica (*Spec*)** com **construção artesanal guiada (*Forge*)**: um estúdio digital onde qualquer pessoa transforma objetivos reais (jogos, trabalho, orçamento e tolerância a risco) em uma máquina compatível, explicada e pronta para compra.

- **Atributos:** Preciso · Transparente · Didático · Contemporâneo · Confiável
- **Estética:** Estúdio fotográfico escuro + superfícies de vidro translúcido + acentos neon disciplinados

---

## 2. Voz e Tom em PT-BR

- **Voz:** Técnico acessível, direto e parceiro — como um amigo engenheiro de hardware que respeita o seu dinheiro e nunca usa siglas para parecer mais inteligente.
- **Explicando termos técnicos:** Sempre conectar sigla → efeito prático.
  - *Evitar:* `"Placa com VRM robusto e suporte PCIe 4.0 x16."`
  - *Adotar:* `"Placa-mãe com circuito de energia estável (VRM) para aguentar upgrades futuros e conexão PCIe 4.0 sem limitar a placa de vídeo."`
- **Falando de riscos sem alarmismo:** Informar fato, impacto e alternativa.
  - *Evitar:* `"PERIGO! Marca desconhecida pode queimar seu PC!"`
  - *Adotar:* `"Atenção ao perfil Máximo Desempenho: esta peça oferece mais FPS por real, mas possui garantia menor ou importação direta. Se preferir RMA nacional simples, experimente o perfil Equilibrado ou Sem Dor de Cabeça."`

---

## 3. Marca Provisória (Wordmark) e Regras de Uso

Enquanto não houver logotipo vetorial final dedicado, o SpecForge adota um **wordmark tipográfico + emblema geométrico minimalista** (cubo isométrico chanfrado remetendo a um gabinete de vidro com núcleo luminoso):

```text
  ◈ SPECFORGE
```

- **Construção tipográfica:** `Space Grotesk` Bold (700), tracking `-0.03em`:
  - `SPEC` em `#F1F5F9` (peso 700)
  - `FORGE` em `#22D3EE` (peso 600) ou gradiente linear controlado `#22D3EE → #38BDF8`
- **Área de respiro:** mínimo equivalente à altura da letra `S` (`1x`) em todos os lados.
- **Tamanho mínimo:** 20 px de altura em UI; 120 px de largura em materiais derivados.
- **Usos proibidos:** não distorcer proporção, não aplicar sombra neon difusa excessiva sobre o texto, não usar o wordmark claro sobre fundos claros sem trocar para a versão monocromática escura (`#07090F`).

---

## 4. Paleta de Cores

### 4.1 Base Escura de Estúdio e Superfícies de Vidro

| Token semântico | Hex / RGBA | Uso principal |
|---|---|---|
| `color.bg.canvas` | `#07090F` | Fundo principal da aplicação e palco 3D |
| `color.bg.surface` | `#0E131F` | Superfície sólida de painéis e cartões |
| `color.bg.elevated` | `#161D2E` | Modais, dropdowns, hover de superfícies |
| `color.glass.surface` | `rgba(14, 19, 31, 0.78)` *(aprox. `#141C2E` sobre canvas)* | Painéis flutuantes de vidro sobre o 3D |
| `color.glass.elevated` | `rgba(22, 29, 46, 0.86)` | Drawer, popover, balão do mascote |
| `color.border.subtle` | `rgba(226, 232, 240, 0.12)` | Borda padrão de 1 px em vidro e cards |
| `color.border.strong` | `rgba(226, 232, 240, 0.24)` | Bordas em hover e divisores destacados |

### 4.2 Texto e Acentos Neon

| Token semântico | Hex | Uso principal |
|---|---|---|
| `color.text.primary` | `#F1F5F9` | Títulos, nomes de peças, conteúdo principal |
| `color.text.secondary` | `#B6C2D9` | Descrições, justificativas, textos de apoio |
| `color.text.muted` | `#8B9BB8` | Metadados, legendas, labels secundários |
| `color.text.inverse` | `#07090F` | Texto sobre botões sólidos neon/semânticos |
| `color.accent.primary` | `#22D3EE` | Ação primária, foco, seleção de peça, destaque da marca |
| `color.accent.primaryText` | `#67E8F9` | Links e texto destacado sobre superfícies escuras |
| `color.accent.secondary` | `#A78BFA` | Acento secundário, badge de IA, detalhes de faixa entusiasta |

### 4.3 Cores Semânticas

| Token semântico | Hex | Uso principal |
|---|---|---|
| `color.status.success` | `#34D399` | Compatibilidade validada, acima do recomendado, montagem concluída |
| `color.status.warning` | `#FBBF24` | Alertas moderados, gargalo leve, atenção de garantia/importação |
| `color.status.danger` | `#F87171` | Incompatibilidade crítica, fonte insuficiente, erro de requisição |
| `color.status.info` | `#60A5FA` | Dicas informativas, explicações de faixa, notas de contexto |

### 4.4 Cores por Perfil de Risco (`RiskTier`)

| Identificador | Rótulo PT-BR | Cor principal | Superfície tintada | Significado visual |
|---|---|---|---|---|
| `max_performance` | Máximo Desempenho | `#FB7185` (Coral Neon) | `rgba(251, 113, 133, 0.14)` | Energia, agressividade em FPS/real, atenção ao risco |
| `balanced` | Equilibrado | `#38BDF8` (Azul Elétrico) | `rgba(56, 189, 248, 0.14)` | Precisão, equilíbrio entre desempenho e tranquilidade |
| `zero_headache` | Sem Dor de Cabeça | `#34D399` (Esmeralda) | `rgba(52, 211, 153, 0.14)` | Segurança, marcas consolidadas e garantia nacional |

### 4.5 Cores por Faixa de Investimento (`PriceBand`)

| Identificador | Rótulo PT-BR | Cor de destaque |
|---|---|---|
| `entry` | Entrada | `#94A3B8` |
| `mainstream` | Intermediário | `#38BDF8` |
| `advanced` | Avançado | `#A78BFA` |
| `enthusiast` | Entusiasta | `#F59E0B` |

---

## 5. Tipografia

Todas as famílias são **open-source (SIL Open Font License 1.1)** via Google Fonts / `next/font/google`:

| Papel | Família | Fallback | Pesos | Uso |
|---|---|---|---|---|
| **Display / Títulos** | `Space Grotesk` | `system-ui, sans-serif` | `500, 600, 700` | Wordmark, títulos de página, cabeçalhos de seção |
| **Interface / Corpo** | `Plus Jakarta Sans` | `Inter, system-ui, sans-serif` | `400, 500, 600, 700` | Parágrafos, botões, perguntas, justificativas, alertas |
| **Técnico / Specs** | `JetBrains Mono` | `ui-monospace, monospace` | `400, 500, 600` | Specs (W, MHz, GB, mm), R$, versões de contrato, etiquetas 3D |

### Escala Tipográfica

| Token | Tamanho | Line-height | Tracking | Família | Uso |
|---|---|---|---|---|---|
| `display` | `36px` (`2.25rem`) | `1.15` | `-0.03em` | Display | Hero de landing, título principal |
| `h1` | `28px` (`1.75rem`) | `1.20` | `-0.02em` | Display | Título de tela |
| `h2` | `22px` (`1.375rem`) | `1.25` | `-0.02em` | Display | Cabeçalho de painel / etapa |
| `h3` | `18px` (`1.125rem`) | `1.30` | `-0.01em` | Display | Nome de peça em destaque / modal |
| `body` | `15px` (`0.9375rem`) | `1.55` | `0em` | UI | Texto padrão, justificativas, falas do mascote |
| `bodySm` | `13px` (`0.8125rem`) | `1.50` | `0em` | UI | Descrições auxiliares, alertas secundários |
| `caption` | `12px` (`0.75rem`) | `1.40` | `0.01em` | UI | Metadados, badges, dicas de rodapé |
| `monoSm` | `12px` (`0.75rem`) | `1.40` | `0.02em` | Mono | Specs compactas (`65W · AM5 · 6C/12T`), chips técnicos |
| `monoMd` | `14px` (`0.875rem`) | `1.40` | `0em` | Mono | Valores de orçamento em R$, etiquetas 3D |

> **Regra numérica:** aplicar sempre `font-variant-numeric: tabular-nums` em valores de orçamento, contadores e specs para evitar saltos horizontais.

---

## 6. Iconografia

- **Biblioteca base:** **Lucide Icons** (`lucide-react`), stroke padrão `1.75px`, cantos arredondados (`round`), grade `24×24` (tamanhos de uso: `16px`, `20px`, `24px`).
- **Ícones próprios de domínio (1 por `Slot`):** manter traço `1.75px` na grade `24×24` e geometria modular combinando com as peças 3D:
  - `case`: retângulo vertical com janela lateral chanfrada e base
  - `motherboard`: quadrado técnico com soquete central e trilhas laterais
  - `cpu`: quadrado com núcleo interno e pinos perimetrais
  - `cpu_cooler`: dissipador com hélices estilizadas (ou bloco + radiador)
  - `ram`: módulo retangular estreito com chanfro inferior e blocos de chip
  - `storage`: placa M.2 fina com conector lateral e dois módulos NAND
  - `gpu`: corpo horizontal com duas/três ventoinhas estilizadas e backplate
  - `psu`: bloco compacto com grade circular da ventoinha e conector de força

---

## 7. Auditoria de Contraste WCAG 2.2 AA

Critérios mínimos WCAG 2.2 AA:
- **Texto normal (< 18 px regular ou < 14 px bold):** `≥ 4.5:1`
- **Texto grande e componentes UI / ícones ativos:** `≥ 3.0:1`

Todas as combinações abaixo foram calculadas matematicamente via luminância relativa sRGB (WCAG 2.2) sobre as quatro superfícies oficiais (`bg.canvas #07090F`, `bg.surface #0E131F`, `bg.elevated #161D2E` e `glass.surface` composta aprox. `#141C2E`):

| Cor de Primeiro Plano | Hex | sobre `#07090F` | sobre `#0E131F` | sobre `#161D2E` | sobre Vidro (`#141C2E`) | Status WCAG 2.2 |
|---|---|---|---|---|---|---|
| `text.primary` | `#F1F5F9` | **18.17:1** | **16.94:1** | **15.34:1** | **15.52:1** | AAA (Texto normal) |
| `text.secondary` | `#B6C2D9` | **11.10:1** | **10.35:1** | **9.37:1** | **9.48:1** | AAA (Texto normal) |
| `text.muted` | `#8B9BB8` | **7.09:1** | **6.61:1** | **5.99:1** | **6.05:1** | AA+ (Texto normal) |
| `accent.primary` | `#22D3EE` | **11.01:1** | **10.27:1** | **9.30:1** | **9.41:1** | AAA (Texto & UI) |
| `accent.primaryText` | `#67E8F9` | **13.73:1** | **12.80:1** | **11.60:1** | **11.73:1** | AAA (Links) |
| `accent.secondary` | `#A78BFA` | **7.31:1** | **6.82:1** | **6.18:1** | **6.25:1** | AA+ (Texto & UI) |
| `risk.max_performance` | `#FB7185` | **7.40:1** | **6.90:1** | **6.25:1** | **6.32:1** | AA+ (Texto & Badge) |
| `risk.balanced` | `#38BDF8` | **9.29:1** | **8.66:1** | **7.85:1** | **7.94:1** | AAA (Texto & Badge) |
| `risk.zero_headache` | `#34D399` | **10.35:1** | **9.65:1** | **8.74:1** | **8.84:1** | AAA (Texto & Badge) |
| `status.success` | `#34D399` | **10.35:1** | **9.65:1** | **8.74:1** | **8.84:1** | AAA (Texto & Alerta) |
| `status.warning` | `#FBBF24` | **11.92:1** | **11.12:1** | **10.07:1** | **10.18:1** | AAA (Texto & Alerta) |
| `status.danger` | `#F87171` | **7.20:1** | **6.71:1** | **6.08:1** | **6.15:1** | AA+ (Texto & Alerta) |
| `status.info` | `#60A5FA` | **7.83:1** | **7.30:1** | **6.61:1** | **6.69:1** | AAA/AA+ (Texto & Alerta) |

### Botões Sólidos com Texto Escuro (`text.inverse #07090F`)

| Fundo do Botão / Badge Sólido | Hex | Contraste com `#07090F` | Status WCAG 2.2 |
|---|---|---|---|
| `accent.primary` (Botão primário) | `#22D3EE` | **11.01:1** | AAA |
| `risk.max_performance` | `#FB7185` | **7.40:1** | AAA |
| `risk.balanced` | `#38BDF8` | **9.29:1** | AAA |
| `risk.zero_headache` | `#34D399` | **10.35:1** | AAA |
| `status.warning` | `#FBBF24` | **11.92:1** | AAA |

> **Regra de ouro:** nunca usar texto branco (`#FFFFFF`) sobre botões sólidos ciano (`#22D3EE`), esmeralda (`#34D399`) ou âmbar (`#FBBF24`); nesses fundos luminosos, usar sempre `color.text.inverse` (`#07090F`).
