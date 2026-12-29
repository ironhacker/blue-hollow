// A try-out of a free preview, only with ?preview in the web address and never on foxhollow.games: The Sunwell is free, and its two ways out stop at a sign.
// No payment is made anywhere in here. Loaded only when asked for, so the normal game knows nothing of it.
import * as THREE from 'three';
import { material } from './shaders.js';

// The two ways out of The Sunwell: the middle of each, and which way leads out. Chosen to give a good look at what lies beyond.
const GATES = [{ to: 'the Cathedral', c: [5.5,-23.5,-27.5], n: [7,3,-11] }, { to: "Ocean's Edge", c: [10,-21.5,32], n: [8,-5,16] }];
const STOP = -1.7, SIGN = -.35, WIDE = 8;               // metres along the way out: where you stop, and where the sign hangs; WIDE is more than the tunnels measure
const LOOP = [[0,-10,6],[7,-11,4],[8,-13,-4],[2,-15,-8],[-6,-14,-7],[-8,-12,1],[-5,-10,7]];      // the drift stays inside while the rest is closed
const SAVE = 'preview-open', LONG = 6, W = 1000, H = 860, SIZE = [1,.86], INK = '#f2fbff', SOFT = '#a9dbe6', PEARL = '#ffd48a';
// Family codes are checked by a small service, never in here. A right code brings back a random pass, which this headset keeps in place of the code.
// ?codes= points a local copy of the game at a stand-in service, for tools/dev/preview.cjs.
const SERVICE = (location.hostname === 'localhost' && new URLSearchParams(location.search).get('codes')) || 'https://foxhollow.games/unlock';
// Asks the service. Only a proper answer counts; anything else (offline, too slow, out of order) is {}, which never says "wrong" and never takes anything away from anyone.
const ask = (what, body) => fetch(`${SERVICE}/${what}`,{ method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ game: 'blue-hollow', ...body }), signal: AbortSignal.timeout(8000) }).then(async r => r.status === 200 ? await r.json() ?? {} : { many: r.status === 429 }).catch(() => ({}));

const KEYS = ['1','2','3','4','5','6','7','8','9','back','0','rub'].map((id,i) => ({ id, x: 224+i%3*190, y: 288+(i/3|0)*132, w: 172, h: 116, label: { back: 'Back', rub: '\u232b' }[id] ?? id, font: id === 'back' ? 38 : 54 }));
const PAGES = {
  offer: { title: 'The caves go on', lines: ['Six more places lie beyond the Sunwell.','Stay here as long as you like. It is always free.'], tag: true, keys: [
    { id: 'buy', x: 150, y: 390, w: 700, h: 150, label: 'Open them all for $2.99', font: 50, gold: true, small: 'Pay once. No ads, nothing more to buy.' }, { id: 'code', x: 150, y: 640, w: 335, h: 96, label: 'I have a code', font: 36 }, { id: 'close', x: 515, y: 640, w: 335, h: 96, label: 'Not now', font: 36 }] },
  buy: { title: 'This is only a test', lines: ['In the store, Meta\u2019s own payment page','would open here. Nothing is charged.'], tag: true, keys: [
    { id: 'paid', x: 150, y: 420, w: 700, h: 150, label: 'Pretend to pay $2.99', font: 50, gold: true }, { id: 'back', x: 332, y: 640, w: 335, h: 96, label: 'Back', font: 36 }] },
  code: { title: 'Enter your code', lines: [], keys: KEYS }, wrong: { title: 'Not that one. Try again', lines: [], keys: KEYS }, busy: { title: 'One moment', lines: ['Checking your code.'], keys: [] },
  later: { title: 'Please try again later', lines: ['We can\u2019t check codes just now.','Nothing is wrong with yours.'], keys: [{ id: 'code', x: 150, y: 450, w: 335, h: 96, label: 'Try again', font: 36 }, { id: 'back', x: 515, y: 450, w: 335, h: 96, label: 'Back', font: 36 }] },
  many: { title: 'Too many tries', lines: ['Please try again a little later.'], keys: [{ id: 'back', x: 332, y: 450, w: 335, h: 96, label: 'Back', font: 36 }] },
  done: { title: 'The caves are open', lines: ['Swim on whenever you like.','This headset will remember.'], keys: [] },
};

