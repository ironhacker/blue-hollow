// The Quest store app. It opens straight into VR and shows this lobby while the cave loads: the controls, a progress bar, and a press to begin.
// Meta's sign of a packaged app is getDigitalGoodsService; ?app is for testing. Should a browser tab ever show that sign too, VR is refused there without a press and the start screen appears as usual.
import { buildLobby } from './lobby.js';
export const APP = window.getDigitalGoodsService !== undefined || new URLSearchParams(location.search).has('app');

const TEST = new URLSearchParams(location.search).has('app'), KIT = { optionalFeatures: ['local-floor','hand-tracking'] };

// ?app in an ordinary headset browser: VR needs a press there, so ask for one, then carry on exactly as the installed app does
function preview() {
  const $ = id => document.getElementById(id), vr = $('vr'), rest = [$('swim'),$('tour')]; rest.forEach(b => { b.hidden = true; }); vr.disabled = false; vr.textContent = 'Preview the app'; document.body.classList.add('ready');
  return new Promise(done => { vr.onclick = () => { vr.onclick = null; navigator.xr.requestSession('immersive-vr',KIT).catch(() => null).then(s => { rest.forEach(b => { b.hidden = false; }); vr.disabled = true; done(s); }); }; });
}

// What is drawn each frame: the lobby first, then the game. three.js is told only once, before VR opens: told again during VR, it also starts the page's own clock,
// and the installed app then drew everything twice, for the headset and for the page behind it. Whatever the page's clock still sends during VR is left out.
let shown = null, told = false; export const doubled = { n: 0 };
export function draw(renderer, f) {
  shown = f; if (told) return; told = true; renderer.setAnimationLoop((now, xrFrame) => { if (renderer.xr.isPresenting && !xrFrame) { doubled.n++; return; } shown?.(now); }); }

export async function openApp(renderer) {
  // index.html asked for VR the moment the page opened, because opening the app counts as the press VR needs only briefly
  const session = await window.vrAsked ?? (TEST && await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false) ? await preview() : null); if (!session || session.over) return null;
  navigator.storage?.persist?.().catch(() => {});           // ask the headset not to clear pearls and the book when space runs low
  let ended = false, go; const over = new Promise(r => session.addEventListener('end',() => { ended = true; go?.(null); r(); }));
  const hands = [0,1].map(i => renderer.xr.getController(i)); for (const h of hands) { h.addEventListener('connected',e => { h.userData.src = e.data; }); h.addEventListener('disconnected',() => { h.userData.src = null; }); }

  const lobby = buildLobby(); draw(renderer,now => lobby.frame(now,renderer));
  try { await renderer.xr.setSession(session); } catch { draw(renderer,null); await session.end().catch(() => {}); return null; }
  renderer.xr.getReferenceSpace()?.addEventListener('reset',lobby.place);      // recentred: bring the page round in front again
  if (session.supportedFrameRates?.includes?.(72)) session.updateTargetFrameRate(72).catch(() => {});
  return {
    progress: lobby.progress, isReady: () => !!go && !ended,
    // waits for the animals, then draws everything once out of sight behind the lobby, so nothing has to be prepared in the middle of a swim
    async fill(scene, loads) {
      const from = loads.done, until = performance.now()+20000; while (!ended && loads.done < loads.asked && performance.now() < until) { lobby.progress(.7+.2*(loads.done-from)/Math.max(1,loads.asked-from)); await new Promise(r => setTimeout(r,60)); }
      if (!ended) await Promise.race([lobby.warm(scene),over]); lobby.stopWarming();
    },
    // resolves with the session at the first press, once the lobby has faded, or with null if VR was left before that
    async ready() { lobby.ready(); const s = ended ? null : await new Promise(r => { go = r; session.addEventListener('selectstart',() => { lobby.leave(); setTimeout(() => r(ended ? null : session),450); },{ once: true }); }); lobby.dispose(); return s; },
  };
}
