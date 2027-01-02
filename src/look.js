// Your look: which mermaid you are, what she wears, and her colours. Chosen on a page beside a mirror that comes when it is called; near the mermaids' great mirror, that one is used.
// The four mermaids are built on the same body (tools/dev/mermaid), so the face and hair of one go with the clothes and tail of another: `dressed` puts two of the model files together. Colours are changed when she is drawn (DYE); nothing new is downloaded but the page's small pictures.
import * as THREE from 'three';
import { material } from './shaders.js';
import { TAILS } from './crown.js';
import { Heap, STUFF, STILL, scallop, place, silver, turnedOver } from './grotto.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x,y,z), LUM = [.3,.5,.2], lum = c => c.reduce((s,v,i) => s+v*LUM[i],0), TAU = Math.PI*2;
// What her own picture holds: the middle colour of her skin, and how light her hair, iris and cloth are on average (linear), so that another colour keeps the light and dark of the picture. In the order of `who` and `wear`.
export const PEOPLE = [
  { file: 'copper', name: 'Copper waves', outfit: 'Coral petals', skin: [.673,.320,.184], hair: [.374,.068,.014], iris: [.133,.177,.057], silk: [.445,.084,.057], leaf: [.649,.186,.137], petal: [.727,.244,.182] },
  { file: 'tide', name: 'Dark and sleek', outfit: 'Ivory wrap', skin: [.518,.231,.112], hair: [.034,.021,.017], iris: [.028,.177,.460], silk: [.656,.578,.467], leaf: [.050,.381,.349], petal: [.711,.659,.565] },
  { file: 'pearl', name: 'Pale gold', outfit: 'Lilac shells', skin: [.701,.415,.280], hair: [.569,.396,.186], iris: [.257,.117,.488], silk: [.358,.279,.584], leaf: [.578,.514,.770], petal: [.578,.515,.768] },
  { file: 'sunset', name: 'Dark curls', outfit: 'Sunset silk', skin: [.384,.136,.056], hair: [.076,.036,.021], iris: [.527,.181,.012], silk: [.779,.243,.024], leaf: [.566,.048,.156], petal: [.805,.259,.026] },
];
// The colours to choose from. 0 in the saved game is her own (or the outfit's own), 1 the first of these.
export const SKINS = [[.800,.540,.420],[.700,.410,.275],[.600,.290,.160],[.480,.205,.098],[.300,.105,.045],[.130,.048,.025]];
export const HAIRS = [[.020,.016,.018],[.090,.042,.024],[.374,.068,.014],[.600,.400,.170],[.640,.660,.730],[.740,.150,.290],[.025,.340,.350],[.240,.090,.520]];
export const IRISES = [[.090,.250,.060],[.030,.190,.520],[.280,.110,.520],[.530,.190,.015],[.170,.070,.025],[.300,.370,.440]];
export const CLOTHS = [[[.560,.100,.070],[.740,.260,.190]],[[.700,.630,.530],[.060,.390,.350]],[[.400,.300,.640],[.620,.540,.800]],[[.800,.250,.025],[.580,.050,.170]],[[.020,.330,.330],[.240,.620,.520]],[[.030,.055,.230],[.160,.300,.640]],[[.700,.140,.270],[.840,.460,.520]],[[.700,.400,.080],[.840,.640,.280]]];      // the cloth, and its leaves and petals
export const PLAIN = { who: 1, wear: 1, skin: 0, hair: 0, eyes: 0, cloth: 0 };
const MOST = { who: 3, wear: 3, skin: SKINS.length, hair: HAIRS.length, eyes: IRISES.length, cloth: CLOTHS.length };
export const readLook = o => Object.fromEntries(Object.entries(PLAIN).map(([k,v]) => [k,Number.isInteger(o?.[k]) && o[k] >= 0 && o[k] <= MOST[k] ? o[k] : v]));
export const hairOf = l => HAIRS[l.hair-1] ?? PEOPLE[l.who].hair;

