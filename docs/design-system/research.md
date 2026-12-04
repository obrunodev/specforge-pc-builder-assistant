# Pesquisa e Benchmark de Referências

Este estudo analisa referências em três eixos complementares para fundamentar a estética **estúdio escuro + superfícies de vidro + acentos neon controlados** e a clareza funcional do **SpecForge**.

---

## 1. Configuradores 3D de Produto

### Referências estudadas
- **Apple Studio / Mac Pro & Vision Pro showcases:** palco escuro calibrado com luz de recorte (*rim light*) destacando chanfros metálicos e reflexos controlados; foco absoluto no objeto central com HUD mínimo.
- **Porsche Car Configurator & Nike By You:** transições suaves de câmera por zona de foco quando o usuário seleciona um componente; botões de ação claros e resumo sempre acessível sem cobrir o objeto 3D.
- **Framework Laptop / Teenage Engineering:** estética industrial estilizada e didática, onde módulos internos são legíveis e color-coded sem depender de fotorealismo pesado.

### O que adotar
- **Palco de estúdio neutro-escuro (`#07090F`)** que dá contraste imediato ao vidro temperado do gabinete e aos detalhes metálicos/emissivos.
- **Foco automático de câmera por slot** ao selecionar uma peça na lista ou durante a montagem sequencial.
- **Geometria estilizada e limpa** (chanfros, proporções fiéis, leitura instantânea do tipo de cooler ou número de ventoinhas da GPU) em vez de tentar fotorealismo que trava GPUs integradas.

### O que evitar
- Texturas PBR 4K ou pós-processamento pesado (bloom excessivo, SSAO caro, reflexos raytraced) que derrubam FPS em notebooks de entrada.
- Câmera livre sem limites que permite ao usuário "atravessar" o piso ou perder o gabinete de vista.
- Animações de câmera demoradas (> 1,2 s) que atrapalham quem só quer comparar peças rapidamente.

---

## 2. Ferramentas de Montagem de PC

### Referências estudadas
- **PCPartPicker:** referência global em validação de compatibilidade e filtros técnicos; excelente transparência de alertas, mas visual de planilha densa que intimida iniciantes.
- **MEUPC.NET:** adaptada à realidade brasileira (lojas nacionais, faixas de orçamento em R$); boa familiaridade local, porém lista linear sem visualização espacial nem explicação de risco/garantia.
- **NZXT BLD / PC Building Simulator:** aproximam o leigo do resultado final usando metas de jogos/resolução (ex.: 1080p / 1440p) e visualização direta do gabinete montado.

### O que adotar
- **Entrada orientada a objetivo** (orçamento em R$, jogos/programas desejados, resolução e tolerância a risco) antes de expor siglas de hardware.
- **Explicação explícita do porquê** em cada peça (justificativa em linguagem acessível + specs técnicas em segundo nível).
- **Sinalização estruturada de compatibilidade, gargalos e risco** agrupada por severidade (`info`, `warning`, `critical`) com sugestão acionável.
- **Honestidade sobre preços e compras:** links de busca para lojas relevantes por perfil (KaBuM!, Pichau, Terabyte, Amazon, AliExpress) deixando claro que preços mudam diariamente.

### O que evitar
- Tabelas gigantes de 40 colunas técnicas na primeira tela.
- Preços congelados ou scraping frágil que cria falsa precisão e frustração ao clicar na loja.
- Jargão sem tradução (ex.: falar "VRM 8+2 fases" sem dizer "suporta upgrades de processador sem aquecer demais").

---

## 3. Interfaces "Estúdio + Vidro + Neon"

### Referências estudadas
- **Linear & Raycast:** superfícies escuras estratificadas com bordas sutis de 1 px (`rgba(255,255,255,0.08–0.12)`), tipografia precisa, atalhos claros e densidade confortável.
- **Vercel / Stripe Dark Mode:** uso disciplinado de cor de destaque apenas onde há ação primária, estado ativo ou status semântico — evitando "árvore de Natal".
- **Nothing OS / Arc Browser:** contraste elegante entre tipografia geométrica/técnica (mono para números e specs) e camadas translúcidas que deixam o fundo respirar.

### O que adotar
- **Glassmorphism contido:** painéis flutuantes com fundo escuro semi-translúcido (`rgba(14, 19, 31, 0.76)`), `backdrop-filter: blur(16px)` (desligado no modo 3D `low`) e borda luminosa sutil de 1 px.
- **Hierarquia por luminosidade e não por saturação:** texto principal claro (`#F1F5F9`), secundário suave (`#B6C2D9`), neon reservado a foco, seleção, perfil de risco e emissivos 3D.
- **Números e especificações em fonte monoespaçada tabular** (`JetBrains Mono`, `tabular-nums`) para leitura limpa de R$, W, GB, MHz e mm.

### O que evitar
- Vidro muito transparente sobre a cena 3D (destrói legibilidade e viola WCAG 2.2 AA).
- Múltiplos brilhos neon competindo na mesma tela (causa fadiga visual e apaga a hierarquia entre alerta crítico e elemento decorativo).
- Sombras difusas gigantes em excesso que aumentam custo de composição da GPU.

---

## Síntese Direcionadora

| Dimensão | Decisão do SpecForge |
|---|---|
| **Palco** | Estúdio escuro calmo (`#07090F`) com iluminação 3 pontos e gabinete de vidro como protagonista |
| **Camadas UI** | Painéis de vidro escuros e legíveis (contraste ≥ 6:1 em textos secundários e ≥ 15:1 no principal) |
| **Acentos** | Ciano elétrico (`#22D3EE`) para ação primária + paleta dedicada para os 3 perfis de risco |
| **Didática** | Sempre traduzir specs em impacto real (jogos, estabilidade, garantia e margem de upgrade) |
| **Performance** | Fluido em GPU integrada de notebook de entrada com degraus claros (`low` / `medium` / `high`) |
