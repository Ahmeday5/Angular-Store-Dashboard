// Fails when the two languages differ, or when a template or class uses a key that is missing.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const PLURALS = /\.(zero|one|two|few|many|other)$/;
const root = join(import.meta.dirname, '../src');
const [en, ar] = ['en', 'ar'].map((language) =>
  flatten(JSON.parse(readFileSync(join(root, `i18n/${language}.json`), 'utf8'))),
);
const problems = [];

for (const [name, here, there] of [
  ['ar.json', en, ar],
  ['en.json', ar, en],
]) {
  for (const [key, text] of here) {
    if (PLURALS.test(key)) {
      const group = key.replace(PLURALS, '.other');
      if (!there.has(group)) problems.push(`${name} has no plural "${group}"`);
    } else if (!there.has(key)) problems.push(`${name} is missing "${key}"`);
    else if (placeholders(text) !== placeholders(there.get(key))) {
      problems.push(`"${key}" has different {{ placeholders }} in each language`);
    }
  }
}

const groups = new Set([...en.keys()].map((key) => key.split('.')[0]));
const known = new Set([...en.keys()].flatMap((key) => [key, key.replace(PLURALS, '')]));
const used = new Set();
const prefixes = new Set();
for (const file of readdirSync(join(root, 'app'), { recursive: true })) {
  if (!/\.(html|ts)$/.test(file) || file.endsWith('.spec.ts')) continue;
  const source = readFileSync(join(root, 'app', file), 'utf8');
  for (const [, key] of source.matchAll(/['`]([a-z]\w*(?:\.[\w-]+)+\.?)(?=['`$])/g)) {
    if (!groups.has(key.split('.')[0])) continue;
    if (key.endsWith('.')) prefixes.add(key);
    else if (known.has(key)) used.add(key);
    else problems.push(`${file} uses "${key}", which has no translation`);
  }
  for (const [, prefix] of source.matchAll(/['`]([a-z]\w*\.)(?=['`$])/g)) {
    if (groups.has(prefix.slice(0, -1))) prefixes.add(prefix);
  }
}
for (const key of en.keys()) {
  const isUsed = used.has(key) || used.has(key.replace(PLURALS, ''));
  if (!isUsed && ![...prefixes].some((prefix) => key.startsWith(prefix))) {
    problems.push(`"${key}" is never used`);
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`Translations match: ${en.size} English texts, ${ar.size} Arabic.`);

function flatten(node, path = '') {
  return new Map(
    Object.entries(node).flatMap(([name, value]) =>
      typeof value === 'string' ? [[path + name, value]] : [...flatten(value, `${path}${name}.`)],
    ),
  );
}

function placeholders(text) {
  return [...text.matchAll(/{{\s*(\w+)\s*}}/g)]
    .map(([, name]) => name)
    .sort()
    .join();
}
