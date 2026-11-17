// Every word on screen comes from ./en-GB.json, looked up by key here.
//
//   t('hud.title')                      → a string
//   t('myMp.mpFor', { seat: 'Bath' })   → a string with {placeholders} filled in
//   tList('characters.duck-1.lines')    → a list (of strings, or of little groups)
//   tGroup('rooms.signpost.tour')       → a group of keys and values
//
// Keys are written out in full (not built up from pieces) wherever possible,
// so `npm run check:copy` can match the keys used here against the file.
// A missing key never shows as a blank: it shows the key itself, and in
// development it's reported in the console too.

import COPY from './en-GB.json' with { type: 'json' };

const DEV = import.meta.env?.DEV ?? false;

function lookup(key) {
  let v = COPY;
  for (const part of key.split('.')) {
    if (v == null || typeof v !== 'object' || !(part in v)) return undefined;
    v = v[part];
  }
  return v;
}

function missing(key, why) {
  if (DEV) console.error(`[copy] ${why}: “${key}” (see src/copy/en-GB.json)`);
}

/** fill {placeholders} in a string from `vars`; one with nothing to fill it is left showing */
export function fill(text, vars, key = text) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (all, name) => {
    if (vars[name] === undefined || vars[name] === null) { missing(key, `nothing to fill {${name}} with`); return all; }
    return String(vars[name]);
  });
}

/**
 * What a blank piece of text ("") comes back as: an invisible marker. Any
 * element whose only text is this marker is taken off the page (see
 * src/ui/prune.js), so blanking a heading or a button in the copy file
 * removes it, rather than leaving an empty box.
 */
export const BLANK = '\u2063';
const isBlank = (v) => typeof v === 'string' && !v.trim();

/** the words at `key`, with any {placeholders} filled in from `vars` */
export function t(key, vars) {
  const v = lookup(key);
  if (typeof v !== 'string') { missing(key, v === undefined ? 'missing key' : 'not a piece of text'); return key; }
  if (isBlank(v)) return BLANK;
  return fill(v, vars, key);
}

/**
 * The list at `key`, without any blank entries (so a blank line is never
 * said, and a blank tip never shown). `keepBlanks` keeps them, for lists whose
 * entries must stay in step (the days of the week on the calendar).
 */
export function tList(key, { keepBlanks = false } = {}) {
  const v = lookup(key);
  if (!Array.isArray(v)) { missing(key, v === undefined ? 'missing key' : 'not a list'); return [key]; }
  return keepBlanks ? v.map((x) => (isBlank(x) ? BLANK : x)) : v.filter((x) => !isBlank(x));
}

/** the group of keys and values at `key`, without its _notes */
export function tGroup(key) {
  const v = lookup(key);
  if (!v || typeof v !== 'object' || Array.isArray(v)) { missing(key, v === undefined ? 'missing key' : 'not a group'); return {}; }
  return Object.fromEntries(Object.entries(v).filter(([k]) => !k.startsWith('_')));
}
