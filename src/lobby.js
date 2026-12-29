// The first thing seen in the installed app: a sunlit patch of sand at the mouth of the caves, with the controls and fourteen pearls that light up as the cave loads.
// Everything is drawn by code, so it can appear at once, and it is kept light enough for Quest 2.
import * as THREE from 'three';
import { causticTexture } from './textures.js';

// "Blue Hollow" in Cormorant Garamond (SIL Open Font License), just those letters: the same title as the store pictures
const TITLE = new FontFace('Hollow','url(data:font/woff2;base64,d09GMgABAAAAAAXIABAAAAAACyAAAAVsAAQAQgAAAAAAAAAAAAAAAAAAAAAAAAAAGhYbgT4cMAZgP1NUQVREAGwRCAqIXIcvATYCJAMkCxQABCAFhToHIAwHG0kJII7Ctr0xkCQr6RTw86H/0+/MzA1c4rY3NVNBKaCX7vpR/FoXCzs8xB/qu5+lAYnZtgDN4dHZbpLaNil5ez/t5+q7uQH54yUuUTql7A47AU+fh7lFC4m6kNDoibpQsGiRUFaxudcPdg7AE6lN/Hvj1UEASgAAUAQhQRCAXKA4XDstpwR284nBbtitB/VdsDs0DvfCDgdA9TFnrx/shRSONBwqCCGVBO4u0EK0RkfIAmqMvzKGv73AACFCqqoiJ7dyTit2I6IymnnhA2i+/DGjhXJy3eq05LyMKw60AiKgz2wIyI6HjBDsS1Begv0R5XtxF7yxys7/PwK4AbGHpZELHejnMaQwELBgQDvr2NY+TBTA53NqiNJ1owmCNNxgCY/TUGVLqGJmkCHs/+FUAMyYYChekgx63fqMGMsE1Mls/DLv5PXcn1tyU67NNYiTkkYyoTHKas1ANYG8AuS34JQTwbhbtLwIPk2NN+ftaqp2dPa1d+XarFcsLMAwPy9fvtjBw2vmFCuu7CBsbvtlkT+iyicKFLk3tWz5wa1A+M+ldsQSmTt/vYZj6SZqPWDYdmmshwVY4gax+eJW0LgCotDyefvnmogKDZmsPYVUcPKEU7EwRLtxs3X5lrZ3E7jTMSw8rnxYGpoWydzSWaZ4HOXtHH+9656HYeE1BJDO3fLlFgZ8MNxLriUfy7vz1dSwTbHiiPWWTRYlG+XLT4Nbm6tOH3dFXSoKbhAnHrUtLanec1tvPBL3Td+KjcvL4IaLwi222EnajoVho1x+YNE9vqD7ijc8tmyyuDlfZVeOgOGZxAafsJzg0MiS5sB4x0KRq/CTLVMyZ9lLjq843pQ7UyW1/Vhw+M0xpsBpm1dkadnAvxYv7nB4GI61NC4qP9pN/408Jz0+IykrpzZPY3Lwn38sd/jCs+V4S+fGlMw2gfoIydSqT/C+GYtxeAm5kongk0Aucou65bj8c7vLdh99Dphy006gSmr3c8sTGSpUanWBv5RMZkYMsU8gPkIi0aVFsH0JGTzVZcrLKNw2VZ/gq01WJppQbgub8OpynT6JuYuDgwu+VsZVRgU1RIZ6ZCcE5li7xVfq/GvD4nTVjcEPfANyclLdG99w8w3IyEwS9F/hpjwsJjlqk/ChifKPwGx+Jpq3mYhPIp/z5hO0udXFpbrzyzWu75pKyz4Nqgp6Ks6Eypx9rwqvmqYguueZUNHzeIyNftnLzamSahIdtC5Wvj/p/oaJH73Se1V/2PowJbPe52pzz5K/2v65mEmemf/KNvjVvKUbYTLgLARZRf56zeWZH33Su8XDY1bMHJ8q4svDfCuCY6Lqm6PidYkROlW8pMiLT3T3Cy5KjRZKUgNCnNdOm7aZBWc5nhfhPWYBAAABcJLeqr+cqdfE/CZl7EsA+Oi5WVsA+ORQrKVx6/9nolPsEAAxCgAI1F/8CrD/Fa5Y6z1NFr+hrqTBo/wNp5BBE5/DRX2bpBw1/hq74eLrbUDmS2gMr3zepXYaDKnKABwExAwi3MEMSu3tDCbLl1s5WIaIXQRniIVGDqjdYcgwoY3L3HQrC7NHiUTMUEAZXxOl+ffEqCAvFMn69JswqEObdsN4wQIFCcMrURI9A+KgHgYb9RIvEKlK66TXrCcaYVU7TAyFXk9tOobuEU38gbP79AiQrHEwNoqOG6bpM3vWkIDMdvdyANM1KlRP8uEteMX0pHdIItGtnF1Er82IbnBvKH+Bj9atkyf/dkYqHa1sOroflBU5z0BbeOMbb5AVuj6sf+uNFiDghfTr9Wotlt5uHZqVf3mInr8+g9rWlXsoL3nN/ZmGNZpXRa+GuVzDnPkZdwo28iox3r1zqwAAAA==)');
const SWIM = [['Trigger or pinch','Glide where you point'],['Grip and pull','Swim with your arms'],['Left stick','Swim where you look'],['Right stick','Turn, rise and sink']];
const EXPLORE = [['A','Drift with the current'],['B','Torch'],['Menu','Book, sound and more'],['Tap left wrist','The same menu']];
const INK = '#f2fbff', SOFT = '#a9dbe6', PEARL = '#ffd48a', PEARLS = 14, V3 = THREE.Vector3;