// ---------- her colours ----------
// The same place in every picture: her face and skin at the upper left, hair beside it, the eye at the lower left, cloth and leaves in the middle row (putt() in tools/dev/mermaid/export.py).
const DYE = /* glsl */`uniform sampler2D uMapB; uniform vec4 uSkin, uHair, uIris, uSilk, uLeaf; uniform float uLamp; varying float vWear;
  vec3 dyed(vec3 c, vec4 to, float l) { return to.a > 0. ? to.rgb*pow(l*to.a,.85) : c; }      // a: one over how light it was; 0 leaves it alone
  vec3 dye(vec3 c, vec2 q, float eye) { float l = dot(c,vec3(.3,.5,.2));
    if (eye > .5) return mix(c,dyed(c,uIris,l),smoothstep(.02,.10,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b))));
    if (vWear > .5) { if (q.y < .625 || q.y > .752) return c; return q.x > .75 && q.x < .875 || q.x > .5 && q.x < .625 ? dyed(c,uSilk,l) : q.x > .375 && q.x < .5 ? dyed(c,uLeaf,l) : c; }
    if (q.y < .625) { if (q.x > .625) return q.x < .75 ? dyed(c,uHair,l) : c; float h = (1.-smoothstep(.42,.72,l*uSkin.a))*(1.-smoothstep(.282,.290,q.y)); return mix(c*uSkin.rgb,dyed(c,uHair,l),h); }      // brows and the edge of her hair are painted on her skin
    if (q.y > .78 && q.y < .83) { if (q.x > .375 && q.x < .422) return c*uSkin.rgb; if (q.x > .5625 && q.x < .61) return dyed(c,uHair,l); } return c; }
`;
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('look: '+a); return s.replace(a,b); };
export const dyes = () => ({ uMapB: { value: null }, uLamp: { value: 0 }, ...Object.fromEntries(['uSkin','uHair','uIris','uSilk','uLeaf'].map(k => [k,{ value: new THREE.Vector4() }])) });
export function dyeing(m) {      // a material of src/faces.js that takes her colours
  m.vertexShader = swap(swap(m.vertexShader,'varying float vA;','varying float vA; attribute float aWear; varying float vWear;'),'vA = mA.w;','vA = mA.w; vWear = aWear;');
  m.fragmentShader = DYE+swap(swap(m.fragmentShader,'vec3 alb = texture2D(uMap,uv).rgb;','vec3 alb = dye(mix(texture2D(uMap,uv).rgb,texture2D(uMapB,uv).rgb,step(.5,vWear)),uv,vT.y);'),'vec2 uv = vUv;','vec2 uv = vUv; v.rgb = max(v.rgb,vec3(1.05,.98,.92)*uLamp/max(uExp,.03));'); return m; }      // uLamp: the called mirror brings light of its own, the same in the darkest cave
export function setDyes(u, l) { const p = PEOPLE[l.who], w = PEOPLE[l.wear], s = SKINS[l.skin-1], k = CLOTHS[l.cloth-1], put = (q, to, from) => to ? q.value.set(...to,1/lum(from)) : q.value.set(0,0,0,0);
  u.uSkin.value.set(...(s ? s.map((v,i) => v/p.skin[i]) : [1,1,1]),1/lum(p.skin)); put(u.uHair,HAIRS[l.hair-1],p.hair); put(u.uIris,IRISES[l.eyes-1],p.iris); put(u.uSilk,k?.[0],w.silk); put(u.uLeaf,k?.[1],w.leaf); }

// ---------- her shape ----------
// Everything that is not her own skin, face or hair belongs to the outfit: cloth, belt, jewels and the tail. What turns along with her head stays with the head.
function pieces(g) { const U = g.attributes.uv, T = g.attributes.aTag, E = g.attributes.mB, I = g.index.array, n = I.length/3, worn = new Uint8Array(n);
  for (let t = 0; t < n; t++) { const a = I[t*3], b = I[t*3+1], c = I[t*3+2]; if (E.getW(a) > .5 || Math.min(T.getW(a),T.getW(b),T.getW(c)) > .9) continue; const x = (U.getX(a)+U.getX(b)+U.getX(c))/3, y = (U.getY(a)+U.getY(b)+U.getY(c))/3;
    worn[t] = y < .625 ? x > .75 : y < .76 ? x > .375 && x < .875 : y > .87 ? 1 : y > .828 && x > .42 ? 1 : 0; } return worn; }
