// The great tree above the Cathedral of Stone: come ashore, walk, be stopped by trunk and cliff, step by pointing, open the flowers, go back in and dive.
// Use: a server on port 8080 (or PORT), then: node tools/dev/tree.cjs [lite]
const { chromium } = require('playwright'), url = `http://localhost:${process.env.PORT ?? 8080}/?${process.argv[2] === 'lite' ? 'lite&' : ''}pos=25.2,-3,-56.6`;
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 200 } }); let bad = 0; p.on('pageerror',e => { bad++; console.log('ERROR',e.message); });
  await p.goto(url); await p.waitForFunction('window.__game',null,{ timeout: 90000 });
  const out = await p.evaluate(async () => {
    const g = __game, P = g.player, X = 25.2, Z = -56.6, L = g.land, T = g.tree, V = P.head.constructor, R = [], ok = (n, v, more = '') => R.push(`${v ? 'ok  ' : 'FAIL'} ${n} ${more}`);
    g.renderer.setAnimationLoop(null); const at = () => `(${(P.head.x-X).toFixed(1)}, ${P.head.y.toFixed(2)}, ${(P.head.z-Z).toFixed(1)})`;
    const run = (s, each) => { for (let i = 0; i < s*60; i++) { P.update(1/60); T.update(1/60,P.head,P.fwd,each?.hands ?? null,P); each?.(i); } };
    const to = (x, z, s) => { P.yaw = Math.atan2(-(x+X-P.head.x),-(z+Z-P.head.z)); P.pitch = 0; P.keys.KeyW = true; run(s); P.keys.KeyW = false; };
    const put = (x, y, z) => { P.head.set(X+x,y,Z+z); P.vel.set(0,0,0); P.ashore = false; P.keys = {}; P.drift = false; };
    // up and out, all the way round
    let low = 9, out = 0; for (let k = 0; k < 8; k++) { const a = k*Math.PI/4+.2; put(0,-3,0); P.pitch = 1.3; P.keys.KeyE = P.keys.Space = true; run(3); P.keys = {}; const up = P.head.y; to(Math.cos(a)*9,Math.sin(a)*9,11); if (P.ashore) out++; else R.push(`     stuck towards ${k}: ${at()}, came up to ${up.toFixed(2)}`); low = Math.min(low,up); }
    ok('the head comes out of the water',low > .1,low.toFixed(2)); ok('ashore in every direction',out === 8,`${out} of 8`);
    put(0,.4,0); to(0,9,11); const eye = P.head.y-L.height(P.head.x,P.head.z); ok('eyes at standing height',Math.abs(eye-1.6) < .08,eye.toFixed(2));
    let far = 0, in_ = 9; for (let k = 0; k < 8; k++) { to(Math.cos(k*.785)*30,Math.sin(k*.785)*30,k ? 14 : 8); far = Math.max(far,Math.hypot(P.head.x-X,P.head.z-Z)); } ok('the cliff stops you',far < 13.6,far.toFixed(1));
    put(5.5,1.9,-8.1); P.ashore = true; P.wading = false; to(-.5,-8.1,6); in_ = Math.hypot(P.head.x-X+.5,P.head.z-Z+8.1); ok('the trunk stops you',in_ > 1.9,in_.toFixed(2));
    // pace
    put(6,1.9,6); run(1); const a = P.head.clone(); P.yaw = .8; P.keys.KeyW = true; run(1); P.keys = {}; const v = Math.hypot(P.head.x-a.x,P.head.z-a.z); ok('a calm pace',v > .5 && v < 1.6,`${v.toFixed(2)} m/s`);
    // the current has to wait
    ok('no drifting on land',(() => { P.on.drift?.(); return !P.drift; })());
    // stepping to a place
    put(0,.4,0); to(7,6,9); P.hop = { to: new V(X-7,0,Z+4), t: 0 }; run(1); ok('a step lands where it was shown',Math.hypot(P.head.x-X+7,P.head.z-Z-4) < .1 && P.blink === 0,at());
    // back into the water
    P.yaw = Math.atan2(-(X-P.head.x),-(Z-P.head.z)); P.pitch = 0; P.keys.KeyW = true; for (let i = 0; i < 600 && P.ashore; i++) run(1/60); run(.6); const wet = !P.ashore; P.pitch = -1.2; P.keys.KeyW = true; run(4); P.keys = {}; ok('back in and down',wet && P.head.y < -2,at());
    // the flowers
    put(0,.4,0); let opened = 0; for (let f = 0; f < 5; f++) { const r = T.roots.find(r => r.f === f && r.low < 1.6), l = r.line(1.7), h = new V(X+l[0],1.7,Z+l[2]), hands = () => {}; hands.hands = [h,new V(0,-999,0)]; run(.2,hands); if (T.wake[f].w >= 0) opened++; } ok('all five families open',opened === 5,String(opened)); run(6); ok('the tree wakes',T.awake);
    // every family from dry ground, without slipping in
    T.reset(); const dry = f => T.roots.filter(r => r.f === f && r.low > 0).map(r => { const l = r.line(1.5), d = Math.hypot(l[0],l[2]); for (const out of [.5,.3,0,-.3]) for (const side of [0,.35,-.35]) { const x = l[0]*(1+out/d)-l[2]*side/d, z = l[2]*(1+out/d)+l[0]*side/d; if (L.height(X+x,Z+z) > 0 && L.free(X+x,Z+z)) return [x,z,l]; } }).filter(Boolean); const spots = [0,1,2,3,4].map(dry); ok('each family has roots to touch from dry ground',spots.every(s => s.length > 1),spots.map(s => s.length).join());
    let slipped = 0, got = 0; for (let f = 0; f < 5; f++) { const [x,z,l] = spots[f][0], h = new V(X+l[0]+.2,1.45,Z+l[2]+.15), hands = () => {}; hands.hands = [h,new V(0,-999,0)]; put(x,L.height(X+x,Z+z)+1.6,z); P.ashore = true; P.wading = false; run(.2,hands); P.yaw = Math.atan2(x,z); P.keys.KeyW = true; run(.9); P.keys = {}; const e = P.head.y; run(.5); if (!P.ashore || e < 1.3) slipped++; if (T.wake[f].w >= 0) got++; } ok('and touching them does not tip you in',slipped === 0 && got === 5,`${slipped} slipped, ${got} woke`);
    { const [x,z] = spots[1][0], d = Math.hypot(x,z), s = L.shore(Math.atan2(z,x)); put(x/d*(s+.1),1.6,z/d*(s+.1)); P.ashore = true; P.wading = false; run(.3); const y = P.head.y; P.head.x -= x/d*.5; P.head.z -= z/d*.5; run(.5); ok('leaning out over the water keeps your height',P.ashore && Math.abs(P.head.y-y) < .1,(P.head.y-y).toFixed(2)); }
    T.reset(); { const h = new V(X-.5,1.3,Z-8.1+1.7), hands = () => {}; hands.hands = [h,new V(0,-999,0)]; put(-.5,1.9,-5.9); P.ashore = true; P.wading = false; run(3,hands); const n = T.wake.filter(w => w.w >= 0).length; ok('the trunk wakes one family for each touch',n === 1,String(n)); }
    T.reset(); ok('starting over shuts them',!T.awake && T.wake.every(w => w.w < 0));
    // elsewhere
    put(0,-3,0); P.head.set(10.9,-2,-42.4); P.pitch = 1.3; P.keys.KeyW = true; run(3); P.keys = {}; ok('the small opening is still shut',P.head.y < -.4,P.head.y.toFixed(2)); return R; });
  console.log(out.join('\n')); await b.close(); process.exit(bad || out.some(l => l.startsWith('FAIL')) ? 1 : 0);
})().catch(e => { console.log('FAIL',e.message); process.exit(1); });
