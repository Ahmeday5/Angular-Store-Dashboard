import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { API } from './client';

const root = join(import.meta.dirname, '../../..');
const wrangler = join(root, 'node_modules/wrangler/bin/wrangler.js');
const env = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' };

/** Runs the API as Cloudflare does, on a new database. Nothing leaves this computer. */
export default async function setup(): Promise<() => Promise<void>> {
  const data = mkdtempSync(join(tmpdir(), 'halden-api-'));
  // Wrangler refuses to start without the folder of the built site, even an empty one.
  mkdirSync(join(root, 'dist/halden/browser'), { recursive: true });

  const migrate = ['d1', 'migrations', 'apply', 'halden', '--local', '--persist-to', data];
  const migrated = spawnSync(process.execPath, [wrangler, ...migrate], {
    cwd: root,
    env,
    encoding: 'utf8',
  });
  if (migrated.status !== 0) throw new Error(migrated.stdout + migrated.stderr);

  const { port } = new URL(API);
  const dev = ['dev', '--local', '--port', port, '--persist-to', data, '--test-scheduled'];
  const server = spawn(
    process.execPath,
    [wrangler, ...dev, '--var', 'PASSWORD_PEPPER:only-for-tests'],
    // Its input stays open: Wrangler stops by itself when that closes.
    { cwd: root, env, stdio: ['pipe', 'pipe', 'pipe'] },
  );
  let output = '';
  for (const stream of [server.stdout, server.stderr]) {
    stream.on('data', (chunk) => (output += String(chunk)));
  }

  const stop = async () => {
    const closed = new Promise((resolve) => server.once('exit', resolve));
    if (process.platform === 'win32') {
      // Windows does not stop the child processes along with their parent.
      spawnSync('taskkill', ['/pid', String(server.pid), '/t', '/f']);
    } else server.kill('SIGTERM');
    if (server.exitCode === null) await closed;
    try {
      rmSync(data, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    } catch {
      // A file still in use is left to the system's own cleanup of temporary files.
    }
  };

  for (let attempt = 0; attempt < 120; attempt++) {
    if (server.exitCode !== null) break;
    const ready = await fetch(`${API}/config`).then(
      (response) => response.ok,
      () => false,
    );
    if (ready) return stop;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  await stop();
  throw new Error(`The API did not start:\n${output}`);
}
