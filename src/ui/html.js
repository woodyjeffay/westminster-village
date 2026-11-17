// Making text safe to put in a page. Anything that didn't come from this
// site's own code (an API, another member, browser storage) goes through one
// of these before it's written into HTML.

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** text, escaped for use in HTML (between tags or in a quoted attribute) */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** a web address, if it's a plain https:// one (anything else, such as javascript:, gives null) */
export function safeUrl(url) {
  try {
    const u = new URL(String(url));
    return u.protocol === 'https:' ? u.href : null;
  } catch { return null; }
}
