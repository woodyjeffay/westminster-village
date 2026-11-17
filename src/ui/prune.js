// Take blank text off the page. A piece of text left blank ("") in the copy
// file comes out of t() as an invisible marker (BLANK); this removes any
// element whose only text is that marker (a heading, a paragraph, a button, a
// list item…), strips the marker from everything else, and drops attributes
// (labels, tooltips, placeholders) that are left empty. Elements that are
// empty on purpose, waiting to be filled, never carry the marker, so they stay.

import { BLANK } from '../copy/index.js';

// elements that hold a piece of text, and can go when it's blank
const TEXTUAL = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'LABEL', 'LEGEND', 'SUMMARY', 'FIGCAPTION', 'DT', 'DD', 'BLOCKQUOTE', 'BUTTON', 'A', 'B', 'STRONG', 'EM', 'SMALL', 'SPAN', 'CAPTION']);
const MEDIA = 'img, svg, input, select, textarea, canvas, video, iframe';
const ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];

function cleanAttributes(root) {
  const els = root.querySelectorAll ? [root, ...root.querySelectorAll(ATTRS.map((a) => `[${a}*="${BLANK}"]`).join(','))] : [];
  for (const el of els) for (const a of ATTRS) {
    const v = el.getAttribute?.(a);
    if (v == null || !v.includes(BLANK)) continue;
    const clean = v.split(BLANK).join('').trim();
    clean ? el.setAttribute(a, clean) : el.removeAttribute(a);
  }
}

function cleanText(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.data.includes(BLANK) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) });
  const nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const n of nodes) {
    let el = n.parentElement;
    n.data = n.data.split(BLANK).join('');
    // climb out through anything left with nothing to show
    while (el && TEXTUAL.has(el.tagName) && !el.textContent.trim() && !el.querySelector(MEDIA)) {
      const up = el.parentElement;
      el.remove();
      el = up;
    }
  }
}

export function prune(root = document.body) {
  if (!(root instanceof Element)) return;
  cleanAttributes(root);
  cleanText(root);
}

/** keep the page clean from now on, whatever's added to it */
export function watchForBlanks() {
  prune(document.body);
  let queued = new Set();
  new MutationObserver((changes) => {
    for (const c of changes) for (const n of c.addedNodes) if (n.nodeType === 1 && (n.textContent.includes(BLANK) || n.outerHTML?.includes(BLANK))) queued.add(n);
    if (!queued.size) return;
    const batch = queued; queued = new Set();
    queueMicrotask(() => batch.forEach((n) => n.isConnected && prune(n)));
  }).observe(document.body, { childList: true, subtree: true });
}
