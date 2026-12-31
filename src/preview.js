// A paid game with a free preview, on foxhollow.games (on the test site and a local copy only with ?preview; PREVIEW in src/main.js decides): The Sunwell is free, and its two ways out stop at a sign.
// There are two signs. The website's leads to a payment page and takes a code (src/shop.js); the Meta app's uses Meta's own purchase and says nothing of codes or the website (src/meta.js).
// Off foxhollow.games no real money moves, and the sign and the start screen say so. An open local copy loads none of this.
import * as THREE from 'three';
import { keepLog } from './log.js';
import { material } from './shaders.js';
import { APP } from './app.js';
import { ask, buildShop, CSS, HAVE_CODE, PRICE } from './shop.js';
import { META, buildDesk, owned, price, purchase } from './meta.js';

// The two ways out of The Sunwell: the middle of each, and which way leads out. Chosen to give a good look at what lies beyond.
const GATES = [{ to: 'the Cathedral', c: [5.5,-23.5,-27.5], n: [7,3,-11] }, { to: "Ocean's Edge", c: [10,-21.5,32], n: [8,-5,16] }];
const STOP = -1.7, SIGN = -.35, WIDE = 8, SPRING = 3;               // metres along the way out: where you stop, and where the sign hangs; WIDE is more than the tunnels measure
const LOOP = [[0,-10,6],[7,-11,4],[8,-13,-4],[2,-15,-8],[-6,-14,-7],[-8,-12,1],[-5,-10,7]];      // the drift stays inside while the rest is closed
// Kept apart, because what is bought on the website does not open the Meta app, nor the other way round
const SAVE = APP ? 'preview-open-meta' : 'preview-open', MET = 'preview-met', LONG = 10, SIX = 6, W = 1000, H = 860, SIZE = [1,.86], INK = '#f2fbff', SOFT = '#a9dbe6', PEARL = '#ffd48a';
const cell = (id, c, r, more = {}) => ({ id, x: 129+c*190, y: 292+r*132, w: 172, h: 116, label: id, font: 54, ...more });
const KEYS = [...'123456789'].map((d,i) => cell(d,i%3,i/3|0)).concat(cell('back',0,3,{ label: 'Back', font: 38 }),cell('0',1,3),cell('rub',2,3,{ label: '\u232b' }),cell('enter',3,2,{ h: 248, label: 'Open', font: 44, gold: true }));
const pad = (title, hint = 'Six digits, or ten if you bought it') => ({ title, lines: [], hint, keys: KEYS });
const OFFER = { title: 'The end of the free preview', lines: ['Six more places to explore in the full game.','Stay in the Sunwell for as long as you like.'], tag: true }, buy = cost => ({ id: 'buy', x: 150, y: 390, w: 700, h: 150, label: `Buy for ${cost}`, font: 50, gold: true, small: 'Pay once and it\u2019s yours. Nothing more to buy.' });
const two = (y, a, b) => [{ x: 150, y, w: 335, h: 96, font: 36, ...a },{ x: 515, y, w: 335, h: 96, font: 36, ...b }], one = (y, a) => [{ x: 332, y, w: 335, h: 96, font: 36, ...a }];
const DONE = { title: 'The full game is yours', lines: ['Swim on whenever you like.','This headset will remember.'], keys: [] };
const SITE = window.LIVE ? 'live' : 'web';      // the service keeps test codes and passes out of the real game
const BROWSER = 'Paid once, for the browser. The Meta app is separate.';
const UP = { y: 330, h: 136 }, HAVE = { id: 'code', x: 150, y: 556, w: 700, h: 96, label: HAVE_CODE, font: 36 };      // buyers and friends with a free code alike
const WEB = {
  offer: { ...OFFER, keys: [{ ...buy(PRICE), ...UP, small: BROWSER },HAVE,...two(672,{ id: 'phone', label: 'Use my phone' },{ id: 'close', label: 'Not now' })] },
  screen: { ...OFFER, keys: [{ ...buy(PRICE), ...UP, small: BROWSER },HAVE,...one(672,{ id: 'close', label: 'Not now' })] },      // the same on a phone or computer
  leaving: { title: 'Opening the payment page', lines: ['You will come back to this very spot.'], keys: [] },
  phone: { title: 'Pay on your phone', lines: ['Or on a computer. Go to','','Then enter the code you get, here.'], address: window.LIVE ? 'foxhollow.games/buy' : 'foxhollow.games/unlock/buy?from=test', tag: true, keys: [
    { id: 'code', x: 150, y: 420, w: 700, h: 130, label: 'Enter my code', font: 46, gold: true }, ...one(640,{ id: 'back', label: 'Back' })] },
  code: pad('Enter your code'), wrong: pad('Not that one. Try again','Lost one you bought? support@foxhollow.games'), short: pad('Not quite complete'), busy: { title: 'One moment', lines: ['Checking your code.'], keys: [] },
  later: { title: 'Please try again later', lines: ['We can\u2019t check codes just now.','Nothing is wrong with yours.'], keys: two(450,{ id: 'code', label: 'Try again' },{ id: 'back', label: 'Back' }) },
  devices: { title: 'A well-travelled code', lines: ['It is right, but has opened five new devices this month.','Please wait a few days, or write to','support@foxhollow.games.'], keys: one(520,{ id: 'back', label: 'Back' }) },
  many: { title: 'Too many tries', lines: ['Please try again a little later.'], keys: one(450,{ id: 'back', label: 'Back' }) }, done: DONE,
};
const STORE = {
  offer: { ...OFFER, keys: [buy(PRICE),...one(640,{ id: 'close', label: 'Not now' })] },
  pretend: { title: 'This is only a test', lines: ['Meta\u2019s own payment page will open here.','Nothing is charged today.'], tag: true, keys: [{ id: 'paid', x: 150, y: 420, w: 700, h: 150, label: `Pretend to pay ${PRICE}`, font: 50, gold: true },...one(640,{ id: 'back', label: 'Back' })] },
  busy: { title: 'One moment', lines: ['Opening Meta\u2019s payment page.'], keys: [] },
  later: { title: 'Please try again later', lines: ['The payment page could not finish.','If you did pay, the caves open at your next visit.'], keys: one(450,{ id: 'back', label: 'Back' }) }, done: DONE,
};
const PAGES = APP ? STORE : WEB;
if (META.on) { STORE.offer.tag = 'Test: only with a Meta test user'; STORE.missing = { title: 'Not for sale just yet', lines: ['Nothing was paid.','Please try again another day.'], keys: one(450,{ id: 'back', label: 'Back' }) }; STORE.outside = { title: 'Just outside VR', lines: ['Meta\u2019s payment page opens there.','You will come back to this very spot.'], keys: [] }; }
PAGES.asked = { ...PAGES.offer, title: 'The full game' };      // the same sign, asked for in the menu: then it is not the end of anything

