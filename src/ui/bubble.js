// Speech bubbles for the villagers.

let el, timer, anchor, frame = 0;

/**
 * How long to leave words up: long enough to read them. A moment to notice
 * the bubble, then about a third of a second a word (a slow, comfortable
 * reading pace), never less than `least` ms and never more than 15 seconds.
 */
export function readingTime(text, least = 5200) {
  const words = String(text).trim().split(/\s+/).filter(Boolean).length;
  return Math.min(15000, Math.max(least, 2500 + words * 350));
}

export function initBubble(parent) {
  el = document.createElement('div');
  el.className = 'bubble';
  el.setAttribute('role', 'status');
  parent.appendChild(el);
}

function place() {
  if (!anchor?.isConnected) return hideBubble();
  const r = anchor.getBoundingClientRect();
  const w = el.offsetWidth, h = el.offsetHeight;
  const x = Math.min(window.innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2));
  const y = Math.max(8, r.top - h - 14);
  el.style.transform = `translate(${x}px, ${y}px)`;
  el.style.setProperty('--tail', `${Math.min(w - 24, Math.max(24, r.left + r.width / 2 - x))}px`);
}

export function showBubble(target, text) {
  anchor = target;
  el.textContent = text;
  el.classList.add('show');
  place();
  clearTimeout(timer);
  timer = setTimeout(hideBubble, readingTime(text));
  if (!frame) frame = requestAnimationFrame(follow);
}

export function hideBubble() {
  el?.classList.remove('show');
  anchor = null;
  clearTimeout(timer);
}

// keep the bubble attached while its owner strolls about (only while it's showing)
function follow() {
  if (anchor) { place(); frame = requestAnimationFrame(follow); } else frame = 0;
}
