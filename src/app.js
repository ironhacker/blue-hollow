// The Quest store app. It opens straight into VR and shows this lobby while the cave loads: the controls, a progress bar, and a press to begin.
// Meta's sign of a packaged app is getDigitalGoodsService; ?app is for testing. Should a browser tab ever show that sign too, VR is refused there without a press and the start screen appears as usual.
import * as THREE from 'three';
export const APP = window.getDigitalGoodsService !== undefined || new URLSearchParams(location.search).has('app');

const CONTROLS = [['Trigger or pinch','Glide where that hand points'],['Grip and pull','Swim with your arms'],['Left stick','Swim where you look'],['Right stick','Turn, rise and sink'],['A','Drift with the current'],['B','Torch'],['Tap your left wrist','Creature book']];

export async function openApp(renderer) {
  if (!await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false)) return null;
  // opening the app counts as the press that VR needs, but only for a moment, so this comes before any loading
  const session = await navigator.xr.requestSession('immersive-vr',{ optionalFeatures: ['local-floor','hand-tracking'] }).catch(() => null); if (!session) return null;
  navigator.storage?.persist?.().catch(() => {});           // ask the headset not to clear pearls and the book when space runs low
  let ended = false, done = 0, loaded = false, go; session.addEventListener('end',() => { ended = true; go?.(null); });
  const hands = [0,1].map(i => renderer.xr.getController(i)); for (const h of hands) { h.addEventListener('connected',e => { h.userData.src = e.data; }); h.addEventListener('disconnected',() => { h.userData.src = null; }); }

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72,1,.08,60); scene.background = new THREE.Color(0x02202e);
  const c = document.createElement('canvas'); c.width = 1400; c.height = 1050; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const page = new THREE.Mesh(new THREE.PlaneGeometry(2,1.5), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); page.visible = false; scene.add(page);
  // slow motes all around, so there is something to look at in every direction
  const at = new Float32Array(900); for (let i = 0; i < 300; i++) { const a = i*2.39996, y = 1-2*(i+.5)/300, r = 3+(i*7%11)*.5, k = Math.sqrt(1-y*y); at.set([Math.cos(a)*k*r, y*r+1.2, Math.sin(a)*k*r],i*3); }
  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(at,3)), new THREE.PointsMaterial({ color: 0x7fd6e6, size: .025, transparent: true, opacity: .6 })); scene.add(motes);

  function draw() {
    x.clearRect(0,0,c.width,c.height); x.fillStyle = 'rgba(3,32,45,.9)'; x.beginPath(); x.roundRect(6,6,c.width-12,c.height-12,60); x.fill();
    x.textAlign = 'center'; x.fillStyle = '#f2fbff'; x.font = '400 120px Georgia, serif'; x.fillText('Blue Hollow',700,170);
    x.font = '400 42px system-ui, sans-serif'; CONTROLS.forEach(([a,b],i) => { const y = 280+i*68; x.textAlign = 'right'; x.fillStyle = '#ffd48a'; x.fillText(a,610,y); x.textAlign = 'left'; x.fillStyle = '#f2fbff'; x.fillText(b,660,y); });
    x.textAlign = 'center'; if (loaded) { x.fillStyle = '#ffd48a'; x.font = '600 56px system-ui, sans-serif'; x.fillText('Pull a trigger or pinch to dive in',700,910); }
    else { x.fillStyle = '#a9dbe6'; x.fillText(done < 1 ? 'Filling the cave with water' : 'Almost ready',700,860); x.fillStyle = 'rgba(169,219,230,.25)'; x.fillRect(350,910,700,10); x.fillStyle = '#ffd48a'; x.fillRect(350,910,700*done,10); }
    tex.needsUpdate = true;
  }
  draw(); let shown = 0;
  renderer.setAnimationLoop(now => {
    const p = camera.position; if (!page.visible && p.lengthSq() > 1e-6) { const f = new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion); f.y = 0; f.normalize(); page.position.copy(p).addScaledVector(f,2.2); page.rotation.y = Math.atan2(-f.x,-f.z); page.visible = true; }
    if (done !== shown) { shown = done; draw(); } motes.rotation.y = now*.00001; renderer.render(scene,camera);
  });
  try { await renderer.xr.setSession(session); } catch { renderer.setAnimationLoop(null); await session.end().catch(() => {}); return null; }
  renderer.xr.getReferenceSpace()?.addEventListener('reset',() => { page.visible = false; });      // recentred: bring the page round in front again
  if (session.supportedFrameRates?.includes?.(72)) session.updateTargetFrameRate(72).catch(() => {});
  return {
    progress(p) { done = p; },
    // resolves with the session at the first press, or with null if VR was left before that
    async ready() { loaded = true; draw(); const s = ended ? null : await new Promise(r => { go = r; session.addEventListener('selectstart',() => r(session),{ once: true }); }); page.geometry.dispose(); tex.dispose(); motes.geometry.dispose(); return s; },
  };
}
