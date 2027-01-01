// The book: which animals have been met, the treasures that pearls unlock, and a page for each place where things can be found.
// The same picture hangs in the water in VR and lies on the page on a desktop.
import * as THREE from 'three';
import { U } from './shaders.js';
import { TAILS } from './crown.js';

const SCHOOLS = ['butterfly','tang','parrot','idol','clown'];

// Order matches the pictures in assets/book.webp, six to a row (tools/dev/models/book-pictures.cjs).
export const CREATURES = [
  { id: 'turtle', name: 'Sea turtle', fact: 'It can hold its breath for hours while it sleeps.', hint: 'Circles the Sunwell and the Temple', reach: 9 },
  { id: 'manta', name: 'Manta ray', fact: 'The spots on its belly are as individual as a fingerprint.', hint: 'Glides at Ocean\u2019s Edge', reach: 12 },
  { id: 'dolphin', name: 'Dolphin', fact: 'Every dolphin has a whistle of its own, like a name.', hint: 'Leaps out to sea from the Tide Garden', reach: 16 },
  { id: 'whale', name: 'Humpback whale', fact: 'Its song can last twenty minutes, and travels for miles.', hint: 'Deep in the blue at Ocean\u2019s Edge', reach: 30 },
  { id: 'whaleshark', name: 'Whale shark', fact: 'The biggest fish in the sea, and it eats some of the smallest things.', hint: 'Cruises above the whale', reach: 24 },
  { id: 'gull', name: 'Seagull', fact: 'It can drink sea water and sneeze out the salt.', hint: 'Come up for air and look at the sky', reach: 16, air: true },
  { id: 'butterfly', name: 'Butterflyfish', fact: 'Many of them stay with one partner for life.', hint: 'A yellow school in the sunlight', reach: 6 },
  { id: 'tang', name: 'Blue tang', fact: 'It has a tiny sharp spine beside its tail to keep it safe.', hint: 'A blue school at the reef', reach: 6 },
  { id: 'parrot', name: 'Parrotfish', fact: 'It crunches coral and leaves fine white sand behind.', hint: 'Often near the Sunwell\u2019s surface', reach: 6 },
  { id: 'idol', name: 'Moorish idol', fact: 'Its name comes from an old belief that it brings happiness.', hint: 'Among the Temple columns', reach: 6 },
  { id: 'clown', name: 'Clownfish', fact: 'A coat of slime keeps it safe from its anemone\u2019s sting.', hint: 'Look closely at the big anemones', reach: 3 },
  { id: 'crab', name: 'Tide pool crab', fact: 'It walks sideways because that is how its knees bend.', hint: 'Lift your head out at the Tide Garden', reach: 4 },
  { id: 'jelly', name: 'Jellyfish', fact: 'It has no brain, no heart and no bones.', hint: 'Turn your torch off in the Living Dark', reach: 8 },
  { id: 'anem', name: 'Anemone', fact: 'It looks like a flower, but it is an animal.', hint: 'Reach out and touch one', reach: 2.6 },
  { id: 'red', name: 'Coral mermaid', fact: 'Her hair is the first thing you see in the blue.', hint: 'Listen for a siren song, then look down', reach: 9 },
  { id: 'teal', name: 'Teal mermaid', fact: 'Her tail holds every blue of the sea, from the shallows to the deep.', hint: 'Listen for a siren song, then look down', reach: 9 },
  { id: 'silver', name: 'Pearl mermaid', fact: 'Her fin is so thin that the light swims straight through it.', hint: 'Listen for a siren song, then look down', reach: 9 },
  { id: 'koi', name: 'Sunset mermaid', fact: 'She wears the colours of the sky just before the stars come out.', hint: 'Listen for a siren song, then look down', reach: 9 },
];
export const TREASURES = [
  { id: 'torch', pearls: 3, name: 'Torch colours', line: 'Choose the colour of your light' },
  { id: 'trail', pearls: 7, name: 'Glowing trail', line: 'Your hands leave sparkles, which you can switch off' },
  { id: 'dolphin', pearls: 10, name: 'Dolphin friend', line: 'A young dolphin joins you in the open sea' },
  { id: 'ride', pearls: 14, name: 'Manta ride', line: 'A manta carries you around the Hollow' },
];
export const TORCHES = [[1,.90,.74],[.42,1,.84],[.74,.56,1],[1,.52,.62],null];      // sunlight, sea green, violet, rose; the last is the rainbow, for meeting everyone

