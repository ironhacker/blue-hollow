import * as THREE from 'three';
import { GRID, SHAFTS, SUN, CAVES, TREES, COURTS, SECRET, surfacePoint } from './world.js';
import { U, material } from './shaders.js';

export async function loadCave(onProgress, file = 'cave.dat') {
  const res = await fetch(fileURL(`assets/${file}`)); if (!res.ok) throw Error(`Could not load the cave (HTTP ${res.status})`);
  const total = +res.headers.get('content-length') || 1.4e7; let got = 0;
  const counted = res.body.pipeThrough(new TransformStream({ transform(c, k) { got += c.length; onProgress(Math.min(1, got/total)); k.enqueue(c); } }));
  const buf = await new Response(counted.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const len = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))), base = 4 + len;
  return { head, view: (T, at, n) => new T(buf, base + at, n) };
}

// Baked visibility: skips rock (and the scenery on it) hidden behind other rock.
export const tableKey = objects => objects.reduce((h,{ userData: { cull: { c, r } } }) => [c.x,c.y,c.z,r].reduce((h,v) => Math.imul(h,31)+Math.round(v*20) | 0,h),objects.length)>>>0;      // changes when anything is planted, split or ordered differently
export function makeVisibility({ head, view }, objects, file) {
  const { n, c, s, at } = head.pvs, bits = view(Uint8Array, at, n[0]*n[1]*n[2]*s), chunks = objects.filter(o => o.userData.cull.chunk !== undefined); let last = -1;
  // which pieces of rock each thing stands near never changes, so work it out once: redone at every step into a new cell, it made that frame late on Quest 2
  const loose = objects.filter(o => o.userData.cull.chunk === undefined).map(m => { const u = m.userData.cull; return { m, u, by: chunks.filter(q => q.userData.cull.c.distanceTo(u.c) < u.r + 16) }; });
  // Quest 2 has a finer table, made by tools/dev/see-lite.cjs for exactly these things: what can be seen from every 4 m of water. Where it says nothing, or fits another version of the scenery, the coarse one is used.
  let fine; if (file) fetch(fileURL(`assets/${file}`)).then(r => { if (!r.ok) throw Error(`${file}: HTTP ${r.status}`); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then(b => {
    const [key, x, y, z, size, wide, rows] = new Uint32Array(b,0,7); if (key !== tableKey(objects)) throw Error(`${file} does not fit the scenery: run tools/dev/see-lite.cjs`); fine = { n: [x,y,z], size, wide, rows: new Uint8Array(b,28,rows*wide), index: new Uint16Array(b.slice(28+rows*wide)) }; last = -1; }).catch(e => console.warn(e));
  const cell = (p, n, size) => { const i = [p.x,p.y,p.z].map((v,k) => Math.max(0,Math.min(n[k]-1,(v-GRID.min[k])/size|0))); return i[0]+i[1]*n[0]+i[2]*n[0]*n[1]; };
  return p => { if (fine) { const o = cell(p,fine.n,fine.size), row = fine.index[o]; if (row !== 65535) { if (last === -2-o) return; last = -2-o; const at = row*fine.wide; objects.forEach((m,k) => { m.userData.seen = !!(fine.rows[at+(k>>3)] & 1<<(k&7)); }); return; } }
    const o = cell(p,n,c); if (o === last) return; last = o; const row = bits.subarray(o*s,o*s+s), all = !row.some(b => b);
    for (const m of chunks) { const k = m.userData.cull.chunk; m.userData.seen = all || !!(row[k>>3] & 1<<(k&7)); }
    for (const { m, u, by } of loose) m.userData.seen = all || u.c.distanceTo(p) < u.r || by.some(q => q.userData.seen); };
}
// The rock. more: extra lines for the pool's floor (src/pool.js), at three places
export function rock({ uniforms = {}, defs = '', move = '', cut = '', shine = '' } = {}) {
  return material({
    uniforms,
    vertex: defs + /* glsl */`
      attribute vec4 aNrm, aAlb, aLit; attribute vec4 aPos;
      varying vec3 vW, vN, vA, vL; varying vec4 vX;     // vX = ao, sun visibility, glow, zone
      void main() { vec4 w = modelMatrix * vec4(aPos.xyz, 1.); ${move} vW = w.xyz; vN = aNrm.xyz; vA = aAlb.rgb; vL = aLit.rgb;
        vX = vec4(aNrm.w, aAlb.w, aPos.w, aLit.w*255.); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragment: defs + /* glsl */`
      varying vec3 vW, vN, vA, vL; varying vec4 vX;
      void main() { ${cut}
        vec3 N = normalize(vN), b = pow(abs(N), vec3(5.)); b /= b.x + b.y + b.z;
        float dist = distance(vW, cameraPosition);
        vec3 p = vW*.29;
        vec4 tx = texture2D(uDetail, p.zy), ty = texture2D(uDetail, p.xz), tz = texture2D(uDetail, p.xy), t = tx*b.x + ty*b.y + tz*b.z;
        if (uFine > .5) { vec3 o = vW*.107 + .31; vec4 big = texture2D(uDetail,o.yz)*b.x + texture2D(uDetail,o.zx)*b.y + texture2D(uDetail,o.yx)*b.z; t.b = mix(t.b, big.b, .5); }
        vec3 dn = vec3(0., tx.g-.5, tx.r-.5)*b.x + vec3(ty.r-.5, 0., ty.g-.5)*b.y + vec3(tz.r-.5, tz.g-.5, 0.)*b.z;
        float height = t.b;
        if (uFine > .5 && dist < 14.) {                   // close-up grain
          vec3 q = vW*1.31; float f = 1. - smoothstep(7., 14., dist);
          vec4 a = texture2D(uDetail, q.zy)*b.x + texture2D(uDetail, q.xz)*b.y + texture2D(uDetail, q.xy)*b.z;
          dn += f*.45*vec3(a.r-.5, a.g-.5, a.r-a.g)*(1.-b); height = mix(height, height*(.55 + .9*a.b), f);
        }
        float sandy = smoothstep(.8,.95,N.y);
        N = normalize(N + dn*mix(2.3,.9,sandy));
        vec3 alb = vA*vA*mix(.38 + 1.05*height, .85 + .3*t.a, sandy*.8);
        float ao = clamp(vX.x, 0., 1.), cav = mix(1., smoothstep(.05,.55,height), .55*(1.-sandy));
        vec3 L = vL*vL*4.; L *= (.72 + .28*N.y + .25*dn.x) * mix(.45,1.,ao) * cav;
        L += sunLight(vW, vX.y, max(dot(N,uSunDir),0.));
        L += torch(vW, N) * mix(.5,1.,ao) * cav * 3.2;
        vec3 col = alb*L;
        // living veins breathe slowly through the rock
        float pulse = .55 + .45*sin(uTime*.7 + vW.x*.35 + vW.z*.27 + vW.y*.5), g = vX.z*smoothstep(.35,.75,height + vX.z*.35);
        vec3 gc = vX.w < 2.5 ? vec3(.40,.16,1.) : mix(vec3(.02,.85,.72), vec3(.75,.10,.95), smoothstep(-.3,.6, sin(vW.x*.13 + 1.)*sin(vW.z*.11)));
        col += gc*g*pulse*1.1*uGlow; ${shine}
        col = applyWater(col, vW);
        gl_FragColor = vec4(finish(col), 1.);
      }`,
  });
}
export function chunk(c, view, mat) {
  const g = new THREE.BufferGeometry(), at = (name, T, off, norm) => g.setAttribute(name, new THREE.BufferAttribute(view(T, off, c.nv*4), 4, norm));
  at('aPos', Uint16Array, c.pos, true); at('aNrm', Int8Array, c.nrm, true); at('aAlb', Uint8Array, c.alb, true); at('aLit', Uint8Array, c.lit, true);
  g.setIndex(new THREE.BufferAttribute(view(Uint16Array, c.idx, c.ni), 1));
  const lo = new THREE.Vector3(...c.lo), hi = new THREE.Vector3(...c.hi), mid = lo.clone().add(hi).multiplyScalar(.5);
  g.boundingSphere = new THREE.Sphere(mid.clone().sub(lo).divideScalar(c.sz), hi.distanceTo(lo)/2/c.sz);
  const m = new THREE.Mesh(g, mat); m.position.copy(lo); m.scale.setScalar(c.sz); m.updateMatrixWorld(); m.matrixAutoUpdate = false;
  m.userData.cull = { c: mid, r: hi.distanceTo(lo)/2 }; return m;
}

export function buildCave({ head, view }) {
  const group = new THREE.Group(), { n, h, at } = head.vol;
  const t = new THREE.Data3DTexture(view(Uint8Array, at, n[0]*n[1]*n[2]*4), ...n); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  U.uVol.value = t; U.uVolMin.value.set(GRID.min[0]-h/2, GRID.min[1]-h/2, GRID.min[2]-h/2); U.uVolInv.value.set(1/(n[0]*h), 1/(n[1]*h), 1/(n[2]*h));

  const mat = rock(); for (const c of head.chunks) { const m = chunk(c,view,mat); m.userData.cull.chunk = group.children.length; group.add(m); }

  // open water behind everything
  const sea = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), material({ side: THREE.BackSide, depthWrite: false,
    vertex: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix*viewMatrix*vec4(position*300. + cameraPosition, 1.); gl_Position = p.xyww; }`,
    fragment: `varying vec3 vD; void main() { vec3 d = normalize(vD); vec3 c; if (cameraPosition.y > 0.) { c = skyCol(normalize(vec3(d.x,max(d.y,.0),d.z))); float az = atan(d.x,d.z), h = .035*texture2D(uDetail,vec2(az*.35,.2)).b*smoothstep(.35,.6,texture2D(uDetail,vec2(az*.11,.7)).b); if (d.y < h) c = dusky(mix(vec3(.16,.34,.42), vec3(.62,.86,1.05), .55)*2.6); c = mix(c, dusky(mix(vec3(1.9,2.6,3.2), vec3(.03,.32,.55), smoothstep(.0,.07,-d.y))), smoothstep(0.,.003,-d.y)); } else c = distance_(d); gl_FragColor = vec4(finish(c),1.); }` }));
  sea.frustumCulled = false; sea.renderOrder = 5; group.add(sea);

  // the surface, seen from below: Snell's window onto the sky, a dark mirror outside it
  const surf = material({ side: THREE.DoubleSide, transparent: true,
    vertex: `varying vec3 vW; void main() { vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragment: /* glsl */`varying vec3 vW;
      void main() {
        ${CAVES ? 'if (vW.x < 9. && vW.z < 97.) discard;' : ''}
        vec2 q = vW.xz; float t = uTime;
        if (cameraPosition.y > 0.) {                      // from the air: clear at your feet, sky towards the horizon
          float far = distance(vW,cameraPosition), soft = 1./(1.+far*.05); vec2 r = (texture2D(uDetail, q*.05 + t*.012).rg + texture2D(uDetail, q*.083 - vec2(t*.014,-t*.010)).gr - 1.)*soft; r += .02*soft*vec2(cos(q.x*1.7+t*1.4+q.y*.6), cos(q.y*1.5-t*1.2+q.x*.5));
          vec3 n = normalize(vec3(r.x*.30,1.,r.y*.30)), v = normalize(vW-cameraPosition), h = reflect(v,n); h.y = abs(h.y); float F = .03 + .97*pow(1.-max(dot(-v,n),0.),4.5);
          vec3 c = skyCol(h); float a = clamp(F + smoothstep(12.,60.,far)*.9, 0., 1.); c = mix(c, vec3(.05,.50,.80)+c*.25, smoothstep(12.,60.,far)*(1.-F)); c = mix(c, dusky(vec3(1.9,2.6,3.2)), 1.-exp(-far*.0035));
          gl_FragColor = vec4(finish(c), a); return; }
        vec2 r = texture2D(uDetail, q*.028 + t*.006).rg + texture2D(uDetail, q*.041 - vec2(t*.008,-t*.005)).gr - 1.;
        r += .035*vec2(cos(q.x*.9 + t*1.1 + q.y*.4), cos(q.y*.8 - t*.9 + q.x*.3));
        vec3 n = normalize(vec3(r.x*.20, -1., r.y*.20)), v = normalize(vW - cameraPosition), o = refract(v, n, 1.333);
        vec3 mirror = vol(vW + reflect(v,n)*7.).rgb*vec3(.3,.62,.75), col = mirror;
        if (dot(o,o) > .1) {
          o = normalize(o); float up = max(o.y,0.), c = max(dot(o, normalize(uSunDir + vec3(0.,.2,0.))),0.);
          vec3 sky = mix(vec3(1.35,1.75,1.8), vec3(.34,.95,1.75), pow(up,.6));
          float leaf = texture2D(uDetail, vec2(atan(o.x,o.z)*.55, up*.9)).b, tree = smoothstep(.62,.36, up + (leaf-.5)*.45);
          sky = mix(sky, vec3(.05,.17,.05)*(.5+leaf*1.6), tree);
          ${TREES ? `if (distance(q,vec2(${surfacePoint(SHAFTS[1])[0].toFixed(2)},${surfacePoint(SHAFTS[1])[2].toFixed(2)})) < 16.) {      // the great tree, seen through the water (src/tree.js)
            vec3 w = refract(v,normalize(vec3(r.x*.05,-1.,r.y*.05)),1.333); vec2 k = q+w.xz/max(w.y,.12)*6.5, g = vec2(.01,.008)*sin(t*.6+k.yx), m = vec2(${surfacePoint(SHAFTS[1])[0].toFixed(2)},${surfacePoint(SHAFTS[1])[2].toFixed(2)}-3.);
            float a = texture2D(uDetail,k*.022+g*.5).r, b = texture2D(uDetail,k*.075-g*.6).g, cover = smoothstep(.34,.53,a*.6+b*.4)*smoothstep(15.,9.,distance(k,m));
            sky = mix(sky, mix(vec3(.012,.055,.012),vec3(.16,.42,.05),smoothstep(.4,.75,b)), cover*.95); c *= 1.-cover*.35; }` : ''}
          if (uDusk > 0.) { sky = mix(sky,skyCol(o)*.20,uDusk); c *= 1.-uDusk*.9; }
          sky += vec3(1.,.93,.75)*(pow(c,700.)*40. + pow(c,40.)*1.4 + pow(c,7.)*.35);
          float F = pow(1. - clamp(dot(o,-n),0.,1.), 4.);
          col = mix(sky*1.35, mirror, F);
        }
        gl_FragColor = vec4(finish(applyWater(col, vW)), 1.);
      }` });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(700,400,1,1).rotateX(Math.PI/2), surf); m.position.set(33,0,267); m.renderOrder = 10; group.add(m); }
  if (CAVES) {                                         // still black water in the grotto, holding a reflection of its glow-worms
    const { c, r } = SECRET.grotto, m = new THREE.Mesh(new THREE.CircleGeometry(r[0]+2.5, 48).rotateX(Math.PI/2), material({ side: THREE.DoubleSide, transparent: true,
      vertex: `varying vec3 vW; void main() { vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragment: /* glsl */`varying vec3 vW;
        vec3 worms(vec3 d) { vec2 q = d.xz/(abs(d.y)+.35)*7., i = floor(q), f = fract(q)-.5; float h = fract(sin(dot(i,vec2(127.1,311.7)))*43758.5), k = fract(h*57.3); vec2 o = vec2(h,k)*.6-.3;
          return vec3(.30,.75,1.)*step(.55,h)*exp(-dot(f-o,f-o)*60.)*(.5+.5*sin(uTime*(.5+k)+h*40.))*smoothstep(.05,.4,abs(d.y)); }
        // the water lights up where a hand stirs it
        vec3 stir(vec4 h) { float d = distance(vW.xz,h.xz), k = exp(-d*d*2.2)*(.35+.65*pow(.5+.5*sin(d*17.-uTime*7.),2.)); return vec3(.12,.75,1.)*k*smoothstep(.5,.1,abs(h.y))*clamp(h.w*2.2,.12,1.6); }
        void main() { float t = uTime; vec2 q = vW.xz, r = texture2D(uDetail, q*.05 + t*.006).rg + texture2D(uDetail, q*.083 - vec2(t*.007,-t*.005)).gr - 1.;
          bool dry = cameraPosition.y > 0.; vec3 n = vec3(r.x*.05, dry ? 1. : -1., r.y*.05), v = normalize(vW-cameraPosition); n = normalize(n); vec3 h = reflect(v,n); float F = .05 + .95*pow(1.-max(dot(-v,n),0.),4.5);
          if (dry) { vec3 s = (stir(uHandA)+stir(uHandB))*uGlow, c = vol(vW+vec3(h.x,abs(h.y),h.z)*3.).rgb*.5 + worms(h)*1.6*uGlow + s*2.; gl_FragColor = vec4(finish(c), clamp(F+.18+s.b,0.,1.)); return; }
          vec3 o = refract(v,n,1.333), mirror = vol(vW+h*4.).rgb*vec3(.3,.62,.75), c = dot(o,o) > .1 ? mix(vol(vW+vec3(0.,2.,0.)).rgb*.6 + worms(normalize(o))*2.2*uGlow, mirror, pow(1.-clamp(dot(normalize(o),-n),0.,1.),4.)) : mirror; c += (stir(uHandA)+stir(uHandB))*uGlow;
          gl_FragColor = vec4(finish(applyWater(c,vW)),1.); }` })); m.position.set(c[0],0,c[2]); m.renderOrder = 10; m.userData.cull = { c: new THREE.Vector3(...c), r: r[0]+2.5 }; group.add(m); }
  for (const s of SHAFTS) { const p = surfacePoint(s), m = new THREE.Mesh(new THREE.CircleGeometry(s.r + (s === SHAFTS[1] && TREES ? 6 : s === SHAFTS[4] && COURTS ? 4.6 : s.zone ? 2 : 7), 40).rotateX(Math.PI/2), surf); m.position.set(p[0], 0, p[2]); m.renderOrder = 10; group.add(m); }
  const sdf = makeSDF(head.sdf.n, view(Int8Array, head.sdf.at, head.sdf.n[0]*head.sdf.n[1]*head.sdf.n[2])); return { group, sdf };
}

