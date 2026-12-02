# gtm

**GTM Console** — a go-to-market command center for wzdlabs. It combines a
sales-pipeline dashboard with **live market intelligence** fetched through the
[treg](https://treg.to) tool catalog.

## Features

- Pipeline dashboard: open pipeline value, closed-won, win rate, per-stage funnel.
- Lead management: add leads and watch metrics update (in-memory store).
- **Live keyword research** (powered by treg): real Google search volume, CPC and
  difficulty for any set of keywords, via the `treg.google.keywords.volume`
  routed endpoint.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router) + React 19 + TypeScript
- Tailwind CSS v4
- [treg](https://treg.to) for live external data (server-side, credential injected by treg)

## Getting started

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript type-check |

## treg integration

Live keyword data is fetched server-side in [`src/lib/treg.ts`](src/lib/treg.ts)
and exposed via [`src/app/api/keywords/route.ts`](src/app/api/keywords/route.ts).
It authenticates using a single environment variable:

```bash
export TREG_TOKEN="<your treg org token>"   # from https://treg.to
```

The credential is never held by the app beyond forwarding it as the
`X-Treg-Token` header; treg injects the upstream provider key server-side. When
`TREG_TOKEN` is absent the app still runs — the keyword panel simply reports that
treg is not configured.

### API

| Route | Method | Description |
| --- | --- | --- |
| `/api/health` | GET | Service health check |
| `/api/leads` | GET / POST | List leads + metrics / add a lead |
| `/api/keywords` | POST | `{ "keywords": ["..."] }` → live volume/CPC/difficulty |
