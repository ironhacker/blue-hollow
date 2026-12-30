// Everything you hear is synthesised: water, breath, chamber chords, pearls and whale song.
import { ZONES } from './world.js';
let ac, gate, out, wet, pad = [], breath, deep, surf, air = false, muted = false, held = false;
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(p,t+a); g.gain.exponentialRampToValueAtTime(.0001,t+a+d); };
export function startAudio(told) {
  if (ac) { wake(); return; } ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: .1 });      // a tenth of a second in hand, so a busy headset (recording video, say) doesn't break the sound up
   out = ac.createGain(); out.gain.value = 0; out.gain.linearRampToValueAtTime(muted?0:.8, ac.currentTime+4); gate = ac.createGain(); gate.gain.value = held ? 0 : 1; out.connect(gate).connect(ac.destination);
  ac.onstatechange = () => { told?.(ac.state); if (held && asleep && ac.state === 'running') ac.suspend(); }; if (held) hush();      // stays silent if something else wakes it
  const N = ac.sampleRate*5, ir = ac.createBuffer(2,N,ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < N; i++) { l += ((Math.random()*2-1)-l)*(.45*Math.exp(-i/N*3)+.03); d[i] = l*Math.exp(-i/N*6); } }
  const rev = ac.createConvolver(); rev.buffer = ir; wet = ac.createGain(); wet.gain.value = 1.4; wet.connect(rev).connect(out);
  const nb = ac.createBuffer(1,ac.sampleRate*6,ac.sampleRate), nd = nb.getChannelData(0); let b = 0; for (let i = 0; i < nd.length; i++) { b = (b+.02*(Math.random()*2-1))/1.02; nd[i] = b*3.5; } const L = nd.length, X = 8000; for (let i = 0; i < X; i++) nd[i] = nd[i]*i/X + nd[L-X+i]*(1-i/X);
  const noise = (f, q, type, g) => { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; s.loopEnd = (L-X)/ac.sampleRate; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const a = ac.createGain(); a.gain.value = g; s.connect(fl).connect(a).connect(out); s.start(); return [a, fl]; };
  deep = noise(170,.4,'lowpass',.55); surf = noise(900,.35,'bandpass',0); breath = noise(620,1.1,'bandpass',0);
  for (let i = 0; i < 4; i++) { const g = ac.createGain(), f = ac.createBiquadFilter(), p = ac.createStereoPanner(); g.gain.value = .032; f.type = 'lowpass'; f.frequency.value = 520; p.pan.value = (i-1.5)*.45; const os = [-4,5].map(dt => { const o = ac.createOscillator(); o.type = i%2?'triangle':'sine'; o.detune.value = dt; o.frequency.value = ZONES[0].chord[i]; o.connect(g); o.start(); return o; });
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .04+i*.017; lg.gain.value = .022; lfo.connect(lg).connect(g.gain); lfo.start(); g.connect(f).connect(p).connect(wet); pad.push(os); }
}
export const setZone = i => ac && pad.forEach((os,k) => os.forEach(o => o.frequency.setTargetAtTime(ZONES[i].chord[k], ac.currentTime, 2.5)));
export function setAir(on, cave) {                          // cross the surface: rumble and bubbles give way to surf and birds
  if (!ac || on === air) return; air = on; const t = ac.currentTime; deep[0].gain.setTargetAtTime(on?.10:.55,t,.12); surf[0].gain.setTargetAtTime(on?(cave?.05:.34):0,t,.2); splash();
}
function splash() { const t = ac.currentTime, b = ac.createBufferSource(), n = ac.createBuffer(1,ac.sampleRate*.6,ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random()*2-1)*Math.exp(-i/d.length*6); b.buffer = n; const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.value = 1400; g.gain.value = .22; b.connect(f).connect(g).connect(out); b.start(t); }
export function bird() { if (!ac || !air) return; const t = ac.currentTime, f = 1700+Math.random()*1400, n = 2+Math.random()*4|0; for (let i = 0; i < n; i++) { const o = ac.createOscillator(), g = ac.createGain(), s = t+i*.16; o.frequency.setValueAtTime(f*(.85+Math.random()*.3),s); o.frequency.exponentialRampToValueAtTime(f*(1.1+Math.random()*.4),s+.09); env(g,s,.015,.018,.1); o.connect(g); g.connect(out); g.connect(wet); o.start(s); o.stop(s+.2); } }
// Silence while the game is paused, hidden or left. Sound made while the headset is busy elsewhere breaks up, so it fades out within a moment and then stops completely, and fades back in on return.
let asleep = false, bed = 0;
function hush() { const t = ac.currentTime; gate.gain.cancelScheduledValues(t); gate.gain.setTargetAtTime(0,t,.03); clearTimeout(bed); bed = setTimeout(() => { asleep = true; if (held && ac.state === 'running') ac.suspend(); },180); }
export function hold(on) {
  if (on === held) return; held = on; if (!ac) return; if (on) { hush(); return; } clearTimeout(bed); asleep = false;
  ac.resume().then(() => { if (held) return; const t = ac.currentTime; gate.gain.cancelScheduledValues(t); gate.gain.setTargetAtTime(1,t,.15); }).catch(() => {}); }