function paint({ title, lines, keys, tag }) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), text = (s, X, Y, font, fill) => { x.font = font; x.fillStyle = fill; x.textAlign = 'center'; x.fillText(s,X,Y); }, box = (X, Y, w, h, r, fill, line, lw) => { x.beginPath(); x.roundRect(X,Y,w,h,r); x.fillStyle = fill; x.fill(); if (line) { x.strokeStyle = line; x.lineWidth = lw; x.stroke(); } };
  const top = keys.length ? 124 : 350; box(4,4,W-8,H-8,44,'rgba(3,26,37,.93)','#e8a33d',5); text(title,W/2,top,'400 72px Georgia, serif',INK); lines.forEach((s,i) => text(s,W/2,top+88+i*56,'400 38px system-ui, sans-serif',SOFT));
  for (const k of keys) { box(k.x,k.y,k.w,k.h,44,k.gold ? PEARL : '#0c4256',k.gold ? null : SOFT,2); text(k.label,k.x+k.w/2,k.y+k.h/2+k.font*.35,`600 ${k.font}px system-ui, sans-serif`,k.gold ? '#2a1a00' : INK); if (k.small) text(k.small,W/2,k.y+k.h+54,'400 34px system-ui, sans-serif',SOFT); }
  if (tag) text('Test version: no real payment',W/2,H-46,'600 30px system-ui, sans-serif',PEARL);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function buildPreview({ scene, camera, renderer, player, note, cheer, diving }) {
  const V = () => new THREE.Vector3(), whole = { curve: player.curve, len: player.len }, loop = new THREE.CatmullRomCurve3(LOOP.map(p => new THREE.Vector3(...p)),true,'centripetal'), short = { curve: loop, len: loop.getLength() };
  let kept = null; try { kept = JSON.parse(localStorage.getItem(SAVE)); } catch { /* private browsing: not remembered */ }
  let open = !!(kept?.paid || kept?.pass);              // { paid: true } after the pretend payment, { pass } after a code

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
  const beads = Array.from({ length: LONG },(_,i) => { const m = add(new THREE.CircleGeometry(.022,24),hollow,59,.002); put(m,W/2+(i-(LONG-1)/2)*84,210); return m; });

  let page = 'offer', hover = null, typed = '', at = null, alpha = 0, sent = false, left = 0, gliding = false; const inks = [sheet.material,dot.material,lit,full,hollow];
  const ready = () => alpha > .5 && page !== 'done';
  const rim = () => { for (const m of rims.values()) m.visible = false; const k = PAGES[page].keys.find(k => k.id === hover); if (k) { const m = rims.get(k.w+'x'+k.h); put(m,k.x+k.w/2,k.y+k.h/2); m.visible = true; } };
  const count = () => beads.forEach((m,i) => { m.visible = page === 'code' || page === 'wrong'; m.material = i < typed.length ? full : hollow; });
  function turnTo(name) { page = name; hover = null; if (name !== 'wrong') typed = ''; sheet.material.map = maps[name]; rim(); count(); }
  const keep = what => { try { what ? localStorage.setItem(SAVE,JSON.stringify(what)) : localStorage.removeItem(SAVE); } catch { /* not remembered */ } };
  function set(now) { open = now; Object.assign(player,now ? whole : short); if (player.drift) player.setDrift(true,player.ride); again.hidden = !now; }
  function unlock(how, what) { keep(what); set(true); left = 3.5; turnTo('done'); cheer(); note(`preview: opened with ${how}`); }
  async function tryCode(code) { turnTo('busy'); const a = await ask('code',{ code }); if (open) return;
    if (a.open === true && a.pass) { unlock('a code',{ pass: a.pass }); return; } const now = a.open === false ? 'wrong' : a.many ? 'many' : 'later'; note(`preview: code not accepted (${now})`); if (page === 'busy') turnTo(now); }
  // Shows the pass once per visit, while everything loads, and waits for nothing. Only a clear "blocked" ends it, and never during a dive: then it counts from the next visit. What was paid for is not touched.
  if (kept?.pass) ask('pass',{ pass: kept.pass }).then(a => { if (a.pass !== 'blocked') return; note('preview: this pass was blocked'); keep(kept.paid ? { paid: true } : null); if (!kept.paid && !diving()) set(false); });
  function point(px, py) { const h = px === null || !ready() ? null : PAGES[page].keys.find(k => px >= k.x && px <= k.x+k.w && py >= k.y && py <= k.y+k.h)?.id ?? null; if (h !== hover) { hover = h; rim(); } return h; }
  function press(what) {                             // as in the menu: returns 'close' when the sign should be put away
    if (!what || !ready()) return null; if (what === 'close') return what;
    if (what === 'buy' || what === 'code') turnTo(what); else if (what === 'back') turnTo('offer'); else if (what === 'paid') unlock('the pretend payment',{ paid: true });
    else if (what === 'rub') { typed = typed.slice(0,-1); count(); } else if (typed.length < LONG) { typed += what; count(); if (typed.length === LONG) tryCode(typed); } return what; }
  const dismiss = () => { sent = true; hover = null; rim(); note('preview: not now'); };

  // The sign shows only near a way out, while you face it. "Not now" keeps it away until you have swum well clear and come back.
  function update(dt, busy) {
    measure(player.head); const near = gates.reduce((a,b) => a.r < WIDE && (b.r >= WIDE || Math.abs(a.s) < Math.abs(b.s)) ? a : b), here = near.r < WIDE, facing = player.fwd.dot(near.flat);
    for (const g of gates) { const want = open ? 0 : 1; g.k.value += Math.max(-dt*.4,Math.min(dt*.4,want-g.k.value)); g.mesh.visible = g.k.value > 0 && g.c.distanceTo(player.head) < 45; }
    if (!here || near.s < -11) sent = false; if (left > 0) left -= dt;
    const show = !busy && here && (open ? left > 0 : !sent && near.s > (at ? -6.5 : -5) && near.s < 2 && facing > (at ? -.35 : .2));
    if (show && !at) { at = near; gliding = true; note(`preview: sign shown on the way to ${near.to}`); }
    alpha = Math.max(0,Math.min(1,alpha+(show ? dt : -dt)*1.5)); if (!show && alpha === 0 && at) { at = null; turnTo('offer'); }
    mesh.visible = alpha > 0; for (const m of inks) m.opacity = alpha; if (!ready()) dot.visible = false; if (!at) return;
    // hangs in the way out, level with your eyes and across from where you are; it glides after you only once you have moved well aside, and never while you point at it
    const { c, flat } = at, side = V().set(-flat.z,0,flat.x), lateral = V().subVectors(player.head,c).dot(side), across = Math.max(-2.2,Math.min(2.2,lateral)), to = player.head.clone().addScaledVector(flat,Math.max(1.2,(SIGN-at.s)/at.n.dot(flat))).addScaledVector(side,across-lateral); to.y -= .06;
    const yaw = Math.atan2(player.head.x-to.x,player.head.z-to.z), off = Math.atan2(Math.sin(yaw-mesh.rotation.y),Math.cos(yaw-mesh.rotation.y));
    if (alpha < .05) { mesh.position.copy(to); mesh.rotation.y = yaw; gliding = false; } else if (!hover) { const d = to.distanceTo(mesh.position); if (d > .45 || Math.abs(off) > .5) gliding = true; if (gliding) { const k = 1-Math.exp(-dt*4); mesh.position.lerp(to,k); mesh.rotation.y += off*k; if (d < .04 && Math.abs(off) < .04) gliding = false; } }
  }

  // ---------- without a headset: the mouse, and the start screen ----------
  const el = renderer.domElement, ray = new THREE.Raycaster(); let down = null; const spot = e => { if (renderer.xr.isPresenting || !ready()) return null; ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera); const hit = ray.intersectObject(sheet,false)[0]; return hit ? point(hit.uv.x*W,(1-hit.uv.y)*H) : point(null); };
  el.addEventListener('pointerdown',e => { down = [e.clientX,e.clientY]; }); el.addEventListener('pointermove',e => { el.style.cursor = spot(e) ? 'pointer' : ''; }); el.addEventListener('click',e => { if (down && Math.hypot(e.clientX-down[0],e.clientY-down[1]) < 6 && press(spot(e)) === 'close') dismiss(); });
  const again = document.createElement('button'); again.id = 'relock'; again.textContent = 'Test: close the caves again'; again.onclick = () => { keep(null); set(false); turnTo('offer'); }; document.querySelector('.go').append(again);
  set(open); turnTo('offer');
  return { mesh, dot, W, H, size: SIZE, point, press, dismiss, update, limit, gates, get open() { return ready(); }, get unlocked() { return open; }, get page() { return page; }, get alpha() { return alpha; }, PAGES };
}
