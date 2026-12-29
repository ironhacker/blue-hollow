// The menu inside the game, for VR: the creature book, sound, turning, the controls, and back to the start.
// Opened by the menu button on the left controller, a palm-up pinch with the bare left hand, or a tap on the wrist display.
import * as THREE from 'three';

const W = 880, H = 900, ROW = { x: 48, y: 138, w: W-96, h: 116, step: 136 }, INK = '#f2fbff', SOFT = '#a9dbe6', PEARL = '#ffd48a';
const HELP = [['Trigger or pinch','Glide where you point'],['Grip and pull','Swim with your arms'],['Left stick','Swim where you look'],['Right stick','Turn, rise and sink'],['Right stick click','Smooth or snap turning'],['A','Drift with the current'],['B','Torch'],['Left stick click','Creature book'],['X','Sound on or off'],['Y','Back to the start']];

// state(): { met, of, sound, snap }; use(id) is called for a pressed row
export function buildMenu({ state, use }) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const size = [.80,.80*H/W], mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); mesh.renderOrder = 60; mesh.visible = false;
  const dot = new THREE.Mesh(new THREE.CircleGeometry(.009,20), new THREE.MeshBasicMaterial({ color: 0xffd48a, depthTest: false, depthWrite: false, transparent: true })); dot.renderOrder = 61; mesh.add(dot);
  // Painting the page and handing it to the graphics chip costs a frame, so pointing never repaints it: the outline round what you point at is a shape of its own.
  const round = (p, w, h, r) => { const X = w/2, Y = h/2; p.moveTo(-X+r,-Y); p.lineTo(X-r,-Y); p.absarc(X-r,-Y+r,r,-Math.PI/2,0); p.lineTo(X,Y-r); p.absarc(X-r,Y-r,r,0,Math.PI/2); p.lineTo(-X+r,Y); p.absarc(-X+r,Y-r,r,Math.PI/2,Math.PI); p.lineTo(-X,-Y+r); p.absarc(-X+r,-Y+r,r,Math.PI,Math.PI*1.5); return p; };
  const k = size[0]/W, lit = new THREE.MeshBasicMaterial({ color: 0xffd48a, depthTest: false, depthWrite: false, transparent: true, toneMapped: false });
  const outline = (w, h, r) => { const s = round(new THREE.Shape(),w*k,h*k,r*k), hole = round(new THREE.Path(),(w-10)*k,(h-10)*k,Math.max(1,r-5)*k); s.holes.push(hole); const m = new THREE.Mesh(new THREE.ShapeGeometry(s,8),lit); m.renderOrder = 61; m.position.z = .002; m.visible = false; mesh.add(m); return m; };
  const rings = { row: outline(ROW.w,ROW.h,26), close: outline(66,66,33), back: outline(206,76,38) }, put = (m, X, Y) => { m.position.x = (X-W/2)*k; m.position.y = (H/2-Y)*k; m.visible = true; };
  function light() { for (const m of Object.values(rings)) m.visible = false; if (!hover) return; if (hover === 'close') put(rings.close,W-70,68); else if (hover === 'back') put(rings.back,148,H-71); else put(rings.row,ROW.x+ROW.w/2,ROW.y+rows().findIndex(q => q[0] === hover)*ROW.step+ROW.h/2); }
  let hover = null, help = false;
  const rows = () => { const s = state(); return [['book','Creature book',`${s.met} of ${s.of}`],['sound','Sound',s.sound ? 'On' : 'Off'],['turn','Turning',s.snap ? 'Snap' : 'Smooth'],['help','Controls','\u203a'],['start','Return to the start','']]; };
  const text = (s, X, Y, font, fill, align = 'left') => { x.font = font; x.fillStyle = fill; x.textAlign = align; x.fillText(s,X,Y); }, box = (X, Y, w, h, r, fill, line, lw = 2) => { x.beginPath(); x.roundRect(X,Y,w,h,r); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = lw; x.stroke(); } };
  function at(px, py) {
    if (Math.hypot(px-(W-70),py-68) < 46) return 'close'; if (help) return px > 40 && px < 260 && py > H-112 ? 'back' : null;
    const i = Math.floor((py-ROW.y)/ROW.step); return px >= ROW.x && px <= ROW.x+ROW.w && i >= 0 && i < 5 && py-ROW.y-i*ROW.step < ROW.h ? rows()[i][0] : null;
  }
  function draw() {
    x.clearRect(0,0,W,H); box(4,4,W-8,H-8,44,'rgba(3,26,37,.95)','#e8a33d',5); text(help ? 'Controls' : 'Blue Hollow',52,92,'400 58px Georgia, serif',INK);
    box(W-100,38,60,60,30,'#0b3a4b',SOFT); text('\u00d7',W-70,84,'400 50px system-ui, sans-serif',INK,'center');
    if (help) { HELP.forEach(([k,does],i) => { const y = 180+i*62; text(k,350,y,'600 34px system-ui, sans-serif',PEARL,'right'); text(does,384,y,'400 34px system-ui, sans-serif',INK); }); box(48,H-106,200,70,35,'#0b3a4b',SOFT); text('Back',148,H-59,'600 34px system-ui, sans-serif',INK,'center'); text(`Version ${window.gameVersion}`,W-52,H-59,'400 28px system-ui, sans-serif',SOFT,'right'); }
    else rows().forEach(([,name,value],i) => { const y = ROW.y+i*ROW.step; box(ROW.x,y,ROW.w,ROW.h,26,'#0c4256'); text(name,ROW.x+36,y+73,'600 42px system-ui, sans-serif',INK); text(value,ROW.x+ROW.w-36,y+73,'400 40px system-ui, sans-serif',PEARL,'right'); });
    tex.needsUpdate = true;
  }
  return { mesh, dot, W, H, size, draw, open() { help = false; hover = null; light(); draw(); },
    point(px, py) { const h = px === null ? null : at(px,py); if (h !== hover) { hover = h; light(); } return h; },
    press(what) { if (what === 'help' || what === 'back') { help = what === 'help'; hover = null; light(); } else if (!what || what === 'close') return what; else use(what); draw(); return what; } };
}
