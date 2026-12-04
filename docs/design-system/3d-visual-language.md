# Linguagem Visual do 3D

A cena 3D do SpecForge transforma a lista técnica de peças em um **estúdio didático interativo**, com estética estilizada/minimalista capaz de rodar com fluidez em GPUs integradas de notebooks de entrada.

---

## 1. Estilo Visual: Estilizado e Minimalista

- **Geometria procedural limpa:** todas as 8 peças são construídas por código com primitivas bem proporcionadas, chanfros sutis e silhuetas imediatamente reconhecíveis (ventoinhas, dissipadores, radiadores, módulos de RAM, conectores e backplates), sem modelos `.glb` pesados de dezenas de megabytes.
- **Escala unificada:** `1 unidade Three.js = 100 mm` (ex.: gabinete mid-tower `420 × 450 × 210 mm` → `4.2 × 4.5 × 2.1` unidades).
- **Nível de detalhe (LOD conceitual):** foco em volumes primários + detalhes característicos de leitura rápida (aletas, ventoinhas, heatpipes, tiras emissivas), evitando micro-geometria invisível a distância de inspeção.

---

## 2. Materiais

Todos os materiais derivam dos tokens `three.material.*` em [`tokens/tokens.json`](./tokens/tokens.json):

| Material | Tipo Three.js | Parâmetros base | Uso |
|---|---|---|---|
| **Vidro translúcido** | `MeshPhysicalMaterial` (high) / `MeshStandardMaterial` transparente (low/medium) | cor `#94B8D8`, `opacity: 0.16`, `roughness: 0.08`, `metalness: 0.1`, `depthWrite: false` | Painel lateral e frontal do gabinete |
| **Metal escovado** | `MeshStandardMaterial` | cor `#94A3B8`, `metalness: 0.78`, `roughness: 0.30` | Chassi, dissipador de torre, heatpipes, backplate, espelho I/O |
| **Plástico fosco / PCB** | `MeshStandardMaterial` | chassi `#1A2233` / PCB `#151C2C`, `metalness: 0.12`, `roughness: 0.72` | Placa-mãe, shroud de GPU, corpo de ventoinha, carcaça da fonte |
| **Cobre / Destaque térmico** | `MeshStandardMaterial` | cor `#D97757`, `metalness: 0.85`, `roughness: 0.25` | Pontas de heatpipes e detalhes de cooler |
| **Emissivo Neon / RGB** | `MeshStandardMaterial` | `emissive` dinâmico, `emissiveIntensity: 0.35–1.5`, `toneMapped: false` | Tiras LED, anéis de fan, bloco do water cooler, destaque de seleção |

---

## 3. Iluminação de Estúdio e Ambiente

Inspirada em fotografia de produto sobre fundo escuro (`#07090F`):

1. **Key Light (principal):** `directionalLight` quente-neutra (`#F8FAFC`, intensidade `2.2`, posição `[5, 7, 6]`), projeta sombra suave (em `medium`/`high`).
2. **Fill Light (preenchimento):** `directionalLight` azulada fria (`#93C5FD`, intensidade `0.9`, posição `[-6, 3, 4]`), suaviza áreas internas do gabinete sem apagar contraste.
3. **Rim Light (recorte):** `directionalLight` ciano (`#22D3EE`, intensidade `1.6`, posição `[-2, 5, -6]`), desenha o contorno metálico e as arestas do vidro.
4. **Ambient / Hemisphere:** `ambientLight` (`0.45`) + piso fosco (`#0B101B`) com `ContactShadows` (em `medium`/`high`) para ancorar o gabinete no estúdio.
5. **Reflexo de ambiente:** `<Environment>` sintético leve (Lightformers em vez de HDRI pesado) em `medium`/`high`; desativado em `low`.

---

## 4. Variações por `visual_style` (Contrato `#8`)

Cada peça reage diretamente ao objeto `part.visual_style` vindo do contrato JSON:

