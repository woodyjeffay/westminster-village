// Everything that stands on the map lives in #things, kept in order back to
// front by how far down the screen it stands (its data-y), so nearer things
// are drawn over further ones. Anyone who moves is slotted back in here.

/**
 * Put `el` in its place among `things` for standing at screen height `y`.
 * Moves it in the page only if it has to: moving an element restarts its CSS
 * animations, which would make a walker jerk every frame.
 */
export function restack(things, el, y) {
  y = Math.round(y);
  if (el.parentNode === things && Number(el.dataset.y) === y) return;
  // the list is in order (with `el` still at its old height, if it's there), so halve to find the first thing further down
  const list = things.children;
  let lo = 0, hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (Number(list[mid].dataset.y) > y) hi = mid; else lo = mid + 1;
  }
  let next = list[lo] || null;
  if (next === el) next = el.nextElementSibling;
  el.dataset.y = y;
  if (el.parentNode !== things || el.nextElementSibling !== next) things.insertBefore(el, next);
}
