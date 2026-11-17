// Speech bubbles for the villagers.

let el, timer, anchor, frame = 0;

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
  timer = setTimeout(hideBubble, 5200);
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
