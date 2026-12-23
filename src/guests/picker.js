// The guest picker for the lobby: a turning figure under a motel lamp, a name, a line, and eight portraits to choose from.
//   const picker = createGuestPicker({ onPick: (body) => net.send({ t: 'pick', body }) });
//   document.querySelector('.lobby-panel').before(picker.el);
//   picker.update(players, myId);   // on every welcome and room message; players need id, name, body
//   picker.stop();                  // when the game starts: gives the graphics memory back
// It never decides anything itself. It asks through onPick, and shows whatever update() says.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GUESTS } from './guests.js';

const CSS = `
.gp{box-sizing:border-box;width:300px;flex:none;color:#f2e9d8;font:14px/1.45 Inter,system-ui,sans-serif;background:rgba(12,9,8,.86);border:1px solid rgba(255,179,92,.28);border-radius:6px;padding:18px 18px 16px;text-align:center;user-select:none}
.gp *{box-sizing:border-box}.gp-k{font:11px 'Share Tech Mono',ui-monospace,monospace;letter-spacing:.28em;color:#ffb35c}
.gp-stage{position:relative;height:290px;margin:8px -6px 0;cursor:grab;touch-action:pan-y}.gp-stage:active{cursor:grabbing}.gp-stage canvas{position:absolute;inset:0;width:100%;height:100%}
.gp-arrow{position:absolute;top:50%;width:36px;height:52px;margin-top:-26px;border:0;background:none;color:#f2e9d8;opacity:.6;font:30px/1 'Bebas Neue',sans-serif;cursor:pointer}.gp-arrow:hover{opacity:1}.gp-arrow[data-d="-1"]{left:0}.gp-arrow[data-d="1"]{right:0}
.gp-name{font:28px/1 'Bebas Neue',Impact,sans-serif;letter-spacing:.06em;margin-top:6px}.gp-line{min-height:40px;margin:5px 4px 12px;font-size:13px;color:#c9bda6;text-wrap:balance}.gp-line.is-taken{color:#ff9a7a}
.gp-row{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}.gp-p{position:relative;padding:0;aspect-ratio:3/4;border:1px solid rgba(255,255,255,.12);border-radius:3px;background:#1a1411 center/cover;cursor:pointer;overflow:hidden}
.gp-p:hover{border-color:rgba(255,179,92,.7)}.gp-p[aria-pressed=true]{border-color:#ffb35c;box-shadow:0 0 0 1px #ffb35c}.gp-p.is-taken{filter:grayscale(1) brightness(.45)}.gp button:focus-visible{outline:2px solid #ffb35c;outline-offset:2px}
:has(> .gp){gap:18px;flex-wrap:wrap;overflow-y:auto;align-items:safe center;align-content:safe center;padding-block:14px;box-sizing:border-box}
@media (max-width:980px){.gp{width:min(100%,460px)}.gp-stage{height:210px}}`;

