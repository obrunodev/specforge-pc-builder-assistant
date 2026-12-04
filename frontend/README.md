# SpecForge Frontend

Interface web interativa do **SpecForge** construída com **Next.js (App Router)**, **TypeScript strict**, **Tailwind CSS v4** e tokens gerados a partir de [`docs/design-system/tokens/tokens.json`](../docs/design-system/tokens/tokens.json).

## Requisitos

- Node.js 22 (`.nvmrc`)
- npm

## Configuração

```bash
cd frontend
cp .env.example .env.local   # opcional
npm install
npm run tokens:build
```

## Comandos

| Ação | Comando |
|---|---|
| Regenerar tokens CSS/Tailwind/3D | `npm run tokens:build` |
| Servidor de desenvolvimento (`:3000`) | `npm run dev` |
| Build de produção | `npm run build` |
| Lint (`eslint`) | `npm run lint` |
| Checagem de tipos (`tsc`) | `npm run typecheck` |
| Checar formatação (`prettier`) | `npm run format:check` |
| Formatar código | `npm run format` |

## Rotas de Desenvolvimento

- `/` — Shell principal do estúdio SpecForge
- `/design-system` — Catálogo vivo dos tokens do Design System (apenas em desenvolvimento)
