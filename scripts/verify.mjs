#!/usr/bin/env node
/**
 * PartyDeck verify — end-to-end sanity check of the whole project.
 *
 *   npm run verify
 *
 * Runs a series of gates and prints a summary. Non-zero exit if any gate
 * fails. Service checks (Postgres/Redis/API) are reported but do NOT fail
 * the run when infra isn't up (they're informational), so `verify` is useful
 * both before and after `docker compose up`.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const gates = [
  // Run from repo root so Prisma finds the root .env (DATABASE_URL).
  {
    name: 'Prisma schema valid',
    cmd: 'npx prisma validate --schema packages/database/prisma/schema.prisma',
    cwd: '.',
    required: true,
  },
  // Compile-only: does NOT run `prisma generate`, which would fail with EPERM
  // while the API holds the query-engine DLL open on Windows.
  { name: 'DB package typechecks', cmd: 'npx tsc -p tsconfig.json', cwd: 'packages/database', required: true },
  { name: 'API typecheck', cmd: 'npx tsc --noEmit -p tsconfig.json', cwd: 'apps/api', required: true },
  { name: 'API unit tests', cmd: 'npx jest --silent', cwd: 'apps/api', required: true },
  { name: 'Web lint', cmd: 'npm run lint', cwd: 'apps/web', required: true },
];

const results = [];
for (const g of gates) {
  process.stdout.write(`\x1b[36m▶ ${g.name}\x1b[0m ... `);
  const r = spawnSync(g.cmd, { cwd: path.join(root, g.cwd), shell: true, stdio: 'pipe' });
  const ok = r.status === 0;
  results.push({ ...g, ok });
  console.log(ok ? '\x1b[32mPASS\x1b[0m' : '\x1b[31mFAIL\x1b[0m');
  if (!ok) {
    const out = (r.stdout?.toString() || '') + (r.stderr?.toString() || '');
    console.log(out.split('\n').slice(-15).join('\n'));
  }
}

// Informational service health (does not fail the run)
console.log('\n\x1b[36m▶ Service health (informational)\x1b[0m');
spawnSync('node', ['scripts/health.mjs'], { cwd: root, stdio: 'inherit' });

const failed = results.filter((r) => r.required && !r.ok);
console.log('\n──────────────────────────────');
console.log(`  ${results.length - failed.length}/${results.length} gates passed`);
if (failed.length) {
  console.log('\x1b[31m  Failed: ' + failed.map((f) => f.name).join(', ') + '\x1b[0m');
  process.exit(1);
}
console.log('\x1b[32m  ✓ All required gates passed.\x1b[0m\n');
