// The menu inside the game, for VR: the creature book, torch, drift, going to a place, settings (sound, turning, starting again), the controls, and the full game in the free preview.
// Opened by the menu button on the left controller, a palm-up pinch with the bare left hand, or a tap on the wrist display.
import * as THREE from 'three';

const W = 880, INK = '#f2fbff', SOFT = '#a9dbe6', PEARL = '#ffd48a', DIM = '#6f9fac';
const CREDIT = 'Includes Rain Rig \u00a9 Blender Foundation | studio.blender.org (CC BY 4.0, changed)';
const HELP = [['Trigger or pinch','Glide where you point'],['Grip and pull','Swim with your arms'],['Left stick','Swim where you look'],['Right stick','Turn, rise and sink'],['Right stick click','Smooth or snap turning'],['A','Drift with the current'],['B','Torch'],['Left stick click','Creature book'],['X','Sound on or off'],['Y','Back to the start']];
const HANDS = [['Pinch','Glide where you point'],['Swipe thumb','Turn'],['Tap thumb','Drift, or stop drifting'],['Left palm pinch','This menu'],['Reach out','Touch and collect']], HOW = ['Swipe or tap your thumb on the side of your','index finger. For the menu, turn your left palm','to your face and pinch.'];      // with bare hands

// state(): { met, of, sound, snap, torch, drift, places, found, pearls, best, owns, buy, code, hands }; use(id) is called for a pressed row, with 'go0', 'go1'... for a place, with 'hunt' to hide the pearls again, and with 'fresh' to start completely over.
// places: [{ i, name, seen }], or none while only the first place is open: then the row returns to the start. most: the longest that list can be. seven: leave room for a seventh row, last so that the others never move: the full game for whoever hasn't got it, or the buyer's own code (website only)
// look: the game has a page for your look (src/look.js), which gets a row of its own
export function buildMenu({ state, use, seven, most, look }) {
  const H = look ? seven ? 1004 : 1022 : 900;
  const ROW = { x: 48, y: 138, w: W-96, h: seven ? 90 : 104, step: seven ? 104 : 122 }, SPOT = { ...ROW, y: 124, h: most > 9 ? 58 : most > 7 ? 64 : 80, step: most > 9 ? 66 : most > 7 ? 72 : 92 };
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const size = [.80,.80*H/W], mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); mesh.renderOrder = 60; mesh.visible = false;
  const dot = new THREE.Mesh(new THREE.CircleGeometry(.009,20), new THREE.MeshBasicMaterial({ color: 0xffd48a, depthTest: false, depthWrite: false, transparent: true })); dot.renderOrder = 61; mesh.add(dot);
  // Painting the page and handing it to the graphics chip costs a frame, so pointing never repaints it: the outline round what you point at is a shape of its own.
  const round = (p, w, h, r) => { const X = w/2, Y = h/2; p.moveTo(-X+r,-Y); p.lineTo(X-r,-Y); p.absarc(X-r,-Y+r,r,-Math.PI/2,0); p.lineTo(X,Y-r); p.absarc(X-r,Y-r,r,0,Math.PI/2); p.lineTo(-X+r,Y); p.absarc(-X+r,Y-r,r,Math.PI/2,Math.PI); p.lineTo(-X,-Y+r); p.absarc(-X+r,-Y+r,r,Math.PI,Math.PI*1.5); return p; };
  // The buttons of the two reset pages, by name; the one that can't be undone asks once more, somewhere else on the page.
  const wide = y => ({ x: 48, y, w: ROW.w, h: ROW.h, r: 26 }), mid = y => ({ x: W/2-260, y, w: 520, h: 110, r: 55 }), KEYS = { reset: { hunt: wide(150), over: wide(420) }, over: { fresh: mid(560), keep: mid(700) } };
  const k = size[0]/W, lit = new THREE.MeshBasicMaterial({ color: 0xffd48a, depthTest: false, depthWrite: false, transparent: true, toneMapped: false });
  const outline = (w, h, r) => { const s = round(new THREE.Shape(),w*k,h*k,r*k), hole = round(new THREE.Path(),(w-10)*k,(h-10)*k,Math.max(1,r-5)*k); s.holes.push(hole); const m = new THREE.Mesh(new THREE.ShapeGeometry(s,8),lit); m.renderOrder = 61; m.position.z = .002; m.visible = false; mesh.add(m); return m; };
  const rings = { row: outline(ROW.w,ROW.h,26), spot: outline(SPOT.w,SPOT.h,26), close: outline(66,66,33), back: outline(206,76,38), ok: outline(406,116,58), ask: outline(526,116,58) }, put = (m, X, Y) => { m.position.x = (X-W/2)*k; m.position.y = (H/2-Y)*k; m.visible = true; };
  function light() { for (const m of Object.values(rings)) m.visible = false; if (!hover) return; if (hover === 'close') put(rings.close,W-70,68); else if (hover === 'back') put(rings.back,148,H-71); else if (hover === 'ok') put(rings.ok,W/2,H-126); else if (KEYS[page]) { const b = KEYS[page][hover]; put(page === 'over' ? rings.ask : rings.row,b.x+b.w/2,b.y+b.h/2); } else { const { x, y, w, h, step } = grid(); put(page === 'places' ? rings.spot : rings.row,x+w/2,y+rows().findIndex(q => q[0] === hover)*step+h/2); } }
  let hover = null, page = 'main'; const spaced = c => c.replace(/^(\d{3})(\d{3})(\d+)$/,'$1 $2 $3');
  const BACK = { help: 'main', settings: 'main', places: 'main', reset: 'settings' }, grid = () => page === 'places' ? SPOT : ROW, on = v => v ? 'On' : 'Off';
  // a row: its name for use(), what it says, its value, and whether it can't be pressed
  const rows = () => { const s = state();
    if (page === 'places') return (s.places ?? []).map(p => ['go'+p.i,p.name,p.seen ? '' : 'Not visited yet',!p.seen]);
    if (page === 'settings') return [['sound','Sound',on(s.sound)],['turn','Turning',s.snap ? 'Snap' : 'Smooth'],['reset','Reset','\u203a']];
    return [['book','Creature book',`${s.met} of ${s.of}`],['torch','Torch',on(s.torch)],['drift','Drift with the current',on(s.drift)],s.places ? ['places','Go to a place','\u203a'] : ['go0','Return to the start',''],['settings','Settings','\u203a'],['help','Controls','\u203a'],...(look ? [['look','Your look','\u203a']] : []),...(s.buy ? [['buy','Get the full game','\u203a']] : s.code ? [['code','My code','\u203a']] : [])]; };
  const text = (s, X, Y, font, fill, align = 'left') => { x.font = font; x.fillStyle = fill; x.textAlign = align; x.fillText(s,X,Y); }, box = (X, Y, w, h, r, fill, line, lw = 2) => { x.beginPath(); x.roundRect(X,Y,w,h,r); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = lw; x.stroke(); } };
  const off = n => { const s = state(); return n === 'hunt' ? !s.found : n === 'over' && !s.found && !s.met && !s.best; };      // nothing to reset yet
  function at(px, py) {
    if (Math.hypot(px-(W-70),py-68) < 46) return 'close'; if (BACK[page] && px > 40 && px < 260 && py > H-112) return 'back'; if (page === 'help') return null; if (page === 'code') return Math.abs(px-W/2) < 200 && Math.abs(py-H+126) < 55 ? 'ok' : null;
    if (KEYS[page]) { for (const [n,b] of Object.entries(KEYS[page])) if (!off(n) && px > b.x && px < b.x+b.w && py > b.y && py < b.y+b.h) return n; return null; }
    const { x, y, w, h, step } = grid(), i = Math.floor((py-y)/step), row = rows()[i]; return row && !row[3] && px >= x && px <= x+w && py-y-i*step < h ? row[0] : null;
  }
  function draw() {
    x.clearRect(0,0,W,H); box(4,4,W-8,H-8,44,'rgba(3,26,37,.95)','#e8a33d',5); text({ help: 'Controls', code: 'Your code', settings: 'Settings', places: 'Go to a place', reset: 'Reset', over: 'Start completely over?', main: 'Blue Hollow' }[page],52,92,'400 58px Georgia, serif',INK);
    box(W-100,38,60,60,30,'#0b3a4b',SOFT); text('\u00d7',W-70,84,'400 50px system-ui, sans-serif',INK,'center');
    if (BACK[page]) { box(48,H-106,200,70,35,'#0b3a4b',SOFT); text('Back',148,H-59,'600 34px system-ui, sans-serif',INK,'center'); }
    if (page === 'code') { text(spaced(state().code),W/2,290,'600 104px ui-monospace, Menlo, Consolas, monospace',PEARL,'center'); ['Write it down, or take a picture.','It opens the game on your phone, computer','or another headset, and here again if this','browser is ever cleared.'].forEach((s,i) => text(s,W/2,400+i*54,'400 38px system-ui, sans-serif',INK,'center')); text('Find it any time in this menu: My code.',W/2,650,'400 34px system-ui, sans-serif',SOFT,'center'); box(W/2-200,H-181,400,110,55,PEARL); text('Got it',W/2,H-111,'600 44px system-ui, sans-serif','#2a1a00','center'); }
    else if (page === 'help') { const bare = state().hands; if (bare) HOW.forEach((s,i) => text(s,W/2,540+i*46,'400 32px system-ui, sans-serif',SOFT,'center')); (bare ? HANDS : HELP).forEach(([k,does],i) => { const y = 176+i*60; text(k,350,y,'600 34px system-ui, sans-serif',PEARL,'right'); text(does,384,y,'400 34px system-ui, sans-serif',INK); }); text(CREDIT,W/2,H-132,'400 20px system-ui, sans-serif',SOFT,'center'); text(`Version ${window.gameVersion}`,W-52,H-59,'400 28px system-ui, sans-serif',SOFT,'right'); }
    else if (page === 'reset') { const { found, pearls } = state(); [['hunt','Hide the pearls again',[found ? `${found} of ${pearls} found. They go back into hiding.` : 'You have not found any yet.','Your creature book and treasures stay.']],['over','Start completely over',['Clears the pearls, the creature book and the','treasures, as on your first dive.']]].forEach(([n,name,lines]) => { const b = KEYS.reset[n];
      box(b.x,b.y,b.w,b.h,b.r,'#0c4256'); text(name,b.x+36,b.y+b.h/2+15,'600 42px system-ui, sans-serif',off(n) ? DIM : INK); lines.forEach((s,i) => text(s,b.x+36,b.y+b.h+52+i*46,'400 34px system-ui, sans-serif',SOFT)); }); }
    else if (page === 'over') { const s = state(); [`${s.found} of ${s.pearls} pearls, ${s.met} of ${s.of} creatures and all`,'your treasures are cleared.','This can\u2019t be undone.',...(s.owns ? ['The full game stays yours.'] : [])].forEach((q,i) => text(q,W/2,220+i*66,'400 38px system-ui, sans-serif',i === 3 ? PEARL : INK,'center'));
      for (const [n,q,fill,ink] of [['fresh','Yes, start over','#0c4256',INK],['keep','No, keep it all',PEARL,'#2a1a00']]) { const b = KEYS.over[n]; box(b.x,b.y,b.w,b.h,b.r,fill); text(q,W/2,b.y+b.h/2+15,'600 44px system-ui, sans-serif',ink,'center'); } }
    else { const g = grid(), small = page === 'places' ? 4 : 0; rows().forEach(([,name,value,off],i) => { const y = g.y+i*g.step; box(g.x,y,g.w,g.h,26,off ? '#062a38' : '#0c4256'); text(name,g.x+36,y+g.h/2+15,`600 ${42-small}px system-ui, sans-serif`,off ? DIM : INK); text(value,g.x+g.w-36,y+g.h/2+15,`400 ${40-small*2}px system-ui, sans-serif`,off ? DIM : PEARL,'right'); }); }
    tex.needsUpdate = true;
  }
  return { mesh, dot, W, H, size, row: i => ROW.y+i*ROW.step+ROW.h/2, spot: i => SPOT.y+i*SPOT.step+SPOT.h/2, draw, open(to = 'main') { page = to; hover = null; light(); draw(); },
    point(px, py) { const h = px === null ? null : at(px,py); if (h !== hover) { hover = h; light(); } return h; },
    press(what) { if (what === 'ok') return 'close'; if (what === 'hunt' || what === 'fresh') { use(what); return 'close'; } const to = what === 'back' ? BACK[page] : what === 'keep' ? 'reset' : ['help','code','settings','places','reset','over'].includes(what) && what; if (to) { page = to; hover = null; light(); } else if (!what || what === 'close') return what; else use(what); draw(); return what; } };
}
