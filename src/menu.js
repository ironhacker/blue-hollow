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
  let hover = null, help = false;
  const rows = () => { const s = state(); return [['book','Creature book',`${s.met} of ${s.of}`],['sound','Sound',s.sound ? 'On' : 'Off'],['turn','Turning',s.snap ? 'Snap' : 'Smooth'],['help','Controls','\u203a'],['start','Return to the start','']]; };
  const text = (s, X, Y, font, fill, align = 'left') => { x.font = font; x.fillStyle = fill; x.textAlign = align; x.fillText(s,X,Y); }, box = (X, Y, w, h, r, fill, line, lw = 2) => { x.beginPath(); x.roundRect(X,Y,w,h,r); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = lw; x.stroke(); } };
  function at(px, py) {
    if (Math.hypot(px-(W-70),py-68) < 46) return 'close'; if (help) return px > 40 && px < 260 && py > H-112 ? 'back' : null;
    const i = Math.floor((py-ROW.y)/ROW.step); return px >= ROW.x && px <= ROW.x+ROW.w && i >= 0 && i < 5 && py-ROW.y-i*ROW.step < ROW.h ? rows()[i][0] : null;
  }
  function draw() {
    x.clearRect(0,0,W,H); box(4,4,W-8,H-8,44,'rgba(3,26,37,.95)','#e8a33d',5); text(help ? 'Controls' : 'Blue Hollow',52,92,'400 58px Georgia, serif',INK);
    box(W-100,38,60,60,30,hover === 'close' ? '#1b5063' : '#0b3a4b',SOFT); text('\u00d7',W-70,84,'400 50px system-ui, sans-serif',INK,'center');
    if (help) { HELP.forEach(([k,does],i) => { const y = 180+i*62; text(k,350,y,'600 34px system-ui, sans-serif',PEARL,'right'); text(does,384,y,'400 34px system-ui, sans-serif',INK); }); box(48,H-106,200,70,35,hover === 'back' ? '#1b5063' : '#0b3a4b',hover === 'back' ? PEARL : SOFT); text('Back',148,H-59,'600 34px system-ui, sans-serif',INK,'center'); }
    else rows().forEach(([id,name,value],i) => { const y = ROW.y+i*ROW.step, on = hover === id; box(ROW.x,y,ROW.w,ROW.h,26,on ? '#125069' : '#0c4256',on ? PEARL : null,4); text(name,ROW.x+36,y+73,'600 42px system-ui, sans-serif',INK); text(value,ROW.x+ROW.w-36,y+73,'400 40px system-ui, sans-serif',PEARL,'right'); });
    tex.needsUpdate = true;
  }
  return { mesh, dot, W, H, size, draw, open() { help = false; hover = null; draw(); },
    point(px, py) { const h = px === null ? null : at(px,py); if (h !== hover) { hover = h; draw(); } return h; },
    press(what) { if (what === 'help' || what === 'back') { help = what === 'help'; hover = null; } else if (what && what !== 'close') use(what); draw(); return what; } };
}
