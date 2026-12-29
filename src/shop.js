// The website's shop: the panel for buying and for typing a code on a computer, a phone or the headset's own browser, and the talk with the code service. Loaded only with ?preview.
const Q = new URLSearchParams(location.search), LOCAL = location.hostname === 'localhost';
export const PRICE = '$2.99';
// Family codes are checked by a small service, never in here. A right code brings back a random pass, which this headset keeps in place of the code.
// ?codes= points a local copy of the game at a stand-in service, for tools/dev/preview.cjs.
const SERVICE = (LOCAL && Q.get('codes')) || 'https://foxhollow.games/unlock';
const BUY = `${SERVICE}/buy`;                         // the payment page: Stripe, in test mode for now. It comes back here with the code after # in the address
// Asks the service. Only a proper answer counts; anything else (offline, too slow, out of order) is {}, which never says "wrong" and never takes anything away from anyone.
export const ask = (what, body) => fetch(`${SERVICE}/${what}`,{ method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ game: 'blue-hollow', ...body }), signal: AbortSignal.timeout(8000) }).then(async r => r.status === 200 ? await r.json() ?? {} : { many: r.status === 429 }).catch(() => ({}));

const CSS = `#shop{position:fixed;inset:0;margin:auto;width:min(480px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;padding:24px 28px;border:1px solid #e8a33d;border-radius:24px;background:#031a25f5;color:var(--ink);font:17px/1.5 system-ui,sans-serif}#shop::backdrop{background:rgba(1,20,31,.55)}
#shop h2{font:400 34px/1.15 Georgia,serif;margin:0 44px .4em 0}#shop p{margin:0 0 1em;color:var(--soft)}#shop .pay{width:100%;background:var(--pearl);border-color:var(--pearl);color:#2a1a00;font-size:19px;padding:16px}#shop .x{position:absolute;right:16px;top:16px;width:44px;height:44px;padding:0;font-size:24px;line-height:1}
#shop hr{border:0;border-top:1px solid rgba(169,219,230,.25);margin:18px 0}#shop label{display:block;margin-bottom:8px;color:var(--ink);font-weight:600}#shop .row{display:flex;gap:10px}#shop input{flex:1;min-width:0;font:600 24px system-ui,sans-serif;letter-spacing:.2em;padding:10px 16px;border-radius:14px;border:1px solid var(--soft);background:#0b3a4b;color:var(--ink)}#shop input:focus-visible{outline:3px solid var(--pearl);outline-offset:2px}
#shop .say{min-height:1.5em;margin:10px 0 0;color:var(--pearl)}#shop .test{margin:14px 0 0;font-size:15px;color:var(--pearl)}`;
const SAY = { wrong: 'Not that one. Please check it and try again.', devices: 'That code is right, but it has opened five new devices this month. Please wait a few days, or write to support@foxhollow.games.', many: 'Too many tries. Please try again a little later.', later: 'We can\u2019t check codes just now. Nothing is wrong with yours. Please try again later.', done: 'The caves are open. Swim on whenever you like.' };

export function buildShop({ redeem, player }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const box = document.createElement('dialog'); box.id = 'shop'; box.setAttribute('aria-labelledby','shop-title');
  box.innerHTML = `<button class="x" type="button" aria-label="Close">\u00d7</button><h2 id="shop-title">Open the whole Hollow</h2><p>Six more places lie beyond the Sunwell. Pay once. No ads, nothing more to buy.</p>
<button class="pay" type="button"></button><p style="margin:12px 0 0;font-size:15px">You get a code that also works in your headset, on your phone and on your computer.</p><hr>
<form><label for="shop-code">I have a code</label><p style="font-size:15px;margin:-4px 0 10px">If you bought it, your code is on the page you saw after paying.</p><div class="row"><input id="shop-code" inputmode="numeric" autocomplete="one-time-code" maxlength="20"><button type="submit">Open</button></div><p class="say" role="status"></p></form><p class="test">Test version, no real money. Test card: 4242 4242 4242 4242</p>`;
  document.body.append(box); const el = q => box.querySelector(q), pay = el('.pay'), code = el('input'), say = el('.say'), send = el('form button'); let busy = false; pay.textContent = `Unlock for ${PRICE}`;
  const finish = () => { say.textContent = SAY.done; setTimeout(() => box.open && box.close(),1600); };
  el('.x').onclick = () => box.close(); box.addEventListener('click',e => { if (e.target === box) box.close(); });
  for (const k of ['keydown','keyup']) box.addEventListener(k,e => e.stopPropagation());      // typing here is not swimming
  pay.onclick = () => { pay.disabled = true; pay.textContent = 'Opening the payment page\u2026'; location.assign(BUY); };      // the same tab: headsets and phones often block new ones
  addEventListener('pageshow',() => { pay.disabled = false; pay.textContent = `Unlock for ${PRICE}`; });      // back with the browser's own button
  el('form').onsubmit = async e => { e?.preventDefault(); if (busy) return; const c = code.value.replace(/\D/g,''); if (c.length !== 6 && c.length !== 10) { say.textContent = 'A code has six digits, or ten if you bought it.'; code.focus(); return; } busy = send.disabled = true; say.textContent = 'Checking your code\u2026'; const now = await redeem(c); busy = send.disabled = false; if (now === 'done') { code.value = ''; finish(); } else { say.textContent = SAY[now]; code.select(); } };
  const button = document.createElement('button'); button.id = 'unlock'; button.type = 'button'; button.textContent = `Unlock all seven places, ${PRICE}`; button.onclick = () => open('buy'); document.querySelector('.go').append(button);
  function open(what) { if (box.open) return; player.keys = {}; player.stick.x = player.stick.y = 0; say.textContent = ''; box.showModal(); if (what === 'code') code.focus(); else pay.focus({ preventScroll: true }); }
  function arrive(c) { open('code'); code.value = c; el('form').onsubmit(); }
  return { box, button, open, arrive };
}
