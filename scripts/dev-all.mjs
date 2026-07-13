#!/usr/bin/env node
/**
 * Run the API and Web dev servers concurrently with prefixed, colored output.
 * Dependency-free (no `concurrently`). Ctrl-C stops both cleanly.
 *
 *   npm run dev:all
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const procs = [
  { name: 'api', color: '\x1b[35m', args: ['run', 'dev:api'] },
  { name: 'web', color: '\x1b[36m', args: ['run', 'dev:web'] },
];

const children = [];

for (const p of procs) {
  const child = spawn(npm, p.args, { cwd: root, shell: true });
  const tag = `${p.color}[${p.name}]\x1b[0m `;
  const pipe = (stream, out) => {
    let buf = '';
    stream.on('data', (d) => {
      buf += d.toString();
      const lines = buf.split('\n');
      buf = lines.pop() ?? '';
      for (const line of lines) out.write(tag + line + '\n');
    });
  };
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on('exit', (code) => {
    process.stdout.write(`${tag}exited with code ${code}\n`);
  });
  children.push(child);
}

// Forward termination to children.
const shutdown = () => {
  for (const c of children) c.kill('SIGTERM');
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

console.log('\x1b[32m▶ PartyDeck dev — API :4000 · Web :3000  (Ctrl-C to stop)\x1b[0m\n');
