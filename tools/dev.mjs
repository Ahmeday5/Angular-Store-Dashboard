// `npm start`: the API and the app together. Options are passed on to `ng serve`.
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { startApi } from './api.mjs';

const api = await startApi({ port: 8787 });
const ng = join(import.meta.dirname, '../node_modules/@angular/cli/bin/ng.js');
const app = spawn(process.execPath, [ng, 'serve', ...process.argv.slice(2)], { stdio: 'inherit' });

// Neither is any use without the other.
app.on('exit', (code) => {
  api.kill();
  process.exit(code ?? 0);
});
api.on('exit', () => app.kill());