// Pages after the first: what can be found in one place. Six to a page, three to a row, in the order of the pictures in `art` (tools/dev/models/book-finds.cjs).
// To add a page: a line here, its picture, and its id in `pages` where the book is built (src/main.js). `when`: the page isn't even named before this is true. `got`: is it found; `line` and `hint`: what is said of it then, and before.
const kept = (id, name, line, hint, flip) => ({ id, name, line, hint, flip, got: s => s.keeps.includes(id) });      // flip: for what can be worn or held, whether it is
export const PAGES = {
  grotto: { tab: 'Mermaids', title: 'Mermaids\u2019 gifts', art: 'assets/book-grotto.webp', help: 'In the mermaids\u2019 room, reach out to whatever twinkles.', done: 'You have them all. The mermaids think of you as one of their own.', when: s => s.places.includes(9) || s.keeps.length > 0, items: [
    kept('brush','Hairbrush','A hundred strokes before the tide turns. On puts it in your hand.','It lies on the table beside the great mirror',s => s.holding),
    kept('necklace','Pearl necklace','Every pearl was a present from a different oyster. Look down when you wear it.','It lies on the table beside the great mirror',s => s.necklace),
    kept('perfume','Sea perfume','It smells of warm rain, sea lilies and faraway islands.','It stands on the table beside the great mirror'),
    kept('jar','Moon shimmer','A little on the tail, and it glitters like moonlight on the waves.','It stands on the table beside the great mirror'),
    kept('mirror','Hand mirror','Look closely: it always shows you smiling.','Someone left it in the sand, at the edge of the room'),
    kept('star','Starfish clip','For special days. The starfish says it doesn\u2019t mind.','Look up, where the great shell ends',s => s.star) ] },
  ship: { tab: 'Lost ship', title: 'The lost ship', art: 'assets/book-ship.webp', help: 'Everything you find in the hidden caves is kept here.', done: 'Every secret of the lost ship is yours.', when: s => s.gold.length > 0 || s.lantern || s.octopus || s.crown || s.places.includes(7) || s.places.includes(8), items: [
    { id: 'gold', name: 'Golden pearls', line: 'Five of them, and together they light a lantern.', hint: 'They shine in the dark corners of the hidden caves', got: s => s.gold.length >= 5, some: s => s.gold.length && `${s.gold.length} of 5` },
    { id: 'carry', name: 'Captain\u2019s lantern', line: 'It shines all around you. Off brings your torch back.', hint: 'Five golden pearls would light it', got: s => s.lantern, flip: s => s.carry },
    { id: 'lamps', name: 'Ship\u2019s lamps', line: 'All three burn again, and the old ship has woken.', hint: 'They have gone out, and wait for a flame', got: s => s.lamps.length >= 3, some: s => s.lamps.length && `${s.lamps.length} of 3` },
    { id: 'key', name: 'Golden key', line: 'It hung by the bow for a very long time.', hint: 'The ship will show you, once she wakes', got: s => s.key },
    { id: 'crown', name: s => s.crown ? 'Captain\u2019s crown' : 'Captain\u2019s treasure', line: s => !s.crown ? 'He hid it well. You looked better. Take the crown, and put it on.' : s.worn ? 'You are a mermaid. Pick the colour of your tail, or take the crown off.' : 'Put it on, and you are a mermaid.', hint: 'It is locked. There must be a key', got: s => s.chest || s.crown, flip: s => s.crown ? s.worn : null, dots: s => s.crown && TAILS },      // the chest, then the crown from it (src/crown.js)
    { id: 'octopus', name: 'Octopus', line: 'It has three hearts and blue blood, and it tastes with its arms.', hint: 'Someone with eight arms lives by the ship. Say hello by hand', got: s => s.octopus } ] },
};

