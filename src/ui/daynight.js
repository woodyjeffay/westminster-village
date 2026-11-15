// Day, dusk and night. For now this follows the clock in London and the
// sun/moon button; from phase 2 it follows whether the Commons is sitting.

const KEY = 'wv:time-override';
const root = document.documentElement;
const listeners = new Set();

export function londonNow() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: 'numeric', minute: 'numeric', second: 'numeric', weekday: 'short', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t)?.value;
  return { h: Number(get('hour')), m: Number(get('minute')), s: Number(get('second')), weekday: get('weekday') };
}

function byClock() {
  const { h } = londonNow();
  if (h >= 7 && h < 17) return 'day';
  if (h >= 17 && h < 19) return 'dusk';
  return 'night';
}

export function getTime() { return root.dataset.time; }

export function setTime(mode) {
  root.dataset.time = mode;
  listeners.forEach((fn) => fn(mode));
}

export function toggleTime() {
  const next = getTime() === 'day' ? 'night' : 'day';
  try { sessionStorage.setItem(KEY, next); } catch {}
  setTime(next);
}

export function setRecess(on) { root.dataset.recess = on ? 'true' : 'false'; }

export function onTimeChange(fn) { listeners.add(fn); }

export function initTime() {
  const q = new URLSearchParams(location.search);
  let override = q.get('time');
  try { override ||= sessionStorage.getItem(KEY); } catch {}
  setTime(['day', 'dusk', 'night'].includes(override) ? override : byClock());
  setRecess(q.has('recess'));
}

// Big Ben keeps real London time.
export function startClock(svg) {
  const hour = svg.querySelector('#bb-hour'), min = svg.querySelector('#bb-min');
  if (!hour || !min) return;
  const tick = () => {
    const { h, m, s } = londonNow();
    hour.setAttribute('transform', `rotate(${((h % 12) + m / 60) * 30} 0 -359)`);
    min.setAttribute('transform', `rotate(${(m + s / 60) * 6} 0 -359)`);
  };
  tick();
  setInterval(tick, 15000);
}
