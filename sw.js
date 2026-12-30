// Keeps a copy of the game on the player's device, so it starts when the site is down or slow. On the test site only for now, see docs/OFFLINE.md.
// The site always comes first: a new version is used as soon as version.json arrives. Only when the site doesn't answer in time is the saved copy used.
// A copy counts only once every file is in and matches the hashes in version.json, so old and new files never mix. To take it all away again, publish tools/dev/sw-off.js in place of this file.
const HOME = new URL('./', self.location).href, STORE = 'blue-hollow-copy', WAIT = 3000, STATE = HOME + '__copy', SHELL = ['vendor/three.module.js', 'vendor/three.core.js'];
const reply = (body, type, saved = '1') => new Response(body, { headers: { 'content-type': type, 'x-saved': saved } }), key = (f, h) => `${HOME}${f}?v=${h}`, page = id => `${HOME}__page?${id}`, shell = (id, f) => `${HOME}__shell/${id}/${f}`;
const state = async () => (await (await caches.open(STORE)).match(STATE))?.json() ?? null;      // { now, before }: the complete copy and the one it replaced
const inTime = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('too slow')), ms))]);
const fresh = f => fetch(HOME + f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`); return r; });
const sha = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-1', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 10);
const pinned = new Set(); let avoid = 0;      // pages that began from the copy, and until when the site is not worth asking after a file failed

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(HOME)) return;      // payments, codes and other sites are never touched
  const f = u.pathname.slice(new URL(HOME).pathname.length);
  if (e.request.mode === 'navigate') { if (f === '' || f === 'index.html') e.respondWith(start(e)); return; }
  if (f === 'version.json' && u.searchParams.has('start')) return e.respondWith(version(e));
  if (u.searchParams.has('v')) return e.respondWith(file(e, f, u.searchParams.get('v')));
  if (SHELL.includes(f)) e.respondWith(part(e, f));
});

async function start(e) {
  const s = await state(); if (!s) return fetch(e.request);
  const copy = async () => { pinned.add(e.resultingClientId); return (await (await caches.open(STORE)).match(page(s.now.id))) ?? fetch(e.request); };
  if (Date.now() < avoid) return copy();
  try { const r = await inTime(fetch(e.request), WAIT); return r.status >= 500 ? copy() : r; } catch { return copy(); }
}
async function version(e) {
  const s = await state(), copy = () => { pinned.add(e.clientId); return reply(JSON.stringify(s.now.version), 'application/json', 'copy'); }; if (!s) return fetch(e.request);
  if (pinned.has(e.clientId) || Date.now() < avoid) return copy();
  try { const r = await inTime(fetch(e.request).then(async r => r.ok ? r.json() : Promise.reject(new Error(r.status))), WAIT); return reply(JSON.stringify(r), 'application/json'); } catch { return copy(); }
}
async function file(e, f, h) {
  const had = await (await caches.open(STORE)).match(key(f, h)); if (had) return had;
  let why; try { const r = await fetch(e.request); if (r.ok) return r; why = r; } catch (x) { why = x; }
  if (await state()) { avoid = Date.now() + 60000; (await self.clients.get(e.clientId))?.postMessage('begin-again'); }      // the site broke off half way through a new version: start over from the copy
  if (why instanceof Response) return why; throw why;
}
async function part(e, f) { const s = await state(); if (s) { const had = await (await caches.open(STORE)).match(shell(s.now.id, f)); if (had && (pinned.has(e.clientId) || Date.now() < avoid)) return had; try { return await inTime(fetch(e.request), WAIT); } catch { if (had) return had; } } return fetch(e.request); }

// ---------- saving: the page asks for it once it has loaded, and says which files this device leaves out ----------
let saving = null;
self.addEventListener('message', e => { if (e.data?.save) e.waitUntil(saving ??= save(new RegExp(e.data.skip)).then(r => r, x => ({ failed: String(x) })).then(r => { saving = null; e.source?.postMessage({ saved: r }); })); });
async function save(skip) {
  const v = await (await fresh('version.json')).json(), id = await sha(new TextEncoder().encode(JSON.stringify(v))), old = await state(); if (old?.now.id === id) return { id, bytes: 0, already: true };
  const c = await caches.open(STORE); let bytes = 0; const files = Object.entries(v.files).filter(([f]) => !skip.test(f));
  for (const [f, h] of files) { if (await c.match(key(f, h))) continue; const r = await fresh(`${f}?v=${h}`), b = await r.arrayBuffer(); if (await sha(b) !== h) throw new Error(`${f} is not the file version.json speaks of`); bytes += b.byteLength;
    await c.put(key(f, h), new Response(b, { headers: { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream', 'content-length': String(b.byteLength), 'x-saved': '1' } })); }
  for (const f of SHELL) await c.put(shell(id, f), reply(await (await fresh(f)).arrayBuffer(), 'text/javascript')); await c.put(page(id), reply(await (await fresh('')).arrayBuffer(), 'text/html'));
  if (JSON.stringify(await (await fresh('version.json')).json()) !== JSON.stringify(v)) throw new Error('a new version came out while saving');      // next time, then
  const now = { id, version: v }, before = old?.now ?? null; await c.put(STATE, reply(JSON.stringify({ now, before }), 'application/json'));      // from here on it counts
  const keep = new Set([STATE]); for (const s of [now, before]) if (s) { keep.add(page(s.id)); for (const f of SHELL) keep.add(shell(s.id, f)); for (const [f, h] of Object.entries(s.version.files)) keep.add(key(f, h)); }
  for (const r of await c.keys()) if (!keep.has(r.url)) await c.delete(r); return { id, bytes, files: files.length };
}
