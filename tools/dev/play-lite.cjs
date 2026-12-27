const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:320,height:200}});const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,300))});p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8080/?lite');await p.waitForFunction('window.__game',null,{timeout:40000});await p.click('#swim');
console.log(JSON.stringify(await p.evaluate(()=>{const g=__game,P=g.player,s=P.sdf;g.renderer.setAnimationLoop(null);const out={};
 let m=9,at;for(let i=0;i<2000;i++){const q=P.curve.getPointAt(i/2000),d=s.at(q);if(d<m){m=d;at=q.toArray().map(v=>+v.toFixed(1))}}out.routeMinClearance=[+m.toFixed(2),at];
 // reachability: flood fill of diver-sized space from the start
 const key=(x,y,z)=>x+','+y+','+z,seen=new Set([key(0,-7,11)]),Q=[[0,-7,11]];while(Q.length){const [x,y,z]=Q.pop();for(const [a,b,c] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const n=[x+a,y+b,z+c],k=key(...n);if(seen.has(k)||n[1]>-1||n[2]>98||s.f(...n)<.75)continue;seen.add(k);Q.push(n)}}
 out.pearls=g.pearls.items.map(q=>{let b=9;for(let x=-2;x<3;x++)for(let y=-2;y<3;y++)for(let z=-2;z<3;z++){const n=[Math.round(q.home.x)+x,Math.round(q.home.y)+y,Math.round(q.home.z)+z];if(seen.has(key(...n)))b=Math.min(b,Math.hypot(n[0]-q.home.x,n[1]-q.home.y,n[2]-q.home.z))}return +b.toFixed(2)});
 // full drift loop
 P.head.set(0,-10,6);P.setDrift(true);let t=0,u=P.u,laps=0,minD=9,stuck=0,last=P.head.clone();for(let i=0;i<9000&&laps<1;i++){t+=.05;P.update(.05,t);minD=Math.min(minD,s.at(P.head));if(P.u<u-.5)laps++;u=P.u;if(i%100===99){if(P.head.distanceTo(last)<1)stuck++;last.copy(P.head)}}out.drift={laps,secs:+t.toFixed(0),minD:+minD.toFixed(2),stuck};
 // hostile swimming: random headings at sprint, must never end inside rock
 P.setDrift(false);let worst=9;P.keys.KeyW=P.keys.ShiftLeft=true;for(let i=0;i<12000;i++){if(i%40===0){P.yaw=Math.random()*6.28;P.pitch=(Math.random()-.5)*2.6}if(i%1500===0)P.head.copy(P.curve.getPointAt(Math.random()));t+=.03;P.update(.03,t);if(i%1500>10)worst=Math.min(worst,s.at(P.head))}out.randomSwimWorst=+worst.toFixed(2);P.keys={};
 for(const q of g.pearls.items)g.collect(q);out.found=g.found;return out})));console.log('errors',errs.length,errs.slice(0,3));await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
