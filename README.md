<div align="center">

# 🎬 PartyDeck

**Enterprise-grade Twitch watch-party platform.**
Synchronized viewing · realtime chat & voice · host controls · esports VOD review.

Dark premium UI · Purple → Pink → Blue · Glassmorphism · Apple-grade motion.

<sub>Next.js 15 · React 19 · NestJS 10 · PostgreSQL · Prisma · Redis · Socket.IO · Docker</sub>

</div>

---

## Table of contents

1. [What it is](#what-it-is)
2. [Architecture](#architecture)
3. [Project structure](#project-structure)
4. [Requirements](#requirements)
5. [Installation](#installation)
6. [Configuration](#configuration)
7. [Environment variables](#environment-variables)
8. [Docker setup](#docker-setup)
9. [Local development](#local-development)
10. [Database & Prisma](#database--prisma)
11. [npm scripts](#npm-scripts)
12. [Production deployment](#production-deployment)
13. [Troubleshooting & common errors](#troubleshooting--common-errors)
14. [Security](#security)

---

## What it is

PartyDeck lets teams and communities watch Twitch **in perfect sync**. The host is
authoritative: when they play, pause, or seek, every viewer's player follows within
milliseconds. Layered on top are realtime chat, emoji reactions, voice rooms, host moderation
(kick / mute / promote), party discovery, friends, notifications, and an admin panel.

The realtime core is fully implemented and verified end-to-end. Some secondary screens (full
admin UI, analytics dashboards, settings) are scaffolded with clear extension points — see the
[status table](#deliverable-status).

## Architecture

```
┌──────────────┐   HTTPS / WSS    ┌──────────────────┐        ┌──────────────┐
│   Next.js    │ ───────────────► │      NestJS      │ ─────► │  PostgreSQL  │
│  (App Router)│ ◄─────────────── │   REST + Swagger │ ◄───── │   (Prisma)   │
│  React 19    │   Socket.IO      │  Socket.IO GW    │        └──────────────┘
│  Tailwind    │ ◄──────────────► │  Passport / JWT  │        ┌──────────────┐
│  Framer Motion│                 │  Throttler/Helmet│ ─────► │    Redis     │
└──────────────┘                  └──────────────────┘        │ cache/pubsub │
       │                                   │                  │ socket adapter│
       │  Twitch Embed (iframe)            │  Twitch Helix    └──────────────┘
       ▼                                   ▼  / EventSub
  player.twitch.tv                    id.twitch.tv
```

- **Host-authoritative sync.** The host emits `sync:action`; the gateway persists playback state,
  writes a `SyncEvent` audit row, and broadcasts `sync:apply` with a **server timestamp**. Clients
  latency-compensate. On reconnect they re-request `party:state` and snap back.
- **Horizontal scale.** Socket.IO uses the Redis adapter, so rooms broadcast correctly across
  multiple API instances.
- **Auth.** OAuth (Twitch/Discord/Google) → JWT access token + rotating refresh token, with
  server-side session revocation. httpOnly cookies; RBAC via a global guard.

## Project structure

```
partydeck/
├── apps/
│   ├── web/                     # Next.js 15 · React 19
│   │   └── src/
│   │       ├── app/             # / · /login · /dashboard · /party/[code]
│   │       ├── components/      # landing/*, party/*, ui/* (shadcn-style)
│   │       └── lib/             # utils, socket client
│   └── api/                     # NestJS 10
│       └── src/
│           ├── auth/            # JWT + refresh, Twitch/Discord/Google strategies, guards
│           ├── parties/         # REST: create/discover/join/update/kick
│           ├── realtime/        # Socket.IO gateway (sync + chat + presence), Redis adapter
│           ├── prisma/          # global PrismaService
│           ├── health/          # /health
│           └── config/          # typed configuration
├── packages/
│   └── database/                # Prisma schema, client singleton, seed, migrations
├── scripts/                     # setup.mjs · health.mjs · verify.mjs · dev-all.mjs
├── .github/workflows/ci.yml     # lint · typecheck · test · e2e
├── docker-compose.yml           # postgres · redis · pgadmin · redisinsight · api · web
├── DEPLOYMENT.md                # Local / Docker / Railway / Vercel guide
├── .env.example
└── README.md
```

## Requirements

- **Node.js ≥ 20** (tested on 24)
- **npm ≥ 10**
- **Docker Desktop** (for PostgreSQL + Redis; optional if you supply your own)

## Installation

```bash
git clone <your-repo-url> partydeck && cd partydeck

# One command: .env, deps, Prisma client, Docker infra, migrate, seed
npm run setup
```

`npm run setup` is idempotent — safe to re-run. If Docker isn't running it stops with the exact
commands to finish manually.

<details>
<summary>Manual step-by-step (equivalent to <code>npm run setup</code>)</summary>

```bash
cp .env.example .env
# The template ships NO secrets. Set a Postgres password and (optionally) JWT
# secrets — or just run `npm run setup`, which generates all of them for you:
#   POSTGRES_PASSWORD=<pick-one>   and the same value in DATABASE_URL
#   JWT_ACCESS_SECRET / JWT_REFRESH_SECRET  (openssl rand -base64 48)
npm install
npm run db:generate                       # Prisma client
docker compose up -d postgres redis       # infra
npm run health                            # confirm PG + Redis are up
npm run db:migrate                        # apply migrations (prisma migrate deploy)
npm run db:seed                           # demo user + party + achievements
```
</details>

## Configuration

1. **Recommended:** `npm run setup` — creates `.env` and **auto-generates** the JWT secrets and
   the Postgres password (nothing sensitive is shipped in the repo).
2. Manual: `cp .env.example .env`, then set `POSTGRES_PASSWORD` (and mirror it in `DATABASE_URL`)
   plus `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`. Non-secret config (ports, localhost URLs) has
   working defaults.
3. To enable **login**, add OAuth credentials for at least one provider (see below), then restart
   the API. `GET /api/v1/auth/providers` reports which are active.

> ⚠️ Change `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` for anything beyond local dev:
> `openssl rand -base64 48`.

## Environment variables

| Variable | Required | Default | Purpose |
|----------|:--------:|---------|---------|
| `NODE_ENV` | – | `development` | Runtime mode |
| `APP_URL` | – | `http://localhost:3000` | Web origin (CORS + OAuth redirect target) |
| `API_URL` | – | `http://localhost:4000` | API origin |
| `DATABASE_URL` | ✅ | postgres@localhost:5432 | Postgres connection string |
| `REDIS_URL` | ✅ | `redis://localhost:6379` | Redis (cache, pub/sub, socket adapter) |
| `JWT_ACCESS_SECRET` | ✅ | dev placeholder | Access-token signing secret (≥32 chars) |
| `JWT_REFRESH_SECRET` | ✅ | dev placeholder | Refresh-token signing secret (≥32 chars) |
| `JWT_ACCESS_TTL` | – | `900` | Access token lifetime (s) |
| `JWT_REFRESH_TTL` | – | `1209600` | Refresh token lifetime (s) |
| `COOKIE_DOMAIN` | – | `localhost` | Auth cookie domain |
| `THROTTLE_TTL` / `THROTTLE_LIMIT` | – | `60` / `120` | Rate-limit window / requests |
| `TWITCH_CLIENT_ID` / `TWITCH_CLIENT_SECRET` | for login | – | Twitch OAuth app |
| `TWITCH_CALLBACK_URL` | for login | localhost callback | Twitch redirect URI |
| `TWITCH_EVENTSUB_SECRET` | for EventSub | – | Verifies EventSub webhooks |
| `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` | for login | – | Discord OAuth app |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | for login | – | Google OAuth app |
| `NEXT_PUBLIC_API_URL` | ✅ | `…/api/v1` | Browser → API base |
| `NEXT_PUBLIC_WS_URL` | ✅ | `http://localhost:4000` | Browser → Socket.IO |
| `NEXT_PUBLIC_TWITCH_PARENT` | ✅ | `localhost` | Twitch embed `parent` domain |
| `API_PROXY_TARGET` | – | `http://localhost:4000` | Server-side target for Next `/api/*` proxy |
| `POSTGRES_USER/PASSWORD/DB` | – | partydeck | Compose DB bootstrap |
| `PGADMIN_EMAIL/PASSWORD` | – | admin | pgAdmin login (tools profile) |
| `*_PORT` | – | see file | Host port overrides |

Where to create OAuth apps:
- **Twitch** — https://dev.twitch.tv/console/apps → redirect `http://localhost:4000/api/v1/auth/twitch/callback`
- **Discord** — https://discord.com/developers/applications → redirect `…/auth/discord/callback`
- **Google** — https://console.cloud.google.com/apis/credentials → redirect `…/auth/google/callback`

## Docker setup

The Compose file uses **profiles** so you only start what you need.

```bash
# Infra only (recommended for local dev — you run web/api on the host)
docker compose up -d postgres redis

# + admin tools: pgAdmin (:5050) and RedisInsight (:5540)
docker compose --profile tools up -d

# Full stack in containers (api :4000 + web :3000)
docker compose --profile full up --build
```

Healthchecks are defined for Postgres, Redis and the API. In the `full` profile the API waits for
Postgres **and** Redis to report healthy, and the web waits for the API — so `up` sequences cleanly.

| Service | URL | Notes |
|---------|-----|-------|
| pgAdmin | http://localhost:5050 | login = `PGADMIN_EMAIL` / `PGADMIN_PASSWORD` |
| RedisInsight | http://localhost:5540 | add `redis:6379` |

## Local development

```bash
npm run dev:all      # API (:4000) + Web (:3000) together, prefixed output, Ctrl-C stops both
# or individually:
npm run dev:api
npm run dev:web
```

- API Swagger: http://localhost:4000/api/docs
- Web: http://localhost:3000
- The API loads the **root** `.env` automatically (both in Docker and via `npm run dev:api`).

## Database & Prisma

The Prisma schema lives at `packages/database/prisma/schema.prisma` (19 models). The generator
emits binaries for **native + Alpine (musl) + Debian** so the same client works locally, in Docker,
and on Railway.

```bash
npm run db:generate      # prisma generate
npm run db:migrate       # prisma migrate deploy   (apply existing migrations — prod-safe)
npm run db:migrate:dev   # prisma migrate dev      (create a new migration during development)
npm run db:seed          # demo data
npm run db:studio        # Prisma Studio GUI
npm run db:reset         # DROP + re-migrate + re-seed (destructive)
```

All Prisma scripts run from the repo root with `--schema packages/database/prisma/schema.prisma`,
so the root `.env` (and its `DATABASE_URL`) is always found.

## npm scripts

| Script | What it does |
|--------|--------------|
| `npm run setup` | One-command bootstrap (env, deps, Prisma, Docker infra, migrate, seed) |
| `npm run dev` / `dev:all` | Run API + Web concurrently |
| `npm run dev:api` / `dev:web` | Run one app |
| `npm run build` | Build every workspace |
| `npm run verify` | Full gate: Prisma validate · DB typecheck · API typecheck · API tests · Web lint · health |
| `npm run health` | Ping Postgres, Redis, API |
| `npm run lint` / `test` | Lint / test all workspaces |
| `npm run db:*` | See [Database & Prisma](#database--prisma) |
| `npm run infra:up` / `infra:down` | Start/stop Postgres + Redis |
| `npm run tools:up` | Start pgAdmin + RedisInsight |
| `npm run docker:up` / `docker:down` | Full stack in containers |

## Production deployment

See **[DEPLOYMENT.md](DEPLOYMENT.md)** for step-by-step guides:

- **Local** — Docker infra + host processes
- **Docker** — full stack via Compose `full` profile
- **Railway** — API + Postgres + Redis (Dockerfile deploy, `migrate deploy` on release)
- **Vercel** — the Next.js frontend

Quick summary:

| Component | Platform | Notes |
|-----------|----------|-------|
| Web | Vercel | Root `apps/web`, set `NEXT_PUBLIC_*`, build `next build` |
| API | Railway | Deploy `apps/api/Dockerfile`; attach Postgres + Redis plugins |
| DB / cache | Railway | Managed Postgres + Redis |
| Edge | Cloudflare | CDN/WAF in front; `partydeck.app`→Vercel, `api.partydeck.app`→Railway |

## Troubleshooting & common errors

| Symptom | Cause | Fix |
|---------|-------|-----|
| `Environment variable not found: DATABASE_URL` | No `.env`, or Prisma run from a sub-folder | `cp .env.example .env`; use the root `npm run db:*` scripts |
| `EPERM: rename query_engine-*.dll.node` (Windows) | API process holds the Prisma engine open | Stop the API, then `npm run db:generate` |
| `Nest can't resolve dependencies of …Strategy` | A strategy has a non-injectable constructor param | Keep config values in the constructor **body**, not as params |
| Passport `…requires a clientID option` | OAuth env vars empty | Add credentials, or rely on the built-in `not-configured` fallback (login disabled) |
| `/api/v1/v1/...` 404 through the web proxy | Rewrite destination already includes `/api/v1` | Fixed: proxy uses `API_PROXY_TARGET` + full path |
| Web shows 500 after running `next build` while `next dev` is live | They share `.next` | Stop dev, `rm -rf apps/web/.next`, restart `next dev` |
| `ERESOLVE` on install | React 19 **RC** vs `^19` peer ranges | Use stable `react@^19` (already pinned) |
| Docker healthcheck never passes | Docker Desktop not running | Start Docker, then `npm run infra:up` |
| Socket connects then disconnects | No JWT (logged out) | Expected — log in; the httpOnly cookie authorizes the socket |
| Twitch embed shows "offline" | Channel isn't live | Normal — the embed works; pick a live channel |

Install scripts blocked (`npm warn allow-scripts`)? On this platform the native binaries ship as
prebuilt optional dependencies, so nothing breaks. To clear the pending state:
`npm approve-scripts prisma @prisma/client @prisma/engines argon2 esbuild sharp`.

## Security

Helmet · CORS allowlist · global `ValidationPipe` (whitelist + transform) · Throttler rate limiting
· Argon2 hashing (passwords + refresh tokens) · httpOnly cookies · JWT with rotating refresh tokens
and server-side session revocation · RBAC guard · Prisma parameterized queries (SQLi-safe) ·
`passwordHash` never serialized over the API.

## Deliverable status

| Area | State |
|------|-------|
| Landing, login, dashboard, watch-party UI | ✅ Built & verified |
| Auth (JWT + refresh + 3 OAuth) | ✅ |
| Parties REST + discovery | ✅ |
| Realtime sync + chat + presence | ✅ Verified end-to-end |
| Prisma schema + migrations + seed | ✅ |
| Docker, healthchecks, CI | ✅ |
| Twitch embed | ✅ · Helix profile on login · EventSub hooks noted |
| Admin panel / analytics / settings UIs | 🟡 Scaffolded (schema + RBAC ready) |
| Voice rooms, GIF picker, DMs | 🟡 Modeled; UI to build |

## License

MIT — not affiliated with Twitch Interactive, Inc.
