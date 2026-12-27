// Counts votes for the art style of Dread Delvers. One row for each browser: a random number made by the page, the choice and an optional comment.
// No names, addresses or IP numbers are stored.
//   POST /vote            { id, style, note }   stores or changes a vote, answers with the totals
//   GET  /results?key=…   the owner's page with totals and comments. The key is made at the first request and kept in the table `settings`
const STYLES = ['painted', 'inked', 'pixel'], SITES = ['https://jonoki.github.io', 'http://localhost:8127'], MOST = 50000;
const TABLES = [
  'CREATE TABLE IF NOT EXISTS votes (id TEXT PRIMARY KEY, style TEXT NOT NULL, note TEXT NOT NULL DEFAULT \'\', first TEXT NOT NULL, changed TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL)',
];
let ready = null;
async function setUp(db) {
  await db.batch(TABLES.map(t => db.prepare(t)));
  await db.prepare('INSERT OR IGNORE INTO settings VALUES (\'key\', ?)').bind(crypto.randomUUID()).run();
}
async function totals(db) {
  const out = Object.fromEntries(STYLES.map(s => [s, 0])), { results } = await db.prepare('SELECT style, COUNT(*) AS n FROM votes GROUP BY style').all();
  for (const r of results) out[r.style] = r.n; return out;
}
async function vote(request, db) {
  const text = await request.text(); if (text.length > 2000) return [413, { error: 'Too long' }];
  let v; try { v = JSON.parse(text); } catch { return [400, { error: 'Not readable' }]; }
  if (!/^[0-9a-f-]{36}$/.test(v?.id) || !STYLES.includes(v.style)) return [400, { error: 'Not a vote' }];
  const known = await db.prepare('SELECT 1 FROM votes WHERE id = ?').bind(v.id).first();
  if (!known && (await db.prepare('SELECT COUNT(*) AS n FROM votes').first()).n >= MOST) return [429, { error: 'Voting is full' }];
  const now = new Date().toISOString(), note = typeof v.note === 'string' ? v.note.trim().slice(0, 300) : null;
  // A vote without a note keeps the comment that was sent before.
  await db.prepare('INSERT INTO votes VALUES (?1, ?2, COALESCE(?3, \'\'), ?4, ?4) ON CONFLICT(id) DO UPDATE SET style = ?2, note = COALESCE(?3, note), changed = ?4').bind(v.id, v.style, note, now).run();
  return [200, { totals: await totals(db) }];
}
const safe = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
async function results(url, db) {
  const key = (await db.prepare('SELECT value FROM settings WHERE name = \'key\'').first()).value;
  if (url.searchParams.get('key') !== key) return new Response('This page needs its key.', { status: 403 });
  const t = await totals(db), all = Object.values(t).reduce((a, b) => a + b, 0), { results: notes } = await db.prepare('SELECT style, note, changed FROM votes WHERE note != \'\' ORDER BY changed DESC LIMIT 500').all();
  const rows = STYLES.map(s => `<tr><th>${s}</th><td>${t[s]}</td><td>${all ? Math.round(t[s] / all * 100) : 0}%</td><td><i style="width:${all ? t[s] / all * 100 : 0}%"></i></td></tr>`).join('');
  const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Art style votes</title><style>body{font:17px/1.5 system-ui;background:#1d1720;color:#efe6d6;max-width:720px;margin:auto;padding:24px 16px}table{width:100%;border-spacing:0 8px}th{text-align:left;text-transform:capitalize}td{padding-left:12px}td:last-child{width:55%}i{display:block;height:16px;background:#74d3b8;border-radius:3px}li{margin:8px 0}</style><h1>Art style votes</h1><p>${all} vote${all === 1 ? '' : 's'}. Reload to update.</p><table>${rows}</table><h2>Comments</h2>${notes.length ? `<ul>${notes.map(n => `<li><strong>${n.style}</strong>: ${safe(n.note)}</li>`).join('')}</ul>` : '<p>None yet.</p>'}</html>`;
  return new Response(page, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" } });
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url), from = request.headers.get('origin'), allowed = SITES.includes(from);
    const head = { 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', vary: 'origin', ...(allowed ? { 'access-control-allow-origin': from } : {}) };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
    try {
      await (ready ||= setUp(env.DB).catch(e => { ready = null; throw e; }));
      if (url.pathname === '/vote' && request.method === 'POST') {
        const [status, body] = allowed ? await vote(request, env.DB) : [403, { error: 'Not from here' }]; return Response.json(body, { status, headers: head });
      }
      if (url.pathname === '/results') return await results(url, env.DB);
      return new Response('The vote counter of Dread Delvers is running.');
    } catch (e) { console.error(e); return Response.json({ error: 'Not stored' }, { status: 500, headers: head }); }
  },
};
