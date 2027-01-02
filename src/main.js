import * as THREE from 'three';
import { ZONES, CAVES, TREES, COURTS, GROTTO, zoneWeights, secretness, shellness } from './world.js';
import { U } from './shaders.js';
import { causticTexture, detailTexture } from './textures.js';
import { loadCave, buildCave, makeVisibility } from './cave.js';
import { loads } from './models.js';
import { buildMermaids } from './mermaids.js';
import { buildScenery, POINT_SCALE } from './scenery.js';
import { buildFish, buildJellies, buildSwimmers } from './fauna.js';
import { buildShafts, buildDust, buildBubbles, buildPearls, buildBeam, buildVignette } from './effects.js';
import { Player } from './player.js';
import { withSolids } from './solid.js';
import { buildHiddenCaves } from './caves.js';
import { buildCrown, TAILS } from './crown.js';
import { buildDress } from './dress.js';
import { buildHair } from './hair.js';
import { buildSelf, buildTangles, buildTorso } from './self.js';
import { PLAIN, readLook, buildGlass, buildPage } from './look.js';
import { loadPool, plant, buildPool } from './pool.js';
import { buildLand, buildTree } from './tree.js';
import { buildCourtLand, buildCourt } from './court.js';
import { nearest } from './land.js';
import { buildRoom, buildGrotto } from './grotto.js';
import { buildBook, buildSpotter, CREATURES, TREASURES, TORCHES, PAGES } from './book.js';
import { buildTrail, buildDolphinFriend, buildRide } from './friends.js';
import { APP, openApp, draw, doubled } from './app.js';
import { buildMenu } from './menu.js';
import { buildTouch } from './touch.js';
import { TRY, buildTry } from './try.js';
import { note as jotDown, tick, keepLog } from './log.js';
import { beats as beatClock } from './clock.js';
import * as audio from './audio.js';

