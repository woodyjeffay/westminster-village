// Checks src/copy/en-GB.json against the code: every key the code asks for
// must be in the file, and every piece of text in the file should be used.
//
//   node scripts/check-copy.mjs        (or: npm run check:copy)
//
// It looks for t('…'), tList('…') and tGroup('…') in src/, and {{…}} in
// index.html. A key asked for with tList or tGroup counts for everything
// inside it. A key built from pieces, like t(`bill.stages.${id}.name`),
// counts for every key it could match. Keys starting with _ are notes.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const COPY_FILE = join(ROOT, 'src/copy/en-GB.json');

let copy;
try {
  copy = JSON.parse(readFileSync(COPY_FILE, 'utf8'));
} catch (e) {
  console.error(`src/copy/en-GB.json isn’t valid JSON: ${e.message}`);
  process.exit(1);
}

// every key in the file, and whether it's a piece of text, a list or a group
const kinds = new Map();
(function walk(v, path) {
  if (path) kinds.set(path, Array.isArray(v) ? 'list' : v && typeof v === 'object' ? 'group' : typeof v);
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    for (const [k, x] of Object.entries(v)) if (!k.startsWith('_')) walk(x, path ? `${path}.${k}` : k);
  }
})(copy, '');

// every key the code asks for
const files = [];
(function find(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) find(p);
    else if (['.js', '.mjs'].includes(extname(p))) files.push(p);
  }
})(join(ROOT, 'src'));

const uses = []; // { key, fn, file, line, pattern? }
const CALL = /\bt(List|Group)?\(\s*(?:'([^'\n]+)'|"([^"\n]+)"|`([^`\n]+)`)/g;
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(CALL)) {
    const fn = 't' + (m[1] || '');
    const raw = m[2] ?? m[3] ?? m[4];
    const line = text.slice(0, m.index).split('\n').length;
    const where = `${relative(ROOT, file)}:${line}`;
    if (m[4] !== undefined && raw.includes('${')) {
      const pattern = new RegExp('^' + raw.split(/\$\{[^}]*\}/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^.]+') + '$');
      uses.push({ key: raw, fn, where, pattern });
    } else uses.push({ key: raw, fn, where });
  }
}
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
for (const m of html.matchAll(/\{\{([\w.-]+)\}\}/g)) uses.push({ key: m[1], fn: 't', where: 'index.html' });

const WANT = { t: 'string', tList: 'list', tGroup: 'group' };
const problems = [];
const used = new Set();
const markUsed = (key, fn) => {
  used.add(key);
  if (fn !== 't') for (const k of kinds.keys()) if (k.startsWith(key + '.')) used.add(k);
};

for (const u of uses) {
  if (u.pattern) {
    const hits = [...kinds.keys()].filter((k) => u.pattern.test(k));
    if (!hits.length) problems.push(`${u.where}: ${u.fn}(\`${u.key}\`) matches no key in the file`);
    hits.forEach((k) => markUsed(k, u.fn));
    continue;
  }
  const kind = kinds.get(u.key);
  if (!kind) problems.push(`${u.where}: “${u.key}” is used in the code but missing from the file`);
  else if (kind !== WANT[u.fn]) problems.push(`${u.where}: “${u.key}” is a ${kind} in the file, but the code wants a ${WANT[u.fn]}`);
  markUsed(u.key, u.fn);
}

// a group is used if anything in it is; a piece of text must be used itself
const unused = [...kinds.entries()].filter(([k, kind]) => kind !== 'group' && !used.has(k)).map(([k]) => k);

if (problems.length) {
  console.error(`Keys used in the code but missing from src/copy/en-GB.json (${problems.length}):`);
  for (const p of problems) console.error('  ' + p);
}
if (unused.length) {
  console.error(`Keys in src/copy/en-GB.json that nothing uses (${unused.length}):`);
  for (const k of unused) console.error('  ' + k);
}
if (problems.length || unused.length) process.exit(1);

const texts = [...kinds.values()].filter((k) => k === 'string').length;
console.log(`src/copy/en-GB.json is in step with the code: ${uses.length} lookups, ${kinds.size} keys (${texts} pieces of text, plus lists).`);
