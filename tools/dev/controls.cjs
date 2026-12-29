const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:640,height:320}});const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,400))});p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript({path:'npm/node_modules/iwer/build/iwer.min.js'});await p.addInitScript(()=>{const d=window.__xr=new IWER.XRDevice(IWER.metaQuest3);d.stereoEnabled=true;d.installRuntime({forceInstall:true});});
await p.goto('http://localhost:8080/');await p.waitForFunction('window.__game',null,{timeout:40000});await p.waitForTimeout(300);
await p.waitForFunction('!document.getElementById("vr").disabled',null,{timeout:60000});console.log('vr button:',await p.textContent('#vr'));await p.evaluate(()=>document.querySelector('#vr').click());await p.waitForFunction('__game.renderer.xr.isPresenting&&!__game.player.place',null,{timeout:20000});
const st=()=>p.evaluate(()=>({head:__game.player.head.toArray().map(v=>+v.toFixed(2)),rigY:+__game.player.rig.rotation.y.toFixed(2),torch:__game.player.torch,drift:__game.player.drift,err:document.getElementById('error').textContent}));
const wait=n=>p.evaluate(n=>new Promise(r=>{const t=__game.U.uTime.value;const i=setInterval(()=>{if(__game.U.uTime.value-t>n){clearInterval(i);r()}},20)}),n);
console.log('start',await st());
await p.evaluate(()=>{__xr.controllers.right.position.set(.25,1.35,-.35);__xr.controllers.left.position.set(-.2,1.45,-.4)});
await p.evaluate(()=>__xr.controllers.left.updateAxes('thumbstick',0,-1));await wait(.5);await p.evaluate(()=>__xr.controllers.left.updateAxes('thumbstick',0,0));console.log('left stick fwd',await st());
await p.evaluate(()=>__xr.controllers.right.updateButtonValue('trigger',1));await wait(.4);await p.evaluate(()=>__xr.controllers.right.updateButtonValue('trigger',0));console.log('trigger glide',await st());
await p.evaluate(()=>__xr.controllers.right.updateAxes('thumbstick',1,0));await wait(.15);await p.evaluate(()=>__xr.controllers.right.updateAxes('thumbstick',0,0));console.log('snap turn',await st());
for(const k of ['b-button','a-button']){await p.evaluate(k=>__xr.controllers.right.updateButtonValue(k,1),k);await wait(.1);await p.evaluate(k=>__xr.controllers.right.updateButtonValue(k,0),k);await wait(.1);console.log(k,await st())}
await p.evaluate(()=>__xr.controllers.right.updateButtonValue('b-button',1));await wait(.1);
await p.evaluate(()=>{const g=__game.player;g.drift=false;__xr.controllers.right.updateButtonValue('squeeze',1)});const v0=await p.evaluate(()=>__game.player.vel.toArray());for(let i=0;i<4;i++){await p.evaluate(i=>__xr.controllers.right.position.set(.25,1.35,-.5+i*.12),i);await wait(.05)}console.log('stroke vel',v0.map(v=>v.toFixed(2)),(await p.evaluate(()=>__game.player.vel.toArray())).map(v=>v.toFixed(2)));
await p.screenshot({path:'xr.png',timeout:30000});console.log('errors',errs.length,errs.slice(0,3));await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
