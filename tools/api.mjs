// Runs the API on this computer, with its database in a local folder.
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(import.meta.dirname, '..');
const wrangler = join(root, 'node_modules/wrangler/bin/wrangler.js');

/**
 * Resolves with the running process once the API answers. `fresh` starts from an empty database.
 */
export async function startApi({ port, folder = '.wrangler/state', fresh = false }) {
  if (fresh) rmSync(join(root, folder), { recursive: true, force: true });
  // Wrangler refuses to start without the folder of the built site.
  mkdirSync(join(root, 'dist/halden/browser'), { recursive: true });

  const storage = ['--local', '--persist-to', folder];
  await finished(run(['d1', 'migrations', 'apply', 'halden', ...storage]));
  const api = run([
    'dev',
    ...storage,
    '--port',
    String(port),
    '--var',
    'PASSWORD_PEPPER:only-on-this-computer',
    '--show-interactive-dev-session=false',
  ]);
  await answers(`http://127.0.0.1:${port}/api/config`, api);
  return api;
}

function run(args) {
  return spawn(process.execPath, [wrangler, ...args], {
    cwd: root,
    stdio: ['ignore', 'inherit', 'inherit'],
    // Never asks anything, and applies the migrations without a confirmation.
    env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' },
  });
}

function finished(child) {
  return new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('Migrations failed'))));
  });
}

async function answers(url, api) {
  while (api.exitCode === null) {
    const response = await fetch(url).catch(() => null);
    if (response?.ok) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error('The API did not start');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await startApi({ port: 8787 });
