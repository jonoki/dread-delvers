// Notices when a newer version of the game is online and moves to it when the player says so.
// The version is the text of version.js, so nothing else has to be kept in step: a release changes that one file.
import { VERSION } from './version.js';
export { VERSION };

const EVERY = 5 * 60e3, HERE = new URL('.', import.meta.url).href;
const ask = async (url, cache) => { const r = await fetch(url, { cache }); if (!r.ok) throw new Error(`${r.status} ${url}`); return r; };
const versionIn = text => /VERSION\s*=\s*['"]([^'"]+)['"]/.exec(text)?.[1] || null;

// Asks the server again for every file of the game, starting at the page and following its links and imports.
// The browser's copies are replaced on the way, so the page that loads next has files of one version only.
async function fetchAll() {
  const seen = new Set(), used = new Set(performance.getEntriesByType('resource').map(e => e.name.split('#')[0]).filter(u => u.startsWith(HERE)));
  const get = async url => {
    if (seen.has(url) || !url.startsWith(HERE)) return; seen.add(url);
    const r = await fetch(url, { cache: 'no-cache' }); if (r.status === 404) return; /* the private page comes without the co-op files */ if (!r.ok) throw new Error(`${r.status} ${url}`);
    const code = /\.m?js(\?|$)/.test(url), page = url === location.href.split('#')[0];
    if (!code && !page) return void await r.arrayBuffer();
    const text = await r.text(), links = code ? text.matchAll(/\b(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g) : text.matchAll(/\b(?:src|href)="([^"#]+)"/g);
    await Promise.all([...links].map(m => get(new URL(m[1], url).href)));
  };
  await get(location.href.split('#')[0]); await Promise.all([...used].map(get));
}

// found: called once for each newer version, with its name.
export function fresher(found) {
  let told = VERSION, last = 0, next = '';
  const look = async () => {
    if (document.hidden || Date.now() - last < 60e3) return; last = Date.now();
    try { const v = versionIn(await (await ask(`${HERE}version.js`, 'no-store')).text()); if (v && v !== told) { told = v; next = v === VERSION ? '' : v; found(next); } } catch { /* offline: try again later */ }
  };
  setInterval(look, EVERY); document.addEventListener('visibilitychange', look); setTimeout(look, 4000);
  return { get next() { return next; }, look, async load() { await fetchAll(); location.reload(); } };
}