export function createGuestPicker({ onPick = () => {}, models = '/models/rocketbox-v', portraits = '/guests/', loader = new GLTFLoader() } = {}) {
  if (!document.getElementById('gp-css')) { const s = document.createElement('style'); s.id = 'gp-css'; s.textContent = CSS; document.head.append(s); }
  const el = document.createElement('section'); el.className = 'gp'; el.setAttribute('aria-label', 'Choose who you are');
  el.innerHTML = `<div class="gp-k">WHO CHECKED IN?</div><div class="gp-stage"><button type="button" class="gp-arrow" data-d="-1" aria-label="Previous guest">‹</button><button type="button" class="gp-arrow" data-d="1" aria-label="Next guest">›</button></div><div class="gp-name"></div><div class="gp-line" aria-live="polite"></div><div class="gp-row"></div>`;
  const stage = el.querySelector('.gp-stage'), nameEl = el.querySelector('.gp-name'), lineEl = el.querySelector('.gp-line'), row = el.querySelector('.gp-row');
  const thumbs = GUESTS.map((g, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'gp-p'; b.style.backgroundImage = `url(${portraits}${g.id}.jpg)`; b.addEventListener('click', () => go(i)); row.append(b); return b; });
  let players = [], me = null, at = 0, mine = null, asked = null, dead = false; // asked: the last guest we asked for, so a late answer to an earlier click cannot pull the view back
  const owner = (g) => players.find((p) => p.id !== me && p.body === g.body);

  function paint() {
    const g = GUESTS[at], who = owner(g); nameEl.textContent = g.name; lineEl.textContent = who ? `Taken by ${who.name || 'another guest'}.` : g.line; lineEl.classList.toggle('is-taken', !!who);
    thumbs.forEach((b, i) => { const t = owner(GUESTS[i]); b.classList.toggle('is-taken', !!t); b.setAttribute('aria-pressed', String(GUESTS[i].body === mine)); b.setAttribute('aria-label', GUESTS[i].name + (t ? `, taken by ${t.name || 'another guest'}` : GUESTS[i].body === mine ? ', you' : '')); b.title = GUESTS[i].name; });
    show(g); if (figure) dim(!!who);
  }
  function go(i) { at = (i + GUESTS.length) % GUESTS.length; spin = 0.35; const g = GUESTS[at]; paint(); asked = !owner(g) && (g.body !== mine || asked !== null) ? g.body : null; if (asked !== null) onPick(g.body); }
  for (const a of el.querySelectorAll('.gp-arrow')) a.addEventListener('click', () => go(at + Number(a.dataset.d)));

  // The figure. One small renderer that only runs while the lobby is up.
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; stage.prepend(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20), turn = new THREE.Group(); scene.add(turn); cam.position.set(0, 1.12, 5.15); cam.lookAt(0, 0.9, 0);
  scene.add(new THREE.HemisphereLight(0x9aa0b4, 0x3a281c, 1.5)); const light = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); }; light(0xffdcb4, 3, 1.2, 2.4, 3.6); light(0xff4f6d, 2.2, -3, 1.8, -2.2); light(0x6f9bff, 1.1, 3, 1.5, -2.5);
  const pool = document.createElement('canvas'); pool.width = pool.height = 128; { const c = pool.getContext('2d'), r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,196,130,.5)'); r.addColorStop(0.35, 'rgba(190,120,70,.22)'); r.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pool), transparent: true, depthWrite: false })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const loaded = new Map(); let figure = null, wanted = null, spin = 0.35, drag = null, raf = 0, last = 0; const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const load = (g) => { if (!loaded.has(g.body)) loaded.set(g.body, loader.loadAsync(`${models}${g.body}.glb`).then((gl) => {
    const o = gl.scene, holder = new THREE.Group(), mixer = new THREE.AnimationMixer(o), idle = gl.animations.find((a) => /idle/i.test(a.name)), mats = new Set();
    if (idle) { mixer.clipAction(idle).play(); mixer.setTime(0); } o.updateMatrixWorld(true); const box = new THREE.Box3(), b = new THREE.Box3();
    o.traverse((m) => { if (!m.isMesh) return; m.frustumCulled = false; if (m.isSkinnedMesh) { m.computeBoundingBox(); box.union(b.copy(m.boundingBox).applyMatrix4(m.matrixWorld)); } for (const t of [].concat(m.material)) { t.metalness = 0; t.roughness = Math.max(t.roughness, 0.7); if (t.transparent) { t.transparent = false; t.alphaTest = 0.45; t.depthWrite = true; t.side = THREE.DoubleSide; } mats.add(t); } });
    const k = g.height / Math.max(box.max.y - box.min.y, 0.001); holder.add(o); holder.scale.setScalar(k); holder.position.set(-k * (box.min.x + box.max.x) / 2, -k * box.min.y, -k * (box.min.z + box.max.z) / 2); return { holder, mixer, mats };
  })); return loaded.get(g.body); };
  const dim = (v) => { for (const t of figure.mats) t.color.setScalar(v ? 0.22 : 1); };
  function show(g) { if (wanted === g.body) return; wanted = g.body; load(g).then((f) => { if (dead || wanted !== g.body) return; turn.clear(); turn.add(f.holder); figure = f; dim(!!owner(g)); }).catch((e) => { loaded.delete(g.body); if (wanted === g.body) wanted = null; console.warn('[guests] no figure for', g.id, e); }); }
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = e.clientX; stage.setPointerCapture(e.pointerId); }); stage.addEventListener('pointermove', (e) => { if (drag === null) return; spin += (e.clientX - drag) * 0.012; drag = e.clientX; }); for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, () => { drag = null; });
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; // hidden with the lobby
    const c = renderer.domElement, r = renderer.getPixelRatio(); if (c.width !== Math.floor(w * r) || c.height !== Math.floor(h * r)) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    if (drag === null && !still) spin += dt * 0.35; turn.rotation.y = spin; figure?.mixer.update(dt); renderer.render(scene, cam);
  }
  raf = requestAnimationFrame(frame);

  return {
    el,
    update(list, myId) { players = list || []; me = myId; const was = mine; mine = players.find((p) => p.id === me)?.body ?? null; if (mine !== was && mine !== null && (asked === null || asked === mine)) at = Math.max(0, GUESTS.findIndex((g) => g.body === mine)); if (asked === mine) asked = null; paint(); },
    stop() { if (dead) return; dead = true; cancelAnimationFrame(raf); for (const p of loaded.values()) p.then((f) => f.holder.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); for (const t of [].concat(m.material)) { for (const v of Object.values(t)) if (v?.isTexture) v.dispose(); t.dispose(); } } })).catch(() => {}); renderer.dispose(); renderer.forceContextLoss(); el.remove(); },
  };
}