const W = 1200, H = 960, TW = 185, TH = 178, X0 = 48, Y0 = 118, CARD = { x: 48, y: 752, w: 267, h: 164, step: 279 };
const TILE = { x: 48, y: 120, w: 360, h: 346, dx: 372, dy: 360 }, TAB = { x: 404, y: 30, w: 152, h: 60, step: 160 };
const spot = (i, n) => ({ x: TILE.x+(i%3)*TILE.dx+TILE.w/2+(n-1.5)*62, y: TILE.y+(i/3|0)*TILE.dy+246 }), says = (v, s) => typeof v === 'function' ? v(s) : v;      // spot: where the colours to pick from lie on a tile
// pages: ids of PAGES that are in this game
export function buildBook(state, { use, pages = [] }) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; c.tabIndex = 0; c.setAttribute('role','img');
  const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.1,.88), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); mesh.renderOrder = 60; mesh.visible = false;
  const dot = new THREE.Mesh(new THREE.CircleGeometry(.009,20), new THREE.MeshBasicMaterial({ color: 0xffd48a, depthTest: false, depthWrite: false, transparent: true })); dot.renderOrder = 61; dot.position.z = .004; mesh.add(dot);
  const shelf = pages.map(id => ({ ...PAGES[id], id, art: null })), open_ = () => shelf.filter(p => p.when(state)); let page = null;      // page: null is the creatures
  const shadeOf = b => { const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const s = c.getContext('2d'); s.drawImage(b,0,0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#1d5468'; s.fillRect(0,0,b.width,b.height); return c; };
  if (window.createImageBitmap) for (const p of shelf) fetch(fileURL(PAGES[p.id].art)).then(r => r.blob()).then(createImageBitmap).then(b => { p.art = b; p.shade = shadeOf(b); if (page === p) draw(); }).catch(e => console.warn(e));
  let art = null, shade = null, hover = null, note = '';
  createImageBitmap && fetch(fileURL('assets/book.webp')).then(r => r.blob()).then(createImageBitmap).then(b => { art = b; shade = shadeOf(b); draw(); }).catch(e => console.warn(e));
  const met = id => state.met.includes(id), open = t => state.best >= t.pearls, all = () => state.met.length >= CREATURES.length;
  const chips = i => ({ x: CARD.x+24+i*46, y: CARD.y+104, r: 18 });
  function at(px, py) {                              // what lies under a point of the page
    if (Math.hypot(px-(W-62), py-60) < 40) return 'close';
    const tabs = open_(); if (tabs.length && py > TAB.y && py < TAB.y+TAB.h) { const i = Math.floor((px-TAB.x)/TAB.step); if (i >= 0 && i <= tabs.length && px < TAB.x+i*TAB.step+TAB.w) return 'b'+i; }
    if (page) { for (let i = 0; i < page.items.length; i++) { const X = TILE.x+(i%3)*TILE.dx, Y = TILE.y+(i/3|0)*TILE.dy; if (px >= X && px < X+TILE.w && py >= Y && py < Y+TILE.h) { const n = page.items[i].dots?.(state) ? [0,1,2,3].findIndex(n => Math.hypot(px-spot(i,n).x,py-spot(i,n).y) < 30) : -1; return n < 0 ? 'i'+i : 'm'+n; } } return null; }
    for (let i = 0; i < CREATURES.length; i++) { const X = X0+(i%6)*TW, Y = Y0+(i/6|0)*TH; if (px >= X && px < X+TW-8 && py >= Y && py < Y+TH-8) return 'c'+i; }
    for (let i = 0; i < 4; i++) { const X = CARD.x+i*CARD.step; if (px < X || px > X+CARD.w || py < CARD.y || py > CARD.y+CARD.h) continue;
      if (!i) { for (let k = 0; k < TORCHES.length; k++) { const q = chips(k); if (Math.abs(px-q.x-q.r) < 23 && py > CARD.y+80) return 'k'+k; } } return 't'+i; }
    return null;
  }
  const text = (s, X, Y, font, fill, align = 'left', max) => { x.font = font+' system-ui, sans-serif'; x.fillStyle = fill; x.textAlign = align; x.fillText(s,X,Y,max); };
  const box = (X, Y, w, h, r, fill, line, lw = 2) => { x.beginPath(); x.roundRect(X,Y,w,h,r); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = lw; x.stroke(); } };
  let due = 0; function draw() { due = 0;
    x.clearRect(0,0,W,H); box(4,4,W-8,H-8,44,'rgba(3,26,37,.95)','#e8a33d',5);
    x.fillStyle = '#f2fbff'; x.textAlign = 'left'; x.font = '400 54px Georgia, serif'; x.fillText(page ? page.title : 'Creature book',48,80,326); text(page ? `${page.items.filter(k => k.got(state)).length} of ${page.items.length}` : `${state.met.length} of ${CREATURES.length} met`, W-112, 76, '600 32px', '#ffd48a', 'right', 190);
    const tabs = open_(); if (tabs.length) [null,...tabs].forEach((p,i) => { const X = TAB.x+i*TAB.step, on = p === page; box(X,TAB.y,TAB.w,TAB.h,30,on ? '#ffd48a' : '#0b3a4b',hover === 'b'+i ? '#ffd48a' : on ? null : '#a9dbe6',hover === 'b'+i ? 4 : 2); text(p ? p.tab : 'Creatures',X+TAB.w/2,TAB.y+39,'600 25px',on ? '#2a1a00' : '#f2fbff','center',TAB.w-20); });
    box(W-90,32,56,56,28,hover === 'close' ? '#1b5063' : '#0b3a4b','#a9dbe6'); text('\u00d7',W-62,75,'400 46px','#f2fbff','center');
    if (page) { finds(); tex.needsUpdate = true; return; }
    CREATURES.forEach((k,i) => { const X = X0+(i%6)*TW, Y = Y0+(i/6|0)*TH, on = met(k.id); box(X,Y,TW-8,TH-8,18,on ? '#0c4256' : '#062a38',hover === 'c'+i ? '#ffd48a' : null,4);
      if (art) { if (!on) x.globalAlpha = .75; x.drawImage(on ? art : shade,(i%6)*200,(i/6|0)*150,200,150,X+8,Y+6,TW-24,120); x.globalAlpha = 1; }
      text(on ? k.name : '?', X+(TW-8)/2, Y+TH-22, on ? '500 23px' : '600 26px', on ? '#f2fbff' : '#8fc3d1', 'center', TW-22); });
    const h = /^c\d/.test(hover) ? CREATURES[+hover.slice(1)] : null, tr = hover?.[0] === 't' ? TREASURES[+hover[1]] : hover?.[0] === 'k' ? TREASURES[0] : null;
    let line = note || (all() ? 'You have met everyone. The rainbow torch is yours.' : 'Point at a picture to read about it. Look at an animal up close to add it.');
    if (h) line = met(h.id) ? h.fact : `Not met yet. ${h.hint}.`; else if (hover === 'k4' && !all()) line = 'The rainbow torch: meet every creature in the book.'; else if (tr) line = open(tr) ? tr.line+'.' : `${tr.line}. Find ${tr.pearls-state.best} more ${tr.pearls-state.best > 1 ? 'pearls' : 'pearl'}.`;
    text(line, W/2, 704, '400 28px', '#ffe3b0', 'center');
    TREASURES.forEach((k,i) => { const X = CARD.x+i*CARD.step, on = open(k); box(X,CARD.y,CARD.w,CARD.h,20,on ? '#0c4256' : '#062a38',hover === 't'+i ? '#ffd48a' : on ? '#e8a33d' : '#235263',hover === 't'+i ? 4 : 2);
      text(k.name, X+22, CARD.y+44, '600 27px', on ? '#f2fbff' : '#8fc3d1');
      if (!on) { text(`${Math.min(state.best,k.pearls)} of ${k.pearls} pearls`, X+22, CARD.y+84, '400 24px', '#8fc3d1'); box(X+22,CARD.y+112,CARD.w-44,12,6,'#0b3a4b'); if (state.best) box(X+22,CARD.y+112,Math.max(12,(CARD.w-44)*state.best/k.pearls),12,6,'#ffd48a'); return; }
      if (!i) TORCHES.forEach((rgb,n) => { const q = chips(n), cx = q.x+q.r, cy = q.y+4, off = !rgb && !all(); x.beginPath(); x.arc(cx,cy,q.r,0,7); if (rgb) x.fillStyle = `rgb(${rgb.map(v => v*255|0)})`; else { const g = x.createConicGradient(0,cx,cy); for (let a = 0; a <= 6; a++) g.addColorStop(a/6,`hsl(${a*60} 90% 66%)`); x.fillStyle = g; } x.globalAlpha = off ? .3 : 1; x.fill(); x.globalAlpha = 1; if (state.torch === n || hover === 'k'+n) { x.beginPath(); x.arc(cx,cy,q.r+6,0,7); x.strokeStyle = state.torch === n ? '#f2fbff' : '#ffd48a'; x.lineWidth = 3; x.stroke(); } });
      else { const go = k.id === 'ride', lit = go || state[k.id]; box(X+22,CARD.y+80,go ? 180 : 130,54,27,lit ? '#ffd48a' : '#0b3a4b',lit ? null : '#a9dbe6'); text(go ? 'Call a manta' : lit ? 'On' : 'Off', X+22+(go ? 90 : 65), CARD.y+116, '600 25px', lit ? '#2a1a00' : '#f2fbff', 'center'); } });
    c.setAttribute('aria-label', `Creature book. ${state.met.length} of ${CREATURES.length} met: ${CREATURES.filter(k => met(k.id)).map(k => k.name).join(', ') || 'none yet'}. Treasures: ${TREASURES.map(k => `${k.name}, ${open(k) ? 'unlocked' : `needs ${k.pearls} pearls`}`).join('; ')}.`);
    tex.needsUpdate = true;
  }
  function finds() {                                 // a page of things found in one place
    const n = page.items.filter(k => k.got(state)).length, k = hover?.[0] === 'i' ? page.items[+hover.slice(1)] : null;
    page.items.forEach((k,i) => { const X = TILE.x+(i%3)*TILE.dx, Y = TILE.y+(i/3|0)*TILE.dy, on = k.got(state), some = !on && k.some?.(state); box(X,Y,TILE.w,TILE.h,24,on ? '#0c4256' : '#062a38',hover === 'i'+i ? '#ffd48a' : on ? '#e8a33d' : null,hover === 'i'+i ? 5 : 2);
      if (page.art) { if (!on) x.globalAlpha = .75; x.drawImage(on ? page.art : page.shade,(i%3)*400,(i/3|0)*300,400,300,X+16,Y+16,328,246); x.globalAlpha = 1; }
      const lit = on ? k.flip?.(state) ?? null : null; if (lit !== null) { text(says(k.name,state),X+24,Y+312,'500 30px','#f2fbff','left',220); box(X+TILE.w-112,Y+278,90,48,24,lit ? '#ffd48a' : '#0b3a4b',lit ? null : '#a9dbe6'); text(lit ? 'On' : 'Off',X+TILE.w-67,Y+311,'600 25px',lit ? '#2a1a00' : '#f2fbff','center'); }
      else text(on ? says(k.name,state) : some || '?',X+TILE.w/2,Y+312,on ? '500 31px' : '600 32px',on ? '#f2fbff' : '#8fc3d1','center',TILE.w-30);
      if (on) (k.dots?.(state) || []).forEach((d,n) => { const q = spot(i,n); x.beginPath(); x.arc(q.x,q.y,18,0,7); x.fillStyle = d.dot; x.fill(); if (state.tail === n || hover === 'm'+n) { x.beginPath(); x.arc(q.x,q.y,25,0,7); x.strokeStyle = state.tail === n ? '#f2fbff' : '#ffd48a'; x.lineWidth = 4; x.stroke(); } }); });
    text(hover?.[0] === 'm' ? `The colour of your tail: ${TAILS[+hover[1]].name.toLowerCase()}.` : k ? k.got(state) ? says(k.line,state) : `Not found yet. ${k.hint}.` : n === page.items.length ? page.done : page.help,W/2,898,'400 30px','#ffe3b0','center',W-90);
    c.setAttribute('aria-label',`${page.title}. ${n} of ${page.items.length} found: ${page.items.filter(k => k.got(state)).map(k => says(k.name,state)).join(', ') || 'none yet'}.`); }
  // the book opens at this page next time: where the newest find is, or the creatures (nothing given)
  function turnTo(id) { page = open_().find(p => p.id === id) ?? null; hover = null; }
  // later: in VR a repaint costs a frame, so wait until the pointer has rested a moment (settle)
  function point(px, py, later) { const h = px === null ? null : at(px,py); if (h !== hover) { hover = h; note = ''; if (later) due = .18; else draw(); } return h; }
  const settle = dt => { if (due > 0 && (due -= dt) <= 0) draw(); };
  function press(what) {                             // returns 'close' when the page should be put away
    if (what === 'close') return what; if (what?.[0] === 'b') { page = [null,...open_()][+what[1]] ?? null; note = ''; draw(); return what; } if (what?.[0] === 'i') { const k = page?.items[+what.slice(1)]; if (k?.got(state) && (k.flip?.(state) ?? null) !== null) use(k.id); draw(); return what; } if (what?.[0] === 'm') { use('tail',+what[1]); draw(); return what; } const i = what ? +what.slice(1) : 0;
    if (what?.[0] === 'k' && open(TREASURES[0]) && (TORCHES[i] || all())) use('torch',i);
    else if (what?.[0] === 't' && i && open(TREASURES[i])) use(TREASURES[i].id); draw(); return what;
  }
  return { mesh, dot, canvas: c, draw, turnTo, get page() { return page?.id ?? 'creatures'; }, point, settle, press, W, H, size: [1.1,.88], open, all, get hover() { return hover; } };
}

