// The creature book: which animals have been met, and the treasures that pearls unlock.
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

const W = 1200, H = 960, TW = 185, TH = 178, X0 = 48, Y0 = 118, CARD = { x: 48, y: 752, w: 267, h: 164, step: 279 };
export function buildBook(state, { use, hidden }) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; c.tabIndex = 0; c.setAttribute('role','img');
  const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.1,.88), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); mesh.renderOrder = 60; mesh.visible = false;
  const dot = new THREE.Mesh(new THREE.CircleGeometry(.009,20), new THREE.MeshBasicMaterial({ color: 0xffd48a, depthTest: false, depthWrite: false, transparent: true })); dot.renderOrder = 61; dot.position.z = .004; mesh.add(dot);
  let secret = null; hidden && createImageBitmap && fetch(fileURL('assets/book-octopus.webp')).then(r => r.blob()).then(createImageBitmap).then(b => { secret = b; }).catch(() => {});      // hidden: the hidden caves are in this game; what was found there stands in the page's head, and only once it was found
  const EXTRA = { octopus: { x: 396, y: 18, w: 104, h: 82 }, carry: { x: 508, y: 18, w: 172, h: 82 }, crown: { x: 688, y: 18, w: 190, h: 82 } }, shown = k => hidden && (k === 'carry' ? state.lantern : k === 'crown' ? state.crown : state.octopus), tails = i => EXTRA.crown.x+28+i*45;      // crown: its switch, and below it the colours of the tail
  let art = null, shade = null, hover = null, note = '';
  createImageBitmap && fetch(fileURL('assets/book.webp')).then(r => r.blob()).then(createImageBitmap).then(b => { art = b; shade = document.createElement('canvas'); shade.width = b.width; shade.height = b.height; const s = shade.getContext('2d'); s.drawImage(b,0,0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#1d5468'; s.fillRect(0,0,b.width,b.height); draw(); }).catch(e => console.warn(e));
  const met = id => state.met.includes(id), open = t => state.best >= t.pearls, all = () => state.met.length >= CREATURES.length;
  const chips = i => ({ x: CARD.x+24+i*46, y: CARD.y+104, r: 18 });
  function at(px, py) {                              // what lies under a point of the page
    if (Math.hypot(px-(W-62), py-60) < 40) return 'close';
    for (const k in EXTRA) { const b = EXTRA[k]; if (shown(k) && px > b.x && px < b.x+b.w && py > b.y && py < b.y+b.h) { if (k === 'crown' && py > b.y+42) { const i = Math.round((px-tails(0))/45); return i >= 0 && i < TAILS.length ? 'm'+i : null; } return k; } }
    for (let i = 0; i < CREATURES.length; i++) { const X = X0+(i%6)*TW, Y = Y0+(i/6|0)*TH; if (px >= X && px < X+TW-8 && py >= Y && py < Y+TH-8) return 'c'+i; }
    for (let i = 0; i < 4; i++) { const X = CARD.x+i*CARD.step; if (px < X || px > X+CARD.w || py < CARD.y || py > CARD.y+CARD.h) continue;
      if (!i) { for (let k = 0; k < TORCHES.length; k++) { const q = chips(k); if (Math.abs(px-q.x-q.r) < 23 && py > CARD.y+80) return 'k'+k; } } return 't'+i; }
    return null;
  }
  const text = (s, X, Y, font, fill, align = 'left', max) => { x.font = font+' system-ui, sans-serif'; x.fillStyle = fill; x.textAlign = align; x.fillText(s,X,Y,max); };
  const box = (X, Y, w, h, r, fill, line, lw = 2) => { x.beginPath(); x.roundRect(X,Y,w,h,r); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = lw; x.stroke(); } };
  let due = 0; function draw() { due = 0;
    x.clearRect(0,0,W,H); box(4,4,W-8,H-8,44,'rgba(3,26,37,.95)','#e8a33d',5);
    x.fillStyle = '#f2fbff'; x.textAlign = 'left'; x.font = '400 54px Georgia, serif'; x.fillText('Creature book',48,80); text(`${state.met.length} of ${CREATURES.length} met`, W-130, 76, '600 32px', '#ffd48a', 'right');
    box(W-90,32,56,56,28,hover === 'close' ? '#1b5063' : '#0b3a4b','#a9dbe6'); text('\u00d7',W-62,75,'400 46px','#f2fbff','center');
    if (shown('octopus')) { const b = EXTRA.octopus; box(b.x,b.y,b.w,b.h,18,'#0c4256',hover === 'octopus' ? '#ffd48a' : null,4); if (secret) x.drawImage(secret,b.x+4,b.y+5,96,72); }
    if (shown('carry')) { const b = EXTRA.carry; box(b.x,b.y,b.w,b.h,18,'#0c4256',hover === 'carry' ? '#ffd48a' : '#e8a33d',hover === 'carry' ? 4 : 2); text('Lantern',b.x+14,b.y+49,'600 22px','#f2fbff'); box(b.x+102,b.y+20,62,42,21,state.carry ? '#ffd48a' : '#0b3a4b',state.carry ? null : '#a9dbe6'); text(state.carry ? 'On' : 'Off',b.x+133,b.y+49,'600 22px',state.carry ? '#2a1a00' : '#f2fbff','center'); }
    if (shown('crown')) { const b = EXTRA.crown, on = state.worn; box(b.x,b.y,b.w,b.h,18,'#0c4256',hover === 'crown' ? '#ffd48a' : '#e8a33d',hover === 'crown' ? 4 : 2); text('Crown',b.x+16,b.y+32,'600 22px','#f2fbff'); box(b.x+112,b.y+7,66,34,17,on ? '#ffd48a' : '#0b3a4b',on ? null : '#a9dbe6'); text(on ? 'On' : 'Off',b.x+145,b.y+32,'600 21px',on ? '#2a1a00' : '#f2fbff','center');
      TAILS.forEach((k,i) => { const X = tails(i), Y = b.y+61; x.beginPath(); x.arc(X,Y,11,0,7); x.fillStyle = k.dot; x.fill(); if (state.tail === i || hover === 'm'+i) { x.beginPath(); x.arc(X,Y,15,0,7); x.strokeStyle = state.tail === i ? '#f2fbff' : '#ffd48a'; x.lineWidth = 3; x.stroke(); } }); }
    CREATURES.forEach((k,i) => { const X = X0+(i%6)*TW, Y = Y0+(i/6|0)*TH, on = met(k.id); box(X,Y,TW-8,TH-8,18,on ? '#0c4256' : '#062a38',hover === 'c'+i ? '#ffd48a' : null,4);
      if (art) { if (!on) x.globalAlpha = .75; x.drawImage(on ? art : shade,(i%6)*200,(i/6|0)*150,200,150,X+8,Y+6,TW-24,120); x.globalAlpha = 1; }
      text(on ? k.name : '?', X+(TW-8)/2, Y+TH-22, on ? '500 23px' : '600 26px', on ? '#f2fbff' : '#8fc3d1', 'center', TW-22); });
    const h = /^c\d/.test(hover) ? CREATURES[+hover.slice(1)] : null, tr = hover?.[0] === 't' ? TREASURES[+hover[1]] : hover?.[0] === 'k' ? TREASURES[0] : null;
    let line = note || (all() ? 'You have met everyone. The rainbow torch is yours.' : 'Point at a picture to read about it. Look at an animal up close to add it.');
    if (hover === 'octopus') line = 'The octopus: it has three hearts and blue blood, and tastes with its arms.'; else if (hover === 'crown') line = state.worn ? 'You are a mermaid. Take the crown off to have legs again.' : 'Put the crown on and you are a mermaid.'; else if (hover?.[0] === 'm') line = `The colour of your tail: ${TAILS[+hover[1]].name.toLowerCase()}.`; else if (hover === 'carry') line = 'The captain\u2019s lantern shines all around you. Off brings your torch back.'; else if (h) line = met(h.id) ? h.fact : `Not met yet. ${h.hint}.`; else if (hover === 'k4' && !all()) line = 'The rainbow torch: meet every creature in the book.'; else if (tr) line = open(tr) ? tr.line+'.' : `${tr.line}. Find ${tr.pearls-state.best} more ${tr.pearls-state.best > 1 ? 'pearls' : 'pearl'}.`;
    text(line, W/2, 704, '400 28px', '#ffe3b0', 'center');
    TREASURES.forEach((k,i) => { const X = CARD.x+i*CARD.step, on = open(k); box(X,CARD.y,CARD.w,CARD.h,20,on ? '#0c4256' : '#062a38',hover === 't'+i ? '#ffd48a' : on ? '#e8a33d' : '#235263',hover === 't'+i ? 4 : 2);
      text(k.name, X+22, CARD.y+44, '600 27px', on ? '#f2fbff' : '#8fc3d1');
      if (!on) { text(`${Math.min(state.best,k.pearls)} of ${k.pearls} pearls`, X+22, CARD.y+84, '400 24px', '#8fc3d1'); box(X+22,CARD.y+112,CARD.w-44,12,6,'#0b3a4b'); if (state.best) box(X+22,CARD.y+112,Math.max(12,(CARD.w-44)*state.best/k.pearls),12,6,'#ffd48a'); return; }
      if (!i) TORCHES.forEach((rgb,n) => { const q = chips(n), cx = q.x+q.r, cy = q.y+4, off = !rgb && !all(); x.beginPath(); x.arc(cx,cy,q.r,0,7); if (rgb) x.fillStyle = `rgb(${rgb.map(v => v*255|0)})`; else { const g = x.createConicGradient(0,cx,cy); for (let a = 0; a <= 6; a++) g.addColorStop(a/6,`hsl(${a*60} 90% 66%)`); x.fillStyle = g; } x.globalAlpha = off ? .3 : 1; x.fill(); x.globalAlpha = 1; if (state.torch === n || hover === 'k'+n) { x.beginPath(); x.arc(cx,cy,q.r+6,0,7); x.strokeStyle = state.torch === n ? '#f2fbff' : '#ffd48a'; x.lineWidth = 3; x.stroke(); } });
      else { const go = k.id === 'ride', lit = go || state[k.id]; box(X+22,CARD.y+80,go ? 180 : 130,54,27,lit ? '#ffd48a' : '#0b3a4b',lit ? null : '#a9dbe6'); text(go ? 'Call a manta' : lit ? 'On' : 'Off', X+22+(go ? 90 : 65), CARD.y+116, '600 25px', lit ? '#2a1a00' : '#f2fbff', 'center'); } });
    c.setAttribute('aria-label', `Creature book. ${state.met.length} of ${CREATURES.length} met: ${CREATURES.filter(k => met(k.id)).map(k => k.name).join(', ') || 'none yet'}. Treasures: ${TREASURES.map(k => `${k.name}, ${open(k) ? 'unlocked' : `needs ${k.pearls} pearls`}`).join('; ')}.`);
    tex.needsUpdate = true;
  }
  // later: in VR a repaint costs a frame, so wait until the pointer has rested a moment (settle)
  function point(px, py, later) { const h = px === null ? null : at(px,py); if (h !== hover) { hover = h; note = ''; if (later) due = .18; else draw(); } return h; }
  const settle = dt => { if (due > 0 && (due -= dt) <= 0) draw(); };
  function press(what) {                             // returns 'close' when the page should be put away
    if (what === 'close') return what; if (what === 'carry' || what === 'crown') { use(what); draw(); return what; } if (what?.[0] === 'm') { use('tail',+what[1]); draw(); return what; } const i = what ? +what.slice(1) : 0;
    if (what?.[0] === 'k' && open(TREASURES[0]) && (TORCHES[i] || all())) use('torch',i);
    else if (what?.[0] === 't' && i && open(TREASURES[i])) use(TREASURES[i].id); draw(); return what;
  }
  return { mesh, dot, canvas: c, draw, point, settle, press, W, H, size: [1.1,.88], open, all, get hover() { return hover; } };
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