// Distance-to-rock lookup (metres, positive in water): used for collision, fauna and shafts.
function makeSDF([nx, ny, nz], D) {
  const c = (v, m) => v < 0 ? 0 : v > m ? m : v;
  const f = (x, y, z) => { x = c(x-GRID.min[0], nx-1.001); y = c(y-GRID.min[1], ny-1.001); z = c(z-GRID.min[2], nz-1.001);
    const i = x|0, j = y|0, k = z|0, o = i+j*nx+k*nx*ny, s = nx*ny; x -= i; y -= j; z -= k; const L = (a,b,t) => a+(b-a)*t;
    return L(L(L(D[o],D[o+1],x), L(D[o+nx],D[o+nx+1],x), y), L(L(D[o+s],D[o+s+1],x), L(D[o+s+nx],D[o+s+nx+1],x), y), z)/12; };
  const grad = (p, out) => out.set(f(p.x+.5,p.y,p.z)-f(p.x-.5,p.y,p.z), f(p.x,p.y+.5,p.z)-f(p.x,p.y-.5,p.z), f(p.x,p.y,p.z+.5)-f(p.x,p.y,p.z-.5));
  const at = (x, y, z) => x-GRID.min[0]+(y-GRID.min[1])*nx+(z-GRID.min[2])*nx*ny;
  return { D, cell: at, at: p => f(p.x, p.y, p.z), f, grad, push(p, r) { const g = new THREE.Vector3(); for (let i = 0; i < 24; i++) { const d = f(p.x,p.y,p.z); if (d >= r) break; grad(p,g); if (g.lengthSq() < 1e-6) break; p.addScaledVector(g.normalize(), Math.min(.5, r-d+.02)); } return p; } };
}
