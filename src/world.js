// World layout shared by the offline baker (tools/bake.mjs) and the game.
// Units are metres; y = 0 is the water surface; the route is a closed loop.

export const SUN = norm([0.24, 1, 0.16]);          // direction *towards* the sun
export const GRID = { min: [-24, -68, -112], max: [110, 10, 112] };

export const ZONES = [
  { name: 'The Sunwell', line: 'Daylight falls through the drowned forest floor',
    c: [0, -13, 0], r: [19, 17, 19], floor: -25, fog: [0.085, 0.026, 0.021], chord: [110, 164.8, 220, 277.2] , exposure: 0.74, haze: 0.45, fill: [0, 0, 0] },
  { name: 'Cathedral of Stone', line: 'Ten thousand years, one drip at a time',
    c: [14, -25, -56], r: [20, 17, 25], floor: -38, fog: [0.085, 0.030, 0.024], chord: [98, 146.8, 196, 246.9] , exposure: 1.9, haze: 1, fill: [.022, .070, .115] },
  { name: 'The Crystal Vault', line: 'Beams of selenite, longer than a bus',
    c: [56, -36, -84], r: [17, 14, 17], floor: -46, fog: [0.055, 0.040, 0.026], chord: [123.5, 185, 247, 311.1] , exposure: 1.6, haze: 0.7, fill: [.045, .060, .085] },
  { name: 'The Living Dark', line: 'Turn off your torch (B). Let your eyes adjust',
    c: [84, -48, -30], r: [20, 13, 23], floor: -57.5, fog: [0.080, 0.036, 0.032], chord: [82.4, 123.5, 164.8, 220] , exposure: 1.05, haze: 1, fill: [0, 0, 0] },
  { name: 'The Drowned Temple', line: 'Someone was here before the sea',
    c: [72, -41, 22], r: [21, 18, 22], floor: -53, fog: [0.078, 0.028, 0.025], chord: [92.5, 138.6, 185, 233] , exposure: 1.7, haze: 1, fill: [.018, .070, .105] },
  { name: "Ocean's Edge", line: 'The cave ends. The blue does not',
    c: [34, -32, 64], r: [24, 18, 20], floor: -45, fog: [0.080, 0.024, 0.017], chord: [110, 164.8, 246.9, 329.6] , exposure: 1.75, haze: 0.85, fill: [.01, .05, .09] },
  { name: 'The Tide Garden', line: 'Come up for air. Look down into the pools', carve: false,
    c: [33, -4, 90], r: [24, 9, 17], floor: .28, fog: [0.070, 0.022, 0.016], chord: [130.8, 196, 261.6, 329.6], exposure: 0.8, haze: .5, fill: [0, 0, 0] },
];
export const COVE = { x: 33, z: 90, pools: [[17,84,1.9],[21,79,1.6],[26,76.5,2.1],[33,75.5,1.7],[40,77,2.2],[46,80.5,1.7],[50,85.5,2.0],[14.5,89.5,1.5],[52,91,1.6],[29.5,74,1.1],[44,76,1.2]] };

// The hidden caves, not in the released game yet. The open test site always has them (but not at ?preview, nor in the Meta test app, which show the game as it is sold); elsewhere ?caves in the web address, or CAVES=1 for the baker.
// Everything about them is in this block; the rest of the world is the same with or without it.
const asked = globalThis.location && new URLSearchParams(location.search);
export const CAVES = asked ? !globalThis.LIVE && (asked.has('caves') || ((location.hostname === 'ironhacker.github.io' || (location.hostname === 'localhost' && asked.has('try'))) && !globalThis.packaged && !asked.has('preview'))) : !!globalThis.process?.env.CAVES;
export const SECRET = {
  squeeze: [[14.5,.6,89.5,1.6],[14,-2.5,89.2,1.75],[11.2,-5.2,87,1.8],[6.5,-6.4,83.5,1.75],[1,-6.4,79.5,1.75],[-3.5,-5,75.5,1.9],[-7,-3.4,72,2.2]],
  grotto: { c: [-9,0,70], r: [9.5,6.4,9.5], floor: -5.4 },
  drop: [[-8.5,-4,67,2.6],[-6,-10,64,2.3],[-6.5,-15,61,2.4],[-9.5,-20,62,2.5],[-8.5,-26,66,3]],
  cavern: { c: [-8,-33,68], r: [13,12.5,18], floor: -44.5 },
  slide: [[-6,-39.5,81,2.4],[-3,-43,88,2.2],[4,-48,88,2.1],[6.5,-53,80,2.1],[2,-55.5,70,2.1],[-5,-55.5,61,2.1],[-4,-52.5,52.5,2.1],[3,-47.5,50,2.1],[8.5,-42.5,55,2.1],[12,-39,62,2.2],[18,-37,67,2.6]],
};
// The lost ship: where its middle rests, and its lean (pitch, yaw, roll). Its lamps, in its own frame, light the cavern in the bake.
export const SHIP = { at: [-8,-45.4,68], rot: [-.05,Math.PI+.12,.12], lamps: [
  { p: [0,2.9,-9.9], c: [3.0,1.4,.45], r: 13 }, { p: [.2,2.6,-1.2], c: [1.5,.80,.30], r: 11 }, { p: [0,4.5,3.3], c: [2.0,1.15,.45], r: 11 }, { p: [1.7,5.5,-3.5], c: [1.1,.62,.25], r: 9 }, { p: [-1.7,5.5,-3.5], c: [1.1,.62,.25], r: 9 }, { p: [0,3.2,11.6], c: [1.3,.85,.42], r: 8 }] };
