# ADR-006 — GSAP para animações e coreografia 3D

- **Status:** Aceito
- **Data:** 2026-12-04

## Contexto

A experiência central do SpecForge envolve uma coreografia sequencial precisa: mover a câmera para o slot, deslizar e encaixar a peça 3D, disparar eventos sincronizados para o mascote Spark e para o painel de peças, além de suportar pausa, controle de velocidade (`1×`/`2×`), montagem instantânea, desmontagem parcial (diff de builds) e respeito a `prefers-reduced-motion`.

Gerenciar tudo isso apenas com `useFrame` manual ou molas físicas genéricas torna a sincronização de eventos e o cancelamento de sequências complexos e propensos a race conditions.

## Decisão

Adotar **GSAP (`gsap`)** para orquestrar a linha do tempo (`gsap.timeline`) da montagem 3D e as transições suaves de câmera/posição/opacidade em conjunto com Three.js / React Three Fiber, mantendo animações leves de interface (hover, chips, modais) em CSS puro com tokens do Design System.

## Consequências

### Positivas
- Controle determinístico de timelines: `pause()`, `resume()`, `timeScale()`, `kill()` e callbacks exatos por peça (`onStart`/`onComplete`).
- Fácil integração com `prefers-reduced-motion` (duração reduzida ou salto direto ao estado final).
- Baixo overhead de CPU e nenhuma dependência pesada adicional.

### Negativas / Trade-offs
- Requer limpeza rigorosa de tweens/timelines no unmount de componentes React para evitar leaks ou mutações após desmontagem.
- Interação manual do usuário em `OrbitControls` deve cancelar explicitamente tweens ativos de câmera.
