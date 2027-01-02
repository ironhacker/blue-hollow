// Swimming on a phone or tablet: a round pad under the left thumb to swim, a drag anywhere else to look, and a few buttons. Shown once the screen is touched, or from the start where touch is all there is.
const CSS = `#touch{display:none}.playing.touch #touch{display:block}#touch *{touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#pad{position:fixed;left:calc(18px + env(safe-area-inset-left));bottom:calc(22px + env(safe-area-inset-bottom));width:132px;height:132px;border-radius:50%;border:2px solid rgba(169,219,230,.55);background:rgba(3,32,45,.35)}#pad::before{content:"";position:absolute;inset:44px;border-radius:50%;border:1px solid rgba(169,219,230,.3)}
#knob{position:absolute;left:38px;top:38px;width:56px;height:56px;border-radius:50%;background:rgba(255,212,138,.85);pointer-events:none}
#acts{position:fixed;right:calc(14px + env(safe-area-inset-right));bottom:calc(22px + env(safe-area-inset-bottom));display:grid;grid-template-columns:1fr 1fr;gap:10px}#acts button{min-width:76px;min-height:48px;padding:8px 14px;font-size:15px;background:rgba(3,32,45,.5)}#acts [aria-pressed=true]{border-color:var(--pearl);color:var(--pearl)}
.touch #hud{bottom:auto;top:calc(12px + env(safe-area-inset-top))}.touch #keys{display:none}.touch #toast{bottom:calc(172px + env(safe-area-inset-bottom));width:max-content;max-width:calc(100vw - 32px)}`;

export function buildTouch({ player, canvas, act, state, hello, look }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style); const root = document.createElement('div'); root.id = 'touch';
  root.innerHTML = '<div id="pad" role="application" aria-label="Swim: push the way you want to go"><div id="knob"></div></div><div id="acts"><button data-do="drift">Drift</button><button data-do="torch">Torch</button><button data-do="book">Book</button>'+(look ? '<button data-do="look">Look</button>' : '')+'<button data-do="start">Exit</button></div>'; document.body.append(root);
  const pad = root.querySelector('#pad'), knob = root.querySelector('#knob'), buttons = [...root.querySelectorAll('button')], R = 46; let finger = null;
  const move = (x, y) => { const l = Math.hypot(x,y), k = l > R ? R/l : 1, f = Math.max(0,Math.min(1,(l-6)/(R-6))); knob.style.transform = `translate(${x*k}px,${y*k}px)`; player.stick.x = l ? x/l*f : 0; player.stick.y = l ? y/l*f : 0; };
  const from = e => { const r = pad.getBoundingClientRect(); move(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2); }, letGo = () => { finger = null; move(0,0); };
  pad.addEventListener('pointerdown',e => { if (finger !== null) return; finger = e.pointerId; pad.setPointerCapture(finger); from(e); }); pad.addEventListener('pointermove',e => { if (e.pointerId === finger) from(e); });
  for (const n of ['pointerup','pointercancel','lostpointercapture']) pad.addEventListener(n,e => { if (e.pointerId === finger) letGo(); }); addEventListener('blur',letGo);
  const show = () => { const s = state(); for (const b of buttons) if (b.dataset.do in s) b.setAttribute('aria-pressed',s[b.dataset.do]); };
  for (const b of buttons) b.addEventListener('click',() => { act(b.dataset.do); show(); }); setInterval(() => { if (document.body.classList.contains('touch')) show(); },500);
  let greeted = false; const on = () => { document.body.classList.add('touch'); }, greet = () => { if (!greeted && document.body.classList.contains('touch')) { greeted = true; hello(); } };
  if (matchMedia('(hover: none) and (pointer: coarse)').matches) on(); canvas.addEventListener('pointerdown',e => { if (e.pointerType === 'touch') { on(); greet(); } });
  return { greet, letGo };
}
