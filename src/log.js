// Notes how the game is running: where the diver is, the frame rate, the detail level and what is going on. One line every five seconds.
// It stays on the headset: in the browser console, and the last two visits in localStorage ('log' and 'log-before'). Nothing is sent anywhere.
const EVERY = 5, KEEP = 400, lines = []; let shelved = false, saveT = 0, n = 0, span = 0, worst = 0, busy = 0, slow = 0, off = 0, hard = 0;
const save = () => { try { if (!shelved) { shelved = true; const old = localStorage.getItem('log'); if (old) localStorage.setItem('log-before',old); } localStorage.setItem('log',lines.join('\n')); } catch { /* storage full or private: the console still has it */ } };
export function note(what) { const s = `[Blue Hollow] ${(performance.now()/1000).toFixed(1)}s ${what}`; lines.push(s); if (lines.length > KEEP) lines.splice(0,lines.length-KEEP); console.info(s); }
export const keepLog = save;
// raw: seconds since the last frame; ms: how long the game's own work took; about(): the rest of the line, asked for only when one is due
// hz: the screen's refresh rate. A frame more than a fifth away from a whole number of refreshes counts as off the beat, which looks like judder even at a good average
export function tick(raw, ms, hz, about) {
  if (raw > 1) { n = span = worst = busy = slow = off = hard = 0; return; } n++; span += raw; busy += ms; hard = Math.max(hard,ms); worst = Math.max(worst,raw); const r = raw*hz; if (r > 1.5) slow++; if (Math.abs(r-Math.max(1,Math.round(r))) > .2) off++;
  if (span < EVERY) return; note(`${Math.round(n/span)} fps, slowest frame ${Math.round(worst*1000)} ms, ${slow} gaps over 1.5 refreshes, ${Math.round(off/n*100)}% off the beat of ${Math.round(hz)} Hz, game work ${(busy/n).toFixed(1)} ms, at most ${hard.toFixed(0)} | ${about()}`); n = span = worst = busy = slow = off = hard = 0; if ((saveT += EVERY) >= 30) { saveT = 0; save(); }
}
