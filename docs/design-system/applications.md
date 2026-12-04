# Aplicações Derivadas do Design System

Este guia é autocontido para criar **landing pages, posts de redes sociais, apresentações e sistemas derivados** do SpecForge sem precisar consultar o código-fonte.

---

## 1. Fundamentos Reaproveitados em Qualquer Peça

- **Fundo principal:** `#07090F` (estúdio escuro) com vinheta radial sutil de `#0E131F` no centro ou brilho ciano difuso atrás do gabinete (`rgba(34, 211, 238, 0.14)`).
- **Tipografia:** `Space Grotesk` (títulos, Bold/SemiBold, tracking `-0.02em`), `Plus Jakarta Sans` (corpo), `JetBrains Mono` (specs, faixas de R$, badges técnicos).
- **Elementos de assinatura:**
  1. Wordmark `◈ SPECFORGE` (`SPEC` em `#F1F5F9`, `FORGE` em `#22D3EE`).
  2. Cartões de vidro escuro (`rgba(14, 19, 31, 0.78)`, borda `1px rgba(226,232,240,0.12)`, raio `16px`).
  3. Chips dos 3 perfis de risco (`#FB7185` Máximo Desempenho · `#38BDF8` Equilibrado · `#34D399` Sem Dor de Cabeça).
  4. Captura ou render do gabinete de vidro em ângulo três quartos com etiqueta flutuante limpa.

---

## 2. Landing Page

### Estrutura Recomendada (Grid 12 colunas, max-width `1200 px`, margens `24 px`)
1. **Hero (2 colunas em desktop):**
   - Esquerda (6 col): Badge mono (`ASSISTENTE 3D DE MONTAGEM`), Headline em `Space Grotesk` (`44–56 px`), subtítulo em `#B6C2D9` (máx. 2 linhas), CTA primário (`#22D3EE` com texto `#07090F`) + CTA secundário em vidro.
   - Direita (6 col): Visual do gabinete 3D em estúdio escuro + 2 etiquetas flutuantes (`CPU` e `GPU`) + mini balão do mascote **Spark**.
2. **Seção "Como funciona" (3 cartões de vidro):** 1. Diga seu objetivo e orçamento → 2. Escolha seu perfil de risco → 3. Veja o PC ser montado e explicado.
3. **Comparativo de Perfis de Risco (3 colunas):** usar exatamente as cores e definições de `max_performance`, `balanced` e `zero_headache` de [`brand.md`](./brand.md).
4. **Transparência & Diferenciais:** compatibilidade validada por regras (não chute), sem preços falsos (links diretos de busca), leve em qualquer notebook.
5. **Rodapé:** fundo `#07090F` com borda superior `border.subtle`, wordmark e links institucionais.

---

## 3. Posts para Redes Sociais

### Formatos e Zonas Seguras

| Formato | Dimensão | Margem Segura | Composição sugerida |
|---|---|---|---|
| **Quadrado (Feed)** | `1080 × 1080 px` | `80 px` em todos os lados | Topo: wordmark + chip de perfil. Centro: print do gabinete 3D ou comparativo de 2 peças em `GlassPanel`. Rodapé: frase curta de conclusão. |
| **Vertical Feed (4:5)** | `1080 × 1350 px` | `80 px` laterais · `110 px` topo/base | Ideal para carrossel educativo ("PC de R$ 4.000: Equilibrado vs Máximo Desempenho"): título grande no topo, 3–4 linhas de specs em `JetBrains Mono` dentro de cartão de vidro e callout de Spark no rodapé. |
| **Stories / Reels (9:16)** | `1080 × 1920 px` | `250 px` topo · `320 px` base · `72 px` laterais | Captura vertical da montagem 3D ao centro + cartão de vidro compacto abaixo com nome da peça e justificativa de 1 linha. |
| **Open Graph / YouTube (16:9)** | `1280 × 720 px` ou `1200 × 630 px` | `64 px` em todos os lados | Esquerda: título curto (máx. 5 palavras) + chip de faixa. Direita: gabinete 3D iluminado com luz de recorte ciano. |

### Regras para Carrosséis
- Máximo de **35 palavras por slide**; prefira números e chips técnicos (`AM5 · 65W · 1080p 144 FPS`) em `JetBrains Mono`.
- Manter apenas **1 cor de destaque por slide** (ciano padrão ou a cor do perfil de risco discutido).

---

## 4. Apresentações (Pitch / Demos Técnicas)

- **Proporção:** `16:9` (`1920 × 1080 px`), fundo `#07090F`, grade com margens externas `96 px`.
- **Tipografia de slide:** título `44 px` (`Space Grotesk` Bold), subtítulo/corpo `22–26 px` (`Plus Jakarta Sans`), código/diagrama `18–20 px` (`JetBrains Mono`).
- **Layouts padrão:**
  - *Capa:* Wordmark + título + brilho radial discreto.
  - *Arquitetura:* Diagrama limpo em caixas `#0E131F` com setas `#22D3EE` (evitar setas coloridas demais).
  - *Demo de Produto:* Print/vídeo da cena 3D emoldurado em `radius.xl` com borda `border.subtle`.

---

## 5. Checklist de Conferência Antes de Publicar

- [ ] Contraste de texto sobre vidro ≥ `4.5:1` (usar `#F1F5F9` / `#B6C2D9` no escuro e `#07090F` sobre ciano/esmeralda/âmbar).
- [ ] Perfis de risco usam sempre as cores canônicas (`#FB7185`, `#38BDF8`, `#34D399`).
- [ ] Nenhuma promessa de "preço fixo garantido" — reforçar sempre busca atualizada nas lojas.
- [ ] Wordmark respeita área de respiro `1x`.
