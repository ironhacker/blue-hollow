import * as THREE from 'three';
import { ZONES, CAVES, zoneWeights, secretness } from './world.js';
import { U } from './shaders.js';
import { causticTexture, detailTexture } from './textures.js';
import { loadCave, buildCave, makeVisibility } from './cave.js';
import { buildMermaids } from './mermaids.js';
import { buildScenery, POINT_SCALE } from './scenery.js';
import { buildFish, buildJellies, buildSwimmers } from './fauna.js';
import { buildShafts, buildDust, buildBubbles, buildPearls, buildBeam, buildVignette } from './effects.js';
import { Player } from './player.js';
import { buildHiddenCaves } from './caves.js';
import { buildBook, buildSpotter, CREATURES, TREASURES, TORCHES } from './book.js';
import { buildTrail, buildDolphinFriend, buildRide } from './friends.js';
import { APP, openApp } from './app.js';
import * as audio from './audio.js';

const $ = id => document.getElementById(id), params = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(innerWidth, innerHeight); renderer.setClearColor(0x01141f);
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(.7); document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, innerWidth/innerHeight, .08, 400);
addEventListener('resize', () => { if (renderer.xr.isPresenting) return; camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// Quality levels, best first. Older headsets start lower; anything that misses frames steps down.
const LEVELS = [
  { fine: 1, lite: 0, far: 74, rays: 1, dust: 1500, fov: .7 }, { fine: 0, lite: 0, far: 64, rays: .7, dust: 900, fov: 1 },
  { fine: 0, lite: 1, far: 54, rays: .5, dust: 500, fov: 1 }, { fine: 0, lite: 1, far: 42, rays: .3, dust: 250, fov: 1 },
];
const older = /Quest( 2| Pro)?[;)]/.test(navigator.userAgent) || params.has('lite');   // Quest, Quest 2, Quest Pro
const floor = older ? 2 : 0; let level = Math.min(3, Math.max(floor, +(params.get('q') ?? floor) || 0));
renderer.xr.setFramebufferScaleFactor(older ? .85 : 1);

function panel(w, h, px) {                            // a canvas you can hang in the water
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px*h/w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = 50; return { m, c, x: c.getContext('2d'), t };
}

async function main() {
  const lobby = APP ? await openApp(renderer) : null;      // the Quest store app is in VR from the first moment, and loads there
  U.uCaust.value = causticTexture(); U.uDetail.value = detailTexture();
  const data = await loadCave(p => { $('bar').style.transform = `scaleX(${p})`; lobby?.progress(p); }, (CAVES ? 'caves' : 'cave') + (older ? '-lite.dat' : '.dat')), { group, sdf } = buildCave(data); scene.add(group);
  const scenery = buildScenery(data, older), fish = buildFish(sdf, data, older), jellies = buildJellies(sdf), swim = buildSwimmers(sdf, older), shafts = buildShafts(sdf), dust = buildDust(), bubbles = buildBubbles(), pearls = buildPearls(data.head.pearls, sdf), beam = buildBeam(), vig = buildVignette();
  scene.add(scenery, fish, jellies, swim.group, shafts, dust, bubbles.mesh, pearls.group, beam); camera.add(vig.mesh);
  const lair = CAVES && buildHiddenCaves(sdf, older); if (lair) scene.add(lair);
  const cullable = []; scene.traverse(o => { if (o.userData.cull) cullable.push(o); }); const look = makeVisibility(data,cullable);
  const player = new Player(renderer, scene, camera, lair ? lair.userData.solid : sdf); if (older) player.turnMax = .79;   // 45 degrees a second; 70 on Quest 3
  const mermaid = buildMermaids(sdf, player.curve, () => audio.siren(ZONES[Math.max(0,zone)].chord), p => bubbles.emit(p,3,.12), older); scene.add(mermaid.mesh);

  const trail = buildTrail(), friend = buildDolphinFriend(sdf, older), ride = buildRide(older), spotter = buildSpotter({ sdf, swim, fish, jellies, scenery, mermaid }); scene.add(trail.mesh, friend.group, ride.group);

  // ---------- hand-held kit ----------
  const metal = new THREE.MeshBasicMaterial({ color: 0x1c2f38 }), trim = new THREE.MeshBasicMaterial({ color: 0xe8a33d }), lens = new THREE.MeshBasicMaterial({ color: 0xfff3d0 });
  const lamp = new THREE.Group(), cyl = (r0,r1,h,z,m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,h,20).rotateX(Math.PI/2),m); c.position.z = z; lamp.add(c); }; cyl(.018,.018,.13,.03,metal); cyl(.02,.02,.012,-.03,trim); cyl(.032,.02,.05,-.06,metal); cyl(.028,.028,.004,-.087,lens);
  const wrist = panel(.13,.085,520); wrist.m.position.set(0,.045,.05); wrist.m.rotation.x = -1.0; const title = panel(2.4,.75,1200); title.m.material.depthTest = false; title.m.visible = false;
  const joints = [0,1].map(() => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6), new THREE.MeshBasicMaterial({ color: 0x2b6470 }), 25); m.frustumCulled = false; m.visible = false; player.rig.add(m); return m; });
  player.on.connected = h => { if (h.src.handedness === 'left') h.grip.add(wrist.m); else h.ray.add(lamp); lamp.visible = !player.hands.some(q => q.src?.hand); };

  let zone = -1, found = 0, started = false, finale = 0, titleT = -1, glow = 1, wristT = 0, breathT = 0, birdT = 2, wasAir = false, adapted = false, breathIn = false, whaleT = 40, t = +(params.get('t') || 0);
  function say(big, small) {
    const { x, c, t: tex, m } = title; x.clearRect(0,0,c.width,c.height); x.textAlign = 'center'; x.shadowColor = 'rgba(0,20,35,.9)'; x.shadowBlur = 26; x.fillStyle = '#f2fbff'; x.font = '400 104px Georgia, serif'; x.fillText(big,c.width/2,170); x.fillStyle = '#a9dbe6'; x.font = '400 40px system-ui, sans-serif'; x.fillText(small,c.width/2,250); tex.needsUpdate = true; titleT = 0;
    player.rig.add(m); rigPlace(m,2.6,-.2); $('zone').textContent = big; $('line').textContent = small; $('caption').classList.add('show'); clearTimeout(say.h); say.h = setTimeout(() => $('caption').classList.remove('show'),6500);
  }
  const hud = () => { $('count').textContent = `${found} of ${pearls.items.length} pearls`; $('depth').textContent = `${Math.max(0,-player.head.y).toFixed(0)} m deep`; $('mode').textContent = player.ride ? 'Riding the manta' : player.drift ? 'Drifting with the current' : ''; };
  function drawWrist() {
    const { x, c, t: tex } = wrist, near = pearls.items.filter(p => !p.found).map(p => p.pos.distanceTo(player.head)).sort((a,b) => a-b)[0]; x.clearRect(0,0,c.width,c.height); x.fillStyle = 'rgba(3,24,34,.9)'; x.beginPath(); x.roundRect(4,4,c.width-8,c.height-8,44); x.fill(); x.strokeStyle = '#e8a33d'; x.lineWidth = 6; x.stroke();
    x.textAlign = 'left'; x.fillStyle = '#f2fbff'; x.font = '600 92px system-ui'; x.fillText(player.head.y > 0 ? 'Surface' : `${(-player.head.y).toFixed(1)} m`,38,118); x.font = '400 34px system-ui'; x.fillStyle = '#a9dbe6'; x.fillText(ZONES[Math.max(0,zone)].name,40,172); x.fillStyle = '#ffd48a'; x.fillText(`Pearls ${found}/${pearls.items.length}`,40,236); x.fillStyle = '#a9dbe6'; x.fillText(near ? `Nearest ${near.toFixed(0)} m` : 'All found',40,284); x.textAlign = 'right'; x.fillStyle = '#ffd48a'; x.fillText(`Book ${life.met.length}/${CREATURES.length}`,c.width-38,74); x.fillStyle = '#a9dbe6'; x.font = '400 24px system-ui'; x.fillText('Tap to open',c.width-38,108); x.font = '400 34px system-ui'; x.fillText(player.ride ? 'Manta ride' : player.drift ? 'Drift on' : 'Drift: A',c.width-38,236); x.fillText(player.torch ? 'Torch on' : 'Torch: B',c.width-38,284); x.font = '400 24px system-ui'; x.fillStyle = 'rgba(169,219,230,.7)'; x.fillText(fps ? `${fps} fps, detail ${4-level}/4` : 'measuring speed', c.width-38, 322); tex.needsUpdate = true;
  }
  player.on.torch = () => { player.torch = !player.torch; }; const hidden = () => secretness(player.head.toArray()) > .3, noDrift = () => hidden() && (tell('No current to ride in here. Explore at your own pace'), true);   // the drift and the manta only know the main route
  player.on.drift = () => { if (!player.drift && noDrift()) return; player.setDrift(!player.drift); hud(); }; player.on.driftEnd = hud; player.on.mute = audio.toggleMute; player.on.turnStyle = () => { player.snap = !player.snap; player.turnRate = 0; localStorage.setItem('turn', player.snap ? 'snap' : 'smooth'); say(player.snap ? 'Snap turning' : 'Smooth turning', 'Click the right stick to switch'); }; player.on.recentre = () => { player.head.copy(player.curve.getPointAt(0)); player.vel.set(0,0,0); player.place = true; };
  // pearls stay found between visits; they are remembered by number (two per place, in order)
  const SAVE = 'pearls', keep = () => { try { localStorage.setItem(SAVE, JSON.stringify(pearls.items.filter(p => p.found).map(p => p.i))); } catch { /* private browsing: play on without saving */ } };
  const tally = () => { const all = found === pearls.items.length; $('saved').textContent = found ? (all ? `All ${found} pearls found. The Hollow is awake.` : `Welcome back: ${found} of ${pearls.items.length} pearls found.`) : ''; $('again').hidden = !found; $('again').textContent = 'Hide the pearls again'; sure = false; }; let sure = false;
  try { for (const i of JSON.parse(localStorage.getItem(SAVE)) ?? []) { const p = pearls.items[i]; if (p && !p.found) { p.found = true; p.u.uK.value = 0; p.o.visible = false; found++; } } } catch { /* unreadable save: start fresh */ }
  if (found === pearls.items.length) finale = 1; tally();

  // the creature book: who has been met, the most pearls ever held (hiding them again keeps the treasures), and what is switched on
  const life = { met: [], best: 0, torch: 0, trail: true, dolphin: true }; try { const o = JSON.parse(localStorage.getItem('book')) ?? {}; if (Array.isArray(o.met)) life.met = CREATURES.map(c => c.id).filter(i => o.met.includes(i)); for (const k of ['best','torch']) if (Number.isInteger(o[k]) && o[k] >= 0) life[k] = o[k]; for (const k of ['trail','dolphin']) if (typeof o[k] === 'boolean') life[k] = o[k]; } catch { /* unreadable: start a new book */ }
  life.best = Math.min(pearls.items.length, Math.max(life.best,found)); if (life.torch >= TORCHES.length) life.torch = 0;
  const jot = () => { try { localStorage.setItem('book', JSON.stringify(life)); } catch { /* not saved */ } };
  const book = buildBook(life, { use(what, i) { if (what === 'torch') life.torch = i; else if (what === 'ride') { showBook(false); if (noDrift()) return; player.setDrift(true,true); hud(); audio.sparkle(); } else life[what] = !life[what]; jot(); } }); player.rig.add(book.mesh); $('book').append(book.canvas);
  const slip = panel(.86,.15,1032); slip.m.material.depthTest = false; slip.m.visible = false; player.rig.add(slip.m); const notes = []; let noteT = 0, near = 0, tapped = false;
  const rigPlace = (m, ahead, down) => { const f = player.fwd.clone(); f.y = 0; if (f.lengthSq() < .01) f.set(0,0,-1); const p = player.head.clone().addScaledVector(f.normalize(),ahead); p.y -= down; player.rig.worldToLocal(p); m.position.copy(p); m.rotation.set(0,Math.atan2(-f.x,-f.z)-player.rig.rotation.y,0); };
  // messages stay in front of you: turn away and they glide round to face you again
  const ghost = new THREE.Object3D(); function keepFacing(m, ahead, down, dt) {
    rigPlace(ghost,ahead,down); const p = ghost.position, turn = v => Math.atan2(Math.sin(v),Math.cos(v)), off = turn(ghost.rotation.y-m.rotation.y), far = p.distanceTo(m.position);
    if (Math.abs(off) > .45 || far > ahead*.5) m.userData.gliding = true; if (!m.userData.gliding) return; const k = 1-Math.exp(-dt*6), c = player.rig.worldToLocal(player.head.clone());
    m.rotation.y += off*k; const y = m.position.y+(p.y-m.position.y)*k; m.position.set(c.x-Math.sin(m.rotation.y)*ahead, y, c.z-Math.cos(m.rotation.y)*ahead); if (Math.abs(off) < .03) m.userData.gliding = false;
  }
  function showBook(on) {
    const xr = renderer.xr.isPresenting; book.point(null); book.mesh.visible = on && xr; $('book').hidden = !(on && !xr); if (!on) { player.hands.forEach(h => { h.reading = h.select; h.pressed = h.select; }); return; } book.draw(); if (xr) rigPlace(book.mesh,1.15,.12); else book.canvas.focus(); }
  const reading = () => book.mesh.visible || !$('book').hidden;
  player.on.book = () => started && showBook(!reading());
  const turn = e => { const r = book.canvas.getBoundingClientRect(); return book.point((e.clientX-r.left)/r.width*book.W, (e.clientY-r.top)/r.height*book.H); };
  book.canvas.addEventListener('pointermove', turn); book.canvas.addEventListener('click', e => { if (book.press(turn(e)) === 'close') showBook(false); }); $('book').addEventListener('click', e => { if (e.target === $('book')) showBook(false); }); addEventListener('keydown', e => { if (e.key === 'Escape' && !$('book').hidden) showBook(false); });
  function readBook(dt) {                             // VR: point and press on the page; tap the wrist display to open or close it
    const ray = new THREE.Ray(), q = new THREE.Quaternion(), hit = new THREE.Vector3(), plane = new THREE.Plane(), n = new THREE.Vector3(); let shown = null;
    if (book.mesh.visible) { book.mesh.getWorldQuaternion(q); n.set(0,0,1).applyQuaternion(q); plane.setFromNormalAndCoplanarPoint(n,book.mesh.getWorldPosition(hit)); }
    for (const h of player.hands) { const press = h.select && !h.pressed; h.pressed = h.select; if (!book.mesh.visible || !h.src) { if (!h.select) h.reading = false; continue; }
      h.ray.getWorldPosition(ray.origin); ray.direction.set(0,0,-1).applyQuaternion(h.ray.getWorldQuaternion(q)); const on = ray.intersectPlane(plane,hit) && (book.mesh.worldToLocal(hit), Math.abs(hit.x) < .55 && Math.abs(hit.y) < .44); if (on) h.reading = true; else if (!h.select) h.reading = false; if (!on || (shown && h.src.handedness === 'left')) continue;
      shown = [(hit.x/1.1+.5)*book.W, (.5-hit.y/.88)*book.H]; book.dot.position.set(hit.x,hit.y,.004); if (press) { if (book.press(book.point(...shown)) === 'close') { showBook(false); return; } h.src?.gamepad?.hapticActuators?.[0]?.pulse?.(.3,40); } }
    book.dot.visible = !!shown; if (book.mesh.visible) book.point(...(shown ?? [null]));
    const R = player.source.right, d = R && wrist.m.parent ? R.world.distanceTo(wrist.m.getWorldPosition(hit)) : 9; near = d < .10 && !R.squeeze && R.speed < .8 ? near+dt : 0; if (near > .15 && !tapped) { tapped = true; showBook(!book.mesh.visible); R.src?.gamepad?.hapticActuators?.[0]?.pulse?.(.4,60); } if (d > .17) tapped = false;
  }
  function tell(line) { notes.push(line); }
  function meet(id) { if (life.met.includes(id)) return; const c = CREATURES.find(k => k.id === id); life.met.push(id); jot(); audio.sparkle(); buzz(.3); tell(`${c.name} added to your book: ${life.met.length} of ${CREATURES.length}`); if (book.all()) setTimeout(() => say('Friend of the Hollow','You have met everyone. Open your book for the rainbow torch'),4500); if (reading()) book.draw(); }
  function showNotes(dt, xr) {                        // small slips, one at a time, below the middle of the view
    if (noteT <= 0 && notes.length && titleT < 0) { const s = notes.shift(); noteT = 3.8; const { x, c, t: tex } = slip; x.clearRect(0,0,c.width,c.height); x.fillStyle = 'rgba(3,32,45,.88)'; x.beginPath(); x.roundRect(4,30,c.width-8,c.height-60,60); x.fill(); x.strokeStyle = '#ffd48a'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#f2fbff'; x.textAlign = 'center'; x.font = '500 40px system-ui, sans-serif'; x.fillText(s,c.width/2,c.height/2+14); tex.needsUpdate = true; if (xr) rigPlace(slip.m,1.5,.42); $('toast').textContent = s; }
    if (noteT > 0) noteT -= dt; const a = Math.max(0,Math.min(1,noteT*2,(3.8-noteT)*3)); slip.m.material.opacity = a; slip.m.visible = xr && a > 0; if (slip.m.visible) keepFacing(slip.m,1.5,.42,dt); $('toast').classList.toggle('show',noteT > .4 && !xr);
  }
  const LIGHT = new THREE.Color(), WHITE = new THREE.Color(1,1,1);
  function treasures(dt, xr) {
    const rgb = life.best >= TREASURES[0].pearls ? TORCHES[life.torch] : TORCHES[0]; if (rgb) LIGHT.setRGB(...rgb); else LIGHT.setHSL(t*.06%1,.85,.72); U.uTorchCol.value.set(LIGHT.r,LIGHT.g,LIGHT.b);
    const hands = player.hands.filter(h => h.src).map(h => h.world); trail.mesh.visible = life.trail && life.best >= TREASURES[1].pearls && player.head.y < .2;
    if (trail.mesh.visible && started) trail.update(t, xr ? player.hands.map(h => h.src && h.world.y < -.05 ? h.world : null) : [Vt.set(.35,-.35,-1.1).applyQuaternion(player.quat).add(player.head).clone(), Vt.set(-.35,-.35,-1.1).applyQuaternion(player.quat).add(player.head).clone()]);
    friend.update(dt, started && !hidden() && life.dolphin && life.best >= TREASURES[2].pearls && !player.ride && zone >= 5, player.head, hands, i => { audio.chirp(); buzz(.35); }); ride.update(dt, started && player.ride, player.head);
  }
  $('again').onclick = () => { if (!sure) { sure = true; $('again').textContent = 'Sure? Press again to hide all the pearls'; return; } for (const p of pearls.items) { p.found = false; p.u.uK.value = 1; } found = finale = 0; keep(); tally(); };
  const buzz = s => player.hands.forEach(h => h.src?.gamepad?.hapticActuators?.[0]?.pulse?.(s,120));
  function collect(p) {
    p.found = true; found++; keep(); audio.chime(found-1); if (found > life.best) { life.best = found; jot(); const k = TREASURES.find(q => q.pearls === found); if (k) setTimeout(() => { say(k.name, `${k.line}. Open your book`); if (reading()) book.draw(); }, found === pearls.items.length ? 9500 : 1800); } buzz(.6); bubbles.emit(p.pos,12,.06); hud();
    if (found === pearls.items.length) { finale = 1; setTimeout(() => { say('The Hollow Wakes','Every pearl found. Swim on, and watch it glow'); audio.whale(); },1800); }
  }
  // The Meta menu, or taking the headset off: everything holds still and goes quiet, and the hands are put away, until you are back.
  const pause = on => { audio.hold(on); player.hands.forEach(h => { h.select = h.squeeze = h.pressed = h.reading = false; h.fresh = true; }); };
  function away(session) {
    if (session.visibilityState === 'visible') return false;
    player.hands.forEach(h => { h.ray.visible = h.grip.visible = h.select = h.squeeze = false; h.fresh = true; }); joints.forEach(m => { m.visible = false; }); beam.visible = false; return true;
  }
  function begin() { started = true; player.active = true; document.body.classList.add('playing'); audio.startAudio(); zone = -1; hud(); }

  function setLevel(n) {
    level = n; const L = LEVELS[n]; U.uFine.value = L.fine; U.uLite.value = L.lite; renderer.xr.setFoveation(L.fov); dust.geometry.setDrawRange(0, L.dust);
    for (const m of shafts.children) m.geometry.instanceCount = Math.max(3, Math.round(m.userData.full*L.rays));
  }
  setLevel(level);

  // ---------- frame ----------
  const Vt = new THREE.Vector3(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), rs = new THREE.Vector2(); let last = 0, seen = 0, missed = 0, span = 0, fps = 0, warm = 0, wasXR = false;
  function frame(now) {
    if (renderer.xr.isPresenting && away(renderer.xr.getSession())) { last = now; seen = missed = span = warm = 0; renderer.render(scene,camera); return; }
    // Step by whole display refreshes on the headset's own clock. Timing from when this code happens to run
    // makes steps uneven, which shows up as judder when the whole view turns.
    const xr = renderer.xr.isPresenting, hz = xr ? renderer.xr.getSession()?.frameRate || 72 : 0; if (xr !== wasXR) { wasXR = xr; last = now; seen = missed = span = warm = 0; }
    let raw = Math.max(0, (now-last)/1000); last = now; const beats = Math.max(1, Math.round(raw*hz)); if (xr) raw = beats/hz; const dt = Math.min(raw, .05); t += dt; player.update(dt,t); if (player.recentred && !player.place) { player.recentred = false; if (book.mesh.visible) rigPlace(book.mesh,1.15,.12); } U.uTime.value = t; U.uHead.value.copy(player.head);
    const w = zoneWeights(player.head.toArray()), k = U.uFogK.value.set(0,0,0); w.forEach((a,i) => { k.x += a*ZONES[i].fog[0]; k.y += a*ZONES[i].fog[1]; k.z += a*ZONES[i].fog[2]; });
    const cave = U.uCave.value = CAVES ? w.slice(7).reduce((s,a) => s+a,0) : 0, ex = w.reduce((s,a,i) => s+a*ZONES[i].exposure,0)*(player.head.y > 0 && cave < .5 ? .28 : 1), airy = player.head.y > 0; if (started && airy !== wasAir) { wasAir = airy; audio.setAir(airy, cave > .5); if (!airy) bubbles.emit(player.head,14,.05); } if (airy && cave < .5 && (birdT -= dt) < 0) { birdT = 1.5+Math.random()*4; audio.bird(); } U.uExp.value += (ex-U.uExp.value)*(t < 1 || !started || !adapted ? 1 : Math.min(1, dt*(airy || U.uExp.value < ex*.6 ? 3 : .9)));  // eyes adapt slowly, faster across the surface
    adapted = started;
    U.uHaze.value = w.reduce((s,a,i) => s+a*ZONES[i].haze,0);
    let best = 0; w.forEach((a,i) => { if (a > w[best]) best = i; }); const z = ZONES[best], inside = Math.hypot((player.head.x-z.c[0])/z.r[0],(player.head.y-z.c[1])/z.r[1],(player.head.z-z.c[2])/z.r[2]) < .95;
    if (started && best !== zone && inside) { zone = best; audio.setZone(zone); say(z.name, zone === 3 && !xr ? 'Turn off your torch (F). Let your eyes adjust' : z.line); hud(); }

    const S = player.source, R = xr && S.right, T = U.uTorchPos.value; if (R) { R.ray.getWorldPosition(Vt); R.ray.getWorldQuaternion(Q); U.uTorchDir.value.set(0,0,-1).applyQuaternion(Q); T.x = Vt.x; T.y = Vt.y; T.z = Vt.z; beam.position.copy(Vt); beam.quaternion.copy(Q); }
    else { Vt.set(.28,-.25,.1).applyQuaternion(player.quat).add(player.head); T.x = Vt.x; T.y = Vt.y; T.z = Vt.z; U.uTorchDir.value.copy(player.fwd); beam.position.copy(Vt); beam.quaternion.copy(player.quat); }
    T.w += ((player.torch && started ? 2.6 : 0)-T.w)*Math.min(1,dt*7); if (T.w < .01) T.w = 0; beam.visible = T.w > 0 && !!R && player.head.y < 0; if (T.w > .1) lens.color.copy(LIGHT).lerp(WHITE,.35); else lens.color.setHex(0x20343c);
    player.hands.forEach((h,i) => { const u = [U.uHandA,U.uHandB][i].value; u.set(h.world.x,h.world.y,h.world.z,Math.min(1.4,h.speed)); const jm = joints[i], on = xr && !!h.src?.hand; jm.visible = on; if (on) { let n = 0; for (const j of Object.values(h.hand.joints)) { const r = j.jointRadius || .008; if (n < 25) jm.setMatrixAt(n++, M4.compose(j.position,j.quaternion,Vt.set(r,r,r*1.2))); } jm.count = n; jm.instanceMatrix.needsUpdate = true; } });
    glow += ((finale ? 2.1 : 1)*(player.torch ? .9 : 1.15)-glow)*Math.min(1,dt*.6); U.uGlow.value = glow; dust.userData.u.uBio.value = w[3]+w[2]*.25+finale*.6;

    const range = LEVELS[level].far*(1+w[5]*.27)*(player.head.y > 0 ? 1.3 : 1); U.uFar.value = range; look(player.head); for (const o of cullable) { const { seen, cull, lod } = o.userData, gap = cull.c.distanceTo(player.head)-cull.r, turn = gap+(o.userData.closer ?? 0); o.visible = seen && gap < range*(cull.reach ?? 1); if (lod && o.visible) { const near = o.geometry === lod[0]; if (near ? turn > 2 || level >= (o.userData.nearTo ?? 1) : turn < 0 && level < (o.userData.nearTo ?? 1)) o.geometry = lod[near ? 1 : 0]; } } scenery.userData.touch(dt, started ? player.hands.map(h => h.world) : [], i => { player.hands[i].src?.gamepad?.hapticActuators?.[0]?.pulse?.(.25,60); meet('anem'); }); swim.update(t,player.head,range+10); if (started && (cave < .3 || mermaid.mesh.visible)) mermaid.update(dt,player.head,Vt.set(0,0,-1).applyQuaternion(player.quat));
    if (cave > 0) lair.userData.update(dt,player.head);
    if (started) { spotter.update(dt,player.head,player.fwd,life.met,meet); if (xr) readBook(dt); } showNotes(dt,xr); treasures(dt,xr);
    for (const p of pearls.items) { if (p.found) { const u = p.u.uK; if (u.value > 0) { u.value -= dt*.9; p.u.uC.value.lerp(player.head,dt*2.5); } else p.o.visible = false; continue; } p.pos.y = p.home.y+Math.sin(t*.8+p.i)*.12; p.u.uC.value.copy(p.pos); const d = p.pos.distanceTo(player.head); p.o.visible = d < 55; if (started && (d < 1.25 || player.hands.some(h => h.src && h.world.distanceTo(p.pos) < .4))) collect(p); }
    if (started) { breathT -= dt; if (breathT < 0) { breathIn = !breathIn; if (breathIn) { audio.inhale(); breathT = 2.6; } else { audio.exhale(); if (!wasAir) bubbles.emit(Vt.set(0,-.22,-.22).applyQuaternion(player.quat).add(player.head),9,.05); breathT = 3.6; } } if ((whaleT -= dt) < 0) { whaleT = 50+Math.random()*50; if (w[5] > .2 || finale) audio.whale(); } if ((wristT -= dt) < 0) { wristT = .3; if (xr) drawWrist(); hud(); } }
    bubbles.update(dt,t); if (titleT >= 0) { titleT += dt; const a = Math.min(1,titleT/1.2)*Math.min(1,Math.max(0,(6-titleT)/1.5)); title.m.material.opacity = a; title.m.visible = xr && a > 0; if (title.m.visible) keepFacing(title.m,2.6,-.2,dt); if (titleT > 6) titleT = -1; }
    vig.u.value = xr ? player.artificial*.75 : 0; vig.mesh.visible = xr && vig.u.value > .03;
    renderer.getDrawingBufferSize(rs); const eye = xr ? renderer.xr.getCamera().cameras[0] : null; POINT_SCALE.value = eye ? eye.viewport.w*.5*eye.projectionMatrix.elements[5] : rs.y*.5*camera.projectionMatrix.elements[5];
    // Judge two seconds at a time: if more than 6% of refreshes were missed, drop a level until the next visit. One long stall counts as at most 3.
    if (xr && started && raw < .5 && (warm += raw) > 4) { seen++; missed += Math.min(3, beats-1); span += raw; if (span > 2) { fps = Math.round(seen/span); if (missed/(seen+missed) > .06 && level < 3) { setLevel(level+1); warm = 2.5; } seen = missed = span = 0; } }
    renderer.render(scene,camera);
  }
  renderer.compile(scene,camera); player.setDrift(true);
  if (params.has('pos')) { player.drift = false; player.head.set(...params.get('pos').split(',').map(Number)); [player.yaw,player.pitch] = (params.get('look') || '0,0').split(',').map(Number); if (params.has('dark')) player.torch = false; begin(); }
  if (!lobby) renderer.setAnimationLoop(frame); document.body.classList.add('ready');

  $('swim').onclick = () => { begin(); player.setDrift(false); }; $('tour').onclick = () => { if (hidden()) player.on.recentre(); begin(); player.setDrift(true); hud(); };
  const vr = $('vr'), ok = await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false);
  if (ok) { vr.disabled = false; vr.textContent = 'Enter VR'; } else { vr.hidden = true; $('novr').hidden = false; }
  const kit = { optionalFeatures: ['local-floor','hand-tracking'] };
  function dive(s) {                                  // begin at the Sunwell, in a VR session
    player.setDrift(false); player.head.set(0,-7,11); player.vel.set(0,0,0); player.yaw = 0; player.place = true; begin();
    s.addEventListener('visibilitychange',() => pause(s.visibilityState !== 'visible')); s.addEventListener('end',() => { pause(false); document.body.classList.remove('playing'); showBook(false); tally(); });
    for (const e of ['selectstart','squeezestart']) s.addEventListener(e,audio.wake);      // browsers may keep sound off until the first press
  }
  vr.onclick = async () => { try { const s = await navigator.xr.requestSession('immersive-vr',kit); dive(s); await renderer.xr.setSession(s); if (s.supportedFrameRates?.includes?.(72)) await s.updateTargetFrameRate(72).catch(() => {}); } catch (e) { $('error').textContent = `VR could not start: ${e.message}`; } };
  window.__game = { step: frame, say, note: (...a) => notes.push(a.length > 1 ? a : a[0]), wrist: wrist.m, life, book, meet, showBook, friend, ride, trail, swim, mermaid, scene, player, pearls, U, renderer, collect, get zone() { return zone; }, get found() { return found; }, get level() { return level; }, get fps() { return fps; }, setLevel, older };
  if (lobby) { const s = await lobby.ready(); if (s) { player.adopt(); dive(s); } renderer.setAnimationLoop(frame); }
}
main().catch(e => { console.error(e); $('error').textContent = e.message; document.body.classList.add('failed'); });
