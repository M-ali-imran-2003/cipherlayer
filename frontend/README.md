# CipherLayer frontend

React 19 + TypeScript + Vite + Tailwind CSS 4.

## Run locally
```bash
npm install
cp .env.example .env.local      # Windows: copy .env.example .env.local
npm run dev                     # http://localhost:5173  (backend must run on http://localhost:8000)
```

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm test` | Run all tests |
| `npm run typecheck` | TypeScript check |
| `npm run build` | Type-check + production build into `dist/` |

## Configuration
`VITE_API_URL` is the backend address. For deployment set it in Vercel (Project Settings, Environment Variables).