export function shipPoint([x, y, z]) {               // ship frame to world: roll, then pitch, then yaw
  const [a, b, c] = SHIP.rot; [x, y] = [x*Math.cos(c)-y*Math.sin(c), x*Math.sin(c)+y*Math.cos(c)]; [y, z] = [y*Math.cos(a)-z*Math.sin(a), y*Math.sin(a)+z*Math.cos(a)]; [x, z] = [x*Math.cos(b)+z*Math.sin(b), z*Math.cos(b)-x*Math.sin(b)];
  return [x+SHIP.at[0], y+SHIP.at[1], z+SHIP.at[2]];
}
export function shipLocal(p) {                       // and back again
  const [a, b, c] = SHIP.rot; let [x, y, z] = p.map((v,i) => v-SHIP.at[i]); [x, z] = [x*Math.cos(b)-z*Math.sin(b), z*Math.cos(b)+x*Math.sin(b)]; [y, z] = [y*Math.cos(a)+z*Math.sin(a), z*Math.cos(a)-y*Math.sin(a)]; [x, y] = [x*Math.cos(c)+y*Math.sin(c), y*Math.cos(c)-x*Math.sin(c)]; return [x, y, z];
}
if (CAVES) ZONES.push(
  { name: 'The Starry Grotto', line: 'A pocket of air, and a sky of its own', carve: false,
    c: [-9,-1,70], r: [11,8,11], floor: -5.4, fog: [.075,.026,.020], chord: [146.8,220,293.7,370], exposure: 1.15, haze: .5, fill: [.002,.008,.015] },
  { name: 'The Lost Ship', line: 'She came to rest here, and left a light on', carve: false,
    c: [-8,-33,68], r: [15,14,20], floor: -44.5, fog: [.070,.026,.021], chord: [103.8,155.6,207.7,261.6], exposure: 1.7, haze: .8, fill: [.012,.040,.062] });
// The Shell Grotto, the mermaids' own room (src/grotto.js): made when the game loads, nothing of it is in the baked cave files. Its passage leaves the one between the Sunwell and Ocean's Edge, past the free preview's gate.
export const GROTTO = !!globalThis.location && !globalThis.LIVE;
export const SHELL = { c: [-9,-19,37], r: [6.6,5,6.6], floor: -22.4, tube: [[13.4,-23.6,39.2,1.9],[8.6,-23.4,43.2,1.9],[3.0,-22.2,43.4,1.9],[-1.2,-20.8,39.6,2.0],[-5,-20,37.4,2.6]] };
const HIDDEN = CAVES ? 2 : 0;                         // how many of the places are hidden caves; the grotto comes after them
if (GROTTO) ZONES.push({ name: 'The Shell Grotto', line: 'Hush. They think nobody is watching', carve: false, id: 9,      // id: its number in saved games, the same with or without the hidden caves
  c: [-9,-19,37], r: [8,7,8], floor: -22.4, fog: [.050,.030,.024], chord: [146.8,220,293.7,370], exposure: 1.4, haze: .25, fill: [.045,.034,.055] });
const seg = (p, a, b) => { const d = [0,1,2].map(i => b[i]-a[i]), t = Math.max(0, Math.min(1, ((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1]+(p[2]-a[2])*d[2])/(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]))); return a[3]+(b[3]-a[3])*t - Math.hypot(p[0]-a[0]-d[0]*t, p[1]-a[1]-d[1]*t, p[2]-a[2]-d[2]*t); };
const oval = (p, o) => { const q = p.map((v,i) => (v-o.c[i])/o.r[i]), k = Math.hypot(...q); return k < .001 ? Math.min(...o.r) : k*(1-k)/Math.hypot(...q.map((v,i) => v/o.r[i])); };
export const inSecretBox = (x, z) => CAVES && x < 9 && z > 46 && z < 97;   // rock overhead: here the waterline is no way out to the sky
export const tubeDepth = (p, tube) => { let m = -1e3; for (let i = 0; i+1 < tube.length; i++) m = Math.max(m, seg(p,tube[i],tube[i+1])); return m; };
// How much a point belongs to the hidden caves, 0 to 1. Fades out towards both ways in.
export function secretness(p) {
  if (!CAVES || p[0] > 15 || p[2] < 44 || p[2] > 96) return 0;
  const d = Math.max(oval(p,SECRET.grotto), oval(p,SECRET.cavern), tubeDepth(p,SECRET.squeeze), tubeDepth(p,SECRET.drop), tubeDepth(p,SECRET.slide)), k = Math.max(0,Math.min(1,(d+3.5)/3)), e = Math.max(0,Math.min(1,(15-p[0])/6));
  return k*k*(3-2*k)*e*e*(3-2*e);
}

