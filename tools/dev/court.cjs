// The courtyard above the Drowned Temple: up the steps in every direction, columns and wall stop you, the edge holds you, the sundial brings evening and day, and the five lanterns fly.
// Use: a server on port 8080 (or PORT), then: node tools/dev/court.cjs [lite]
const { chromium } = require('playwright'), url = `http://localhost:${process.env.PORT ?? 8080}/?${process.argv[2] === 'lite' ? 'lite&' : ''}pos=83.5,-3,29.7`;
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 200 } }); let bad = 0; p.on('pageerror',e => { bad++; console.log('ERROR',e.message); });
  await p.goto(url); await p.waitForFunction('window.__game',null,{ timeout: 90000 });
  const out = await p.evaluate(async () => {
    const g = __game, P = g.player, C = g.court, L = g.yard, X = 83.52, Z = 29.68, V = P.head.constructor, R = [], ok = (n, v, more = '') => R.push(`${v ? 'ok  ' : 'FAIL'} ${n} ${more}`); g.renderer.setAnimationLoop(null); P.land = L;
    const at = () => `(${(P.head.x-X).toFixed(1)}, ${P.head.y.toFixed(2)}, ${(P.head.z-Z).toFixed(1)})`, run = (s, hands) => { for (let i = 0; i < s*60; i++) { P.update(1/60); C.update(1/60,P.head,P.fwd,hands ?? null,P); } }, FAR = new V(0,-999,0);
    const put = (x, y, z, ashore = false) => { P.head.set(X+x,y,Z+z); P.vel.set(0,0,0); P.ashore = ashore; P.wading = false; P.leaning = 0; P.keys = {}; P.drift = false; P.place = false; }, to = (x, z, s) => { P.yaw = Math.atan2(-(x+X-P.head.x),-(z+Z-P.head.z)); P.pitch = 0; P.keys.KeyW = true; run(s); P.keys = {}; };
    let out = 0, top = 0; for (let k = 0; k < 12; k++) { const a = k/12*6.283+.1; put(0,-3,0); P.pitch = 1.3; P.keys.KeyW = true; run(3); P.keys = {}; to(Math.cos(a)*9,Math.sin(a)*9,9); if (P.ashore) out++; else R.push(`     stuck towards ${k}: ${at()}`); if (Math.abs(P.head.y-1.9) < .12) top++; }
    ok('up the steps in every direction',out === 12,`${out} of 12`); ok('standing on the paving at the top',top === 12,`${top} of 12`);
    let far = 0, near = 9; put(8.6,1.9,2,true); for (let k = 0; k < 10; k++) { const a = k*.63; to(Math.cos(a)*30,Math.sin(a)*30,5); far = Math.max(far,Math.hypot(P.head.x-X,P.head.z-Z)); for (const [x,z,r] of L.posts) near = Math.min(near,Math.hypot(P.head.x-X-x,P.head.z-Z-z)-r); } ok('the wall stops you',far < 12.5,far.toFixed(2)); ok('columns are solid',near > .25,near.toFixed(2));
    C.reset(); C.update(1/60,P.head,P.fwd,[FAR,FAR],P);      // the sundial
    const D = C.DIAL, hand = [new V(X+D.x+.4,1.4,Z+D.z),FAR]; put(D.x+1.1,1.9,D.z,true); run(.2,hand); run(4,hand); const mid = C.dusk; run(7,hand); ok('a hand on the sundial brings evening, once',mid > .2 && mid < .7 && C.dusk === 1,`${mid.toFixed(2)}, then ${C.dusk.toFixed(2)}`);
    P.aim = null; ok('the lanterns wait for a touch',C.flown === 0); let n = 0, slip = 0; for (let i = 0; i < 5; i++) { const [x,z] = C.STANDS[i], r = Math.hypot(x,z), k = (r-.95)/r; put(x*k,1.9,z*k,true); ok(`stand ${i+1}: dry ground beside it`,L.height(P.head.x,P.head.z) > L.DRY && L.free(P.head.x,P.head.z)); run(.3,[new V(X+x*.98,1.35,Z+z*.98),FAR]); run(.4); if (!P.ashore) slip++; n = C.flown; } ok('each coloured lantern flies when touched',n === 5,String(n)); ok('without slipping in',!slip);
    run(3); put(D.x+1.1,1.9,D.z,true); run(.2,[FAR,FAR]); run(.2,hand); run(8,[FAR,FAR]); ok('touching it again brings the day back',C.dusk === 0 && C.flown === 0,C.dusk.toFixed(2));
    C.reset(); run(.1,[FAR,FAR]);      // without hands: walk up to it
    put(D.x-2.2,1.9,D.z+.2,true); to(D.x,D.z,3); ok('without hands: walk up to the sundial',C.dusk > .05,C.dusk.toFixed(2)); run(9); P.keys = {}; ok('and it stays evening',C.dusk === 1);
    { const [x,z] = C.STANDS[0], r = Math.hypot(x,z), k = (r-1.6)/r; put(x*k,1.9,z*k,true); to(x,z,2); ok('without hands: walk up to a lantern',C.flown === 1); }
    // leaning out, and back in on purpose
    put(0,1.9,7.45,true); run(.3); const y = P.head.y; P.head.z -= .5; run(.5); ok('leaning out keeps your height',P.ashore && Math.abs(P.head.y-y) < .12,(P.head.y-y).toFixed(2)); to(0,0,.9); ok('a short push at the edge does not take you in',P.ashore && P.head.y > 1.3,at());
    P.yaw = 0; P.keys.KeyW = true; for (let i = 0; i < 900 && P.ashore; i++) run(1/60); run(.8); P.pitch = -1.2; run(4); P.keys = {}; ok('walking on takes you in, and down',!P.ashore && P.head.y < -2,at());
    C.update(1/60,new V(0,-10,0),P.fwd,null,P); ok('evening stays here',g.U.uDusk.value === 0); C.reset(); ok('starting over brings the day',C.dusk === 0); return R; });
  console.log(out.join('\n')); await b.close(); process.exit(bad || out.some(l => l.startsWith('FAIL')) ? 1 : 0);
})().catch(e => { console.log('FAIL',e.message); process.exit(1); });
