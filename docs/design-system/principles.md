# Princípios de Design, Personas e Jornadas

## 1. Princípios de Design do SpecForge

### 1.1 Clareza antes de espetáculo
A cena 3D existe para **ajudar a entender o PC**, nunca para competir com a leitura. Animações, vidro e luzes conduzem o olhar do usuário para a peça em foco; se algum efeito reduzir legibilidade ou travar a tela, a clareza vence.

### 1.2 Sempre explicar o porquê
Nenhuma peça aparece "porque sim". Toda recomendação exibe justificativa direta em português claro, conectando a peça ao uso, orçamento e perfil de risco do usuário — com especificações técnicas acessíveis sem poluir o primeiro olhar.

### 1.3 Confiança proporcional ao risco
O SpecForge não empurra nem esconde escolhas arriscadas. Cada perfil (`max_performance`, `balanced`, `zero_headache`) deixa transparentes os ganhos e os compromissos (marca, loja nacional vs. importação, garantia e eventual risco tributário/RMA) sem alarmismo nem julgamento.

### 1.4 Honestidade radical sobre dados e limites
O sistema não finge ter preços em tempo real: trabalha com faixas de investimento (`price_band`) e gera links diretos de busca nas lojas. Quando a IA está em fallback determinístico (`ai_fallback=true`) ou quando há limitação para um jogo no orçamento pedido, o produto comunica isso de forma clara e construtiva.

### 1.5 Acessível e fluido em qualquer máquina
Um usuário montando seu primeiro PC muitas vezes está em um notebook antigo com GPU integrada. A interface é totalmente navegável por teclado, respeita `prefers-reduced-motion`, tem alternativa textual completa para tudo que ocorre no 3D e adapta a qualidade gráfica automaticamente.

---

## 2. Personas Principais

### Persona A — Lucas, o Iniciante com Orçamento Apertado
- **Contexto:** 20 anos, estudante universitário, orçamento em torno de R$ 2.800–R$ 3.800. Quer sair do notebook básico para estudar e jogar CS2, Valorant e GTA V em 1080p.
- **Dores:** Medo de comprar peças incompatíveis ("e se o processador não encaixar na placa-mãe?"), confusão com siglas (DDR4/DDR5, TDP, PCIe), receio de gastar tudo em uma peça errada.
- **Perfil típico:** `balanced` ou `max_performance` (se topar pesquisar custo-benefício com cautela).
- **O que espera do SpecForge:** Linguagem acolhedora, confirmação visual de que tudo encaixa, justificativas simples e avisos honestos caso precise abrir mão de algo.

### Persona B — Camila, a Gamer Intermediária
- **Contexto:** 27 anos, analista de sistemas, orçamento de R$ 5.500–R$ 7.500. Quer jogar Cyberpunk 2077, Baldur's Gate 3 e competitivos em 1080p 144 Hz ou 1440p com folga térmica e possibilidade de upgrade.
- **Dores:** Dúvida sobre gargalo entre CPU e GPU, escolha entre cooler a ar e water cooler, medo de fonte subdimensionada e dificuldade em comparar marcas confiáveis nas lojas brasileiras.
- **Perfil típico:** `balanced`.
- **O que espera do SpecForge:** Análise transparente de gargalo (`bottleneck_summary`), avaliação por jogo (`requirement_fits`), comparação de alternativas e links rápidos para KaBuM!, Pichau e Terabyte.

### Persona C — Rafael, o Profissional de Criação / Desenvolvimento
- **Contexto:** 34 anos, editor de vídeo / desenvolvedor full-stack, orçamento de R$ 8.500–R$ 13.000+. Usa DaVinci Resolve, Blender, Docker e múltiplos ambientes pesados.
- **Dores:** Tempo perdido se alguma peça der defeito; precisa de garantia nacional rápida, estabilidade de memória/armazenamento, boa refrigeração silenciosa e zero surpresas de RMA.
- **Perfil típico:** `zero_headache`.
- **O que espera do SpecForge:** Curadoria estrita de marcas Tier 1 e lojas nacionais confiáveis, justificativa focada em produtividade (RAM, VRAM, NVMe, estabilidade) e praticidade para salvar, comparar e compartilhar a build.

---

## 3. Jornadas Principais e Momentos-Chave

### Jornada 1 — Descoberta Guiada (Passo a Passo)
1. **Boas-vindas:** Cena 3D exibe o gabinete de vidro vazio iluminado em estúdio; mascote **Spark** em `idle` convida a começar (passo a passo ou descrevendo em texto livre).
2. **Coleta progressiva (`BuildIntake`):** Usuário define orçamento (com faixa sugerida), usos, jogos/programas, resolução/FPS e escolhe o perfil de risco em 3 cartões comparativos.
3. **Processamento (`thinking`):** Spark entra em estado pensativo enquanto o motor determinístico gera candidatas compatíveis e a IA seleciona e explica a melhor combinação.
4. **Momento "Uau" — Montagem Coreografada:** As 8 peças entram em sequência no gabinete (`case` → `psu` → `motherboard` → `cpu` → `cpu_cooler` → `ram` → `storage` → `gpu`), câmera acompanha cada slot, Spark apresenta a peça (`presenting_part`) e alerta imediatamente (`warning_risk`) se houver ponto de atenção.
5. **Exploração & Ação (`completed`):** Usuário clica em peças na cena ou nos cartões do painel, lê justificativas e adequação aos jogos, compara alternativas, copia a lista ou abre links de busca nas lojas.

### Jornada 2 — Entrada em Texto Livre ("Descreva com suas palavras")
1. Usuário digita algo como *"Quero gastar até 5 mil pra jogar CS2 e Cyberpunk em 1080p sem dor de cabeça com garantia"*.
2. `/intake/interpret` traduz para campos estruturados (`budget_brl: 5000`, `use_cases: ["gaming"]`, `targets: ["cs2", "cyberpunk_2077"]`, `resolution: "1080p"`, `risk_tier: "zero_headache"`).
3. Interface mostra claramente o que foi entendido e destaca eventuais dúvidas antes de confirmar e gerar a recomendação.

### Jornada 3 — Ajuste Iterativo e Troca de Perfil
1. Usuário altera apenas o orçamento ou troca o perfil de `zero_headache` para `max_performance`.
2. Nova recomendação chega: na cena 3D, **apenas as peças que mudaram** são desmontadas e remontadas, preservando contexto visual e comparabilidade imediata.
