#!/usr/bin/env node
/**
 * PartyDeck health check — verifies Postgres, Redis and the API are reachable.
 * Zero external dependencies (uses node:net + global fetch).
 *
 *   node scripts/health.mjs            # one-shot
 *   node scripts/health.mjs --wait     # poll until healthy (used by setup)
 */
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

// ── tiny .env loader (no dependency) ──
function loadEnv() {
  const file = path.join(root, '.env');
  const env = { ...process.env };
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
      if (m && !line.trim().startsWith('#')) env[m[1]] = m[2].replace(/(^["']|["']$)/g, '').trim();
    }
  }
  return env;
}
const env = loadEnv();

const WAIT = process.argv.includes('--wait');
const TIMEOUT = 2000;

function tcpCheck(host, port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;
    const done = (ok) => {
      if (settled) return; // guard against double-destroy (libuv assertion on Windows)
      settled = true;
      socket.removeAllListeners();
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(TIMEOUT);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
    socket.connect(port, host);
  });
}

async function httpCheck(url) {
  const ctrl = new AbortController();
  // Manual timer we can clear — AbortSignal.timeout() leaves a dangling handle
  // that triggers a libuv assertion when the process exits on Windows.
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return false;
    const body = await res.json().catch(() => ({}));
    return body.status === 'ok' ? body : true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

const checks = [
  { name: 'PostgreSQL', run: () => tcpCheck('localhost', +(env.POSTGRES_PORT || 5432)) },
  { name: 'Redis', run: () => tcpCheck('localhost', +(env.REDIS_PORT || 6379)) },
  {
    name: 'API',
    run: () => httpCheck(`${env.API_URL || 'http://localhost:4000'}/api/v1/health`),
  },
];

async function runOnce() {
  const results = [];
  for (const c of checks) {
    const ok = await c.run();
    results.push({ name: c.name, ok: !!ok, detail: typeof ok === 'object' ? ok : null });
  }
  return results;
}

function print(results) {
  for (const r of results) {
    const icon = r.ok ? '\x1b[32m[OK]\x1b[0m' : '\x1b[31m[--]\x1b[0m';
    const extra = r.detail?.db ? ` (db: ${r.detail.db})` : '';
    console.log(`  ${icon} ${r.name}${r.ok ? extra : ' — unreachable'}`);
  }
}

async function main() {
  console.log('\nPartyDeck health check');
  console.log('──────────────────────');

  if (!WAIT) {
    const results = await runOnce();
    print(results);
    // Set exit code and let the event loop drain naturally (no hard exit,
    // which can fire a libuv teardown assertion on Windows).
    process.exitCode = results.every((r) => r.ok) ? 0 : 1;
    return;
  }

  // --wait: poll infra (Postgres + Redis) up to 60s
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    const results = await runOnce();
    const infra = results.filter((r) => r.name !== 'API');
    if (infra.every((r) => r.ok)) {
      print(results);
      console.log('\nInfra is healthy.\n');
      process.exitCode = 0;
      return;
    }
    await new Promise((r) => setTimeout(r, 2000));
    process.stdout.write('.');
  }
  console.error('\n\x1b[31mTimed out waiting for infrastructure (60s).\x1b[0m');
  console.error('Is Docker running?  Try:  docker compose up -d postgres redis\n');
  process.exitCode = 1;
}

main();
