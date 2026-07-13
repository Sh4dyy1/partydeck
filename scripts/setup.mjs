#!/usr/bin/env node
/**
 * PartyDeck one-command setup — works on a fresh Windows/macOS/Linux machine.
 *
 *   npm run setup
 *
 * Steps (idempotent — safe to re-run):
 *   1. ensure .env exists (copy from .env.example)
 *   2. install dependencies (if node_modules missing)
 *   3. generate Prisma client + build the db package
 *   4. start Postgres + Redis via docker compose
 *   5. wait for infra to be healthy
 *   6. apply migrations + seed
 */
import { execSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const step = (n, msg) => console.log(`\n\x1b[35m[${n}/6]\x1b[0m ${msg}`);
const run = (cmd, opts = {}) => execSync(cmd, { stdio: 'inherit', cwd: root, ...opts });

function hasDocker() {
  const r = spawnSync('docker', ['--version'], { stdio: 'ignore', shell: true });
  return r.status === 0;
}

try {
  // 1 ── .env  (+ auto-generate unique JWT secrets so nothing is shipped)
  step(1, 'Checking .env');
  const envPath = path.join(root, '.env');
  if (!fs.existsSync(envPath)) {
    let env = fs.readFileSync(path.join(root, '.env.example'), 'utf8');
    // base64 secrets for JWT; hex (URL-safe) for passwords embedded in URLs.
    const secret = () => crypto.randomBytes(48).toString('base64');
    const urlSafePw = () => crypto.randomBytes(18).toString('hex');
    const pgPassword = urlSafePw();
    env = env
      .replace(/^JWT_ACCESS_SECRET=.*$/m, `JWT_ACCESS_SECRET=${secret()}`)
      .replace(/^JWT_REFRESH_SECRET=.*$/m, `JWT_REFRESH_SECRET=${secret()}`)
      .replace(/^POSTGRES_PASSWORD=.*$/m, `POSTGRES_PASSWORD=${pgPassword}`)
      .replaceAll('REPLACE_WITH_POSTGRES_PASSWORD', pgPassword)
      .replace(/^PGADMIN_PASSWORD=.*$/m, `PGADMIN_PASSWORD=${urlSafePw()}`);
    fs.writeFileSync(envPath, env);
    console.log('  Created .env with freshly generated JWT secrets + DB password.');
    console.log('  Add OAuth credentials to .env when you want live login.');
  } else {
    console.log('  .env already exists — leaving it untouched.');
  }

  // 2 ── dependencies
  step(2, 'Installing dependencies');
  if (!fs.existsSync(path.join(root, 'node_modules'))) {
    run('npm install');
  } else {
    console.log('  node_modules present — skipping install.');
  }

  // 3 ── prisma client + db build
  step(3, 'Generating Prisma client & building db package');
  run('npm run build --workspace @partydeck/database');

  // 4 ── infra
  step(4, 'Starting Postgres + Redis (docker)');
  if (!hasDocker()) {
    console.log('\n\x1b[33m⚠ Docker not found.\x1b[0m Install Docker Desktop, then run:');
    console.log('    docker compose up -d postgres redis');
    console.log('    npm run db:migrate && npm run db:seed');
    process.exit(0);
  }
  run('docker compose up -d postgres redis');

  // 5 ── wait for health
  step(5, 'Waiting for infrastructure');
  run('node scripts/health.mjs --wait');

  // 6 ── migrate + seed
  step(6, 'Applying migrations & seeding');
  run('npm run db:migrate');
  run('npm run db:seed');

  console.log('\n\x1b[32m✓ Setup complete.\x1b[0m  Start the app with:  \x1b[36mnpm run dev:all\x1b[0m\n');
} catch (err) {
  console.error(`\n\x1b[31m✗ Setup failed:\x1b[0m ${err.message}\n`);
  process.exit(1);
}
