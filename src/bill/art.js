// The bill's papers, drawn as pixel art: the white paper, the bill as printed
// by each House, and the Act with the Royal Assent stamped on it. Only the
// name is real: the rest of each page is grey lines standing in for words.

import { textPixels } from '../pixel/font.js';
import { t } from '../copy/index.js';

const INK = '#2a2433', GREY = '#c9c4d2', FAINT = '#e6e2ec';
const W = 160, H = 212;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const widthOf = (text, s = 1) => textPixels(text).width * s;
/** a line of pixel text with its top-left at (x, y) */
function px(text, x, y, s = 1, fill = INK) {
  const { pixels } = textPixels(text);
  return `<g fill="${fill}" transform="translate(${x} ${y}) scale(${s})">${pixels.map(([a, b]) => `<rect x="${a}" y="${b}" width="1" height="1"/>`).join('')}</g>`;
}
const centred = (text, y, s = 1, fill = INK) => px(text, Math.round((W - widthOf(text, s)) / 2), y, s, fill);

/** break text into lines no wider than `max` pixels at scale `s` */
function wrap(text, max, s = 1) {
  const lines = [];
  let line = '';
  const fits = (t) => widthOf(t, s) <= max;
  for (let word of text.split(' ')) {
    while (!fits(word)) { // a very long word: chop it
      let n = word.length - 1;
      while (n > 1 && !fits(word.slice(0, n))) n--;
      if (line) { lines.push(line); line = ''; }
      lines.push(word.slice(0, n)); word = word.slice(n);
    }
    if (line && !fits(`${line} ${word}`)) { lines.push(line); line = word; } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}
/** the title, as big as fits: [lines, scale] */
function titleLines(text, max) {
  const big = wrap(text, max, 2);
  return big.length <= 3 ? [big, 2] : [wrap(text, max, 1), 1];
}

const bitmap = (rows, x, y, s, fill) => `<g fill="${fill}" transform="translate(${x} ${y}) scale(${s})">${rows.map((row, j) => [...row].map((c, i) => (c === '#' ? `<rect x="${i}" y="${j}" width="1" height="1"/>` : '')).join('')).join('')}</g>`;
const CROWN = ['#...#...#', '#..###..#', '##.###.##', '#########', '#.#.#.#.#', '#########'];
const PORTCULLIS = ['#.#.#.#.#', '#########', '.#######.', '.#.#.#.#.', '.#######.', '.#.#.#.#.', '.#######.', '.#.#.#.#.', '..#.#.#..'];

/** grey lines standing in for paragraphs of text */
function body(y0, y1, { x = 12, w = W - 24, marks = false, seed = 3 } = {}) {
  let s = '', k = seed;
  for (let y = y0; y + 3 <= y1; y += 7) {
    k = (k * 29 + 11) % 97;
    const gap = k % 6 === 0, len = gap ? w * 0.45 : w - (k % 5) * 6;
    if (marks && k % 7 === 1) {
      // struck out, and new words added underneath
      s += `<rect x="${x}" y="${y}" width="${len}" height="3" fill="${FAINT}"/><rect x="${x - 2}" y="${y + 1}" width="${len + 4}" height="1" fill="#c0392b"/>`;
    } else if (marks && k % 7 === 4) {
      s += `<rect x="${x}" y="${y}" width="${len}" height="3" fill="#6fc48a"/><rect x="${x - 7}" y="${y + 1}" width="3" height="1" fill="#2f7d4f"/><rect x="${x - 6}" y="${y}" width="1" height="3" fill="#2f7d4f"/>`;
    } else s += `<rect x="${x}" y="${y}" width="${len}" height="3" fill="${GREY}"/>`;
  }
  return s;
}

const sheet = (inner, label, { paper = '#ffffff', cls = '' } = {}) =>
  `<svg class="px-doc ${cls}" viewBox="-4 -4 ${W + 12} ${H + 12}" shape-rendering="crispEdges" role="img" aria-label="${esc(label)}">
    <rect x="5" y="5" width="${W}" height="${H}" fill="rgba(20,16,30,0.35)"/>
    <rect x="0" y="0" width="${W}" height="${H}" fill="${paper}"/>${inner}
    <rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="${INK}" stroke-width="2"/></svg>`;

/** the government's white paper, in the style of an official web page */
export function whitePaper(name, number) {
  const [lines, s] = titleLines(name, W - 20);
  let y = 50, head = '';
  for (const l of lines) { head += px(l, 10, y, s); y += 9 * s; }
  y += 6;
  const inner =
    `<rect x="0" y="0" width="${W}" height="22" fill="#0b0c0c"/>${bitmap(CROWN, 8, 8, 1, '#fff')}${px(t('bill.papers.hmGovernment'), 22, 8, 1, '#fff')}` +
    `<rect x="0" y="22" width="${W}" height="4" fill="#1d70b8"/>` +
    px(t('bill.papers.whitePaper'), 10, 36, 1, '#505a5f') + head +
    `<rect x="10" y="${y - 4}" width="${W - 20}" height="1" fill="#b1b4b6"/>` +
    body(y + 2, 150, { x: 10, w: W - 20, seed: number }) +
    `<rect x="10" y="156" width="92" height="17" fill="#00703c"/><rect x="10" y="171" width="92" height="2" fill="#002d18"/>${px(t('bill.papers.haveYourSay'), 16, 161, 1, '#fff')}` +
    px(t('bill.papers.presentedToParliament'), 10, 186, 1, '#505a5f') + px(t('bill.papers.byCommand'), 10, 196, 1, '#505a5f');
  return sheet(inner, t('aria.whitePaper', { name }));
}

const HOUSE = { commons: ['#4f9d6a', '#2f6b47', t('bill.papers.commonsBill')], lords: ['#b23a3a', '#7a2626', t('bill.papers.lordsBill')] };

/** the bill as printed by one of the Houses; `tag` says which version it is */
export function billPaper(title, name, number, { house = 'commons', tag = t('bill.papers.versions.c1'), amended = false } = {}) {
  const [colour, dark, prefix] = HOUSE[house] || HOUSE.commons;
  const [lines, s] = titleLines(title, W - 24);
  let y = 54, head = '';
  for (const l of lines) { head += centred(l, y, s); y += 9 * s; }
  y += 2;
  let long = '';
  const purpose = wrap(t('bill.papers.purpose', { name }), W - 28, 1).slice(0, 4);
  let py = y + 16;
  for (const l of purpose) { long += centred(l, py, 1, '#55506a'); py += 9; }
  const inner =
    `<rect x="0" y="0" width="${W}" height="8" fill="${colour}"/>` +
    bitmap(PORTCULLIS, (W - 18) / 2, 14, 2, dark) + centred(`${prefix} ${number}`, 38, 1, dark) + head +
    `<rect x="30" y="${y}" width="${W - 60}" height="1" fill="${INK}"/>` +
    centred(t('bill.papers.aBillTo'), y + 5, 1) + long +
    body(py + 4, 184, { marks: amended, seed: number + (amended ? 5 : 0) }) +
    `<rect x="0" y="${H - 20}" width="${W}" height="20" fill="${colour}"/>${centred(tag, H - 14, 1, '#fff')}`;
  return sheet(inner, t('aria.billPaper', { title, version: tag.toLowerCase() }));
}

/** the Act of Parliament, with the Royal Assent stamped across it */
export function actPaper(act, chapter) {
  const [lines, s] = titleLines(act, W - 24);
  let y = 44, head = '';
  for (const l of lines) { head += centred(l, y, s); y += 9 * s; }
  let enact = '', ey = y + 18;
  for (const l of wrap(t('bill.papers.enacted'), W - 28, 1)) { enact += centred(l, ey, 1, '#55506a'); ey += 9; }
  const red = '#c0392b';
  const stamp =
    `<g transform="translate(${W / 2} ${Math.max(170, ey + 34)}) rotate(-8)"><g class="stamp">` +
    `<rect x="-58" y="-27" width="116" height="54" fill="rgba(255,255,255,0.55)" stroke="${red}" stroke-width="3"/><rect x="-53" y="-22" width="106" height="44" fill="none" stroke="${red}" stroke-width="1"/>` +
    bitmap(CROWN, -4.5, -19, 1, red) + px(t('bill.papers.royalAssent'), -Math.round(widthOf(t('bill.papers.royalAssent')) / 2), -8, 1, red) +
    `<rect x="-40" y="2" width="80" height="1" fill="${red}"/>` + px(t('bill.papers.leRoyLeVeult'), -Math.round(widthOf(t('bill.papers.leRoyLeVeult')) / 2), 7, 1, red) +
    `</g></g>`;
  const inner =
    `<rect x="4" y="4" width="${W - 8}" height="${H - 8}" fill="none" stroke="#c9a23e" stroke-width="2"/>` +
    bitmap(CROWN, (W - 18) / 2, 14, 2, '#c9a23e') + centred(t('bill.papers.chapter', { number: chapter }), 32, 1, '#8a6d1f') + head +
    `<rect x="30" y="${y + 4}" width="${W - 60}" height="1" fill="${INK}"/>` + enact +
    body(ey + 6, 138, { seed: chapter }) + stamp;
  return sheet(inner, t('aria.actPaper', { act }), { paper: '#fbf3d9', cls: 'px-act' });
}