export const sounding = () => ac ? { state: ac.state, level: gate.gain.value, held } : null;      // for the tests
export function wake() { if (ac?.state === 'suspended' && !held) ac.resume(); }
export const isMuted = () => muted;
export const toggleMute = () => { muted = !muted; if (ac) out.gain.setTargetAtTime(muted?0:.8, ac.currentTime, .2); return muted; };
export function inhale() { if (!ac || air) return; const t = ac.currentTime, [g,f] = breath; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(.10,t,.5); g.gain.setTargetAtTime(0,t+1.5,.25); f.frequency.setTargetAtTime(1100,t,.7); }
export function exhale() { if (!ac || air) return; const t = ac.currentTime; breath[1].frequency.setTargetAtTime(380,t,.2); for (let i = 0; i < 9; i++) bubble(t+i*.11+Math.random()*.12); }
function bubble(t) { const o = ac.createOscillator(), g = ac.createGain(), f = 240+Math.random()*420; o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(f*(1.6+Math.random()),t+.09); env(g,t,.012,.035,.09); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t+.2); }
const SCALE = [440,493.9,554.4,659.3,740,880,987.8,1108.7,1318.5,1480,1760,1975.5];
export function chime(n) { if (!ac) return; const t = ac.currentTime; [0,4,7].forEach((s,k) => [1,2.01,3.02].forEach((h,j) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = SCALE[Math.min(11,n)]*[1,1.25,1.5][k]*h/2; env(g,t+k*.14,.01,.09/(1+j*2),3-j*.7); o.connect(g).connect(wet); g.connect(out); o.start(t+k*.14); o.stop(t+4); })); }
export function sparkle() { if (!ac) return; const t = ac.currentTime; [0,2,4,7].forEach((s,k) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 659.3*2**([0,4,7,12][k]/12); env(g,t+k*.09,.008,.05,1.4); o.connect(g).connect(wet); g.connect(out); o.start(t+k*.09); o.stop(t+k*.09+1.6); }); }
export function chirp() { if (!ac) return; const t = ac.currentTime; for (let i = 0; i < 2; i++) { const o = ac.createOscillator(), g = ac.createGain(), s = t+i*.26; o.frequency.setValueAtTime(1500+i*300,s); o.frequency.exponentialRampToValueAtTime(3400,s+.13); o.frequency.exponentialRampToValueAtTime(2100,s+.22); env(g,s,.02,.035,.2); o.connect(g).connect(wet); g.connect(out); o.start(s); o.stop(s+.3); } }
export function siren(chord) {                       // a far-off, wordless voice
  if (!ac) return; const t0 = ac.currentTime+.2, N = [2,3,1,2]; N.forEach((k,i) => { const t = t0+i*1.25, f = chord[k]*2; for (const [h,a] of [[1,.085],[2,.024],[3,.010]]) { const o = ac.createOscillator(), v = ac.createOscillator(), vg = ac.createGain(), g = ac.createGain(); o.frequency.setValueAtTime(f*h*.97,t); o.frequency.exponentialRampToValueAtTime(f*h,t+.25); v.frequency.value = 5; vg.gain.value = f*h*.006; v.connect(vg).connect(o.frequency); env(g,t,.45,a,i === 3 ? 2.6 : 1.3); o.connect(g).connect(wet); o.start(t); v.start(t); o.stop(t+3.4); v.stop(t+3.4); } }); }
// Mermaid music: a small harp that comes in softly as she nears and fades as she swims off, from her side. Call it every frame; near 0 to 1, side -1 to 1.
const TUNE = [0,2,4,5, 7,5,4,2, 1,3,4,6, 8,6,4,3]; let harp = null, step = 0, pluckAt = 0;
export function mermaidMusic(near, side, chord) {
  if (!ac || (!harp && near <= 0)) return; const now = ac.currentTime;
  if (!harp) { const g = ac.createGain(), p = ac.createStereoPanner(), s = ac.createGain(); g.gain.value = 0; s.gain.value = .55; g.connect(p); p.connect(out); p.connect(s).connect(wet); harp = { g, p }; }
  harp.g.gain.setTargetAtTime(near*near,now,.5); harp.p.pan.setTargetAtTime(side*.7,now,.15); if (near <= .02) { pluckAt = 0; return; }
  if (pluckAt < now) pluckAt = now+.05;
  while (pluckAt < now+.25) { const k = TUNE[step%16], f = chord[k%4]*2**(1+(k>>2)), t = pluckAt+Math.random()*.012, soft = step%4 ? .7 : 1;
    for (const [h,a,d] of [[1,.075,1.7],[2,.026,.9],[3,.012,.5],[4.01,.006,.3]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f*h; env(g,t,.006,a*soft,d); o.connect(g).connect(harp.g); o.start(t); o.stop(t+d+.1); }
    pluckAt += step%16 === 15 ? .92 : .46; step++; } }
export function whale() { if (!ac) return; const t0 = ac.currentTime; [[0,180,310,2.4],[2.9,300,150,3],[6.5,120,420,2.2]].forEach(([d,a,b,l]) => { const t = t0+d, o = ac.createOscillator(), v = ac.createOscillator(), vg = ac.createGain(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 4; o.frequency.setValueAtTime(a,t); o.frequency.exponentialRampToValueAtTime(b,t+l*.6); o.frequency.exponentialRampToValueAtTime(a*.8,t+l); v.frequency.value = 5.2; vg.gain.value = 7; v.connect(vg).connect(o.frequency); env(g,t,.7,.07,l); o.connect(f).connect(g).connect(wet); o.start(t); v.start(t); o.stop(t+l+1); v.stop(t+l+1); }); }