// The headset's letters are wider than a computer's, so a line that would come too near the edge is drawn smaller
function paint({ title, lines, keys, tag, hint, address }) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), text = (s, X, Y, font, fill, room = 820) => { x.font = font; const w = x.measureText(s).width; if (w > room) x.font = font.replace(/\d+(?=px)/,n => Math.floor(n*room/w)); x.fillStyle = fill; x.textAlign = 'center'; x.fillText(s,X,Y); }, box = (X, Y, w, h, r, fill, line, lw) => { x.beginPath(); x.roundRect(X,Y,w,h,r); x.fillStyle = fill; x.fill(); if (line) { x.strokeStyle = line; x.lineWidth = lw; x.stroke(); } };
  const top = keys.length ? 124 : 350; box(4,4,W-8,H-8,44,'rgba(3,26,37,.93)','#e8a33d',5); text(title,W/2,top,'400 72px Georgia, serif',INK,780); lines.forEach((s,i) => text(s,W/2,top+88+i*56,'400 38px system-ui, sans-serif',SOFT));
  if (hint) text(hint,W/2,184,'400 34px system-ui, sans-serif',SOFT); if (address) text(address,W/2,top+150,address.length > 30 ? '600 42px system-ui, sans-serif' : '600 52px system-ui, sans-serif',PEARL);
  for (const k of keys) { box(k.x,k.y,k.w,k.h,44,k.gold ? PEARL : '#0c4256',k.gold ? null : SOFT,2); text(k.label,k.x+k.w/2,k.y+k.h/2+k.font*.35,`600 ${k.font}px system-ui, sans-serif`,k.gold ? '#2a1a00' : INK,k.w-40); if (k.small) text(k.small,W/2,k.y+k.h+54,'400 34px system-ui, sans-serif',SOFT); }
  if (tag && !window.LIVE) text(tag === true ? `Test of the ${APP ? 'Meta app' : 'website'}: no real payment` : tag,W/2,H-46,'600 30px system-ui, sans-serif',PEARL);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function buildPreview({ scene, camera, renderer, player, note, cheer, diving, handed, back, tell, showCode }) {
  const V = () => new THREE.Vector3(), whole = { curve: player.curve, len: player.len }, loop = new THREE.CatmullRomCurve3(LOOP.map(p => new THREE.Vector3(...p)),true,'centripetal'), short = { curve: loop, len: loop.getLength() };
  let kept = null; try { kept = JSON.parse(localStorage.getItem(SAVE)); } catch { /* private browsing: not remembered */ }
  // Whoever played before there was anything to buy keeps the whole game: their pearls or creature book are already here the first time this runs. MET marks that first time, so new players' own finds don't count. The app and the website may share saved data, so the app marks it too, leaving 'early' for the website to honour.
  let early = false; try { const met = localStorage.getItem(MET); if (!APP || !met) { const read = k => JSON.parse(localStorage.getItem(k)); const before = met === 'early' || (!met && !!(read('pearls')?.length || read('book')?.met?.length || read('book')?.best)); early = !APP && !kept && before; localStorage.setItem(MET,APP && before ? 'early' : '1'); } } catch { /* nothing saved, or nothing readable */ }
  if (early) { kept = { early: true, thanks: true }; try { localStorage.setItem(SAVE,JSON.stringify(kept)); } catch { /* not remembered */ } note('preview: an early player, all open'); }
  let open = !!(kept?.early || (APP ? kept?.meta || (kept?.paid && !META.on) : kept?.pass));      // { pass } after a code, with { code } if it was bought, so the buyer can look it up, { meta } after Meta's purchase, { paid } after the app's pretend payment (the website once had one too, which no longer counts), { early } for those who played before

  // ---------- the ways out: a wreath of light floating just off the rock, clear in the middle so you see what lies beyond ----------
  // How strong it is at each point comes from the distance to rock, so it never ends in a hard edge; pieces with no light in them are left out.
  const wreath = (at, turn) => { const g = new THREE.RingGeometry(.4,6.4,56,16), p = g.attributes.position, d = new Float32Array(p.count), step = THREE.MathUtils.smoothstep; for (let i = 0; i < p.count; i++) { const q = V().fromBufferAttribute(p,i).applyQuaternion(turn).add(at), gap = player.sdf.at(q); d[i] = step(gap,.05,.7)*(1-step(gap,.8,2.3)); }
    const all = g.index.array, some = []; for (let i = 0; i < all.length; i += 3) if (d[all[i]]+d[all[i+1]]+d[all[i+2]] > .01) some.push(all[i],all[i+1],all[i+2]); g.setIndex(some); g.setAttribute('aD',new THREE.BufferAttribute(d,1)); return g; };
  const gates = GATES.map(({ to, c, n }) => { const g = { to, c: new THREE.Vector3(...c), n: new THREE.Vector3(...n).normalize(), k: { value: open ? 0 : 1 }, s: -99, r: 99 }; g.flat = g.n.clone().setY(0).normalize();
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),g.n), m = g.mesh = new THREE.Mesh(wreath(g.c,turn), material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: g.k },
      vertex: `attribute float aD; varying float vD; varying vec2 vP; varying vec3 vW; void main() { vD = aD; vP = position.xy; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragment: `uniform float uK; varying float vD; varying vec2 vP; varying vec3 vW; void main() { float r = length(vP); vec2 d = vP/r; float n = texture2D(uDetail, d*.22 + vec2(uTime*.010,-uTime*.013)).b, m = texture2D(uDetail, d*.09 + vec2(r*.05 - uTime*.016, uTime*.007)).b;
        float a = vD*smoothstep(.3,.8,n*.6+m*.6); vec3 c = mix(vec3(.10,.62,.66),vec3(1.,.74,.36),smoothstep(.35,.7,m)); gl_FragColor = vec4(c*a*uK*.55*exp(-distance(vW,cameraPosition)*.035),1.); }` }));
    m.position.copy(g.c); m.quaternion.copy(turn); m.renderOrder = 22; m.visible = false; scene.add(m); return g; });

  // Slows you to a stop like thick water, and lets you turn back freely. Runs after the rock has been dealt with, in player.update.
  const measure = p => { for (const g of gates) { const d = V().subVectors(p,g.c); g.s = d.dot(g.n); g.r = Math.sqrt(Math.max(0,d.lengthSq()-g.s*g.s)); } };
  function limit(head, vel) { if (open) return; measure(head);
    for (const g of gates) { if (g.r > WIDE || g.s < -6 || g.s > 4) continue; const gap = STOP-g.s, on = vel.dot(g.n), most = Math.max(0,gap)*1.6; if (on > most) vel.addScaledVector(g.n,most-on); if (gap < 0) head.addScaledVector(g.n,Math.max(-.4,gap)); } }
  player.limit = limit;

  // ---------- the sign: every page is painted before the dive, so nothing is repainted in the water ----------
  const maps = Object.fromEntries(Object.entries(PAGES).map(([k,p]) => { const t = paint(p); renderer.initTexture(t); return [k,t]; }));
  const flat = (color, more) => new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, ...more });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(...SIZE), flat(0xffffff,{ map: maps.offer })), mesh = new THREE.Group(); sheet.renderOrder = 58; mesh.add(sheet); mesh.visible = false; scene.add(mesh);      // a group, so that outlines and beads are sent to the headset before the dive too: what hangs under a hidden mesh is not
  const add = (geo, mat, order, z) => { const m = new THREE.Mesh(geo,mat); m.renderOrder = order; m.position.z = z; m.visible = false; mesh.add(m); return m; }, K = SIZE[0]/W, put = (m, X, Y) => { m.position.x = (X-W/2)*K; m.position.y = (H/2-Y)*K; };
  const dot = add(new THREE.CircleGeometry(.009,20),flat(0xffd48a),60,.004), lit = flat(0xffffff), full = flat(0xffd48a), hollow = flat(0x2b6470);
  const round = (p, w, h, r) => { const x = w/2, y = h/2; p.moveTo(-x+r,-y); p.lineTo(x-r,-y); p.absarc(x-r,-y+r,r,-Math.PI/2,0); p.lineTo(x,y-r); p.absarc(x-r,y-r,r,0,Math.PI/2); p.lineTo(-x+r,y); p.absarc(-x+r,y-r,r,Math.PI/2,Math.PI); p.lineTo(-x,-y+r); p.absarc(-x+r,-y+r,r,Math.PI,Math.PI*1.5); return p; };
  const rims = new Map(); for (const { keys } of Object.values(PAGES)) for (const { w, h } of keys) { if (rims.has(w+'x'+h)) continue; const r = 44, s = round(new THREE.Shape(),(w+14)*K,(h+14)*K,(r+7)*K); s.holes.push(round(new THREE.Path(),w*K,h*K,r*K)); rims.set(w+'x'+h,add(new THREE.ShapeGeometry(s,8),lit,59,.002)); }
  const beads = Array.from({ length: LONG },(_,i) => { const m = add(new THREE.CircleGeometry(.017,24),hollow,59,.002); put(m,W/2+(i-(LONG-1)/2)*60,238); return m; });

  let called = null, page = 'offer', hover = null, typed = '', at = null, alpha = 0, sent = false, calm = false, left = 0, gliding = false, hung = false, spin = 0; const run = V(), goal = V(); const inks = [sheet.material,dot.material,lit,full,hollow];
  const ready = () => alpha > .5 && page !== 'done';
  const rim = () => { for (const m of rims.values()) m.visible = false; const k = PAGES[page].keys.find(k => k.id === hover); if (k) { const m = rims.get(k.w+'x'+k.h); put(m,k.x+k.w/2,k.y+k.h/2); m.visible = true; } };
  const count = () => beads.forEach((m,i) => { m.visible = PAGES[page].keys === KEYS; m.material = i < typed.length ? full : hollow; });
  function turnTo(name, held = '') { if (name === 'offer' && PAGES.screen && !renderer.xr.isPresenting) name = 'screen'; if (name === 'offer' && called) name = 'asked'; page = name; hover = null; typed = held; sheet.material.map = maps[name]; rim(); count(); }
  // Ask the browser not to clear the unlock when space runs low. It can still be cleared by hand; then the code opens it again.
  const hold = () => { navigator.storage?.persist?.().then(yes => note('preview: saved data '+(yes ? 'is kept' : 'may be cleared')),() => {}); };
  const keep = what => { kept = what; if (what) hold(); try { what ? localStorage.setItem(SAVE,JSON.stringify(what)) : localStorage.removeItem(SAVE); } catch { /* not remembered */ } };
  function set(now) { open = now; Object.assign(player,now ? whole : short); if (player.drift) player.setDrift(true,player.ride); again.hidden = !now; if (shop) { shop.button.hidden = shop.bought.hidden = now; shop.mine.hidden = !now || !kept?.code; shop.terms.hidden = now; } }
  function unlock(how, what) { keep(what); set(true); left = 3.5; turnTo('done'); cheer(); note(`preview: opened with ${how}`); }
  // Asks about a code; the answer is 'done', 'wrong', 'devices', 'many' or 'later'. The sign and the page's own panel both use it.
  async function redeem(code) { const a = await ask('code',{ code, where: SITE }); if (open) return 'done'; if (a.open === true && a.pass) { unlock('a code',{ pass: a.pass, ...(code.length === LONG && { code }) }); return 'done'; } const now = a.open === false && !a.why ? 'wrong' : a.open === false && a.why === 'devices' ? 'devices' : a.many ? 'many' : 'later'; note(`preview: code not accepted (${now})`); return now; }
  async function tryCode(code) { turnTo('busy'); const now = await redeem(code); if (page === 'busy' && now !== 'done') turnTo(now); }
  // Meta's payment page is asked for over VR first. If it doesn't open there, or VR ended on the way, the page behind takes over (desk) and the next dive begins at the same way out.
  let paying = false; const desk = APP && META.on ? buildDesk({ css: CSS, buy: () => pay(null) }) : null, bought = () => { if (!open) unlock('Meta\u2019s purchase',{ meta: true }); };
  async function pay(session) { paying = true; const now = await purchase(session).catch(e => { note(`meta: something went wrong, ${e}`); return 'failed'; }); paying = false; note(`meta: purchase ${now}`); keepLog(); if (now === 'done') bought(); return now; }
  async function buyFromMeta() { if (paying) return; turnTo('busy'); const s = renderer.xr.getSession(), from = called ?? at; s?.addEventListener('end',() => { if (paying) desk.show('busy'); },{ once: true }); const now = await pay(s), inVR = renderer.xr.isPresenting; if (inVR && now !== 'shut') { if (page === 'busy') turnTo(now === 'cancelled' ? 'offer' : now === 'missing' ? 'missing' : now === 'done' ? 'done' : 'later'); return; }
    resume = from; if (inVR) { note('meta: leaving VR to pay on the page'); turnTo('outside'); const gone = new Promise(r => s.addEventListener('end',r,{ once: true })); await new Promise(r => setTimeout(r,1500)); s.end().catch(() => {}); await gone; await new Promise(r => setTimeout(r,100)); }
    desk.show(now === 'shut' ? 'offer' : now); turnTo(open ? 'done' : 'offer'); }
  const HERE = 'preview-gate', shop = APP ? null : buildShop({ redeem, player, code: () => kept?.code, mark: () => { try { sessionStorage.setItem(HERE,called ? [...called.head.toArray(),called.yaw].join() : at ? gates.indexOf(at) : -1); } catch { /* back at the start, then */ } } });
  // One press: out of VR and on to the payment page. Coming back, the next dive begins at the same way out (place).
  function leave() { turnTo('leaving'); note('preview: leaving to pay'); if (!renderer.xr.isPresenting) { shop.pay(); return; } const s = renderer.xr.getSession(); shop.leaveToPay(new Promise(r => s.addEventListener('end',r,{ once: true }))); setTimeout(() => s.end().catch(() => {}),600); }
  addEventListener('pageshow',e => { if (e.persisted) turnTo('offer'); });
  // The headset's browser keeps pages open for days. Coming back to the start screen, look for a newer version and load it.
  const mine = JSON.stringify(window.gameFiles); document.addEventListener('visibilitychange',async () => { const idle = () => !document.hidden && !document.body.classList.contains('playing') && !renderer.xr.isPresenting && !paying && !document.querySelector('dialog[open]'); if (!idle()) return;
    const v = await fetch('version.json?'+Date.now(),{ cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null); if (v?.files && JSON.stringify(v.files) !== mine && idle()) location.reload(); });
  let resume = null; try { const i = sessionStorage.getItem(HERE); if (back && i !== null) { const n = i.split(',').map(Number); resume = n.length === 4 && n.every(Number.isFinite) ? { head: V().set(n[0],n[1],n[2]), yaw: n[3] } : gates[+i] ?? null; } sessionStorage.removeItem(HERE); } catch { /* the usual start */ }
  const place = () => { if (!resume) return null; const g = resume; resume = null; if (!open) sent = calm = true; if (g.head) return { head: g.head.clone(), yaw: g.yaw }; return { head: player.sdf.push(g.c.clone().addScaledVector(g.n,-2.4),.8), yaw: Math.atan2(-g.n.x,-g.n.z) }; };
  // Shows the pass once per visit, while everything loads, and waits for nothing. Only a clear "blocked" ends it, and never during a dive: then it counts from the next visit.
  if (!APP && kept?.pass) ask('pass',{ pass: kept.pass, where: SITE }).then(a => { if (a.pass !== 'blocked') return; note('preview: this pass was blocked'); keep(null); if (!diving()) set(false); });
  // In the app: whoever already bought it, on this headset or another, finds the caves open. A "no" is never used to close them, because it also comes when Meta can't be reached.
  if (APP && META.on) { note('meta: real purchases are on'); if (!open) owned().then(yes => { if (yes && !open) { keep({ meta: true }); set(true); note('meta: bought earlier, all open'); } });
    price().then(cost => { if (!cost || cost === PRICE || diving()) return; STORE.offer.keys[0].label = `Buy for ${cost}`; for (const k of ['offer','asked']) { const t = paint(STORE[k]); renderer.initTexture(t); maps[k] = t; if (page === k) sheet.material.map = t; } }); }
  function point(px, py) { const h = px === null || !ready() ? null : PAGES[page].keys.find(k => px >= k.x && px <= k.x+k.w && py >= k.y && py <= k.y+k.h)?.id ?? null; if (h !== hover) { hover = h; rim(); } return h; }
  function press(what) {                             // as in the menu: returns 'close' when the sign should be put away
    if (!what || !ready()) return null; if (what === 'close') return what;
    if (shop && !renderer.xr.isPresenting && what === 'code') shop.open(what);      // on a screen, a proper panel with a box to type in
    else if (what === 'buy' && APP) META.on ? buyFromMeta() : turnTo('pretend'); else if (what === 'buy') leave(); else if (what === 'phone' || what === 'code') turnTo(what); else if (what === 'back') turnTo('offer'); else if (what === 'paid') unlock('the pretend payment',{ paid: true });
    else if (what === 'rub') { typed = typed.slice(0,-1); count(); } else if (what === 'enter') typed.length === SIX ? tryCode(typed) : turnTo('short',typed); else if (typed.length < LONG) { typed += what; count(); if (typed.length === LONG) tryCode(typed); } return what; }
  // Asked for in the menu: the same sign, right in front of you, wherever you are. It goes when it is put away or when you swim off.
  function offer() { if (open) return; const f = V().copy(player.fwd).setY(0); if (f.lengthSq() < .01) f.set(0,0,-1); f.normalize(); called = { head: player.head.clone(), yaw: Math.atan2(-f.x,-f.z), spot: player.head.clone().addScaledVector(f,1.35) }; called.spot.y -= .06; at = null; alpha = 0; gliding = hung = false; turnTo('offer'); note('preview: sign asked for in the menu'); }
  const dismiss = () => { if (called) called.over = true; sent = calm = true; hover = null; rim(); note('preview: not now'); };

  // The sign shows only near a way out, while you face it. "Not now" keeps it away until you have swum well clear, and for the rest of the visit it then comes only if you swim right up to where you are stopped, to say why.
  const hide = () => { alpha = 0; at = called = null; hover = null; mesh.visible = false; };
  function update(dt, busy) {
    if (!document.body.classList.contains('playing')) { if (mesh.visible || at) hide(); return; }      // behind the start page there is no sign
    if (greet) { greet = false; keep({ early: true }); tell('Thank you for playing early. It is all yours, free'); }
    if (fresh > 0 && renderer.xr.isPresenting && !player.place && !busy) { fresh -= dt; if (fresh <= 0 && kept?.code) { left = 0; showCode(); } }      // just bought: the code once more, in VR
    measure(player.head); const near = gates.reduce((a,b) => a.r < WIDE && (b.r >= WIDE || Math.abs(a.s) < Math.abs(b.s)) ? a : b), here = near.r < WIDE, facing = player.fwd.dot(near.flat);
    for (const g of gates) { const want = open ? 0 : 1; g.k.value += Math.max(-dt*.4,Math.min(dt*.4,want-g.k.value)); g.mesh.visible = g.k.value > 0 && g.c.distanceTo(player.head) < 45; }
    if (!here || near.s < -11) sent = false; if (left > 0) left -= dt;
    const show = called ? !busy && !called.over && (!open || left > 0) && called.head.distanceTo(player.head) < 2.5 : !busy && here && (open ? left > 0 : !sent && near.s > (at ? -6.5 : calm ? STOP-.5 : -5) && near.s < 2 && facing > (at ? -.35 : .2));
    if (show && !at && !called) { if (page !== 'done') turnTo('offer'); at = near; gliding = true; hung = false; note(`preview: sign shown on the way to ${near.to}`); }
    alpha = Math.max(0,Math.min(1,alpha+(show ? dt : -dt)*1.5)); if (!show && alpha === 0 && (at || called)) { at = called = null; turnTo('offer'); }
    mesh.scale.setScalar(renderer.xr.isPresenting ? 1 : Math.min(1,2*1.3*Math.tan(camera.fov/2*Math.PI/180)*camera.aspect*.94/SIZE[0]));      // on a phone held upright, narrow enough to see whole
    mesh.visible = alpha > 0; for (const m of inks) m.opacity = alpha; if (!ready()) dot.visible = false; if (called) { mesh.position.copy(called.spot); mesh.rotation.y = called.yaw; } if (!at) return;
    // hangs in the way out, level with your eyes and across from where you are. It stays put while you move a little; once you are well aside it comes after you on a soft spring, so it never starts or stops with a jolt. It comes to rest while you point at it
    const { c, flat } = at, side = V().set(-flat.z,0,flat.x), lateral = V().subVectors(player.head,c).dot(side), across = Math.max(-2.2,Math.min(2.2,lateral)), to = player.head.clone().addScaledVector(flat,Math.max(1.2,(SIGN-at.s)/at.n.dot(flat))).addScaledVector(side,across-lateral); to.y -= .06;
    const yaw = Math.atan2(player.head.x-to.x,player.head.z-to.z), off = Math.atan2(Math.sin(yaw-mesh.rotation.y),Math.cos(yaw-mesh.rotation.y));
    if (!hung || alpha < .05) { hung = true; mesh.position.copy(to); mesh.rotation.y = yaw; run.set(0,0,0); spin = 0; return; }
    goal.subVectors(to,mesh.position); const d = goal.length(), turn = Math.abs(off); if (d > .45 || turn > .5) gliding = true; else if (d < .04 && turn < .04) gliding = false; const go = gliding && !hover ? 1 : 0; goal.multiplyScalar(go);
    run.addScaledVector(goal,SPRING*SPRING*dt).multiplyScalar(1/(1+2*SPRING*dt)); mesh.position.addScaledVector(run,dt); spin = (spin+go*off*SPRING*SPRING*dt)/(1+2*SPRING*dt); mesh.rotation.y += spin*dt;
  }

  // ---------- without a headset: the mouse, and the start screen ----------
  const el = renderer.domElement, ray = new THREE.Raycaster(); let down = null; const spot = e => { if (renderer.xr.isPresenting || !ready()) return null; ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera); const hit = ray.intersectObject(sheet,false)[0]; return hit ? point(hit.uv.x*W,(1-hit.uv.y)*H) : point(null); };
  el.addEventListener('pointerdown',e => { down = [e.clientX,e.clientY]; }); el.addEventListener('pointermove',e => { el.style.cursor = spot(e) ? 'pointer' : ''; }); el.addEventListener('click',e => { if (down && Math.hypot(e.clientX-down[0],e.clientY-down[1]) < 6 && press(spot(e)) === 'close') dismiss(); });
  const again = document.createElement('button'); again.id = 'relock'; again.textContent = 'Test: close the caves again'; again.onclick = () => { keep(null); thanks.hidden = true; set(false); turnTo('offer'); }; if (!window.LIVE) document.querySelector('.go').append(again);
  if (shop && back && !handed) shop.back();
  const thanks = document.createElement('p'); thanks.id = 'early'; thanks.textContent = 'Thank you for playing early. The whole Hollow is yours, free.'; thanks.style.cssText = 'margin:14px 0 0;color:var(--pearl)'; thanks.hidden = !kept?.early; document.querySelector('.go').after(thanks);
  let greet = !!kept?.thanks;                           // said once in the water too, on the first dive
  set(open); turnTo('offer'); if (open && navigator.userAgentData) hold();      // again at later visits, as browsers may say yes only to a familiar page; not in Firefox, which asks the person
  // Back from the payment page. An open device sends nothing, because every send counts as a new device, but still shows the code.
  let fresh = 0; if (shop && handed) { const c = handed.replace(/\D/g,''); if (open && !kept.code && c.length === LONG) { keep({ ...kept, code: c }); set(true); } if (open) { shop.show(c); fresh = 1.2; } else shop.arrive(c).then(yes => { if (yes) fresh = 1.2; }); }
  return { hide, offer, place, shop, maps, mesh, dot, W, H, size: SIZE, point, press, dismiss, update, limit, gates, get open() { return ready(); }, get unlocked() { return open; }, get code() { return open && kept?.code; }, get page() { return page; }, get alpha() { return alpha; }, PAGES };
}
