# 🚀 PartyDeck Deployment Guide

Covers four targets: **Local development**, **Docker (full stack)**, **Railway (API + data)**,
and **Vercel (frontend)**. Pick the section you need.

---

## 0. Pre-flight (all environments)

- Create OAuth apps (Twitch / Discord / Google) and note the client IDs + secrets.
- Generate strong JWT secrets: `openssl rand -base64 48` (one for access, one for refresh).
- Decide your public hostnames, e.g. `partydeck.app` (web) and `api.partydeck.app` (API).
- Every OAuth **callback URL** must point at the **API** host, path
  `/api/v1/auth/<provider>/callback`, and must be registered in each provider's console.

---

## 1. Local development

Host runs web + API; Docker runs only Postgres + Redis.

```bash
npm run setup        # env, deps, prisma, infra, migrate, seed
npm run dev:all      # API :4000 + Web :3000
```

| URL | |
|-----|-|
| http://localhost:3000 | Frontend |
| http://localhost:4000/api/v1 | API |
| http://localhost:4000/api/docs | Swagger |

Admin tools (optional): `npm run tools:up` → pgAdmin :5050, RedisInsight :5540.

Verify anytime: `npm run verify` (typecheck + tests + lint + health).

---

## 2. Docker — full stack

Everything (Postgres, Redis, API, Web) in containers. Good for a self-hosted box or a demo.

```bash
cp .env.example .env
# edit .env: set JWT secrets, OAuth creds, and public URLs

docker compose --profile full up --build -d
docker compose ps            # all healthy?
docker compose logs -f api   # watch boot
```

Startup ordering is automatic: **api** waits for Postgres + Redis healthchecks, **web** waits for
the api healthcheck.

**Run migrations** against the containerized DB (first boot):

```bash
docker compose exec api npm run db:migrate   # prisma migrate deploy
docker compose exec api npm run db:seed      # optional demo data
```

Notes
- Inside Compose the API's `DATABASE_URL`/`REDIS_URL` are overridden to the service hostnames
  (`postgres`, `redis`) — you don't set those two by hand.
- The Prisma client is generated for the Alpine (musl) target, so it runs in `node:20-alpine`.
- Persisted volumes: `pgdata`, `redisdata` (plus `pgadmindata`, `redisinsightdata`).
- Tear down: `docker compose --profile full down` (add `-v` to wipe data).

---

## 3. Railway — API + PostgreSQL + Redis

Railway hosts the backend and managed data services.

### 3.1 Provision
1. New Project → **Deploy from GitHub repo**.
2. Add plugins: **PostgreSQL** and **Redis**. Railway injects `DATABASE_URL` and `REDIS_URL`.

### 3.2 Configure the API service
- **Root Directory:** repository root (the Dockerfile references the monorepo).
- **Builder:** Dockerfile → `apps/api/Dockerfile`.
- **Variables:**
  ```
  NODE_ENV=production
  PORT=4000
  APP_URL=https://partydeck.app
  API_URL=https://api.partydeck.app
  JWT_ACCESS_SECRET=…            # openssl rand -base64 48
  JWT_REFRESH_SECRET=…
  COOKIE_DOMAIN=.partydeck.app
  TWITCH_CLIENT_ID=…  TWITCH_CLIENT_SECRET=…
  TWITCH_CALLBACK_URL=https://api.partydeck.app/api/v1/auth/twitch/callback
  DISCORD_CLIENT_ID=… DISCORD_CLIENT_SECRET=…
  DISCORD_CALLBACK_URL=https://api.partydeck.app/api/v1/auth/discord/callback
  GOOGLE_CLIENT_ID=…  GOOGLE_CLIENT_SECRET=…
  GOOGLE_CALLBACK_URL=https://api.partydeck.app/api/v1/auth/google/callback
  ```
  `DATABASE_URL` and `REDIS_URL` come from the plugins — reference them, don't hardcode.

### 3.3 Apply migrations on release
Set the service's **release / start** to run migrations before serving. Either add a Railway
"Deploy" command:
```
npm run db:migrate      # prisma migrate deploy   (idempotent, non-interactive)
```
or bake it into the container start (`prisma migrate deploy && node apps/api/dist/main.js`).

### 3.4 Domain & health
- Assign the custom domain `api.partydeck.app`.
- Railway health path: `/api/v1/health`.

---

## 4. Vercel — Next.js frontend

### 4.1 Import
- New Project → import the repo.
- **Root Directory:** `apps/web`.
- Framework preset: **Next.js** (build `next build`, output auto).

> Monorepo note: point the Root Directory at `apps/web`. If Vercel's install step can't see the
> workspace root, set Install Command to `npm install --prefix ../..` or enable "Include files
> outside root". The frontend has no build-time dependency on the other workspaces.

### 4.2 Environment variables (Production)
```
NEXT_PUBLIC_API_URL=https://api.partydeck.app/api/v1
NEXT_PUBLIC_WS_URL=https://api.partydeck.app
NEXT_PUBLIC_TWITCH_PARENT=partydeck.app
API_PROXY_TARGET=https://api.partydeck.app
```
`NEXT_PUBLIC_TWITCH_PARENT` **must** equal the domain serving the page or the Twitch embed refuses
to load.

### 4.3 Domain
- Assign `partydeck.app` (and `www`).

---

## 5. Cross-cutting production checklist

- [ ] `APP_URL` / `API_URL` set to real hosts on **both** services (CORS + OAuth redirects).
- [ ] All OAuth callback URLs updated in provider consoles **and** env vars.
- [ ] `COOKIE_DOMAIN` set to a parent domain (e.g. `.partydeck.app`) so the auth cookie is shared
      between web and api subdomains; cookies are `Secure` in production.
- [ ] Fresh, unique `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`.
- [ ] `prisma migrate deploy` runs on every release.
- [ ] TLS everywhere (Vercel + Railway provide it; Cloudflare in front optional).
- [ ] `npm run verify` green in CI before deploy (see `.github/workflows/ci.yml`).

---

## 6. CI/CD

`.github/workflows/ci.yml` runs on push/PR:
1. Install, generate Prisma client.
2. Lint, typecheck (build), unit + integration tests (against ephemeral Postgres + Redis services).
3. Playwright E2E.

Wire deploys by adding jobs that call the Vercel and Railway deploy actions/CLIs after the test job
passes, gated on the `main` branch.

---

## 7. Rollback

- **Vercel:** promote a previous deployment from the dashboard (instant).
- **Railway:** redeploy a previous image; if a migration must be reverted, apply a new corrective
  migration (`prisma migrate deploy`) — never edit an applied migration in place.
- **Data:** restore from the Railway Postgres backup/snapshot.