// How much a point belongs to the Shell Grotto, 0 to 1: it grows along the passage.
export const shellness = p => { if (!GROTTO || p[0] > 11 || p[0] < -18 || p[2] < 28 || p[2] > 46 || p[1] > -11) return 0; const d = Math.max(oval(p,SHELL),tubeDepth(p,SHELL.tube)), k = Math.max(0,Math.min(1,(d+1.5)/1.5))*Math.max(0,Math.min(1,(10-p[0])/10)); return k*k*(3-2*k); };

// The great tree above the Cathedral of Stone (src/tree.js): not in the released game until the owner says so.
export const TREES = !!globalThis.location && !globalThis.LIVE;

// The courtyard above the Drowned Temple (src/court.js): the same.
export const COURTS = TREES;

// Places where a diver may lift their head out of the water.
export const openAir = (x, z) => Math.hypot(x, z) < 11.8 || (Math.abs(x-COVE.x) < 23 && z > 72) || (CAVES && Math.hypot(x-SECRET.grotto.c[0], z-SECRET.grotto.c[2]) < 8.5);

// Route through the caves: [x, y, z, tunnel radius]
export const ROUTE = [
  [0, -10, 6, 5], [0, -18, -12, 5], [2, -22, -22, 4.2], [9, -25, -33, 4.4], [14, -26, -46, 5],
  [15, -27, -60, 5], [24, -31, -73, 4.6], [38, -34, -80, 3.8], [50, -36, -84, 5], [60, -37, -84, 5],
  [73, -41, -73, 3.8], [81, -46, -56, 3.9], [84, -49, -42, 5], [84, -49, -24, 5], [80, -47, -8, 4],
  [73, -46, 4, 4.2], [72, -46, 14, 5], [72, -46, 30, 5], [64, -42, 43, 4.2], [52, -36, 52, 4.6],
  [38, -32, 63, 5], [35, -29, 77, 5], [33, -19, 88, 5], [35, -7, 92, 5], [36, 1.15, 91, 3], [30, 1.15, 88, 3], [28, -8, 92, 5], [31, -22, 84, 5], [28, -29, 70, 5], [26, -29, 58, 5], [14, -24, 40, 3.8], [6, -19, 24, 4], [3, -13, 13, 5],
];

// Openings to the surface; `at` is where the shaft of sun should land.
export const SHAFTS = [
  { zone: 0, at: [0, 0, 0], r: 12.5, rays: 30, w: [0.7, 3.0], power: 1 },
  { zone: 1, at: [17, -34, -62], r: 2.7, rays: 9, w: [0.5, 1.8], power: 2.8 },
  { zone: 1, at: [3, -34, -47], r: 1.9, rays: 7, w: [0.4, 1.3], power: 2.2 },
  { zone: 2, at: [51, -44, -89], r: 2.6, rays: 9, w: [0.5, 1.7], power: 2.6 },
  { zone: 4, at: [72, -48, 22], r: 3.4, rays: 12, w: [0.5, 2.0], power: 3.0 },
];

export const TEMPLE = { x: 72, z: 22, floor: -52.2, ringY: -46 };
export const LIGHT_SCALE = 4;                       // baked light is stored as sqrt(L / scale)

export function norm(v) { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }
export function surfacePoint(s) {                   // where a shaft crosses y = 0
  const t = -s.at[1] / SUN[1];
  return [s.at[0] + SUN[0] * t, 0, s.at[2] + SUN[2] * t];
}
export function zoneWeights(p, plain) {              // plain: as if the hidden caves were not there
  const s = plain ? 0 : secretness(p), g = plain ? 0 : shellness(p), n = 7, open = weigh(p, ZONES.slice(0,n)); if (!CAVES && !GROTTO) return open;
  const all = [...open.map(v => v*(1-s)), ...(s ? weigh(p, ZONES.slice(n,n+HIDDEN)).map(v => v*s) : Array(HIDDEN).fill(0))]; return GROTTO ? [...all.map(v => v*(1-g)),g] : all;
}
function weigh(p, zones) {
  let sum = 0;
  const w = zones.map(z => {
    const k = Math.hypot((p[0]-z.c[0])/z.r[0], (p[1]-z.c[1])/z.r[1], (p[2]-z.c[2])/z.r[2]);
    const v = Math.exp(-Math.max(0, k - 0.7) * 5); sum += v; return v;
  });
  return w.map(v => v / (sum || 1));
}
export function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
