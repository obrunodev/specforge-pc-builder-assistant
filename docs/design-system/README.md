# SpecForge Design System

**Versão:** `1.0.0`  
**Status:** Ativo — Fonte única de verdade visual, de experiência e 3D do produto.

O **SpecForge Design System** define identidade visual, tokens (UI e 3D), componentes, diretrizes de UX, coreografia de animações, personalidade do mascote e aplicações derivadas (landing pages, redes sociais e apresentações) do **SpecForge — Assistente Interativo de Montagem de PCs**.

---

## Índice de Documentos

| Documento | Conteúdo | Público principal |
|---|---|---|
| [research.md](./research.md) | Benchmark de configuradores 3D, montadores de PC e interfaces "estúdio + vidro + neon" | Design, Produto, Engenharia |
| [principles.md](./principles.md) | Princípios de design, 3 personas e jornadas principais | Produto, UX, Conteúdo |
| [brand.md](./brand.md) | Conceito, voz e tom em PT-BR, wordmark, paleta, tipografia, iconografia e auditoria WCAG 2.2 AA | Design, Marketing, Frontend |
| [tokens/tokens.json](./tokens/tokens.json) | Tokens DTCG (W3C) — cores, tipografia, espaço, raios, vidro, sombras, motion e **tokens 3D** | Frontend, 3D, Ferramentas |
| [tokens/README.md](./tokens/README.md) | Convenção de nomes (`primitivo → semântico → componente`) e mapeamento CSS/Tailwind/3D | Frontend, 3D |
| [components.md](./components.md) | Anatomia, variantes, estados, acessibilidade, "faça/não faça" e layout responsivo | Frontend, Design |
| [3d-visual-language.md](./3d-visual-language.md) | Estética estilizada/minimalista, materiais, luzes de estúdio, `visual_style`, câmera e orçamento de performance | Engenharia 3D, Design |
| [ux-guidelines.md](./ux-guidelines.md) | Fluxo de perguntas, apresentação de recomendações/gargalos/alertas, estados e acessibilidade | UX, Frontend, IA |
| [motion.md](./motion.md) | Durações, easings, coreografia da montagem 3D e `prefers-reduced-motion` | Frontend, 3D, Motion |
| [mascot.md](./mascot.md) | Mascote **Spark**: personalidade, ficha visual, 5 estados, máquina de estados Mermaid e spec Rive/SVG | Design, Frontend, Ilustração |
| [applications.md](./applications.md) | Guia autocontido para landing pages, posts de redes sociais, apresentações e sistemas derivados | Marketing, Design, Conteúdo |
| [preview.html](./preview.html) | Pré-visualização estática de paleta, tipografia, superfícies de vidro e chips de risco | Revisão rápida no navegador |

---

## Identificadores de Domínio Canônicos

Todos os nomes abaixo são compartilhados de forma idêntica entre este Design System, o `CLAUDE.md` e o contrato JSON (`backend/app/contract/`):

- **Slots de peças (`Slot`):** `case`, `motherboard`, `cpu`, `cpu_cooler`, `ram`, `storage`, `gpu`, `psu`
- **Perfis de risco (`RiskTier`):** `max_performance`, `balanced`, `zero_headache`
- **Faixas de investimento (`PriceBand`):** `entry`, `mainstream`, `advanced`, `enthusiast`
- **Estados do mascote (`MascotState`):** `idle`, `thinking`, `presenting_part`, `warning_risk`, `completed`
- **Severidade de alertas (`AlertSeverity`):** `info`, `warning`, `critical`
- **Modos de qualidade 3D:** `low`, `medium`, `high`

---

## Como Usar Este Design System

1. **Ao implementar interface (Frontend):** importe sempre tokens semânticos definidos em `tokens/tokens.json` (mapeados para CSS custom properties e Tailwind na issue #4). Nunca escreva valores hexadecimais arbitrários diretamente em componentes.
2. **Ao construir a cena 3D:** siga os tokens `three.*`, os presets de luz/câmera e o orçamento de performance descritos em [3d-visual-language.md](./3d-visual-language.md).
3. **Ao escrever microcopy ou prompts do LLM:** respeite voz, tom e regras de explicação técnica em [brand.md](./brand.md) e [ux-guidelines.md](./ux-guidelines.md).
4. **Ao produzir materiais de divulgação:** consulte [applications.md](./applications.md) e abra [preview.html](./preview.html) localmente para conferência visual imediata.

---

## Versionamento e Changelog

O Design System segue **Semantic Versioning (`MAJOR.MINOR.PATCH`)**:
- **MAJOR:** mudança estrutural de paleta, arquitetura de tokens ou quebra de identificadores de domínio.
- **MINOR:** adição de novos componentes, tokens opcionais, estados ou padrões de aplicação.
- **PATCH:** refinamento de documentação, ajustes de contraste compatíveis ou correções tipográficas.

### Changelog

#### `1.0.0` — Fundação inicial
- Publicação completa do estudo de referências, princípios, personas, marca, tokens W3C DTCG (UI + 3D), especificação de componentes, linguagem 3D, diretrizes de UX, motion, especificação do mascote **Spark**, guia de aplicações derivadas e `preview.html`.