const $ = id => document.getElementById(id), params = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(innerWidth, innerHeight); renderer.setClearColor(0x01141f);
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(.7); document.body.prepend(renderer.domElement);
// Nearest first, so rock and coral in front spare the headset from painting what they hide. Scenery is merged into blocks that all sit at the origin, so their distance comes from the culling step.
const depth = i => i.object.userData.gap ?? i.z; renderer.setOpaqueSort((a,b) => a.groupOrder-b.groupOrder || a.renderOrder-b.renderOrder || depth(a)-depth(b) || a.id-b.id);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, innerWidth/innerHeight, .08, 400);
addEventListener('resize', () => { if (renderer.xr.isPresenting) return; camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// Quality levels, best first. Older headsets start lower; anything that misses frames steps down.
const LEVELS = [
  { fine: 1, lite: 0, far: 74, rays: 1, dust: 1500, fov: .7 }, { fine: 0, lite: 0, far: 64, rays: .7, dust: 900, fov: 1 },
  { fine: 0, lite: 1, far: 54, rays: .5, dust: 500, fov: 1 }, { fine: 0, lite: 1, far: 42, rays: .3, dust: 250, fov: 1 },
  { fine: 0, lite: 1, far: 36, rays: .15, dust: 120, fov: 1, thin: .55 },       // thin: the share of small corals, grass and fish that is drawn
];
if (LIVE) for (const k of ['pos','look','dark','caves','crown','dress']) params.delete(k);      // no starting beyond the gate
// A paid game with a free preview (src/preview.js) everywhere except on the test site and a local copy, which are named here and open to all. Any other address, foxhollow.games first of all, has the gate, whatever is typed after it.
// On those two, ?preview asks for the gate, to test selling. So does coming back from the payment page, and the installed Meta test app, which opens the test site and is there to test buying.
const PREVIEW = LIVE || !/^(ironhacker\.github\.io|localhost|127\.0\.0\.1)$/.test(location.hostname) || params.has('preview') || /^#(code=|back$)/.test(location.hash) || (APP && !params.has('app'));
const handed = PREVIEW && location.hash.match(/^#code=([\d\s-]{6,20})$/)?.[1]; 
const back = !!handed || (PREVIEW && location.hash === '#back'); if (back) { history.replaceState(null,'',location.pathname+location.search); if (handed) $('saved').textContent = 'Opening your caves\u2026'; }
if (!LIVE && (PREVIEW || TRY)) { const p = document.createElement('p'); p.id = 'which'; p.textContent = PREVIEW ? `Test: ${APP ? 'Meta app' : 'website'} version` : 'Test version: everything is open'; p.style.cssText = 'align-self:start;margin:0 0 14px;padding:6px 16px;border-radius:999px;font-weight:600;'+(APP ? 'background:#7d5cff;color:#fff' : 'background:#ffd48a;color:#2a1a00'); document.querySelector('h1').after(p); }      // two links that look alike
      // back from the payment page; the code leaves the address at once
const PHONE = !/Quest|OculusBrowser/.test(navigator.userAgent) && (/Android|iPhone|iPad|Mobile/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) && !params.has('full');      // an iPad calls itself a Mac
const older = /Quest( 2| Pro)?[;)]/.test(navigator.userAgent) || params.has('lite') || PHONE;   // Quest, Quest 2, Quest Pro, and phones
const floor = older ? 2 : 0; let level = Math.min(LEVELS.length-1, Math.max(floor, +(params.get('q') ?? floor) || 0));
renderer.xr.setFramebufferScaleFactor(older ? .85 : 1);

function panel(w, h, px) {                            // a canvas you can hang in the water
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px*h/w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = 50; return { m, c, x: c.getContext('2d'), t };
}

async function main() {
  let lobby = null; const cave = loadCave(p => { $('bar').style.transform = `scaleX(${p})`; lobby?.progress(p*.7); }, (CAVES ? 'caves' : 'cave') + (older ? '-lite.dat' : '.dat')); cave.catch(() => {}); const lid = CAVES && loadPool(older); if (lid) lid.catch(() => {});     // on its way before anything else; a failure is reported where it is awaited
  if (APP) lobby = await openApp(renderer);      // the Quest store app is in VR from the first moment, and loads there
  U.uCaust.value = causticTexture(); U.uDetail.value = detailTexture();
  const data = await cave; if (lid) plant(data,await lid); const { group, sdf } = buildCave(data); scene.add(group);
  const scenery = buildScenery(data, older), fish = buildFish(sdf, data, older), jellies = buildJellies(sdf), swim = buildSwimmers(sdf, older), shafts = buildShafts(sdf), dust = buildDust(), bubbles = buildBubbles(), pearls = buildPearls(data.head.pearls, sdf), beam = buildBeam(), vig = buildVignette();
  scene.add(scenery, fish, jellies, swim.group, shafts, dust, bubbles.mesh, pearls.group, beam); camera.add(vig.mesh);
  const lair = CAVES ? buildHiddenCaves(sdf, older) : null, pool = !CAVES ? null : buildPool({ lid: await lid, sdf, scenery, bubbles, audio, found() { buzz(.7); life.pool = true; jot(); jotDown('the secret pool opened'); } }); if (lair) scene.add(lair,pool.group);
  const cullable = []; scene.traverse(o => { if (o.userData.cull) cullable.push(o); });  const sight = makeVisibility(data,cullable,older && !params.has('coarse') && (CAVES ? 'caves' : 'cave')+'-lite-see.dat');
  const land = TREES ? buildLand(sdf) : null, yard = COURTS ? buildCourtLand(sdf) : null, lands = [land,yard].filter(Boolean), space = GROTTO ? buildRoom(sdf) : null, stone = lair ? lair.userData.solid : sdf, solids = withSolids(space ? space.open(stone) : stone, [...scenery.userData.solids,...(space?.shapes ?? [])]), player = new Player(renderer, scene, camera, lands.reduce((s,l) => l.open(s),solids)); player.land = lands[0] ?? null; if (older) player.turnMax = .79;   // 45 degrees a second; 70 on Quest 3
  const mermaid = buildMermaids(sdf, player.curve, p => bubbles.emit(p,3,.12), player.sdf); scene.add(mermaid.mesh); mermaid.next();      // the first one comes along with the rest, before the dive

  const tree = land && buildTree({ land, lite: older, audio, chunks: group.children.filter(m => m.userData.cull?.chunk !== undefined), told: {
    touched(i, n) { audio.sparkle(); if (n < 5) say(...WAKING[n-1]); player.hands[i]?.src?.gamepad?.hapticActuators?.[0]?.pulse?.(.35,120); jotDown('a root touched'); },
    awake() { audio.opens(); buzz(.5); say(...WOKEN); jotDown('the tree woke'); },
    stuck() { say(...NUDGE); },
    ashore() { say(...GREAT); jotDown('ashore at the great tree'); } } }); if (tree) scene.add(tree.group);
  const court = yard && buildCourt({ land: yard, scenery, lite: older, audio, chunks: group.children.filter(m => m.userData.cull?.chunk !== undefined), told: {
    ashore() { say(...YARD); jotDown('ashore at the courtyard'); }, stuck(eve) { say(...(eve ? YARDNUDGE[1] : YARDNUDGE[0])); },
    turned(eve, i) { audio.sparkle(); player.hands[i]?.src?.gamepad?.hapticActuators?.[0]?.pulse?.(.4,160); jotDown(eve ? 'the sundial brought evening' : 'the sundial brought the day back'); },
    evening() { say(...EVENING); },
    let(n, i) { audio.sparkle(); if (n < 5) say(...FLYING[n-1]); else { audio.opens(); say(...ALOFT); jotDown('all five lanterns fly'); } player.hands[i]?.src?.gamepad?.hapticActuators?.[0]?.pulse?.(.35,120); } } }); if (court) scene.add(court.group);
  const shells = space && buildGrotto({ space, lite: older, scenery, chunks: group.children.filter(m => m.userData.cull?.chunk !== undefined), bubble: p => bubbles.emit(p,3,.12) }), look = head => sight(shells ? shells.eyes(head) : head); if (shells) scene.add(shells.group);
  const trail = buildTrail(), friend = buildDolphinFriend(sdf, older), ride = buildRide(older), spotter = buildSpotter({ sdf, swim, fish, jellies, scenery, mermaid }); scene.add(trail.mesh, friend.group, ride.group);

  // ---------- hand-held kit ----------
  const metal = new THREE.MeshBasicMaterial({ color: 0x1c2f38 }), trim = new THREE.MeshBasicMaterial({ color: 0xe8a33d }), lens = new THREE.MeshBasicMaterial({ color: 0xfff3d0 });
  const lamp = new THREE.Group(), cyl = (r0,r1,h,z,m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,h,20).rotateX(Math.PI/2),m); c.position.z = z; lamp.add(c); }; cyl(.018,.018,.13,.03,metal); cyl(.02,.02,.012,-.03,trim); cyl(.032,.02,.05,-.06,metal); cyl(.028,.028,.004,-.087,lens);
  const wrist = panel(.13,.085,520); wrist.m.position.set(0,.045,.05); wrist.m.rotation.x = -1.0; const title = panel(2.4,.75,1200); title.m.material.depthTest = false; title.m.visible = false;
  const joints = [0,1].map(() => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6), new THREE.MeshBasicMaterial({ color: 0x2b6470 }), 25); m.frustumCulled = false; m.visible = false; player.rig.add(m); return m; });
  player.on.connected = h => { jotDown(`${h.src.handedness} ${h.src.hand ? `bare hand (${h.src.gamepad?.buttons.length ?? 0} buttons)` : 'controller'} seen`); if (h.src.handedness === 'left') h.grip.add(wrist.m); else h.ray.add(lamp); lamp.visible = !player.hands.some(q => q.src?.hand); };

  let zone = -1, found = 0, started = false, finale = 0, titleT = -1, titleK = 1, glow = 1, wristT = 0, breathT = 0, birdT = 2, wasAir = false, adapted = false, breathIn = false, whaleT = 40, t = +(params.get('t') || 0);
  // The names of the places are painted and sent to the headset before the dive: doing it on arrival held up a frame or two each time.
  const GREAT = ['The Great Tree','Touch the glowing roots that hang from it'], NUDGE = ['Touch a Hanging Root','Reach for one that glows, or walk right up to it'], WAKING = ['One','Two','Three','Four'].map((n,i) => [`${n} of Five`,i < 3 ? 'More roots still sleep around the pool. Touch those too' : 'One more group of roots still sleeps. Find it']), WOKEN = ['The Tree Is Awake','Every lantern is lit'], YARD = ['The Temple Courtyard','Touch the golden sundial'], YARDNUDGE = [['Touch the Sundial','The golden disc on a stone foot, beside the pool'],['Touch a Coloured Lantern','Five of them stand on stone feet around the pool']], EVENING = ['Evening Falls','Touch the coloured lanterns, and they will fly'], FLYING = ['One','Two','Three','Four'].map((n,i) => [`${n} of Five`,i < 3 ? 'Let the other coloured lanterns fly too' : 'One coloured lantern is still waiting']), ALOFT = ['Every Lantern Flies','Look up. The sundial brings back the day']; const signs = new Map();
  function sign(big, small, tex = title.t) { const { x, c } = title; x.clearRect(0,0,c.width,c.height); x.textAlign = 'center'; x.shadowColor = 'rgba(0,20,35,.9)'; x.shadowBlur = 26; x.fillStyle = '#f2fbff'; x.font = '400 104px Georgia, serif'; x.fillText(big,c.width/2,170); x.fillStyle = '#a9dbe6'; x.font = '400 40px system-ui, sans-serif'; x.fillText(small,c.width/2,250); tex.needsUpdate = true; }
  function paintSign(z) { const t = new THREE.CanvasTexture(title.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; sign(z.name,z.line,t); renderer.initTexture(t); signs.set(z.name+z.line,t); }
  function say(big, small) {
    const { m } = title, ready = signs.get(big+small); if (!ready) sign(big,small); m.material.map = ready ?? title.t; titleT = 0;
    player.rig.add(m); rigPlace(m,2.6,-.2); $('zone').textContent = big; $('line').textContent = small; $('caption').classList.add('show'); clearTimeout(say.h); say.h = setTimeout(() => $('caption').classList.remove('show'),6500);
  }
  const hud = () => { $('count').textContent = `${found} of ${pearls.items.length} pearls`; $('depth').textContent = `${Math.max(0,-player.head.y).toFixed(0)} m deep`; $('mode').textContent = player.ride ? 'Riding the manta' : player.drift ? 'Drifting with the current' : ''; };
  const bare = () => player.hands.some(h => h.src?.hand);      // no buttons to name then: torch and drift are in the menu
  function drawWrist() {
    const { x, c, t: tex } = wrist, near = pearls.items.filter(p => !p.found).map(p => p.pos.distanceTo(player.head)).sort((a,b) => a-b)[0]; const key = [(-player.head.y).toFixed(0),zone,found,near?.toFixed(0),life.met.length,player.ride,player.drift,player.torch,bare(),fps,level].join(); if (key === shownWrist) return; shownWrist = key; wristAt = t; x.clearRect(0,0,c.width,c.height); x.fillStyle = 'rgba(3,24,34,.9)'; x.beginPath(); x.roundRect(4,4,c.width-8,c.height-8,44); x.fill(); x.strokeStyle = '#e8a33d'; x.lineWidth = 6; x.stroke();
    x.textAlign = 'left'; x.fillStyle = '#f2fbff'; x.font = '600 92px system-ui'; x.fillText(player.head.y > 0 ? 'Surface' : `${(-player.head.y).toFixed(0)} m`,38,118); x.font = '400 34px system-ui'; x.fillStyle = '#a9dbe6'; x.fillText(ZONES[Math.max(0,zone)].name,40,172); x.fillStyle = '#ffd48a'; x.fillText(`Pearls ${found}/${pearls.items.length}`,40,236); x.fillStyle = '#a9dbe6'; x.fillText(near ? `Nearest ${near.toFixed(0)} m` : 'All found',40,284); x.textAlign = 'right'; x.fillStyle = '#ffd48a'; x.fillText(`Book ${life.met.length}/${CREATURES.length}`,c.width-38,74); x.fillStyle = '#a9dbe6'; x.font = '400 24px system-ui'; x.fillText('Tap for menu',c.width-38,108); x.font = '400 34px system-ui'; x.fillText(player.ride ? 'Manta ride' : player.drift ? 'Drift on' : bare() ? 'Drift off' : 'Drift: A',c.width-38,236); x.fillText(player.torch ? 'Torch on' : bare() ? 'Torch off' : 'Torch: B',c.width-38,284); x.font = '400 24px system-ui'; x.fillStyle = 'rgba(169,219,230,.7)'; x.fillText(fps ? `${fps} fps, detail ${LEVELS.length-level}/${LEVELS.length}` : 'measuring speed', c.width-38, 322); tex.needsUpdate = true;
  }
  player.on.edge = () => tell('To swim again, keep walking into the water'); player.on.torch = () => { player.torch = !player.torch; }; const hidden = () => secretness(player.head.toArray()) > .3, noDrift = () => ((hidden() || shellness(player.head.toArray()) > .3) && (tell('No current to ride in here. Explore at your own pace'), true)) || (player.ashore && (tell('Walk back into the water to ride the current'), true));   // the drift and the manta only know the main route
  player.on.drift = () => { if (!player.drift && noDrift()) return; player.setDrift(!player.drift); hud(); }; player.on.driftEnd = hud; player.on.mute = audio.toggleMute; const turnStyle = player.on.turnStyle = () => { player.snap = !player.snap; player.turnRate = 0; localStorage.setItem('turn', player.snap ? 'snap' : 'smooth'); say(player.snap ? 'Snap turning' : 'Smooth turning', 'Click the right stick to switch'); }; player.on.recentre = () => { player.head.copy(player.curve.getPointAt(0)); player.vel.set(0,0,0); player.place = true; if (player.drift) player.setDrift(true,player.ride); };
  // pearls stay found between visits; they are remembered by number (two per place, in order)
  const SAVE = 'pearls', keep = () => { try { localStorage.setItem(SAVE, JSON.stringify(pearls.items.filter(p => p.found).map(p => p.i))); } catch { /* private browsing: play on without saving */ } };
  const tally = () => { const all = found === pearls.items.length; $('saved').textContent = found ? (all ? `All ${found} pearls found. The Hollow is awake.` : `Welcome back: ${found} of ${pearls.items.length} pearls found.`) : ''; $('again').hidden = !found; $('again').textContent = 'Hide the pearls again'; sure = false; }; let sure = false;
  try { for (const i of JSON.parse(localStorage.getItem(SAVE)) ?? []) { const p = pearls.items[i]; if (p && !p.found) { p.found = true; p.u.uK.value = 0; p.o.visible = false; found++; } } } catch { /* unreadable save: start fresh */ }
  if (found === pearls.items.length) finale = 1; tally();

  // the creature book: who has been met, the most pearls ever held (hiding them again keeps the treasures), and what is switched on
  const life = { met: [], places: [], best: 0, torch: 0, trail: true, dolphin: true, pool: false, gold: [], lantern: false, carry: true, lamps: [], key: false, chest: false, octopus: false, keeps: [], necklace: true, star: true, crown: false, worn: false, tail: 0, look: { ...PLAIN } };      // look: which mermaid you are, what she wears, and her colours (src/look.js); crown: taken from the chest; worn: on your head, which makes you a mermaid; tail: its colour; lamps: those of the lost ship that burn again; pool: the way down to the hidden caves is open; gold: golden pearls found there; carry: the captain's lantern in hand instead of the torch; keeps: what was taken home from the mermaids' room (src/keepsakes.js); necklace, star: worn, once they are yours (src/dress.js)
  try { const o = JSON.parse(localStorage.getItem('book')) ?? {}; life.look = readLook(o.look); if (Array.isArray(o.met)) life.met = CREATURES.map(c => c.id).filter(i => o.met.includes(i)); if (Array.isArray(o.places)) life.places = o.places.filter(i => Number.isInteger(i) && i >= 0 && i < 10); for (const k of ['best','torch','tail']) if (Number.isInteger(o[k]) && o[k] >= 0) life[k] = o[k]; if (Array.isArray(o.gold)) life.gold = [...new Set(o.gold)].filter(i => Number.isInteger(i) && i >= 0 && i < 5); if (Array.isArray(o.keeps)) life.keeps = PAGES.grotto.items.map(k => k.id).filter(i => o.keeps.includes(i)); if (Array.isArray(o.lamps)) life.lamps = [0,1,2].filter(i => o.lamps.includes(i)); for (const k of ['trail','dolphin','pool','lantern','carry','octopus','key','chest','crown','worn','necklace','star']) if (typeof o[k] === 'boolean') life[k] = o[k]; } catch { /* unreadable: start a new book */ }
  life.best = Math.min(pearls.items.length, Math.max(life.best,found)); if (life.torch >= TORCHES.length) life.torch = 0; if (life.tail >= TAILS.length) life.tail = 0;
  const lent = !!lair && params.has('crown'), own = lent && { crown: life.crown, worn: life.worn };      // ?crown, for trying it: a crown hangs in front of you, and the one in the chest stays where it was
  if (params.get('caves') === 'pool') life.pool = false; pool?.set(life.pool); lair?.userData.set(life); shells?.keeps.set(life.keeps);      // ?caves=pool, for trying it: hidden again each time
  for (const p of pearls.items) if (p.found && p.i < 14 && !life.places.includes(p.i>>1)) life.places.push(p.i>>1);      // from before places were remembered: a pearl found there says you have been (two per place, in order)
  const jot = () => { try { localStorage.setItem('book', JSON.stringify(lent ? { ...life, ...own } : life)); } catch { /* not saved */ } };
  const book = buildBook(life, { pages: [shells && 'grotto',lair && 'ship'].filter(Boolean), use(what, i) { if (what === 'torch') life.torch = i; else if (what === 'ride') { showBook(false); if (noDrift()) return; player.setDrift(true,true); hud(); audio.sparkle(); } else if (what === 'crown') crown?.toggle(); else if (what === 'brush') { dress?.holding ? dress.putAway() : dress?.hold(); } else if (what === 'tail') { life.tail = i; crown?.paint(); } else life[what] = !life[what]; jot(); } }); player.rig.add(book.mesh);
  // Going to a place: only to where you have been, and the hidden ones aren't even named before that. While only the first place is open there is nowhere to go but back to the start.
  const number = i => ZONES[i].id ?? i, LAND = [null,[14,-26,-46],[50,-36,-84],[84,-49,-42],[72,-46,14],[38,-32,63],[33,1.1,91],[-9,.8,74],[2,-39,79],[-3.6,-19.6,37.4]];      // by number() of the place; each looks towards the middle of its place
  const places = () => gate && !gate.unlocked ? null : ZONES.map((z,i) => ({ i, name: z.name, seen: !i || life.places.includes(number(i)) })).filter(p => p.i < 7 || p.seen);
  function goTo(i) {
    if (!i) player.on.recentre(); else { const [X,,Z] = ZONES[i].c, to = LAND[number(i)]; player.setDrift(false); player.head.set(...to); player.vel.set(0,0,0); player.flow.set(0,0,0); face(Math.atan2(to[0]-X,to[2]-Z)); player.place = true; }
    zone = -1; adapted = false; hud(); jotDown(`went to ${ZONES[i].name}`); }      // its name shows again, and the eyes are used to its light at once
  const face = yaw => { player.yaw = yaw; if (renderer.xr.isPresenting) player.rig.rotation.y += yaw-Math.atan2(-player.fwd.x,-player.fwd.z); };
  const menu = buildMenu({ state: () => ({ met: life.met.length, of: CREATURES.length, sound: !audio.isMuted(), snap: player.snap, found, pearls: pearls.items.length, best: life.best, torch: player.torch, drift: player.drift, places: places(), buy: !!gate && !gate.unlocked, owns: !!gate?.unlocked, code: gate?.code, hands: player.hands.some(h => h.src?.hand) }), seven: PREVIEW, most: ZONES.length, look: !!shells, use(what) {
    if (what === 'book') { showMenu(false); showBook(true); } else if (what === 'look') { showMenu(false); showLook(true); } else if (what === 'sound') audio.toggleMute(); else if (what === 'turn') turnStyle(); else if (what === 'hunt') { hidePearls(); buzz(.4); tell('The pearls are hidden again. A new hunt begins'); } else if (what === 'fresh') startOver(); else if (what === 'torch') player.on.torch();
    else if (what === 'drift') { player.on.drift(); if (player.drift) showMenu(false); } else if (what === 'buy') { showMenu(false); gate.offer(); } else if (/^go\d$/.test(what)) { showMenu(false); goTo(+what[2]); } } }); player.rig.add(menu.mesh);
  const letGo = () => player.hands.forEach(h => { h.reading = h.select; h.pressed = h.select; });      // a trigger still held neither presses nor swims
  function showMenu(on, by = 'the page', to) { if (on && !renderer.xr.isPresenting) return; menu.point(null); menu.mesh.visible = on; if (on) jotDown(`menu opened with ${by}`); letGo(); if (on) { showLook(false); showBook(false); menu.open(to); rigPlace(menu.mesh,1.05,.14); } }
  player.on.menu = by => started && showMenu(!menu.mesh.visible,by);
  $('book').append(book.canvas);
  const slip = panel(.86,.15,1032); slip.m.material.depthTest = false; slip.m.visible = false; player.rig.add(slip.m); const notes = []; let noteT = 0, near = 0, tapped = false;
  const rigPlace = (m, ahead, down) => { const f = player.fwd.clone(); f.y = 0; if (f.lengthSq() < .01) f.set(0,0,-1); const p = player.head.clone().addScaledVector(f.normalize(),ahead); p.y -= down; player.rig.worldToLocal(p); m.position.copy(p); m.rotation.set(0,Math.atan2(-f.x,-f.z)-player.rig.rotation.y,0); };
  // messages stay in front of you: turn away and they glide round to face you again
  const ghost = new THREE.Object3D(); function keepFacing(m, ahead, down, dt) {
    rigPlace(ghost,ahead,down); const p = ghost.position, turn = v => Math.atan2(Math.sin(v),Math.cos(v)), off = turn(ghost.rotation.y-m.rotation.y), far = p.distanceTo(m.position);
    if (Math.abs(off) > .45 || far > ahead*.5) m.userData.gliding = true; if (!m.userData.gliding) return; const k = 1-Math.exp(-dt*6), c = player.rig.worldToLocal(player.head.clone());
    m.rotation.y += off*k; const y = m.position.y+(p.y-m.position.y)*k; m.position.set(c.x-Math.sin(m.rotation.y)*ahead, y, c.z-Math.cos(m.rotation.y)*ahead); if (Math.abs(off) < .03) m.userData.gliding = false;
  }
  function showBook(on) {
    const xr = renderer.xr.isPresenting; if (on) { menu.mesh.visible = false; showLook(false); } book.point(null,null,true); book.mesh.visible = on && xr; $('book').hidden = !(on && !xr); if (!on) { letGo(); return; } book.draw(); if (xr) rigPlace(book.mesh,1.15,.12); else book.canvas.focus(); }
  const reading = () => book.mesh.visible || menu.mesh.visible || !$('book').hidden || !!looks?.open;
  // Your look (src/look.js): a mirror in front of you, and a page beside it. At the mermaids' great mirror, that one serves.
  const looks = shells && (() => { const glass = buildGlass(shells.keeps.pieces,older), page = buildPage(life,what => { if (what === 'tail') crown?.paint(); else if (what === 'turn') self.turn(); else if (what === 'crown') crown?.toggle(); else if (what === 'necklace' || what === 'star') life[what] = !life[what]; jot(); audio.chime(what === 'turn' ? 2 : 5); });
    const box = document.createElement('div'); box.id = 'look'; box.hidden = true; box.append(page.canvas); document.body.append(box); const turn = e => { const r = page.canvas.getBoundingClientRect(); return page.point((e.clientX-r.left)/r.width*page.W,(e.clientY-r.top)/r.height*page.H); };
    page.canvas.addEventListener('pointermove',turn); page.canvas.addEventListener('click',e => { if (page.press(turn(e)) === 'close') showLook(false); }); addEventListener('keydown',e => { if (e.key === 'Escape' && !box.hidden) showLook(false); }); scene.add(glass.group,page.mesh);
    return { ...glass, page, box, open: false, called: false, at: new THREE.Vector3() }; })();
  function showLook(on) { if (!looks || on === looks.open || (on && !started)) return; if (!on) { looks.open = looks.called = life.looking = false; looks.group.visible = looks.page.mesh.visible = false; looks.box.hidden = true; looks.page.point(null); self.face(); letGo(); return; }
    if (player.head.y > -.3) { tell('Dive into the water to see yourself in the mirror'); return; } const xr = renderer.xr.isPresenting, tall = !xr && innerWidth < innerHeight, P = player.head, G = shells.glass; showMenu(false); showBook(false); player.setDrift(false); player.vel.set(0,0,0); self.face();
    Vt.subVectors(P,G.uGo.value); const off = Vt.dot(G.uGn.value), great = shells.inside && off > .5 && off < 3.2 && Math.hypot(Vt.x-G.uGn.value.x*off,Vt.z-G.uGn.value.z*off) < 1.3; let yaw = Math.atan2(-player.fwd.x,-player.fwd.z); const side = tall ? 0 : xr ? .30 : .34;
    if (great) yaw = Math.atan2(G.uGn.value.x,G.uGn.value.z); else { const AWAY = 1.25, room = y => Math.min(...[y+side,y-.42].map(a => player.sdf.at(Vt.set(-Math.sin(a),0,-Math.cos(a)).multiplyScalar(AWAY).add(P)))), ways = [0,.5,-.5,1,-1,1.6,-1.6,2.3,-2.3,Math.PI].map(d => yaw+d); yaw = ways.find(y => room(y) > .55) ?? ways.reduce((a,b) => room(b) > room(a) ? b : a);      // turned away from the rock, if need be
      const a = yaw+side; looks.put(Vt.set(-Math.sin(a)*AWAY,-.36,-Math.cos(a)*AWAY).add(P),a); looks.group.visible = looks.called = true; }
    if (!great || !xr) face(great ? yaw-.34*!tall : yaw); if (!xr) player.pitch = tall ? -.54 : great ? -.10 : -.26; looks.at.copy(P); looks.open = life.looking = true; looks.page.draw(); if (xr) { const a = yaw-.42; looks.page.mesh.position.set(-Math.sin(a)*1.12,-.12,-Math.cos(a)*1.12).add(P); looks.page.mesh.rotation.set(0,a,0); looks.page.mesh.visible = true; } else { looks.box.className = tall ? 'low' : ''; looks.box.hidden = false; looks.page.canvas.focus(); } letGo(); jotDown('looking in the mirror'); }
  if (looks) $('lookkey').hidden = false; player.on.look = () => started && looks && showLook(!looks.open);
  player.on.book = () => started && showBook(!(book.mesh.visible || !$('book').hidden));
  const turn = e => { const r = book.canvas.getBoundingClientRect(); return book.point((e.clientX-r.left)/r.width*book.W, (e.clientY-r.top)/r.height*book.H); };
  book.canvas.addEventListener('pointermove', turn); book.canvas.addEventListener('click', e => { if (book.press(turn(e)) === 'close') showBook(false); }); $('book').addEventListener('click', e => { if (e.target === $('book')) showBook(false); }); addEventListener('keydown', e => { if (e.key === 'Escape' && !$('book').hidden) showBook(false); });
  function readPages(dt) {                            // VR: point and press on the book or the menu; tap the wrist display to open or close the menu
    const page = menu.mesh.visible ? menu : looks?.page.mesh.visible ? looks.page : gate?.open && !book.mesh.visible ? gate : book, hide = () => page === menu ? showMenu(false) : page === looks?.page ? showLook(false) : page === gate ? gate.dismiss() : showBook(false);
    const ray = new THREE.Ray(), q = new THREE.Quaternion(), hit = new THREE.Vector3(), plane = new THREE.Plane(), n = new THREE.Vector3(); let shown = null;
    if (page.mesh.visible) { page.mesh.getWorldQuaternion(q); n.set(0,0,1).applyQuaternion(q); plane.setFromNormalAndCoplanarPoint(n,page.mesh.getWorldPosition(hit)); }
    for (const h of player.hands) { const press = h.select && !h.pressed; h.pressed = h.select; if (!page.mesh.visible || !h.src) { if (!h.select) h.reading = false; continue; }
      h.ray.getWorldPosition(ray.origin); ray.direction.set(0,0,-1).applyQuaternion(h.ray.getWorldQuaternion(q)); const on = ray.intersectPlane(plane,hit) && (page.mesh.worldToLocal(hit), Math.abs(hit.x) < page.size[0]/2 && Math.abs(hit.y) < page.size[1]/2); if (on) h.reading = true; else if (!h.select) h.reading = false; if (!on || (shown && h.src.handedness === 'left')) continue;
      shown = [(hit.x/page.size[0]+.5)*page.W, (.5-hit.y/page.size[1])*page.H]; page.dot.position.set(hit.x,hit.y,.004); if (press) { if (page.press(page.point(...shown,true)) === 'close') { hide(); return; } h.src?.gamepad?.hapticActuators?.[0]?.pulse?.(.3,40); } }
    page.dot.visible = !!shown; if (page.mesh.visible) { page.point(...(shown ?? [null,null]),true); page.settle?.(dt); }
    const R = player.source.right, d = R && wrist.m.parent ? R.world.distanceTo(wrist.m.getWorldPosition(hit)) : 9; near = d < .10 && !R.squeeze && R.speed < .8 ? near+dt : 0; if (near > .15 && !tapped) { tapped = true; reading() ? hide() : showMenu(true,'a wrist tap'); R.src?.gamepad?.hapticActuators?.[0]?.pulse?.(.4,60); } if (d > .17) tapped = false;
  }
  function tell(line) { notes.push(line); }
  // Trial of the new mermaids: after each visit, a message with the frame rate while she was there and without her
  let whose = ''; const withHer = [], alone = [], mean = a => Math.round(a.reduce((s,v) => s+v,0)/a.length);
  const Qm = new THREE.Quaternion();
  // and the diver can call the next one: a press of the right stick (which switches the turning style in the normal game; here that is in the menu), or N on a computer
  let hint = mermaid.trial ? 2 : Infinity; const howTo = () => tell(renderer.xr.isPresenting ? 'Press the right stick in to call a mermaid' : 'Press N to call a mermaid');
  if (mermaid.trial) player.on.turnStyle = player.on.summon = () => { if (!started || reading() || mermaid.called) return; hint = Infinity; mermaid.call(); buzz(.3); };
  // Swimming with your arms is easy to miss: said once a visit, on two visits at most, to a diver holding controllers who hasn't tried it
  let armT = 25, armKnown = 0; try { armKnown = +localStorage.getItem('arms') || 0; } catch { /* private browsing */ } const armSave = n => { armKnown = n; try { localStorage.setItem('arms',n); } catch { /* not saved */ } };
  function arms(dt, xr) { if (armKnown > 1) return; if (player.strokes) { armSave(2); return; } if (armT <= 0 || !xr || player.ashore || reading() || player.drift || !player.hands.some(h => h.src && !h.src.hand) || (armT -= dt) > 0) return; armSave(armKnown+1); tell('Hold the grips and pull the water to swim'); }
  // With bare hands: a thumb tap starts and stops the drift, a swipe turns (src/player.js). Said on two visits at most, until both are known
  let thumbT = 12, thumbKnown = 0; try { thumbKnown = +localStorage.getItem('thumb') || 0; } catch { /* private browsing */ } const used = new Set(), thumbSave = n => { thumbKnown = n; try { localStorage.setItem('thumb',n); } catch { /* not saved */ } }, thumb = what => { jotDown(`thumb gesture: ${what}`); used.add(what === 'tap' ? what : 'swipe'); if (used.size > 1) thumbSave(2); };
  player.on.swipe = thumb; player.on.tap = () => { thumb('tap'); if (!started || reading() || gate?.open) return; const was = player.drift; player.on.drift(); if (player.drift !== was) tell(player.drift ? 'Drifting. Tap your thumb again to stop' : 'Drift off. Pinch to glide'); };
  // and that hands are easier standing, soon after the controllers are put down: seated, there is no easy way to turn round
  let standT = 3, standTold = 0; try { standTold = +localStorage.getItem('standing') || 0; } catch { /* private browsing */ }
  function standing(dt, xr) { if (standTold > 1 || standT <= 0 || !xr || reading() || !player.hands.some(h => h.src?.hand) || (standT -= dt) > 0) return; try { localStorage.setItem('standing',++standTold); } catch { /* not saved */ } tell('Hands work best standing up'); tell('Turn your body to turn around'); }
  function thumbs(dt, xr) { if (thumbKnown > 1 || thumbT <= 0 || !xr || reading() || !player.hands.some(h => h.src?.hand) || (thumbT -= dt) > 0) return; thumbSave(thumbKnown+1); if (!used.has('swipe')) tell('Swipe your thumb along your finger to turn'); if (!used.has('tap')) tell('Tap your thumb on your finger to drift'); }
  function report() { const s = `${whose}: ${mean(withHer)} fps, lowest ${Math.min(...withHer)}${alone.length ? `. Without her ${mean(alone)}` : ''}`; tell(s); jotDown(`new mermaid: ${s}, detail level ${level}`); withHer.length = 0; }
  function compare() { if (mermaid.mesh.visible) { const w = ['Copper-haired','Dark-haired','Pale gold','Dark curls'][mermaid.ready]; if (w !== whose && withHer.length) report(); whose = w; withHer.push(fps); return; } if (withHer.length) { report(); alone.length = 0; } alone.push(fps); }
  function meet(id) { if (life.met.includes(id)) return; const c = CREATURES.find(k => k.id === id); life.met.push(id); jot(); audio.sparkle(); buzz(.3); tell(`${c.name} added to your book: ${life.met.length} of ${CREATURES.length}`); if (book.all()) setTimeout(() => say('Friend of the Hollow','You have met everyone. Open your book for the rainbow torch'),4500); if (reading()) book.draw(); }
  function showNotes(dt, xr) {                        // small slips, one at a time, below the middle of the view
    if (noteT <= 0 && notes.length && titleT < 0) { const s = notes.shift(); noteT = 3.8; const { x, c, t: tex } = slip; x.clearRect(0,0,c.width,c.height); x.fillStyle = 'rgba(3,32,45,.88)'; x.beginPath(); x.roundRect(4,30,c.width-8,c.height-60,60); x.fill(); x.strokeStyle = '#ffd48a'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#f2fbff'; x.textAlign = 'center'; x.font = '500 40px system-ui, sans-serif'; x.fillText(s,c.width/2,c.height/2+14); tex.needsUpdate = true; if (xr) rigPlace(slip.m,1.5,.42); $('toast').textContent = s; }
    if (noteT > 0) noteT -= dt; const a = Math.max(0,Math.min(1,noteT*2,(3.8-noteT)*3)); slip.m.material.opacity = a; slip.m.visible = xr && a > 0; if (slip.m.visible) keepFacing(slip.m,1.5,.42,dt); $('toast').classList.toggle('show',noteT > .4 && !xr);
  }
  const gate = PREVIEW ? (await import('./preview.js')).buildPreview({ scene, camera, renderer, player, note: jotDown, cheer() { audio.sparkle(); buzz(.5); }, diving: () => started, handed, back, tell, showCode: () => showMenu(true,'a new code','code') }) : null;
  // The hidden caves' own treasures (src/caves.js): five golden pearls light the captain's lantern, which can then be carried; the octopus has a page of its own, outside the book's count
  const holding = () => !!lair && life.lantern && life.carry, FOUND = ['','One','Two','Three','Four'];
  const finds = { gold(p, n) { life.gold.push(p.i); jot(); book.turnTo('ship'); audio.chime(p.i*3); audio.sparkle(); buzz(.6); bubbles.emit(p.pos,10,.05); const of = lair.userData.of; tell(n < of ? `A golden pearl: ${n} of ${of}` : 'All five golden pearls. Somewhere a lantern is burning'); jotDown(`golden pearl ${n} of ${of}`); },
    asks(n) { tell(n ? `The captain's lantern. ${FOUND[n]} of five golden pearls light it` : 'The captain\u2019s lantern. Five golden pearls would light it'); },
    lantern() { life.lantern = life.carry = true; jot(); book.turnTo('ship'); player.torch = true; audio.sparkle(); audio.opens(); buzz(.8); say('The Captain\u2019s Lantern','Yours to carry. Her three lamps are waiting for its flame'); tell('Your book puts the lantern away'); jotDown('the lantern taken'); if (reading()) book.draw(); },
    dark(has) { tell(has ? 'This lamp has gone out. Bring the captain\u2019s lantern' : 'This lamp has gone out. It needs a flame'); },
    lamp(i, n, at) { life.lamps.push(i); jot(); book.turnTo('ship'); audio.chime(n*3); buzz(.4); bubbles.emit(at,8,.04); jotDown(`ship's lamp ${n} of 3`); if (n < 3) { tell(n === 1 ? 'Her lamp burns again. Two are still dark' : 'Two lamps burn. One is still dark'); return; } audio.sparkle(); setTimeout(() => { say('The Ship Wakes','Follow her glow to the bow. Something glints there'); audio.whale(); buzz(.7); },900); },
    locked(woken) { audio.knock(); buzz(.3); tell(woken ? 'Locked. Her glow shows where the key is' : 'Locked. There must be a key somewhere'); },
    key(at) { life.key = true; jot(); book.turnTo('ship'); audio.chime(6); audio.sparkle(); buzz(.6); bubbles.emit(at,10,.05); tell('A golden key. Something here is locked'); jotDown('the key found'); },
    turns() { audio.knock(); buzz(.4); }, opens(at) { audio.sparkle(); audio.chime(8); bubbles.emit(at,16,.06); buzz(.5); },
    open() { life.chest = true; jot(); book.turnTo('ship'); say('The Captain\u2019s Treasure','The crown has waited a long time for you'); audio.whale(); jotDown('the chest opened'); },
    jewels(at) { audio.chime(Math.random()*9|0); buzz(.3); bubbles.emit(at,4,.03); },
    octopus(i) { audio.sparkle(); player.hands[i]?.src?.gamepad?.hapticActuators?.[0]?.pulse?.(.35,140); if (life.octopus) return; life.octopus = true; jot(); book.turnTo('ship'); tell('The octopus has a page in your book now'); if (reading()) book.draw(); } };
  // The mermaids' room: what twinkles there may be taken, and stands in the book
  let twinkleT = 9;      // said once a visit, to who has none yet
  const dress = shells && buildDress({ player, state: life, pieces: shells.keeps.pieces, on: {
    took(h) { life.holding = true; h?.src?.gamepad?.hapticActuators?.[0]?.pulse?.(.4,80); audio.chime(3); jotDown('the hairbrush in hand'); if (reading()) book.draw(); },
    away() { life.holding = false; audio.chime(1); once('brush','Your brush waits on the mermaids\u2019 table, and in your book'); jotDown('the hairbrush put away'); if (reading()) book.draw(); } } }); if (dress) scene.add(dress.group);
  function gift(e, n, of, h) { if (e.id === 'brush' && h) dress.hold(h); if (!n) return; if (e.id in life) life[e.id] = true; if (e.id === 'necklace') setTimeout(() => tell('You are wearing it. Look down'),1500); life.keeps.push(e.id); jot(); audio.chime(n*2); audio.sparkle(); buzz(.5); bubbles.emit(e.mid,10,.04); tell(`${PAGES.grotto.items.find(k => k.id === e.id).name}: ${n} of ${of}`); if (n === 1) tell('The mermaids\u2019 gifts have a page in your book'); jotDown(`mermaids' gift ${n} of ${of}: ${e.id}`); book.turnTo('grotto'); if (reading()) book.draw();
    if (n === of) setTimeout(() => { say('The Mermaids\u2019 Friend','All their gifts are yours to keep'); audio.sparkle(); buzz(.7); },2600); }
  // The crown in the chest (src/crown.js): on your head it makes you a mermaid
  const told = {}, once = (k, s) => { if (!told[k]) { told[k] = true; tell(s); } }, crown = lair && buildCrown({ chest: lair.userData.chest, state: life, player, sdf: solids, on: {
    there() { tell('Take the crown'); }, hold() { tell('Put it on your head'); }, lost() { jot(); once('lost','Your book keeps the crown'); book.turnTo('ship'); },
    taken(at, h) { jot(); audio.chime(7); audio.sparkle(); bubbles.emit(at,10,.05); buzz(.5); jotDown('the crown taken'); },
    worn(at) { jot(); book.turnTo('ship'); audio.opens(); audio.sparkle(); buzz(.8); if (player.head.y < 0) bubbles.emit(Vt.copy(player.head).setY(player.head.y-1),26,.3); say('You Are a Mermaid','Look down'); once('off',!renderer.xr.isPresenting ? 'Your book takes the crown off, and has other colours' : 'To change back, reach up and lift the crown off'); jotDown('the crown put on'); if (reading()) book.draw(); },
    lifted(h) { h.src?.gamepad?.hapticActuators?.[0]?.pulse?.(.4,80); audio.chime(4); },
    off(at) { jot(); audio.chime(2); bubbles.emit(Vt.copy(player.head).setY(player.head.y-.9),14,.2); buzz(.4); tell('You have legs again. Your book keeps the crown'); jotDown('the crown taken off'); if (reading()) book.draw(); },
    shore(land) { if (land) once('land','On land you have legs. Water brings your tail back'); else audio.sparkle(); } } }); if (crown) scene.add(crown.group); let giftT = .6, lookT = params.has('dress') ? 1.2 : 0;      // ?dress, for trying it: the mirror opens by itself
  const LIGHT = new THREE.Color(), WHITE = new THREE.Color(1,1,1);
  function treasures(dt, xr) {
    const rgb = holding() ? [1,.70,.36] : life.best >= TREASURES[0].pearls ? TORCHES[life.torch] : TORCHES[0]; if (rgb) LIGHT.setRGB(...rgb); else LIGHT.setHSL(t*.06%1,.85,.72); U.uTorchCol.value.set(LIGHT.r,LIGHT.g,LIGHT.b);
    const hands = player.hands.filter(h => h.src).map(h => h.world); trail.mesh.visible = life.trail && life.best >= TREASURES[1].pearls && player.head.y < .2;
    if (trail.mesh.visible && started) trail.update(t, xr ? player.hands.map(h => h.src && h.world.y < -.05 ? h.world : null) : [Vt.set(.35,-.35,-1.1).applyQuaternion(player.quat).add(player.head).clone(), Vt.set(-.35,-.35,-1.1).applyQuaternion(player.quat).add(player.head).clone()]);
    const away = shells?.within(player.head); friend.update(dt, started && !hidden() && life.dolphin && life.best >= TREASURES[2].pearls && !player.ride && (away ? friend.by(shells.porch) : zone >= 5), player.head, hands, i => { audio.chirp(); buzz(.35); }, away ? shells.porch : null); ride.update(dt, started && player.ride, player.head);
  }
  $('again').onclick = () => { if (!sure) { sure = true; $('again').textContent = 'Sure? Press again to hide all the pearls'; return; } hidePearls(); };
  // A pearl whose hiding place is right beside you stays away until you have swum off, or it would be found again at once.
  function hidePearls() { for (const p of pearls.items) { p.found = false; p.away = p.home.distanceTo(player.head) < 3; p.u.uK.value = 1; } found = finale = 0; keep(); tally(); hud(); jotDown('pearls hidden again'); }
  // As on the first dive: no pearls, an empty book, no treasures, and back to the start. What was bought, a code, early access (src/preview.js) and the turning style are kept elsewhere, and stay.
  // Brushing your own hair, seen in the mermaids' great mirror (src/self.js)
  const tangles = dress && buildTangles({ stroke() { dress.hand?.src?.gamepad?.hapticActuators?.[0]?.pulse?.(.16,35); },
    smooth(both) { audio.sparkle(); buzz(.4); bubbles.emit(Vt.copy(player.head).addScaledVector(player.fwd,.5),8,.03); if (both) { say('Silky and Smooth','Not a tangle left'); jotDown('hair brushed smooth'); } else tell('This side is smooth. Now the other one'); } }), bristle = new THREE.Vector3();
  const self = dress && buildSelf({ shells, dress, crown, state: life, player, tangles, pieces: shells.keeps.pieces, lite: older, called: { get open() { return looks.called; }, glass: looks?.glass, turned: looks?.turned } }); if (self) scene.add(self.root); const torso = self && crown && buildTorso({ self, crown, lite: older }); if (torso) scene.add(torso.mesh); const hair = dress && buildHair({ tangles, dress, player, lite: older, state: life }); if (hair) scene.add(hair.mesh);
  function startOver() { player.setDrift(false); life.met.length = life.places.length = life.best = life.torch = 0; life.trail = life.dolphin = true; life.pool = life.lantern = life.octopus = life.key = life.chest = life.crown = life.worn = false; life.tail = 0; life.look = { ...PLAIN }; showLook(false); life.gold.length = life.lamps.length = life.keeps.length = 0; book.turnTo(); life.carry = true; pool?.set(false); lair?.userData.set(life); crown?.set(); shells?.keeps.set(life.keeps); life.necklace = life.star = true; dress?.reset(); tangles?.reset(); life.holding = false; tree?.reset(); court?.reset(); jot(); showMenu(false); hidePearls(); player.on.recentre();      // in this order: the hands are still at the old place for a moment, and may not pick up a pearl there
    buzz(.6); say('Blue Hollow','A new beginning. Everything is waiting to be found'); jotDown('started completely over'); }
  const buzz = s => player.hands.forEach(h => h.src?.gamepad?.hapticActuators?.[0]?.pulse?.(s,120));
  function collect(p) {
    p.found = true; found++; keep(); audio.chime(found-1); if (found > life.best) { life.best = found; jot(); const k = TREASURES.find(q => q.pearls === found); if (k) setTimeout(() => { say(k.name, `${k.line}. Open your book`); if (reading()) book.draw(); }, found === pearls.items.length ? 9500 : 1800); } buzz(.6); bubbles.emit(p.pos,12,.06); hud();
    if (found === pearls.items.length) { finale = 1; setTimeout(() => { say('The Hollow Wakes','Every pearl found. Swim on, and watch it glow'); audio.whale(); },1800); }
  }
  // The Meta menu, or taking the headset off: everything holds still and goes quiet, and the hands are put away, until you are back.
  const pause = on => { jotDown(on ? 'paused: Meta menu open or headset off' : 'back in the game'); if (on) keepLog(); player.hands.forEach(h => { h.select = h.squeeze = h.pressed = h.reading = false; h.fresh = true; }); };
  let resting = false; const rest = on => {              // behind the Meta menu the headset is drawing two things at once, so show less
    resting = on; farAt = -9; shafts.visible = dust.visible = trail.mesh.visible = !on; bubbles.mesh.visible = !on; cullTo(on ? LEVELS.length-1 : level,0); };
  function away(session) { sound();                  // asked every frame too, in case the headset doesn't announce a change
    if (session.visibilityState === 'visible') { if (resting) rest(false); return false; } if (!resting) rest(true);
    player.hands.forEach(h => { h.ray.visible = h.grip.visible = h.select = h.squeeze = false; h.fresh = true; }); joints.forEach(m => { m.visible = false; }); beam.visible = false; return true;
  }
  // Sound plays only while someone is in the game and it is in front: in VR that means no Meta menu, elsewhere that the page is showing.
  let vrNow = null; const sound = () => audio.hold(!document.body.classList.contains('playing') || (vrNow ? vrNow.visibilityState !== 'visible' : document.hidden));
  document.addEventListener('visibilitychange',sound); addEventListener('pageshow',sound); addEventListener('pagehide',() => audio.hold(true));
  function begin() { started = true; player.active = true; document.body.classList.add('playing'); sound(); audio.startAudio(s => jotDown(`sound ${s}`)); zone = -1; hud(); }

  // At the lightest level the smallest corals and grass are left out (the big ones and everything else stay, so nothing you know disappears), one by one rather than all at once.
  scene.traverse(o => { if (o.userData.school && (older || o.userData.school !== 'clown')) o.userData.fish = o.geometry.instanceCount; });
  const THIN = older ? [] : ['coral','tubes','grass']; let share = 1, rays = 1, motes = 1500, far = 0, farAt = 0; const was = new THREE.Vector3();
  let foveated; function setLevel(n) {
    level = n; const L = LEVELS[n]; U.uFine.value = L.fine; U.uLite.value = L.lite;
    if (foveated !== L.fov) renderer.xr.setFoveation(foveated = L.fov);      // only when it differs: asking again may make the headset redo its picture buffers
  }
  setLevel(level); const best0 = level;      // never finer than it started

  // Shows what is near enough to see at detail level n, and says how far that is. The reef looks out to sea, so it sees further, except at the lightest level.
  const leafed = h => !!(tree?.here(h) || court?.here(h)); let wasUnder = false; function cullTo(n, reef) {
    const L = LEVELS[n], goal = L.far*(1+(L.thin ? 0 : reef*.27))*(player.head.y > 0 ? 1.3 : 1)*(leafed(player.head) ? .5 : 1); look(player.head);
    // a change of detail moves the edge of sight slowly, so plants don't all shrink or shoot up at once
    const under = leafed(player.head), s = under === wasUnder ? t-farAt : 9, jump = resting || !started || s > 1 || s < 0 || was.distanceTo(player.head) > 3, step = (to, from, by) => jump ? to : from+Math.max(-by*s,Math.min(by*s,to-from)); far = step(goal,far,player.head.y > 0 ? 40 : 3); share = step(L.thin ?? 1,share,.15); rays = step(L.rays,rays,.15); motes = step(L.dust,motes,150); farAt = t; wasUnder = under; was.copy(player.head); const range = U.uFar.value = far;
    // sunbeams and drifting specks fade in and out with the detail level: nothing near you may change at once
    shafts.userData.rays.value = rays; for (const m of shafts.children) m.geometry.instanceCount = Math.max(3,Math.ceil(m.userData.full*Math.min(1,rays*1.12))); dust.userData.u.uMany.value = motes; dust.geometry.setDrawRange(0,Math.ceil(motes));
    const deep = older && player.head.y < -18, peeping = shells?.peep(player.head);
    for (const o of cullable) { const { seen, cull, lod } = o.userData, gap = cull.c.distanceTo(player.head)-cull.r, turn = gap+(o.userData.closer ?? 0); o.userData.gap = gap; const goes = cull.goes; o.visible = seen && !cull.gone && (!peeping || shells.through(cull,player.head)) && gap < (goes ? Math.min(range*.95,goes[0]) : range);
      if (goes && o.visible) { let n = THIN.includes(o.userData.kind) ? Math.ceil(goes.length*share) : goes.length; while (n > 1 && goes[n-1] < gap) n--; for (const g of lod ?? [o.geometry]) g.instanceCount = n; } const fish = o.userData.fish;
      if (deep && cull.sky) o.visible = false; if (fish && o.visible) { // Quest 2: a school shows fewer fish the further off it is. That starts well away from you, and each fish shrinks away. Clownfish are a few centimetres long
        const clown = o.userData.school === 'clown', many = fish*share*(!older ? 1 : clown ? Math.max(0,Math.min(1,(12-gap)/4)) : .5-.32*Math.min(1,Math.max(0,(gap-12)/8))); if (many <= 0) o.visible = false; else { const some = o.material.uniforms.uMany.value = many*1.34; for (const g of lod ?? [o.geometry]) g.instanceCount = Math.max(1,Math.min(fish,Math.ceil(some))); } }
       if (lod && o.visible) { const k = lod.indexOf(o.geometry), full = n < (o.userData.nearTo ?? 1); const { farAt } = o.userData, to = farAt ? (turn > farAt-(k ? 1 : 0) ? 1 : 0) : turn < (k ? 0 : 2) && full ? 0 : 1; if (to !== k) o.geometry = lod[to]; } }
    return range;
  }
  // ---------- frame ----------
  const FAR = new THREE.Vector3(0,-999,0), Vt = new THREE.Vector3(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), rs = new THREE.Vector2(); let last = 0, seen = 0, missed = 0, span = 0, fps = 0, warm = 0, wasXR = false, real = 0, shownWrist = '', wristAt = -9, calm = 0, rough = 0, need = 10, raised = -1e9; const beat = beatClock();
  const where = () => { const p = player.head, i = renderer.info.render; return `${ZONES[Math.max(0,zone)].name} (${p.toArray().map(v => v.toFixed(0)).join(', ')}) facing ${Math.round(Math.atan2(-player.fwd.x,-player.fwd.z)*57.3)}\u00b0, detail ${LEVELS.length-level}/${LEVELS.length}, ${Math.round(i.triangles/1000)}k triangles, ${i.calls} draws, ${crowd()}`; };
  const doing = () => (menu.mesh.visible ? 'in the menu' : reading() ? 'reading the book' : player.ride ? 'on the manta' : player.drift ? 'drifting' : 'swimming')+(player.strokes ? `, ${player.strokes} arm strokes so far` : '')+(mermaid.mesh.visible ? ', mermaid near' : '')+company();
  const company = () => { let name = '', d = 6; for (const s of swim.list) if (s.m.visible && s.m.position.distanceTo(player.head) < d) { d = s.m.position.distanceTo(player.head); name = `, ${s.m.userData.model} ${d.toFixed(1)} m away`; } return name; };
  const inView = m => m.parent && m.getWorldPosition(Vt).sub(player.head).normalize().dot(player.fwd) > .7;      // repainting costs a frame, so only while it can be seen
  const paints = () => wrist.t.version+title.t.version+slip.t.version+menu.mesh.material.map.version+book.mesh.material.map.version; let painted = 0; const repaints = () => { const now = paints(), n = now-painted; painted = now; return `${n} panel repaints`; };
  const crowd = () => { let f = 0, a = 0; for (const o of fish.children) if (o.visible && o.userData.school) f += o.geometry.instanceCount; for (const s of swim.list) if (s.m.visible) a++; return `${f} fish and ${a} large animals in range`; };
  // A frame over 25 ms is noted, at most once a second: how long the game's own work took in it and the one before, what was new for the headset, and the nearest fish.
  let hitchAt = -9, workWas = 0, had = [0,0,0]; const hitch = (gone, ms) => { const { memory: m, programs: p } = renderer.info, has = [m.geometries,m.textures,p.length], fresh = has.map((v,i) => v-had[i]); had = has;
    if (gone > .025 && gone < 1 && t-hitchAt > 1) { hitchAt = t; let near = null; for (const o of fish.children) if (o.visible && o.userData.school && (!near || o.userData.gap < near.userData.gap)) near = o;
      jotDown(`slow frame ${Math.round(gone*1000)} ms, game work ${workWas.toFixed(0)} then ${ms.toFixed(0)} ms, new: ${fresh[0]} shapes ${fresh[1]} pictures ${fresh[2]} shaders, nearest school ${near ? `${near.userData.school} ${Math.max(0,near.userData.gap).toFixed(0)} m` : 'none'}, ${where()}`); } workWas = ms; };
  // On the start screen, everything in the game is drawn once, a few pieces a frame, under the picture you see (the app's lobby does the same): the headset then has it all before the dive.
  let prep = null; const DARK = { name: ZONES[3].name, line: 'Turn off your torch in the menu. Let your eyes adjust' }, painting = [...ZONES,DARK,...(tree ? [GREAT,NUDGE,...WAKING,WOKEN].map(([name,line]) => ({ name, line })) : []),...(court ? [YARD,...YARDNUDGE,EVENING,...FLYING,ALOFT].map(([name,line]) => ({ name, line })) : [])];
  function prepare() {
    if (painting.length) { paintSign(painting.shift()); return; } if (!prep) { if (loads.done < loads.asked) return; prep = []; for (const k of [0,1,2]) scene.traverse(o => { if (o.isMesh || o.isPoints || o.isLine) { const g = (o.userData.lod ?? [o.geometry])[k]; if (g && Object.keys(g.attributes).length) prep.push([o,g]); } }); }
    if (!prep.length) return; const now = new Map(prep.splice(0,4)), was = []; scene.traverse(o => { if (!(o.isMesh || o.isPoints || o.isLine)) { if (!o.visible) { was.push([o,false,o.frustumCulled,null]); o.visible = true; } return; } was.push([o,o.visible,o.frustumCulled,o.geometry]); o.visible = now.has(o); if (o.visible) { o.geometry = now.get(o); o.frustumCulled = false; } });
    renderer.render(scene,camera); for (const [o,v,f,g] of was) { o.visible = v; o.frustumCulled = f; if (g) o.geometry = g; }
  }
  function frame(now) { const t0 = performance.now();
    if (renderer.xr.isPresenting && away(renderer.xr.getSession())) { tick(Math.max(0,(now-last)/1000),0,renderer.xr.getSession().frameRate || 72,() => `behind the Meta menu, ${where()}`); last = now; seen = missed = span = warm = real = 0; renderer.render(scene,camera); return; }
    // Step by whole display refreshes on the headset's own clock. Timing from when this code happens to run
    // makes steps uneven, which shows up as judder when the whole view turns.
    const xr = renderer.xr.isPresenting, hz = xr ? renderer.xr.getSession()?.frameRate || 72 : 0; if (xr !== wasXR) { wasXR = xr; last = now; seen = missed = span = warm = real = 0; beat.reset(); }
    let raw = Math.max(0, (now-last)/1000); last = now; const elapsed = raw, beats = xr ? beat.count(Math.min(raw,1),hz) : 1; if (xr) raw = beats/hz; const dt = Math.min(raw, .05); t += dt; if (lands.length) player.land = nearest(lands,player.head); player.update(dt,t); if (player.recentred && !player.place) { player.recentred = false; if (book.mesh.visible) rigPlace(book.mesh,1.15,.12); if (menu.mesh.visible) rigPlace(menu.mesh,1.05,.14); } U.uTime.value = t; U.uHead.value.copy(player.head);
    const w = zoneWeights(player.head.toArray()), k = U.uFogK.value.set(0,0,0); w.forEach((a,i) => { k.x += a*ZONES[i].fog[0]; k.y += a*ZONES[i].fog[1]; k.z += a*ZONES[i].fog[2]; });
    const cave = U.uCave.value = CAVES ? w[7]+w[8] : 0, shelly = shells ? w.at(-1) : 0, ex = w.reduce((s,a,i) => s+a*ZONES[i].exposure,0)*(player.head.y > 0 && cave < .5 ? .28 : 1), airy = player.head.y > 0, leafy = !!tree?.here(player.head), paved = !!court?.here(player.head); if (started && airy !== wasAir) { wasAir = airy; audio.setAir(airy, cave > .5); if (!airy) bubbles.emit(player.head,14,.05); } if (airy && cave < .5 && (birdT -= dt) < 0) { birdT = 1.5+Math.random()*4; paved && court.dusk > .5 ? audio.cricket() : audio.bird(); } U.uBow.value = leafy || paved ? 0 : 1; const want = leafy ? .195 : paved ? .20+.09*court.dusk : ex; U.uExp.value += (want-U.uExp.value)*(t < 1 || !started || !adapted ? 1 : Math.min(1, dt*(airy || U.uExp.value < want*.6 ? 3 : .9)));  // eyes adapt slowly, faster across the surface
    adapted = started;
    U.uHaze.value = w.reduce((s,a,i) => s+a*ZONES[i].haze,0);
    let best = 0; w.forEach((a,i) => { if (a > w[best]) best = i; }); const z = ZONES[best], inside = Math.hypot((player.head.x-z.c[0])/z.r[0],(player.head.y-z.c[1])/z.r[1],(player.head.z-z.c[2])/z.r[2]) < .95;
    if (started && best !== zone && inside) { zone = best; if (!life.places.includes(number(zone))) { life.places.push(number(zone)); jot(); } audio.setZone(zone); say(z.name, zone !== 3 ? z.line : !xr ? 'Turn off your torch (F). Let your eyes adjust' : bare() ? DARK.line : z.line); hud(); }

    const S = player.source, R = xr && S.right, T = U.uTorchPos.value; if (R) { R.ray.getWorldPosition(Vt); R.ray.getWorldQuaternion(Q); U.uTorchDir.value.set(0,0,-1).applyQuaternion(Q); T.x = Vt.x; T.y = Vt.y; T.z = Vt.z; beam.position.copy(Vt); beam.quaternion.copy(Q); }
    else { Vt.set(.28,-.25,.1).applyQuaternion(player.quat).add(player.head); T.x = Vt.x; T.y = Vt.y; T.z = Vt.z; U.uTorchDir.value.copy(player.fwd); beam.position.copy(Vt); beam.quaternion.copy(player.quat); }
    if (lair) { const hold = started && holding(), at = lair.userData.carry(dt, !hold ? null : R ? (dress?.hand === R && S.left || R).world : Vt.set(.42,-.12,-.85).applyQuaternion(player.quat).add(player.head), player.torch); U.uTorchWide.value = hold ? 1 : 0; lamp.visible = !hold && (!R || dress?.hand !== R) && !player.hands.some(q => q.src?.hand); if (at) { T.x = at.x; T.y = at.y; T.z = at.z; } } else if (dress) lamp.visible = (!R || dress.hand !== R) && !player.hands.some(q => q.src?.hand);
    T.w += ((player.torch && started ? 2.6 : 0)-T.w)*Math.min(1,dt*7); if (T.w < .01) T.w = 0; beam.visible = T.w > 0 && !!R && !U.uTorchWide.value && player.head.y < 0; if (T.w > .1) lens.color.copy(LIGHT).lerp(WHITE,.35); else lens.color.setHex(0x20343c);
    player.hands.forEach((h,i) => { const u = [U.uHandA,U.uHandB][i].value; u.set(h.world.x,h.world.y,h.world.z,Math.min(1.4,h.speed)); const jm = joints[i], on = xr && !!h.src?.hand; jm.visible = on; if (on) { let n = 0; for (const j of Object.values(h.hand.joints)) { const r = j.jointRadius || .008; if (n < 25) jm.setMatrixAt(n++, M4.compose(j.position,j.quaternion,Vt.set(r,r,r*1.2))); } jm.count = n; jm.instanceMatrix.needsUpdate = true; } });
    glow += ((finale ? 2.1 : 1)*(player.torch ? .9 : 1.15)-glow)*Math.min(1,dt*.6); U.uGlow.value = glow; dust.userData.u.uBio.value = w[3]+w[2]*.25+finale*.6;

    const range = cullTo(level,w[5]); scenery.userData.touch(dt, started ? player.hands.map(h => h.world) : [], i => { player.hands[i].src?.gamepad?.hapticActuators?.[0]?.pulse?.(.25,60); meet('anem'); }); swim.update(t,player.head,range+10); if (started) { arms(dt,xr); standing(dt,xr); thumbs(dt,xr); } if (started && (hint -= dt) < 0) { howTo(); hint = 45; } if (started) mermaid.update(dt,player.head,Vt.set(0,0,-1).applyQuaternion(player.quat), cave < .3 && shelly < .1 && player.head.y < -.4 && !reading() && !gate?.open);
    shells?.update(started ? dt : 0,player.head); if (started && shells?.inside && !reading() && (twinkleT -= dt) < 0 && !life.keeps.length) { twinkleT = Infinity; tell(xr ? 'See something twinkle? Reach out and touch it' : 'See something twinkle? Swim up close to it'); }
    if (started && shells?.inside && !reading()) shells.keeps.update(dt,player.head,Vt.set(0,0,-1).applyQuaternion(player.quat),xr ? player.hands.filter(h => h.src && !h.carries && h !== dress.hand) : null,gift); if (dress) { shells.keeps.waits(xr && !dress.holding); dress.update(dt,xr,crown?.grown > .02 ? crown.body.yaw : null,!!torso?.mesh.visible); self.update(started ? dt : 0,xr); if (started) tangles.update(dt,!dress.holding ? null : xr ? dress.brush.visible ? dress.bristles(bristle) : null : self.auto,player.head,dress.yaw); hair.update(dt,dress.holding && xr && dress.brush.visible,xr); } if (shelly > .2 && !mermaid.mesh.visible && started) { const s = shells.swimmers[0].p?.mesh.position ?? shells.stone.position; Vt.subVectors(s,player.head); const d = Vt.length(); audio.mermaidMusic(.38*THREE.MathUtils.smoothstep(shelly,.2,.9), Vt.applyQuaternion(Qm.copy(player.quat).invert()).x/Math.max(d,.1)*.6, ZONES.at(-1).chord); } else      // in the mermaids' room their song is always there, softly
    { Vt.subVectors(mermaid.mesh.position,player.head); const d = Vt.length(); audio.mermaidMusic(started && mermaid.mesh.visible ? (1-THREE.MathUtils.smoothstep(d,5,26))*mermaid.face.uShow.value : 0, Vt.applyQuaternion(Qm.copy(player.quat).invert()).x/Math.max(d,.1), ZONES[Math.max(0,zone)].chord); }
    if (lair) { lair.userData.gold.group.visible = cave > 0; if (started) lair.userData.exit(dt,player.head,bubbles); if (cave > 0 && started) lair.userData.update(dt,player.head,xr ? player.hands.filter(h => h.src).map(h => h.world) : [],finds); if (started) { if (lent && giftT > 0 && !player.place && (giftT -= dt) <= 0) crown.offer(Vt.set(-Math.sin(player.yaw),0,-Math.cos(player.yaw)).multiplyScalar(xr ? .52 : 1.1).add(player.head).setY(player.head.y-.2)); crown.update(dt,xr); } } torso?.update(dt); if (looks && lookT > 0 && started && !player.place && (lookT -= dt) <= 0) showLook(true); if (looks?.open && started && looks.at.distanceTo(player.head) > 1.6) showLook(false); if (pool && started) pool.update(dt,player.head,xr ? player.hands.filter(h => h.src).map(h => h.world) : []);
    if (started) { spotter.update(dt,player.head,player.fwd,life.met,meet,reading() || !!gate?.open); if (xr) readPages(dt); } showNotes(dt,xr); treasures(dt,xr); if (started) gate?.update(dt,reading());
    for (const p of pearls.items) { if (p.found) { const u = p.u.uK; if (u.value > 0) { u.value -= dt*.9; p.u.uC.value.lerp(player.head,dt*2.5); } else p.o.visible = false; continue; } p.pos.y = p.home.y+Math.sin(t*.8+p.i)*.12; p.u.uC.value.copy(p.pos); const d = p.pos.distanceTo(player.head), waits = p.away; if (waits && !(p.away = d < 4)) p.u.uK.value = 0; if (!p.away && p.u.uK.value < 1) p.u.uK.value = Math.min(1,p.u.uK.value+dt); p.o.visible = d < 55 && !p.away; if (started && !waits && (d < 1.25 || player.hands.some(h => h.src && h.world.distanceTo(p.pos) < .4))) collect(p); }
    if (started) { breathT -= dt; if (breathT < 0) { breathIn = !breathIn; if (breathIn) { audio.inhale(); breathT = 2.6; } else { audio.exhale(); if (!wasAir) bubbles.emit(Vt.set(0,-.22,-.22).applyQuaternion(player.quat).add(player.head),9,.05); breathT = 3.6; } } if ((whaleT -= dt) < 0) { whaleT = 50+Math.random()*50; if (w[5] > .2 || finale) audio.whale(); } if ((wristT -= dt) < 0) { wristT = .25; if (xr && t-wristAt > 1 && inView(wrist.m)) drawWrist(); hud(); } }
    bubbles.update(dt,t); if (titleT >= 0) { titleT += dt; const a = Math.min(1,titleT/1.2)*Math.min(1,Math.max(0,(6-titleT)/1.5))*(titleK = Math.max(0,Math.min(1,titleK+(looks?.open ? -dt : dt)*2.5))); title.m.material.opacity = a; title.m.visible = xr && a > 0; if (title.m.visible) keepFacing(title.m,2.6,-.2,dt); if (titleT > 6) titleT = -1; }
    if (tree && started) tree.update(dt,player.head,player.fwd,xr ? player.hands.map(h => h.src ? h.world : FAR) : null,player); if (court && started) court.update(dt,player.head,player.fwd,xr ? player.hands.map(h => h.src ? h.world : FAR) : null,player); vig.blink.value = player.blink;
    vig.u.value = xr ? player.artificial*.75 : 0; vig.mesh.visible = xr && (vig.u.value > .03 || player.blink > 0);
    renderer.getDrawingBufferSize(rs); const eye = xr ? renderer.xr.getCamera().cameras[0] : null; POINT_SCALE.value = eye ? eye.viewport.w*.5*eye.projectionMatrix.elements[5] : rs.y*.5*camera.projectionMatrix.elements[5];
    // Judge two seconds at a time. More than 3% of refreshes missed twice running, or 10% once, and detail drops a level. One long stall counts as at most 3.
    // Twenty smooth seconds bring a level back; so-so ones in between neither count nor start it over. If that turns out too much, it drops again and waits twice as long before the next try. Pages held open don't count.
    if (xr && started && !reading() && raw < .5 && (warm += raw) > 4) { seen++; missed += Math.min(3, beats-1); span += raw; real += elapsed; if (span > 2) { fps = Math.round(seen/real); if (mermaid.trial) compare(); const lost = missed/(seen+missed); seen = missed = span = real = 0; rough = lost > .03 ? rough+1 : 0; calm = lost <= .02 ? calm+1 : lost <= .04 ? calm : 0;
      if ((rough > 1 || lost > .1) && level < LEVELS.length-1) { if (t-raised < 60) need = Math.min(160,need*2); jotDown(`detail lowered to ${LEVELS.length-1-level}/${LEVELS.length}, ${Math.round(lost*100)}% missed: ${where()}`); setLevel(level+1); warm = 2.5; rough = calm = 0; }
      else if (calm >= need && level > best0) { setLevel(level-1); raised = t; calm = 0; warm = 2.5; jotDown(`detail raised to ${LEVELS.length-level}/${LEVELS.length}`); } } }
    if (!started && !lobby) prepare(); const guest = started && mermaid.unseen(); renderer.render(scene,camera); if (guest) mermaid.mesh.visible = false; if (started && xr) { hitch(elapsed,performance.now()-t0); tick(elapsed,performance.now()-t0,hz,() => { const n = doubled.n; doubled.n = 0; return `${doing()}, ${where()}, ${repaints()}${n ? `, ${n} page frames left out` : ''}`; }); }
  }
  renderer.compile(scene,camera); player.setDrift(true);
  if (params.has('pos')) { player.drift = false; player.head.set(...params.get('pos').split(',').map(Number)); [player.yaw,player.pitch] = (params.get('look') || '0,0').split(',').map(Number); if (params.has('dark')) player.torch = false; begin(); }
  if (!lobby) draw(renderer,frame); document.body.classList.add('ready');

  // ?caves=pool: straight to the hidden caves' way in. ?caves=ship: in the cavern, with the ship ahead
  const start = CAVES && { pool: { head: [18,1.2,93], yaw: .79 }, ship: { head: [2,-39,79], yaw: .75 } }[params.get('caves')] || tree && params.has('tree') && { head: [25.2,-5,-56.6], yaw: 0 } || court && params.has('court') && { head: [83.5,-4.5,29.7], yaw: 0 } || shells && params.has('grotto') && { head: [15.4,-24,37.6], yaw: 2.25 }; buildTry();
  $('swim').onclick = () => { begin(); player.setDrift(false); if (start) { player.head.set(...start.head); player.vel.set(0,0,0); player.yaw = start.yaw; player.pitch = 0; } const spot = gate?.place(); if (spot) { player.head.copy(spot.head); player.vel.set(0,0,0); player.yaw = spot.yaw; player.pitch = 0; } }; $('tour').onclick = () => { if (hidden()) player.on.recentre(); begin(); player.setDrift(true); hud(); };
  const touch = buildTouch({ look: !!looks, player, canvas: renderer.domElement, state: () => ({ drift: player.drift, torch: player.torch }), hello: () => tell('Push the round pad to swim. Drag to look'), act(what) { if (what === 'start') { touch.letGo(); showBook(false); showLook(false); document.body.classList.remove('playing'); sound(); tally(); } else player.on[what](); } });
  for (const id of ['swim','tour']) $(id).addEventListener('click',() => touch.greet());
  // Android's Chrome says yes to VR on any phone, meaning a cardboard holder: no way to swim there. So a phone plays by touch, unless the browser says that it is a headset.
  const held = PHONE && /Android/.test(navigator.userAgent) && !await navigator.userAgentData?.getHighEntropyValues?.(['formFactors']).then(v => v.formFactors?.includes('XR'),() => false);
  const vr = $('vr'), ok = !held && await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false);
  if (ok) { const ask = performance.now(), wait = () => { if (window.__game.prepared || performance.now()-ask > 25000) { vr.disabled = false; vr.textContent = 'Enter VR'; } else setTimeout(wait,100); }; vr.textContent = 'Getting the caves ready\u2026'; setTimeout(wait,0); }      // entering sooner means pieces reach the headset during the dive, each with a hitch
  else { vr.hidden = true; $('novr').hidden = false; }
  const kit = { optionalFeatures: ['local-floor','hand-tracking'] };
  function dive(s) {                                  // begin at the Sunwell, in a VR session
    showLook(false); jotDown(`version ${window.gameVersion}, ${window.__game?.prepared || lobby ? 'all' : 'not all'} prepared, began in the ${lobby ? 'app' : 'browser'}, ${older ? 'lighter' : 'full'} version, refresh rate ${s.frameRate ?? 'not given'}, bare hands ${s.enabledFeatures ? s.enabledFeatures.includes('hand-tracking') ? 'allowed' : 'not allowed' : 'unknown'}`); player.setDrift(false); player.head.set(...(start?.head ?? [0,-7,11])); player.vel.set(0,0,0); player.yaw = start?.yaw ?? 0; const spot = gate?.place(); if (spot) { player.head.copy(spot.head); player.yaw = spot.yaw; }
    player.place = true; vrNow = s; begin();
    s.addEventListener('visibilitychange',() => { pause(s.visibilityState !== 'visible'); sound(); }); s.addEventListener('end',() => { vrNow = null; pause(false); document.body.classList.remove('playing'); sound(); showBook(false); showMenu(false); showLook(false); tally(); jotDown('left VR'); keepLog(); gate?.hide(); setTimeout(() => { if (!renderer.xr.isPresenting) renderer.render(scene,camera); },80); });      // a clean picture behind the start page
    for (const e of ['selectstart','squeezestart']) s.addEventListener(e,audio.wake);      // browsers may keep sound off until the first press
  }
  vr.onclick = async () => { try { const s = await navigator.xr.requestSession('immersive-vr',kit); dive(s); await renderer.xr.setSession(s); if (s.supportedFrameRates?.includes?.(72)) await s.updateTargetFrameRate(72).catch(() => {}); } catch (e) { $('error').textContent = `VR could not start: ${e.message}`; } };
  window.__game = { gate, dress, self, torso, looks, showLook, tangles, hair, step: frame, cullable, get prepared() { return !painting.length && !!prep && !prep.length; }, signs, lobby, say, note: (...a) => notes.push(a.length > 1 ? a : a[0]), wrist: wrist.m, life, book, menu, lair, crown, tree, land, court, yard, shells, space, showMenu, rest, meet, showBook, friend, ride, trail, pool, swim, mermaid, scene, player, pearls, U, renderer, collect, get zone() { return zone; }, get found() { return found; }, get level() { return level; }, get fps() { return fps; }, setLevel, older };
  if (lobby) { jotDown('cave built'); while (painting.length) { paintSign(painting.shift()); await new Promise(r => setTimeout(r,40)); } await lobby.fill(scene,loads); jotDown('ready to begin'); const s = await lobby.ready(); if (s) { player.adopt(); dive(s); } draw(renderer,frame); }
}
main().catch(e => { console.error(e); $('error').textContent = e.message; document.body.classList.add('failed'); });
