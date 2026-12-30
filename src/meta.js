// Meta's own purchase, for the Quest store app: https://developers.meta.com/vr/documentation/web/ps-iap/ . Loaded only with ?preview.
// Switched off until the add-on exists in Meta's dashboard and the app's package has Meta's billing; until then the sign's payment is a pretend one and Meta is never asked.
const TEST = location.hostname === 'localhost' && new URLSearchParams(location.search).has('billing');      // for tools/dev/preview.cjs, with a stand-in for Meta
export const META = { on: false || TEST, sku: 'whole-hollow' };      // sku: the add-on's ID in the dashboard
const BILLING = 'https://quest.meta.com/billing';

let desk; const service = () => desk ??= Promise.resolve(window.PaymentRequest && window.getDigitalGoodsService?.(BILLING)).catch(() => null);
const soon = (p, or) => Promise.race([p.catch(() => or),new Promise(r => setTimeout(() => r(or),10000))]);

// Has this person bought it, here or on another headset? true, or false for "no" and "can't tell" alike
export const owned = () => soon(service().then(async s => !!(await s?.listPurchases())?.some(p => p.itemId === META.sku)),false);

// The price as Meta shows it to this person, in their own money, or null
export const price = () => soon(service().then(async s => { const p = (await s?.getDetails([META.sku]))?.find(d => d.itemId === META.sku)?.price; return p ? new Intl.NumberFormat('en-US',{ style: 'currency', currency: p.currency }).format(p.value) : null; }),null);

// Opens Meta's payment page: 'done', 'cancelled' or 'failed'. The amount here is a stand-in Meta ignores; the add-on's own price counts.
export async function purchase() {
  let answer; try { const ask = new PaymentRequest([{ supportedMethods: BILLING, data: { sku: META.sku } }],{ total: { label: 'Total', amount: { currency: 'USD', value: '0' } } }); answer = await ask.show(); }
  catch (e) { return await owned() ? 'done' : e?.name === 'AbortError' ? 'cancelled' : 'failed'; }      // already bought also ends here
  const ok = !!answer.details?.purchaseToken; await answer.complete(ok ? 'success' : 'fail').catch(() => {}); return ok || await owned() ? 'done' : 'failed';
}
