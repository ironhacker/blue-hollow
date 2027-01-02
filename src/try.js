// "New things to try": buttons on the start screen for what is not released yet and needs its own start, so nobody has to type an address on a headset.
// Only on the test site (and on a local copy with ?try, for the checks): that site is asked for by name, so foxhollow.games or any new home of the game shows nothing. Never in the Meta app.
// To add one, add a line to ITEMS. `query` is what goes after ? in the address; `how` is shown once it is chosen.
const ITEMS = [
  { query: 'dress', name: 'Choose your look', how: 'A mirror opens in front of you, with a page beside it. Point at a choice and press. Later you find it in the menu, as Your look' },
  { query: 'court', name: 'Climb up to the temple courtyard', how: 'You start just below it. Swim up, walk up the steps, and touch the golden sundial' },
  { query: 'crown', name: 'Become a mermaid', how: 'A crown hangs in front of you. Take it, put it on your head, and look down. To take it off, reach up, hold the grip and lift it' },
  { query: 'grotto', name: 'Visit the mermaids', how: 'You start at the way in, with the shells around it. Swim through, and touch whatever twinkles' },
  { query: 'tree', name: 'Climb out to the great tree', how: 'You start just below it. Swim up, walk ashore, and touch the glowing roots that hang from the branches' },
  { query: 'caves=pool', name: 'Find the hidden caves', how: 'You start among the tide pools. One is not like the others: look closely, then lay a hand on its floor' },
  { query: 'caves=ship', name: 'Straight to the pirate ship', how: 'You start in her cavern. Swim around her, and inside' },
  { query: 'newmermaid', name: 'Call a mermaid', how: 'Press the right stick in to call one. On a computer, press N' },
  { query: 'preview', name: 'Test the buying', how: 'The game as a new visitor finds it, with the free preview. No real money' },
];
const Q = new URLSearchParams(location.search);
export const TRY = !window.packaged && !window.LIVE && (location.hostname === 'ironhacker.github.io' || (location.hostname === 'localhost' && Q.has('try')));

export function buildTry() {
  if (!TRY) return; const key = i => i.query.split('=')[0], chosen = ITEMS.find(i => { const [k,v] = i.query.split('='); return Q.has(k) && (v === undefined || Q.get(k) === v); });
  const go = query => { const keep = [...Q.keys()].filter(k => !ITEMS.some(i => key(i) === k)).map(k => k+(Q.get(k) ? '='+encodeURIComponent(Q.get(k)) : '')), all = [...keep,query].filter(Boolean).join('&'); location.href = location.pathname+(all && '?'+all); };
  const make = (tag, text, css = '') => { const e = document.createElement(tag); e.textContent = text; e.style.cssText = css; return e; }, box = make('section','','margin:22px 0 0;padding:16px 20px 18px;border:1px solid rgba(255,212,138,.55);border-radius:22px;background:rgba(3,32,45,.55);max-width:52em'); box.id = 'try';
  const say = make('p',chosen ? `Chosen: ${chosen.name}. ${chosen.how}. Now start with the buttons above.` : 'Not in the released game yet. Pick one here, then start with the buttons above.','margin:0 0 12px;max-width:none'), row = make('div','','display:flex;gap:10px;flex-wrap:wrap'); if (chosen) say.style.color = 'var(--pearl)';
  for (const i of ITEMS) { const b = make('button',i.name); b.type = 'button'; b.dataset.query = i.query; b.setAttribute('aria-pressed',i === chosen); if (i === chosen) b.style.borderColor = b.style.color = 'var(--pearl)'; b.onclick = () => go(i.query); row.append(b); }
  if (chosen) { const b = make('button','Back to the usual start'); b.type = 'button'; b.dataset.query = ''; b.onclick = () => go(''); row.append(b); }
  box.append(make('h2','New things to try','margin:0 0 4px;font:400 26px/1.2 Georgia,serif'),say,row); document.querySelector('.go').after(box);
  // The headset's browser keeps pages open for days: back at the start screen, load a newer version if there is one. (With the gate, src/preview.js does this.)
  const mine = JSON.stringify(window.gameFiles), idle = () => !document.hidden && !document.body.classList.contains('playing') && !document.querySelector('dialog[open]');
  if (!document.getElementById('shop')) document.addEventListener('visibilitychange',async () => { if (!idle()) return; const v = await fetch('version.json?'+Date.now(),{ cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null); if (v?.files && JSON.stringify(v.files) !== mine && idle()) location.reload(); });
}
