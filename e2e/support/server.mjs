// Serves the production build the way Cloudflare does: the real `_headers` file, and
// index.html for every route. Security tests need the headers that visitors get.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const root = join(import.meta.dirname, '../../dist/halden/browser');
const port = Number(process.env.PORT ?? 4300);

const contentTypes = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

const rules = readHeaderRules(join(root, '_headers'));

createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const asset = join(root, normalize(path));
  const isAsset = asset.startsWith(root) && existsSync(asset) && statSync(asset).isFile();
  const file = isAsset ? asset : join(root, 'index.html');

  for (const rule of rules) {
    if (rule.pattern.test(path)) {
      for (const [name, value] of rule.headers) response.setHeader(name, value);
    }
  }
  response.setHeader('Content-Type', contentTypes[extname(file)] ?? 'application/octet-stream');
  createReadStream(file).pipe(response);
}).listen(port, () => console.log(`Serving ${root} on http://localhost:${port}`));

/** Reads the `_headers` format: a path pattern, then its headers indented below it. */
function readHeaderRules(file) {
  const rules = [];
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (/^\s/.test(line)) {
      const separator = line.indexOf(':');
      rules
        .at(-1)
        .headers.push([line.slice(0, separator).trim(), line.slice(separator + 1).trim()]);
    } else {
      rules.push({ pattern: new RegExp(`^${line.trim().replaceAll('*', '.*')}$`), headers: [] });
    }
  }
  return rules;
}
