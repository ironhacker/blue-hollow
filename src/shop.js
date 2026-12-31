// The website's shop: the panel for buying and for typing a code on a computer, a phone or the headset's own browser, and the talk with the code service. 
const Q = new URLSearchParams(location.search), LOCAL = location.hostname === 'localhost';
export const PRICE = '$2.99', HAVE_CODE = 'Bought it, or have a code? Enter it here';
// Family codes are checked by a small service, never in here. A right code brings back a random pass, which this headset keeps in place of the code.
// ?codes= points a local copy of the game at a stand-in service, for tools/dev/preview.cjs.
const SERVICE = LOCAL ? Q.get('codes') || 'http://localhost:9' : 'https://foxhollow.games/unlock';      // a local copy never reaches the real one
// Paying: straight to Stripe's page, in the same tab, because headsets and phones often block new ones. It comes back here with #code=, or #back if the buyer changed their mind.
// from: the real site pays real money and returns there; every other site is in Stripe's test mode and returns to the test site. The service decides both.
function toStripe() { const f = document.createElement('form'); f.method = 'post'; f.action = `${SERVICE}/pay`; f.hidden = true; f.innerHTML = `<input name="from" value="${window.LIVE ? 'live' : 'game'}">`; document.body.append(f); f.submit(); f.remove(); }
// Asks the service. Only a proper answer counts; anything else (offline, too slow, out of order) is {}, which never says "wrong" and never takes anything away from anyone.
export const ask = (what, body) => fetch(`${SERVICE}/${what}`,{ method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ game: 'blue-hollow', ...body }), signal: AbortSignal.timeout(8000) }).then(async r => r.status === 200 ? await r.json() ?? {} : { many: r.status === 429 }).catch(() => ({}));

export const CSS = `#shop{position:fixed;inset:0;margin:auto;width:min(480px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;padding:24px 28px;border:1px solid #e8a33d;border-radius:24px;background:#031a25f5;color:var(--ink);font:17px/1.5 system-ui,sans-serif}#shop::backdrop{background:rgba(1,20,31,.55)}
#shop h2{font:400 34px/1.15 Georgia,serif;margin:0 44px .4em 0}#shop p{margin:0 0 1em;color:var(--soft)}#shop .pay{width:100%;background:var(--pearl);border-color:var(--pearl);color:#2a1a00;font-size:19px;padding:16px}#shop .x{position:absolute;right:16px;top:16px;width:44px;height:44px;padding:0;font-size:24px;line-height:1}
#shop hr{border:0;border-top:1px solid rgba(169,219,230,.25);margin:18px 0}#shop label{display:block;margin-bottom:8px;color:var(--ink);font-weight:600}#shop .row{display:flex;gap:10px}#shop input{flex:1;min-width:0;font:600 24px system-ui,sans-serif;letter-spacing:.2em;padding:10px 16px;border-radius:14px;border:1px solid var(--soft);background:#0b3a4b;color:var(--ink)}#shop input:focus-visible{outline:3px solid var(--pearl);outline-offset:2px}
#shop .mine{font:600 clamp(30px,9vw,44px)/1.2 ui-monospace,Menlo,Consolas,monospace;color:var(--pearl);white-space:nowrap;user-select:all}#shop .say{min-height:1.5em;margin:10px 0 0;color:var(--pearl)}#shop .test{margin:14px 0 0;font-size:15px;color:var(--pearl)}
@media (max-width:480px){#shop{padding:18px 22px}#shop h2{font-size:27px}#shop hr{margin:14px 0}#shop .say{margin-top:6px}#shop .test{margin-top:4px}}`;
const SAY = { wrong: 'Not that one. Please check it and try again.', devices: 'That code is right, but it has opened five new devices this month. Please wait a few days, or write to support@foxhollow.games.', many: 'Too many tries. Please try again a little later.', later: 'We can\u2019t check codes just now. Nothing is wrong with yours. Please try again later.', done: 'The full game is yours. Swim on whenever you like.' };

