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
// Places where a diver may lift their head out of the water.
export const openAir = (x, z) => Math.hypot(x, z) < 11.8 || (Math.abs(x-COVE.x) < 23 && z > 72);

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
export function zoneWeights(p) {
  let sum = 0;
  const w = ZONES.map(z => {
    const k = Math.hypot((p[0]-z.c[0])/z.r[0], (p[1]-z.c[1])/z.r[1], (p[2]-z.c[2])/z.r[2]);
    const v = Math.exp(-Math.max(0, k - 0.7) * 5); sum += v; return v;
  });
  return w.map(v => v / (sum || 1));
}
export function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
