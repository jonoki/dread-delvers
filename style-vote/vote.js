// Saves one vote in the vote counter (see vote-counter in the repository). style is 'painted', 'inked' or 'pixel'.
// The browser keeps one random number, so a changed vote replaces the earlier one. A note is optional.
// Resolves with the totals once the vote is stored. Throws if it is not, and the page asks the visitor to try again.
const COUNTER = '';
// Without an address the page only shows the styles, with no vote buttons.
export const voting = COUNTER !== '';
let id = null; try { id = localStorage.getItem('dd-style-id'); } catch { /* fine without */ }
if (!id) { id = crypto.randomUUID(); try { localStorage.setItem('dd-style-id', id); } catch { /* fine without */ } }
export async function send(style, note) {
  const r = await fetch(COUNTER + '/vote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, style, note }) });
  if (!r.ok) throw new Error('The counter answered ' + r.status);
  return (await r.json()).totals;
}