export function dressed(a, b) {      // the face, hair and skin of a; the clothes and tail of b
  const parts = [[a,0],[b,1]].map(([g,w]) => { const on = pieces(g), I = g.index.array, at = new Map(), ix = []; for (let t = 0; t < on.length; t++) if (on[t] === w) for (let k = 0; k < 3; k++) { const v = I[t*3+k]; if (!at.has(v)) at.set(v,at.size); ix.push(at.get(v)); } return { g, w, ix, v: [...at.keys()] }; });
  const n = parts[0].v.length+parts[1].v.length, out = new THREE.BufferGeometry(); for (const k in a.attributes) { const o = a.attributes[k], s = o.itemSize, A = new o.array.constructor(n*s); let i = 0; for (const { g, v } of parts) { const B = g.attributes[k].array; for (const q of v) { for (let j = 0; j < s; j++) A[i+j] = B[q*s+j]; i += s; } } out.setAttribute(k,new THREE.BufferAttribute(A,s,o.normalized)); }
  const W = new Uint8Array(n); W.fill(255,parts[0].v.length); out.setAttribute('aWear',new THREE.BufferAttribute(W,1,true)); out.setIndex(new THREE.BufferAttribute(new Uint16Array([...parts[0].ix,...parts[1].ix.map(v => v+parts[0].v.length)]),1)); return out; }

// ---------- the mirror that comes when called ----------
const TALL = .86, WIDE = .58;
export function buildGlass(pieces, lite) {
  const group = new THREE.Group(), glass = { uGo: { value: V() }, uGn: { value: V(0,0,1) }, uGx: { value: V(1,0,0) }, uGy: { value: V(0,1/TALL,0) }, uSeen: { value: 0 } }, pane = new THREE.Mesh(new THREE.CircleGeometry(1,48),silver()), frame = new Heap(), big = scallop(11,lite ? 4 : 8,lite ? 8 : 14); Object.assign(pane.material.uniforms,glass); pane.scale.set(WIDE,TALL,1);
  frame.put(big,STUFF.pink,place(0,-1.10,-.34,[1.60,2.08,.75])); const ring = new THREE.TorusGeometry(1,.022,lite ? 6 : 10,lite ? 48 : 72); frame.put(ring,STUFF.gold,place(0,0,0,[WIDE+.01,TALL+.01,1.2]));
  const beads = Array.from({ length: 40 },(_,i) => { const a = i/40*TAU; return { p: [Math.cos(a)*(WIDE+.055),Math.sin(a)*(TALL+.055),.02], s: i%5 ? .034 : .052, c: i%5 ? 0xffffff : 0xffc4c0 }; });
  group.add(new THREE.Mesh(frame.geo(),material({ ...STILL, side: THREE.DoubleSide })),pane,pieces.pearls(beads)); group.visible = false; group.traverse(o => { o.frustumCulled = false; }); const turned = new THREE.Matrix4();
  return { group, glass, turned, put(at, yaw) { group.position.copy(at); group.rotation.y = yaw; group.updateMatrixWorld(true); glass.uGo.value.copy(at); glass.uGn.value.set(Math.sin(yaw),0,Math.cos(yaw)); glass.uGx.value.set(Math.cos(yaw)/WIDE,0,-Math.sin(yaw)/WIDE); turnedOver(glass,turned); } }; }

