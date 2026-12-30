// Meta's own purchase, for the Quest store app: https://developers.meta.com/vr/documentation/web/ps-iap/ .
// On in the packaged app, on the real site and on the test site (there for a Meta test user). With ?app in an ordinary tab the sign's payment is a pretend one and Meta is never asked.
import { note } from './log.js';
const Q = new URLSearchParams(location.search), TEST = location.hostname === 'localhost' && Q.has('billing');      // for tools/dev/preview.cjs, with a stand-in for Meta
export const META = { on: TEST || (!!window.packaged && (window.LIVE || (location.hostname === 'ironhacker.github.io' && !Q.has('app')))), sku: 'whole-hollow' };      // sku: the add-on's ID in the dashboard
const BILLING = 'https://quest.meta.com/billing', OPENS = TEST ? 1500 : 8000;

const why = e => `${e?.name ?? 'Error'}: ${e?.message ?? e}`, log = s => note(`meta: ${s}`), wait = ms => new Promise(r => setTimeout(r,ms));
let desk; const service = () => desk ??= Promise.resolve().then(() => { if (!window.PaymentRequest || !window.getDigitalGoodsService) throw new Error('this browser has no store billing'); return window.getDigitalGoodsService(BILLING); }).then(s => { log('billing service is there'); return s; },e => { log(`no billing service, ${why(e)}`); desk = null; return null; });
const soon = (p, or, what) => Promise.race([p.catch(e => { log(`${what} failed, ${why(e)}`); return or; }),wait(10000).then(() => or)]);

// Has this person bought it, here or on another headset? true, or false for "no" and "can't tell" alike
export const owned = () => soon(service().then(async s => { if (!s) return false; const all = await s.listPurchases() ?? [], yes = all.some(p => p.itemId === META.sku); log(`owned add-ons: ${all.map(p => p.itemId).join(', ') || 'none'}`); return yes; }),false,'asking what is owned');

// The price as Meta shows it to this person, in their own money, or null. Also learns whether Meta knows the add-on: true, false, or null for "can't tell"
let known = null;
export const price = () => soon(service().then(async s => { if (!s) return null; const d = (await s.getDetails([META.sku]))?.find(d => d.itemId === META.sku); known = !!d; log(d ? `add-on ${META.sku} found, ${d.price?.value} ${d.price?.currency}` : `add-on ${META.sku} not found`);
  return d?.price ? new Intl.NumberFormat('en-US',{ style: 'currency', currency: d.price.currency }).format(d.price.value) : null; }),null,'asking for the add-on');

// Opens Meta's payment page: 'done', 'cancelled', 'missing' (no such add-on), 'shut' (the page did not open, which may happen in VR) or 'failed'.
// The amount here is a stand-in Meta ignores; the add-on's own price counts. session: the VR session, if in VR.
export async function purchase(session) {
  const where = session ? 'in VR' : 'on the page'; log(`buy pressed ${where}`); if (known === false) { await price(); if (known === false) return 'missing'; }
  // The payment page opening shows as VR dimming or ending, or this page losing the front
  let seen = false, over = false, dropped = false; const look = () => { if (!seen && (document.hidden || !document.hasFocus() && hadFocus || session && (ended || session.visibilityState !== 'visible'))) { seen = true; log('something opened in front of the game'); } }, hadFocus = document.hasFocus(); let ended = false; session?.addEventListener('end',() => { ended = true; log('VR ended while paying'); look(); },{ once: true });
  let ask, answer; const watch = setInterval(look,100), began = performance.now();
  try { ask = new PaymentRequest([{ supportedMethods: BILLING, data: { sku: META.sku } }],{ total: { label: 'Total', amount: { currency: 'USD', value: '0' } } }); const shown = ask.show(); log('payment page asked for');
    if (session) wait(OPENS).then(() => { look(); if (over || seen) return; log('no payment page after a while, taking the request back'); dropped = true; ask.abort().catch(e => { dropped = false; log(`could not take it back, ${why(e)}`); }); });
    answer = await shown; }
  catch (e) { over = true; clearInterval(watch); look(); log(`no payment, ${why(e)}`); if (await owned()) return 'done'; const quick = !seen && performance.now()-began < 1000;
    if (session && (dropped || !seen && ['NotAllowedError','SecurityError','InvalidStateError'].includes(e?.name) || quick && e?.name === 'AbortError')) return 'shut'; return e?.name === 'AbortError' ? 'cancelled' : 'failed'; }      // already bought also ends here
  over = true; clearInterval(watch); const ok = !!answer.details?.purchaseToken; log(ok ? 'paid, with a purchase token' : 'an answer without a purchase token'); await answer.complete(ok ? 'success' : 'fail').catch(e => log(`closing the payment page failed, ${why(e)}`)); return ok || await owned() ? 'done' : 'failed';
}

// The same on the page, for when Meta's payment page can't open over VR, or VR ended on the way. buy() runs a purchase and gives its outcome
export function buildDesk({ css, buy }) {
  const FACES = { offer: ['One more press','Meta\u2019s payment page opens here, outside VR. Then you go right back.','Buy the full game'], busy: ['One moment','Opening Meta\u2019s payment page.'], cancelled: ['No problem','Nothing was paid. Enjoy the Sunwell for as long as you like.','Try again'],
    missing: ['Not for sale just yet','Nothing was paid. Please try again another day.'], failed: ['Please try again later','The payment page could not finish. If you did pay, the caves open at your next visit.','Try again'], done: ['The full game is yours','Swim on whenever you like. This headset will remember.'] };
  const style = document.createElement('style'); style.textContent = css.replaceAll('#shop','#desk'); document.head.append(style); const box = document.createElement('dialog'); box.id = 'desk'; box.innerHTML = '<h2></h2><p></p><button class="pay" type="button"></button><button class="on" type="button" style="width:100%;margin-top:12px"></button>'; document.body.append(box);
  const [h, p, pay, on] = box.children, vr = document.getElementById('vr'); let face = '';
  box.addEventListener('cancel',e => { if (face === 'busy') e.preventDefault(); }); pay.onclick = async () => { show('busy'); const now = await buy(); show(FACES[now] ? now : 'failed'); }; on.onclick = () => { box.close(); vr.click(); };
  function show(name) { face = name; const [a, b, c] = FACES[name]; h.textContent = a; p.textContent = b; pay.hidden = !c; pay.textContent = c ?? ''; on.hidden = name === 'busy'; on.classList.toggle('pay',!c); if (!box.open) box.showModal(); const ready = () => { on.disabled = vr.disabled; on.textContent = vr.disabled ? 'Getting the caves ready\u2026' : 'Back to the caves'; if (box.open) setTimeout(ready,200); }; ready(); }
  return { box, show };
}
