# Arquitetura e Consumo de Design Tokens

O arquivo [`tokens.json`](./tokens.json) segue o formato **W3C Design Tokens Community Group (DTCG)** (`$value`, `$type`, `$description`) e é a fonte única para cores, tipografia, espaçamentos (base 4 px), raios, sombras, vidro, z-index, motion e parâmetros da cena 3D.

---

## 1. Convenção de Nomes em Camadas

Adotamos três camadas estritas para evitar acoplamento entre tema e componentes:

```text
primitive.*   →   semantic.*   →   component (CSS / Tailwind)
```

1. **Primitivo (`primitive.*`):** valores brutos nomeados por escala visual (ex.: `primitive.color.obsidian.950 = #07090F`, `primitive.color.cyan.400 = #22D3EE`). **Nunca usar diretamente em componentes de produto.**
2. **Semântico (`semantic.*`):** valores nomeados por intenção e domínio (ex.: `semantic.color.bg.canvas`, `semantic.color.riskTier.balanced.main`). Referenciam primitivos via sintaxe DTCG `{primitive.color.*}`.
3. **Componente (implementado no CSS/Tailwind):** mapeia tokens semânticos para papéis específicos (ex.: `--sf-card-bg: var(--sf-glass-surface)`, `--sf-btn-primary-bg: var(--sf-accent-primary)`).

---

## 2. Mapeamento para CSS Custom Properties e Tailwind (Issue #4)

Na issue #4 (`frontend/`), os tokens de `tokens.json` serão convertidos em variáveis CSS com prefixo `--sf-*` em `frontend/src/styles/tokens.css` e expostos ao Tailwind v4 via `@theme`:

```css
/* Exemplo de mapeamento derivado de docs/design-system/tokens/tokens.json */
:root {
  --sf-bg-canvas: #07090F;
  --sf-bg-surface: #0E131F;
  --sf-bg-elevated: #161D2E;
  --sf-glass-surface: rgba(14, 19, 31, 0.78);
  --sf-border-subtle: rgba(226, 232, 240, 0.12);

  --sf-text-primary: #F1F5F9;
  --sf-text-secondary: #B6C2D9;
  --sf-text-muted: #8B9BB8;
  --sf-text-inverse: #07090F;

  --sf-accent-primary: #22D3EE;
  --sf-accent-secondary: #A78BFA;

  --sf-risk-max-performance: #FB7185;
  --sf-risk-balanced: #38BDF8;
  --sf-risk-zero-headache: #34D399;

  --sf-blur-glass-md: 16px;
  --sf-duration-normal: 280ms;
  --sf-ease-standard: cubic-bezier(0.22, 1, 0.36, 1);
}

@theme inline {
  --color-canvas: var(--sf-bg-canvas);
  --color-surface: var(--sf-bg-surface);
  --color-elevated: var(--sf-bg-elevated);
  --color-accent: var(--sf-accent-primary);
  --color-risk-max: var(--sf-risk-max-performance);
  --color-risk-balanced: var(--sf-risk-balanced);
  --color-risk-safe: var(--sf-risk-zero-headache);
  --font-display: var(--font-space-grotesk), system-ui, sans-serif;
  --font-sans: var(--font-plus-jakarta), Inter, system-ui, sans-serif;
  --font-mono: var(--font-jetbrains-mono), ui-monospace, monospace;
}
```

### Regras de manutenção
- Alterou uma cor, espaçamento ou duração? **Edite primeiro `tokens.json`**, valide contraste WCAG em `brand.md` e depois sincronize `frontend/src/styles/tokens.css`.
- Nunca declare cores arbitrárias (`bg-[#123456]`) nos componentes React.

---

## 3. Consumo dos Tokens 3D (`three.*`)

O bloco `three` em `tokens.json` centraliza:
- **`three.scene`:** cor do palco, piso e fog.
- **`three.material`:** cores-base para chassi, vidro, PCB, metal escovado, cobre e plástico fosco.
- **`three.light`:** cores e intensidades das 3 luzes de estúdio (key, fill, rim) e ambiente.
- **`three.rgbByRiskTier`:** paleta emissiva sugerida conforme o perfil de risco ativo (`max_performance`, `balanced`, `zero_headache`).
- **`three.rgbByPriceBand`:** intensidade e destaque RGB escalados por faixa (`entry` discreto → `enthusiast` vibrante).

No frontend 3D (issues #22–#25 e #35), esses valores serão importados por um módulo tipado (`frontend/src/scene/tokens.ts`) para manter UI e cena 3D perfeitamente coesos.