// shared by the shaders: light that ripples on sand and surface, and the colour of the water in each direction
const WATER = `
uniform float uT, uFade; uniform sampler2D uCaust;
float ripple(vec2 p){ return min(texture2D(uCaust,p*.16+vec2(uT*.011,uT*.008)).r, texture2D(uCaust,p*.19-vec2(uT*.010,-uT*.011)+.37).r)*2.6; }
vec3 water(float up){ return mix(mix(vec3(.001,.016,.032), vec3(.004,.085,.12), smoothstep(-.35,.25,up)), vec3(.03,.40,.44), smoothstep(.15,1.,up)); }
vec4 finish(vec3 c, float a, vec2 at){ c *= uFade; c += (fract(sin(dot(at,vec2(12.99,78.23)))*43758.5)-.5)*.0035; return vec4(max(c,0.),a); }`;
const VERT = `varying vec3 vP, vN; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`;
const END = '\n#include <colorspace_fragment>\n}';

export function buildLobby() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72,1,.08,90), u = { uT: { value: 0 }, uFade: { value: 0 }, uCaust: { value: causticTexture() } }, junk = [];
  const keep = (...a) => { junk.push(...a); return a[0]; }, shader = (vertexShader, body, more = {}) => keep(new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader: WATER+body+END, ...more }));

  // the water all round: brighter above, with slow shafts of sun fanning out from one point overhead
  const dome = new THREE.Mesh(keep(new THREE.SphereGeometry(60,32,24)), shader(`varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*viewMatrix*vec4(position+cameraPosition*vec3(1.,0.,1.),1.); }`, `
varying vec3 vP; void main(){ vec3 d = normalize(vP); float up = d.y; vec3 c = water(up); vec2 q = d.xz/(max(up,-.2)+.45)-vec2(.12,-.42); float a = atan(q.y,q.x), r = length(q);
 float s = .5+.5*sin(a*9.+uT*.11+sin(a*4.-uT*.07)*1.5); s *= .55+.45*sin(a*23.-uT*.17); s = pow(max(s,0.),1.6)*smoothstep(-.12,.35,up)*exp(-r*.75); c += vec3(.10,.42,.40)*s*.75;
 c += vec3(.30,.75,.66)*exp(-r*r*5.)*smoothstep(.2,.7,up)*(.8+.5*ripple(q*9.)); gl_FragColor = finish(c,1.,gl_FragCoord.xy);`, { side: THREE.BackSide, depthWrite: false })); dome.frustumCulled = false; dome.renderOrder = -2; scene.add(dome);

  // sand underfoot, fading into the distance
  const sand = new THREE.PlaneGeometry(44,44,56,56).rotateX(-Math.PI/2), sp = sand.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i), r = Math.hypot(x,z); sp.setY(i,(Math.sin(x*.55+z*.2)*.22+Math.sin(z*.7-x*.3+1)*.18)*Math.min(1,Math.max(0,(r-1.5)/4))-.02); } sand.computeVertexNormals();
  const floor = new THREE.Mesh(keep(sand), shader(VERT, `
varying vec3 vP, vN; void main(){ float r = length(vP.xz), g = sin(vP.x*9.+sin(vP.z*2.3)*1.4+vP.z*3.)*.5+.5; vec3 c = vec3(.035,.17,.17)*(.55+.45*vN.y)*(.88+.12*g)+vec3(.12,.42,.36)*ripple(vP.xz*1.7)*.42*exp(-r*.12);
 c = mix(water(0.),c,exp(-r*r*.016)); gl_FragColor = finish(c,1.-smoothstep(15.,21.,r),gl_FragCoord.xy);`, { transparent: true, depthWrite: false })); floor.renderOrder = -1; scene.add(floor);

  // rocks and columns standing round about, clear in front
  const stone = seed => { const g = new THREE.SphereGeometry(1,36,28), p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p,i); const n = Math.sin(v.x*3.1+seed)*Math.sin(v.y*4.3+seed*2)*Math.sin(v.z*3.7-seed)*.22+Math.sin(v.y*13+Math.sin(v.x*4+seed)*1.2+Math.sin(v.z*3)*1.1)*.045+Math.sin(v.x*7-v.z*6+seed)*.05; p.setXYZ(i,v.x*(1+n),v.y*(1+n*.6),v.z*(1+n)); } g.computeVertexNormals(); return keep(g); };
  const rock = shader(VERT, `
varying vec3 vP, vN; void main(){ vec3 n = normalize(vN); float r = length(vP.xz), l = max(0.,dot(n,normalize(vec3(.15,.9,-.35)))); float g = texture2D(uCaust,vec2(vP.x+vP.z,vP.y*.35)*.55).r, b = .5+.5*sin(vP.y*7.+sin(vP.x*3.+vP.z*2.)*1.3+g*3.); vec3 k = mix(vec3(.018,.060,.066),vec3(.034,.080,.072),b)*(.75+.5*g); vec3 c = k*(.4+.8*(n.y*.5+.5))+k*vec3(2.6,4.2,3.9)*l*(.35+1.3*ripple(vP.xz*1.5+vP.y*.6));
 gl_FragColor = finish(mix(water(clamp(vP.y*.035,-.1,.4)),c,exp(-r*r*.0085)),1.,gl_FragCoord.xy);`), shapes = [stone(1.3),stone(4.1)];
  for (const [i,deg,far,x,y,z] of [[0,-52,7,1.3,5.5,1.2],[1,-40,10.5,1.1,8,1.1],[1,-66,5,1.2,.7,1],[0,50,7.5,1.5,6.5,1.4],[1,37,12,1.3,9,1.2],[0,68,5.2,1,.9,1.2],[1,28,6.6,.7,.35,.6],[0,-27,7.2,.6,.3,.7],[1,110,8,2,7,2],[0,150,9,2.4,5,2],[1,-115,8,1.8,6,2],[0,-160,8.5,2.2,8,1.8]]) {
    const m = new THREE.Mesh(shapes[i],rock), a = deg*Math.PI/180; m.position.set(Math.sin(a)*far,y > 3 ? y*.55 : y*.3,-Math.cos(a)*far); m.scale.set(x,y,z); m.rotation.y = deg; scene.add(m); }

  // bubbles rising in threads, and drifting motes
  const N = 200, at = new Float32Array(N*3), kind = new Float32Array(N); for (let i = 0; i < N; i++) { const b = i < 54, s = i%3; if (b) at.set([[-2.7,2.9,3.6][s]+Math.sin(i*7)*.12, i*.37%7, [-3.6,-4.2,-6][s]+Math.cos(i*5)*.12],i*3); else { const a = i*2.39996, r = 1.6+(i*13%60)*.1; at.set([Math.cos(a)*r, i*.61803%1*4.5, Math.sin(a)*r],i*3); } kind[i] = b ? .5+(i*17%10)*.06 : 0; }
  const specks = keep(new THREE.BufferGeometry()); specks.setAttribute('position',new THREE.BufferAttribute(at,3)); specks.setAttribute('kind',new THREE.BufferAttribute(kind,1));
  const drift = new THREE.Points(specks, shader(`uniform float uT; attribute float kind; varying float vK; void main(){ vec3 p = position; vK = kind; if (kind > 0.) { p.y = mod(p.y+uT*(.35+kind*.25),7.); p.x += sin(p.y*3.+position.y*9.)*.05; } else p += vec3(sin(uT*.13+position.y*5.),sin(uT*.17+position.x*3.),cos(uT*.11+position.z*4.))*.22;
 vec4 m = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*m; gl_PointSize = min(48.,(kind > 0. ? 26.*kind*(.6+p.y*.09) : 9.)*3.2/max(.5,-m.z)); }`, `
varying float vK; void main(){ vec2 q = gl_PointCoord*2.-1.; float r = length(q), a = vK > 0. ? smoothstep(1.,.85,r)*(.10+.75*smoothstep(.55,.92,r)+.8*smoothstep(.35,.0,length(q-vec2(-.35,-.4)))) : smoothstep(1.,0.,r)*.35; gl_FragColor = finish(vec3(.35,.85,.88)*a,a,gl_FragCoord.xy);`, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); drift.frustumCulled = false; scene.add(drift);

  // a small school of fish circling beyond the sign
  const body = [[0,0,.5],[0,.17,.08],[.055,0,.1],[0,-.17,.08],[-.055,0,.1],[0,0,-.32],[0,.17,-.55],[0,-.17,-.55]], tri = [0,1,2,0,2,3,0,3,4,0,4,1,5,2,1,5,3,2,5,4,3,5,1,4,5,6,7], fg = keep(new THREE.BufferGeometry()), F = 26, who = new Float32Array(F); for (let i = 0; i < F; i++) who[i] = i; fg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(tri.flatMap(i => body[i])),3));
  const school = new THREE.InstancedMesh(fg, shader(`uniform float uT; attribute float who; varying float vL; void main(){ float h = fract(who*.618), k = fract(who*.381), a = -uT*.11-who*.045-h*.25, R = 10.5+k*2.; vec3 p = position*(.40+h*.18); p.x += sin(position.z*5.-uT*7.-who*2.)*.05*(.5-position.z); float c = cos(a), s = sin(a);
 vec3 w = vec3(c*R,3.1+sin(a*3.+who)*.25+(k-.5)*1.1,s*R)+vec3(p.x*c+p.z*s,p.y,p.x*s-p.z*c); vL = .45+position.y*2.2; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`, `
varying float vL; void main(){ gl_FragColor = finish(mix(vec3(.012,.10,.14),vec3(.10,.36,.38),vL),1.,gl_FragCoord.xy);`, { side: THREE.DoubleSide }), F); fg.setAttribute('who',new THREE.InstancedBufferAttribute(who,1)); school.frustumCulled = false; scene.add(school);

  // ---------- the sign ----------
  const front = new THREE.Group(), sheets = []; front.visible = false; scene.add(front);
  const sheet = (w, h, px, y) => { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px*h/w); const tex = keep(new THREE.CanvasTexture(c)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w,h)), keep(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }))); m.position.y = y; m.renderOrder = 10; front.add(m); sheets.push(m); return { m, tex, x: c.getContext('2d'), w: c.width, h: c.height }; };
  const title = sheet(1.7,.44,1360,.56), keys = sheet(2.1,.74,1680,.02), pearls = sheet(1.5,.16,1200,-.47), word = sheet(1.5,.14,1200,-.64);

  function drawTitle() { const { x, w, h, tex } = title; x.clearRect(0,0,w,h); x.textAlign = 'center'; x.font = '600 270px Hollow, Georgia, serif'; x.shadowColor = 'rgba(0,24,38,.85)'; x.shadowBlur = 40; x.fillStyle = INK; x.fillText('Blue Hollow',w/2,250); tex.needsUpdate = true; }
  function drawKeys() {
    const { x, w, h, tex } = keys; x.clearRect(0,0,w,h); x.fillStyle = 'rgba(3,32,45,.72)'; x.beginPath(); x.roundRect(4,4,w-8,h-8,56); x.fill(); x.strokeStyle = 'rgba(255,212,138,.55)'; x.lineWidth = 3; x.stroke();
    const list = (rows, left, name, col) => { x.textAlign = 'left'; x.fillStyle = SOFT; x.font = '600 34px system-ui, sans-serif'; x.fillText(name,left+col,84); rows.forEach(([key,does],i) => { const y = 168+i*112; x.font = '600 36px system-ui, sans-serif'; const kw = Math.max(64,x.measureText(key).width+44); x.fillStyle = 'rgba(255,212,138,.14)'; x.strokeStyle = PEARL; x.lineWidth = 2.5; x.beginPath(); x.roundRect(left+col-26-kw,y-34,kw,64,32); x.fill(); x.stroke(); x.fillStyle = PEARL; x.textAlign = 'center'; x.fillText(key,left+col-26-kw/2,y+11); x.textAlign = 'left'; x.fillStyle = INK; x.font = '400 38px system-ui, sans-serif'; x.fillText(does,left+col,y+12); }); };
    list(SWIM,40,'Swim',366); list(EXPLORE,868,'Explore',318); tex.needsUpdate = true;
  }
  let queue = [], told = null, shown = [], total = 1; const all = new Map();
  let done = 0, lit = -1, loaded = false, leaving = false, clock = 0, last = 0;
  function drawPearls() {                             // as many as the game hides, lighting up as the cave loads
    const { x, w, h, tex } = pearls; x.clearRect(0,0,w,h); for (let i = 0; i < PEARLS; i++) { const px = w/2+(i-(PEARLS-1)/2)*72, py = h/2, on = i < lit; if (on) { const g = x.createRadialGradient(px,py,6,px,py,34); g.addColorStop(0,'rgba(255,212,138,.55)'); g.addColorStop(1,'rgba(255,212,138,0)'); x.fillStyle = g; x.fillRect(px-36,py-36,72,72); }
      const g = x.createRadialGradient(px-6,py-7,1,px,py,18); if (on) { g.addColorStop(0,'#fffdf6'); g.addColorStop(.5,'#ffe4b4'); g.addColorStop(1,'#e2a65c'); } else { g.addColorStop(0,'rgba(169,219,230,.35)'); g.addColorStop(1,'rgba(20,80,100,.45)'); } x.fillStyle = g; x.beginPath(); x.arc(px,py,17,0,7); x.fill(); }
    tex.needsUpdate = true;
  }
  function drawWord() {
    const { x, w, h, tex } = word; x.clearRect(0,0,w,h); x.textAlign = 'center'; x.shadowBlur = 0; if (loaded) { x.font = '600 52px system-ui, sans-serif'; const s = 'Pull a trigger or pinch to dive in', b = x.measureText(s).width+110; x.fillStyle = PEARL; x.beginPath(); x.roundRect((w-b)/2,8,b,h-16,(h-16)/2); x.fill(); x.fillStyle = '#2a1a00'; x.fillText(s,w/2,h/2+18); }
    else { x.shadowColor = 'rgba(0,24,38,.95)'; x.shadowBlur = 16; x.fillStyle = INK; x.font = '400 46px system-ui, sans-serif'; x.fillText(done < .7 ? 'Filling the caves with water' : 'Waking the animals',w/2,h/2+14); } tex.needsUpdate = true; }
  drawTitle(); drawKeys(); drawWord(); let said = true; TITLE.load().then(f => { document.fonts.add(f); drawTitle(); }).catch(() => {});

  return {
    scene, camera, place() { front.visible = false; },
    // Draws a whole scene a few pieces at a time underneath the lobby, which then covers it: every picture, shape and shader reaches the headset before the dive.
    warm(game) { const parts = [], sets = [[],[],[]]; game.traverse(o => { all.set(o,o.visible); const leaf = o.isMesh || o.isPoints || o.isLine; o.visible = !leaf; if (leaf) (o.userData.lod ?? [o.geometry]).forEach((g,i) => { if (Object.keys(g.attributes).length) sets[i].push([o,g]); }); }); parts.push(...sets.flat());      // near and far shapes of one thing never in the same frame
      queue = parts; total = parts.length || 1; shown = game; return new Promise(r => { told = r; if (!parts.length) r(); }); },
    stopWarming() { queue = []; for (const [o,v] of all) o.visible = v; all.clear(); told?.(); told = null; },
    under(renderer) { const now = queue.splice(0,4).map(([o,g]) => { const was = [o,o.geometry,o.frustumCulled]; o.geometry = g; o.frustumCulled = false; o.visible = true; return was; }); renderer.render(shown,camera); for (const [o,g,f] of now) { o.geometry = g; o.frustumCulled = f; o.visible = false; } done = .9+.1*(1-queue.length/total); if (!queue.length) { told?.(); told = null; } }, progress(p) { done = p; }, ready() { done = 1; loaded = true; drawWord(); }, leave() { leaving = true; },
    frame(now, renderer) {
      const dt = Math.min(.05,Math.max(0,(now-(last || now))/1000)); last = now; clock += dt; u.uT.value = clock+20; u.uFade.value += Math.sign((leaving ? 0 : 1)-u.uFade.value)*Math.min(Math.abs((leaving ? 0 : 1)-u.uFade.value),dt*(leaving ? 2.6 : 1.6)); const k = u.uFade.value;
      if (queue.length) this.under(renderer); const n = loaded ? PEARLS : Math.floor(done*(PEARLS-1)); if (n !== lit) { lit = n; drawPearls(); } if (!loaded && said && done >= .7) { said = false; drawWord(); }
      const p = camera.position; if (!front.visible && p.lengthSq() > 1e-6) { const f = new V3(0,0,-1).applyQuaternion(camera.quaternion); f.y = 0; f.normalize(); front.position.copy(p).addScaledVector(f,2.3); front.rotation.y = Math.atan2(-f.x,-f.z); front.visible = true; }
      for (const m of sheets) m.material.opacity = k; if (loaded) word.m.material.opacity = k*(.9+.1*Math.sin(clock*2.6)); renderer.render(scene,camera);
    },
    dispose() { for (const j of junk) j.dispose(); school.dispose(); },
  };
}