| Slot | `variant` suportados | Diferença visual na cena |
|---|---|---|
| `case` | `mid_tower_glass` · `compact_glass` | Altura/profundidade do chassi, janela lateral ampla ou formato compacto |
| `motherboard` | `atx` · `matx` · `itx` *(padrão `atx`/`matx`)* | Dimensões do PCB, número de slots RAM (2 vs 4), dissipadores de VRM |
| `cpu` | `standard` | IHS metálico chanfrado sobre o soquete, detalhe de cor da plataforma |
| `cpu_cooler` | `air_tower` · `air_low_profile` · `water_240` · `water_360` | Torre vertical com heatpipes + fan; perfil baixo; ou bloco na CPU + mangueiras estilizadas + radiador superior (2 ou 3 fans) |
| `ram` | `standard` · `heatspreader` · `rgb` | PCB simples; dissipador metálico escuro; ou barra difusora emissiva superior |
| `storage` | `m2` · `sata_2_5` | Módulo M.2 encaixado direto na placa-mãe; ou unidade 2.5" na baia lateral |
| `gpu` | `single_fan` · `dual_fan` · `triple_fan` | Comprimento proporcional (180 / 245 / 320 mm), 1, 2 ou 3 ventoinhas animadas e faixa LED opcional |
| `psu` | `standard` · `modular` | Bloco na câmara inferior com grade; versão modular adiciona conectores traseiros em destaque |

- **Cores:** `primary_color` define o corpo/dissipador da peça; `accent_color` define detalhes e emissivos.
- **RGB (`visual_style.rgb`):** respeita `enabled`, `mode` (`off`, `static`, `breathing`, `wave`) e `palette`, modulados por `three.rgbByRiskTier` e `three.rgbByPriceBand`.

---

## 5. Câmera: Enquadramentos, Limites e Transições

- **Enquadramento padrão (`overview`):** câmera em `[4.6, 2.6, 5.4]` olhando para `[0, 1.8, 0]`, `fov: 38°`, deixando o gabinete em três quartos com margem para os painéis laterais.
- **Enquadramento por slot:** cada um dos 8 slots possui posição e alvo dedicados para aproximação clara sem obstrução pelo chassi (o vidro lateral aumenta transparência automaticamente quando a câmera foca componentes internos).
- **Limites de órbita (`OrbitControls`):**
  - `minDistance: 2.6`, `maxDistance: 9.0`
  - `minPolarAngle: 0.35 rad` (~20°), `maxPolarAngle: 1.52 rad` (~87° — nunca atravessa o piso)
  - `enablePan: false` (impede perder o gabinete), `enableDamping: true` (`dampingFactor: 0.08`)
- **Transições:** interpoladas via GSAP em `750ms` (`motion.duration.cameraFocus`), interrompidas imediatamente se o usuário arrastar a órbita manualmente.

---

## 6. Etiquetas Flutuantes (3D Labels)

- **Estilo:** cápsula `glass.elevated`, borda `1px` semântica (ciano se selecionada, cor de severidade se houver alerta no slot), linha conectora fina até a âncora 3D da peça.
- **Hierarquia:** nome do slot em `caption` (`text.muted`) + modelo curto em `monoMd` (`text.primary`) + indicador de alerta (se houver).
- **Regras de visibilidade:**
  - Durante a montagem: aparece apenas a etiqueta da peça em encaixe.
  - Após `completed`: modo padrão exibe etiquetas discretas ao passar o mouse/selecionar, com botão global "Mostrar todas as etiquetas" (ocultando automaticamente peças ocluídas ou quando o zoom estiver muito distante para evitar sobreposição).

---

## 7. Orçamento de Performance (Alvo: GPU Integrada de Entrada)

Hardware de referência: notebook de entrada com GPU integrada (**AMD Radeon Vega 5 / Intel Iris Xe**, tela 1080p, 8 GB RAM).

- **Meta:** `≥ 30 FPS` estáveis em `low`, `≥ 45–60 FPS` em `medium`/`high`; `< 120 draw calls` na cena completa; `< 60k triângulos` totais; zero pós-processamento pesado (sem Bloom multi-pass/SSAO no MVP).

| Recurso | `low` | `medium` (padrão) | `high` |
|---|---|---|---|
| `dpr` (Device Pixel Ratio) | `[1, 1]` | `[1, 1.5]` | `[1, 2]` |
| Antialiasing | Desligado | Ligado | Ligado |
| Sombras | Desligadas | `ContactShadows` estático (`frames={1}`) | `ContactShadows` + shadow map `1024` |
| Material do vidro | `MeshStandardMaterial` transparente | `MeshStandardMaterial` transparente | `MeshPhysicalMaterial` |
| Environment (Lightformers) | Desligado | Leve (resolução 64) | Padrão (resolução 128) |
| Animação contínua de fans / RGB | Estático ou passo reduzido | Ativo (60 fps) | Ativo + `wave` suave |
| `backdrop-filter` nos painéis UI | Desligado (fundo sólido) | `blur(12px)` | `blur(16px)` |
| Degradação automática | Se média < 24 FPS por 3 s, reduz automaticamente um nível e permite escolha manual no topo |