// ---------- the page ----------
const W = 860, H = 1050, INK = '#f2fbff', SOFT = '#a9dbe6', PEARL = '#ffd48a', CARD = { x: 48, w: 182, h: 150, step: 194 }, CHIP = { x: 236, step: 70, r: 25 }, FACE = [184,126];      // FACE: one of the small pictures in assets/look.webp, four mermaids above four outfits
const css = c => `rgb(${c.map(v => Math.round(255*Math.min(1,Math.pow(Math.max(0,v)*1.15,1/2.2))))})`;
// state: { look, tail, keeps, necklace, star, crown, worn }; use(what): after a choice: 'look', 'tail', 'turn', 'necklace', 'star', 'crown'
export function buildPage(state, use) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; c.tabIndex = 0; c.setAttribute('role','img'); const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const size = [.80,.80*H/W], k = size[0]/W, flat = (o = {}) => new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, ...o }), mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size),flat({ map: tex })); mesh.renderOrder = 60; mesh.visible = false;
  const dot = new THREE.Mesh(new THREE.CircleGeometry(.008,20),flat({ color: 0xffd48a })); dot.renderOrder = 62; mesh.add(dot);
  let art = null; if (window.createImageBitmap) fetch(fileURL('assets/look.webp')).then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(createImageBitmap).then(b => { art = b; draw(); }).catch(e => console.warn('look',e));
  const L = () => state.look, rows = () => [['skin','Skin',[PEOPLE[L().who].skin,...SKINS]],['hair','Hair',[PEOPLE[L().who].hair,...HAIRS]],['eyes','Eyes',[PEOPLE[L().who].iris,...IRISES]],['cloth','Fabric',[[PEOPLE[L().wear].silk,PEOPLE[L().wear].leaf],...CLOTHS]]], own = id => state.keeps.includes(id);
  // everything that can be pressed: its name, where it is, how round it is
  function spots() { const s = [{ n: 'close', x: W-104, y: 34, w: 60, h: 60, r: 30 }]; for (let i = 0; i < 4; i++) { s.push({ n: 'who'+i, x: CARD.x+i*CARD.step, y: 146, w: CARD.w, h: CARD.h, r: 20 },{ n: 'wear'+i, x: CARD.x+i*CARD.step, y: 352, w: CARD.w, h: CARD.h, r: 20 }); }
    rows().forEach(([key,,list],j) => list.forEach((_,i) => s.push({ n: key+i, x: CHIP.x+i*CHIP.step-CHIP.r, y: 560+j*68-CHIP.r, w: CHIP.r*2, h: CHIP.r*2, r: CHIP.r }))); TAILS.forEach((_,i) => s.push({ n: 'tail'+i, x: CHIP.x+i*CHIP.step-CHIP.r, y: 560+4*68-CHIP.r, w: CHIP.r*2, h: CHIP.r*2, r: CHIP.r }));
    s.push({ n: 'turn', x: 48, y: 884, w: 372, h: 64, r: 32 },{ n: 'any', x: 440, y: 884, w: 372, h: 64, r: 32 }); [own('necklace') && 'necklace',own('star') && 'star',state.crown && 'crown'].filter(Boolean).forEach((n,i) => s.push({ n, x: 48+i*258, y: 964, w: 248, h: 58, r: 29 })); return s; }
  const ring = new THREE.Mesh(new THREE.BufferGeometry(),flat({ color: 0xffd48a })); ring.renderOrder = 61; ring.position.z = .002; ring.visible = false; mesh.add(ring); const shapes = {};
  function outline(w, h, r) { return shapes[[w,h,r]] ??= (() => { const round = (p, w, h, r) => { const X = w/2, Y = h/2; p.moveTo(-X+r,-Y); p.lineTo(X-r,-Y); p.absarc(X-r,-Y+r,r,-Math.PI/2,0); p.lineTo(X,Y-r); p.absarc(X-r,Y-r,r,0,Math.PI/2); p.lineTo(-X+r,Y); p.absarc(-X+r,Y-r,r,Math.PI/2,Math.PI); p.lineTo(-X,-Y+r); p.absarc(-X+r,-Y+r,r,Math.PI,Math.PI*1.5); return p; }, s = round(new THREE.Shape(),(w+14)*k,(h+14)*k,(r+7)*k-1e-5); s.holes.push(round(new THREE.Path(),(w+4)*k,(h+4)*k,(r+2)*k-1e-5)); return new THREE.ShapeGeometry(s,8); })(); }      // pointing never repaints the page: that would cost a frame
  let hover = null; const at = (px, py) => spots().find(s => px >= s.x-4 && px <= s.x+s.w+4 && py >= s.y-4 && py <= s.y+s.h+4) ?? null;
  const text = (s, X, Y, font, fill, align = 'left', max) => { x.font = font+' system-ui, sans-serif'; x.fillStyle = fill; x.textAlign = align; x.fillText(s,X,Y,max); }, box = (X, Y, w, h, r, fill, line, lw = 2) => { x.beginPath(); x.roundRect(X,Y,w,h,r); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = lw; x.stroke(); } };
  const chip = (X, Y, a, b, on) => { x.beginPath(); x.arc(X,Y,CHIP.r-4,0,TAU); x.fillStyle = css(a); x.fill(); if (b) { x.beginPath(); x.arc(X,Y,CHIP.r-4,-Math.PI/4,Math.PI*3/4); x.fillStyle = css(b); x.fill(); } x.beginPath(); x.arc(X,Y,CHIP.r-4,0,TAU); x.strokeStyle = 'rgba(169,219,230,.45)'; x.lineWidth = 2; x.stroke(); if (on) { x.beginPath(); x.arc(X,Y,CHIP.r+1,0,TAU); x.strokeStyle = INK; x.lineWidth = 4; x.stroke(); } };
  function draw() { const l = L(); x.clearRect(0,0,W,H); box(4,4,W-8,H-8,44,'rgba(3,26,37,.95)','#e8a33d',5); x.fillStyle = INK; x.textAlign = 'left'; x.font = '400 56px Georgia, serif'; x.fillText('Your look',48,84); box(W-104,34,60,60,30,'#0b3a4b',SOFT); text('\u00d7',W-74,80,'400 50px',INK,'center');
    for (const [key,title,y,name] of [['who','Who you are',146,p => p.name],['wear','What you wear',352,p => p.outfit]]) { text(title,48,y-14,'600 28px',SOFT); PEOPLE.forEach((p,i) => { const X = CARD.x+i*CARD.step, on = l[key] === i; box(X,y,CARD.w,CARD.h,20,on ? '#15607a' : '#0c4256'); if (art) { x.save(); x.beginPath(); x.roundRect(X+6,y+6,CARD.w-12,CARD.h-44,14); x.clip(); x.drawImage(art,i*FACE[0],key === 'who' ? 0 : FACE[1],...FACE,X,y-3,CARD.w,FACE[1]*CARD.w/FACE[0]); x.restore(); } text(name(p),X+CARD.w/2,y+CARD.h-13,'600 22px',INK,'center',CARD.w-16); if (on) box(X,y,CARD.w,CARD.h,20,null,INK,4); }); }
    rows().forEach(([key,name,list],j) => { const Y = 560+j*68; text(name,48,Y+10,'600 27px',SOFT,'left',160); list.forEach((v,i) => { const two = Array.isArray(v[0]); chip(CHIP.x+i*CHIP.step,Y,two ? v[0] : v,two && v[1],l[key] === i); }); });
    { const Y = 560+4*68; text('Tail',48,Y+10,'600 27px',SOFT); TAILS.forEach((t,i) => chip(CHIP.x+i*CHIP.step,Y,t.top.map(v => v*1.5),t.low.map(v => v*1.5),state.tail === i)); }
    for (const s of spots()) { if (s.n === 'turn' || s.n === 'any') { box(s.x,s.y,s.w,s.h,s.r,'#0c4256',SOFT); text(s.n === 'turn' ? 'Turn around' : 'Surprise me',s.x+s.w/2,s.y+42,'600 29px',INK,'center'); } const on = { necklace: state.necklace, star: state.star, crown: state.worn }[s.n]; if (on !== undefined) { box(s.x,s.y,s.w,s.h,s.r,on ? PEARL : '#0b3a4b',on ? null : SOFT); text({ necklace: 'Necklace', star: 'Starfish', crown: 'Crown' }[s.n]+(on ? ' on' : ' off'),s.x+s.w/2,s.y+38,'600 26px',on ? '#2a1a00' : INK,'center'); } }
    if (!state.crown && !own('necklace') && !own('star')) text('Somewhere a crown is hidden that brings this to life.',W/2,1002,'400 27px','#ffe3b0','center',W-90);
    c.setAttribute('aria-label',`Your look: ${PEOPLE[l.who].name}, wearing ${PEOPLE[l.wear].outfit}`); tex.needsUpdate = true; }
  function surprise() { const r = n => Math.floor(Math.random()*n), l = L(), was = JSON.stringify(l); do { for (const q in MOST) l[q] = r(MOST[q]+1); } while (JSON.stringify(l) === was); state.tail = r(TAILS.length); }
  return { mesh, dot, W, H, size, canvas: c, draw, spots,
    point(px, py) { const s = px === null ? null : at(px,py); if (s?.n !== hover) { hover = s?.n ?? null; ring.visible = !!s; if (s) { ring.geometry = outline(s.w,s.h,s.r); ring.position.x = (s.x+s.w/2-W/2)*k; ring.position.y = (H/2-s.y-s.h/2)*k; } } return s?.n ?? null; },
    press(n) { if (!n || n === 'close') return n; const m = /^(who|wear|skin|hair|eyes|cloth|tail)(\d)$/.exec(n); if (m) { if (m[1] === 'tail') state.tail = +m[2]; else L()[m[1]] = +m[2]; use(m[1] === 'tail' ? 'tail' : 'look'); } else if (n === 'any') { surprise(); use('look'); use('tail'); } else use(n); draw(); return n; } };
}