// Watches for meetings: an animal counts once it has been well inside your view, close by and with nothing in between, for a second.
// Not while a page or the sign hangs in front of you (covered).
export function buildSpotter({ sdf, swim, fish, jellies, scenery, mermaid }) {
  const P = new THREE.Vector3(), D = new THREE.Vector3(), held = {}, find = {}; const list = (id, fn) => (find[id] ??= []).push(fn);
  for (const s of swim.list) list(s.m.userData.model, f => s.m.visible && f(s.m.position));
  // A school counts by its fish, not by its middle: they circle metres away from it. The same sums as in the shader (src/fauna.js). Only the kinds with a page.
  const shoal = (m, head, reach, f) => { const { c, r } = m.userData.cull; if (!m.visible || c.distanceTo(head) > r+reach) return; const { iA, iB } = m.geometry.attributes, { uSpeed, uTight, uMany } = m.material.uniforms, t = U.uTime.value;
    for (let i = 0; i < m.geometry.instanceCount; i++) { if ((uMany.value-i)/uMany.value*4 < .9) continue; const x = iA.getX(i), z = iA.getZ(i), ph = iB.getX(i), a = t*uSpeed.value/iA.getW(i)+ph, R = iA.getW(i)*(.72+.22*Math.sin(a*2+x))+iB.getZ(i); f(P.set(x+Math.cos(a)*R, iA.getY(i)+iB.getY(i)+Math.sin(a*1.7+z)*1.3*uTight.value+.15*Math.sin(t*.9+ph*50), z+Math.sin(a)*R*.85)); } };
  for (const m of fish.children) if (SCHOOLS.includes(m.userData.school)) list(m.userData.school, (f, head, reach) => shoal(m,head,reach,f));
  for (const m of jellies.children) { const a = m.geometry.attributes.iA; list('jelly', f => { if (m.visible) for (let i = 0; i < a.count; i++) f(P.set(a.getX(i),a.getY(i),a.getZ(i))); }); }
  for (const m of scenery.children) if (['crab','anem'].includes(m.userData.kind)) list(m.userData.kind, f => { const a = m.geometry.attributes.iPos, s = m.geometry.attributes.iScl; if (m.visible) for (let i = 0; i < m.geometry.instanceCount; i++) f(P.set(a.getX(i),a.getY(i)+.4*s.getY(i),a.getZ(i))); });
  for (const id of mermaid.LOOKS) list(id, f => mermaid.mesh.visible && mermaid.travelled > 5 && mermaid.LOOKS[mermaid.ready] === id && f(mermaid.mesh.position));
  const clear = (a, b, gap) => { D.subVectors(b,a); const L = D.length(); D.divideScalar(L || 1); for (let s = .5; s < L-gap; s += .6) if (sdf.f(a.x+D.x*s, a.y+D.y*s, a.z+D.z*s) < 0) return false; return true; };
  let next = 0;
  return { update(dt, head, fwd, known, meet, covered) {
    if ((next -= dt) > 0) return; next = .2; if (covered) { for (const id in held) held[id] = 0; return; }
    for (const k of CREATURES) { if (known.includes(k.id)) continue; if (k.air && head.y < 0) continue; let ok = false;
      const look = p => { if (ok) return; const d = p.distanceTo(head); if (d > k.reach) return; const along = ((p.x-head.x)*fwd.x+(p.y-head.y)*fwd.y+(p.z-head.z)*fwd.z)/(d || 1); if (along > .88 && clear(head,p,.7)) ok = true; };      // .88: 28 degrees off the middle, well inside a headset's view
      for (const f of find[k.id] ?? []) { f(look,head,k.reach); if (ok) break; }
      held[k.id] = ok ? (held[k.id] ?? 0)+.2 : 0; if (held[k.id] > .9) meet(k.id); }
  } };
}