export function buildShop({ redeem, player, code: known, mark }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const box = document.createElement('dialog'); box.id = 'shop'; box.setAttribute('aria-labelledby','shop-title');
  box.innerHTML = `<button class="x" type="button" aria-label="Close">\u00d7</button>
<section data-face="shop"><h2 id="shop-title">Get the full game</h2><p>The Sunwell is your free preview. Six more places lie beyond it. Pay once and it’s yours. No ads, no nagging, nothing more to buy.</p>
<button class="pay" type="button"></button><p style="margin:12px 0 0;font-size:15px">This is for playing in a browser, with a code for your other devices. The Meta app is separate.</p><hr>
<form><label for="shop-code">Have a code?</label><p style="font-size:15px;margin:-4px 0 10px">Free or bought, it goes here. Lost one you bought? It’s under “My code” wherever the game is open, or write to support@foxhollow.games.</p><div class="row"><input id="shop-code" inputmode="numeric" autocomplete="one-time-code" maxlength="20"><button type="submit">Open</button></div><p class="say" role="status"></p></form>${window.LIVE ? '' : '<p class="test">Test version, no real money. Test card: 4242 4242 4242 4242</p>'}</section>
<section data-face="bought" hidden><h2>It\u2019s all yours</h2><p class="free" hidden>Swim on whenever you like. This browser will remember. If it is ever cleared, enter your code again.</p><p class="own">This is your code. Please write it down, or take a picture:</p><p class="mine own"></p><p class="own">It opens the game on your phone, computer or another headset, and here again if this browser is ever cleared. You can look it up later under “My code”.</p><button class="pay on" type="button"></button></section>
<section data-face="back" hidden><h2>No problem</h2><p>Nothing was paid. Enjoy the Sunwell for as long as you like.</p><button class="pay on" type="button"></button></section>`;
  document.body.append(box); const el = q => box.querySelector(q), pay = el('.pay'), code = el('input'), say = el('.say'), send = el('form button'), $ = id => document.getElementById(id), vr = $('vr'); let busy = false;
  const face = name => { for (const f of box.querySelectorAll('section')) f.hidden = f.dataset.face !== name; };
  el('.x').onclick = () => box.close(); box.addEventListener('click',e => { if (e.target === box) box.close(); });
  for (const k of ['keydown','keyup']) box.addEventListener(k,e => e.stopPropagation());      // typing here is not swimming

  const opening = on => { pay.disabled = on; pay.textContent = on ? 'Opening the payment page\u2026' : `Buy for ${PRICE}`; }; opening(false); addEventListener('pageshow',() => opening(false));      // also when coming back with the browser's own button
  function goPay() { mark(); opening(true); toStripe(); } pay.onclick = goPay;
  // From VR: wait until it has closed, so the payment page is not left behind it
  function leaveToPay(closed) { mark(); let gone = false; const go = () => { if (gone) return; gone = true; open('buy'); opening(true); toStripe(); }; closed.then(() => setTimeout(go,100)); setTimeout(go,4000); }

  async function check() { const c = code.value.replace(/\D/g,''); if (busy) return null; if (c.length !== 6 && c.length !== 10) { say.textContent = 'A code has six digits, or ten if you bought it.'; code.focus(); return null; }
    busy = send.disabled = true; say.textContent = 'Checking your code\u2026'; const now = await redeem(c); busy = send.disabled = false; say.textContent = SAY[now]; if (now === 'done') code.value = ''; else code.select(); return now; }
  el('form').onsubmit = async e => { e.preventDefault(); if (await check() === 'done') setTimeout(() => box.open && box.close(),1600); };
  const button = document.createElement('button'); button.id = 'unlock'; button.type = 'button'; button.textContent = `Buy the full game, ${PRICE}`; button.onclick = () => open('buy'); 
  const bought = document.createElement('button'); bought.id = 'bought'; bought.type = 'button'; bought.textContent = HAVE_CODE; bought.onclick = () => open('code');
  const mine = document.createElement('button'); mine.id = 'mycode'; mine.type = 'button'; mine.textContent = 'My code'; mine.onclick = () => { tellCode(known()); el('[data-face=bought] h2').textContent = 'Your code'; if (!box.open) box.showModal(); face('bought'); const b = el('[data-face=bought] .on'); b.disabled = false; b.textContent = 'Close'; b.onclick = () => box.close(); }; document.querySelector('.go').append(button,bought,mine);
  const terms = document.createElement('p'); terms.id = 'terms'; terms.style.cssText = 'margin:14px 0 0'; terms.textContent = `The Sunwell is your free preview. The full game is ${PRICE}, paid once, to play in the browser. The Meta app is separate.`; document.querySelector('.go').after(terms);
  function open(what) { if (box.open) return; player.keys = {}; player.stick.x = player.stick.y = 0; say.textContent = ''; face('shop'); box.showModal(); if (what === 'code') code.focus(); else pay.focus({ preventScroll: true }); }

  // Back from the payment page: one press goes on, in VR where there is a headset, from where they left (place in src/preview.js)
  function goOn(name) { if (!box.open) box.showModal(); face(name); const b = el(`[data-face=${name}] .on`), tick = () => { const headset = !vr.hidden; b.disabled = headset && vr.disabled; b.textContent = b.disabled ? 'Getting the caves ready\u2026' : name === 'bought' ? 'Got it, back to the caves' : 'Back to the caves'; if (box.open) setTimeout(tick,200); }; tick(); b.onclick = () => { box.close(); (vr.hidden ? $('swim') : vr).click(); }; }
  async function arrive(c) { open('code'); code.value = c; if (await check() !== 'done') return false; show(c); return true; }
  const tellCode = c => { el('.mine').textContent = c.replace(/\D/g,'').replace(/^(\d{3})(\d{3})(\d+)$/,'$1 $2 $3'); const free = c.replace(/\D/g,'').length === 6; for (const e of box.querySelectorAll('.own,.free')) e.hidden = e.classList.contains('free') !== free; }, show = c => { tellCode(c); goOn('bought'); };      // a free code is not kept, so there is nothing to look up later
  return { box, button, bought, mine, terms, show, open, arrive, back: () => goOn('back'), pay: goPay, leaveToPay };
}
