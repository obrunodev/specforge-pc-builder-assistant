# Motion e Coreografia de Animações

O motion no SpecForge segue uma estética **mecânica e precisa** (inspirada em hardware de precisão, nunca elástica ou infantil), orquestrada com **GSAP** no 3D e transições CSS curtas na interface.

---

## 1. Durações e Curvas de Easing

Todos os valores correspondem diretamente a `motion.*` em [`tokens/tokens.json`](./tokens/tokens.json):

| Token | Duração | Curva (Easing) | Uso |
|---|---|---|---|
| `instant` | `100ms` | `standard` `[0.22, 1, 0.36, 1]` | Hover, active, troca de foco |
| `fast` | `180ms` | `standard` `[0.22, 1, 0.36, 1]` | Chips, tooltips, destaque de `PartCard` |
| `normal` | `280ms` | `standard` `[0.22, 1, 0.36, 1]` | Transição de passos do Stepper, abertura de Drawer/Modal |
| `slow` | `450ms` | `decelerate` `[0, 0, 0.2, 1]` | Revelação do painel de resultado, fade-in de alertas |
| `partSnap` | `650ms` | `mechanical` `[0.16, 1, 0.3, 1]` | Entrada e encaixe de cada peça 3D no gabinete |
| `cameraFocus` | `750ms` | `standard` `[0.22, 1, 0.36, 1]` | Interpolação da câmera para o slot em foco |
| `mascotMinState` | `900ms` | — | Tempo mínimo de permanência de estado do mascote (anti-flicker) |

---

## 2. Coreografia da Montagem 3D

Ordem determinística (`assembly_order` 1 → 8):
`1. case` → `2. psu` → `3. motherboard` → `4. cpu` → `5. cpu_cooler` → `6. ram` → `7. storage` → `8. gpu`

### Sequência por Peça

```text
[0ms] Câmera inicia foco no slot (750ms) + Mascote dispara cue (presenting_part ou warning_risk)
[150ms] Peça surge na posição de entrada (+eixo de encaixe) com opacity 0 → 1 e desliza até o ponto final (650ms, easing mechanical)
[750ms] Micro-pulso emissivo de confirmação no slot (180ms) + etiqueta flutuante aparece
[820ms] (M6 #33–#34) Parafusos giram e fixam (320ms) → cabos traçam trajeto (350ms)
[950ms] Painel destaca o PartCard correspondente e avança para o próximo slot
```

- **Duração total da montagem completa:** ~7 a 9 segundos no modo normal, com controles sempre visíveis para **Pausar / Retomar**, **Velocidade (1× / 2×)** e **Pular para montagem instantânea**.
- **Re-recomendação (diff inteligente):** ao editar respostas e receber nova build, o coreógrafo desmonta (`300ms` na ordem inversa) **apenas os slots cujo `part.id` mudou** e remonta somente os novos componentes.

---

## 3. Microinterações de Feedback

- **Hover em peça 3D ou `PartCard`:** borda sutil ciano no card + aumento de emissivo (`+0.25`) na peça 3D (`180ms`).
- **Seleção:** câmera foca o slot (`750ms`), etiqueta 3D permanece fixa e o `PartCard` rola suavemente para o centro do painel.
- **Alerta de risco na montagem:** quando um slot possui alerta `warning` ou `critical`, o pulso de encaixe usa cor semântica (`#FBBF24` ou `#F87171`) e Spark assume imediatamente `warning_risk`.

---

## 4. `prefers-reduced-motion`

Quando o sistema operacional ativa `prefers-reduced-motion: reduce` (ou o usuário escolhe "Montagem instantânea"):
- As peças aparecem diretamente nos pontos finais com crossfade de `120ms`.
- A câmera pula suavemente para o enquadramento final sem percurso longo.
- Ventoinhas e animações RGB em `wave`/`breathing` ficam em estado estático suave.
- Mascote realiza troca direta de pose sem flutuação contínua.
