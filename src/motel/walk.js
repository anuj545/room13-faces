// Walkable test of the full motel. Not the game: no networking, no puzzles. It exists to judge space, light and flow.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildMotel } from './build.js';
import { dressMotel } from './dress.js';
import { spawn } from './layout.js';
import { loadActor, revealShot, sampleShot } from './actors.js';
import { createSound } from './sound.js';
import { furnish } from './furniture.js';

const $ = (id) => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a0d16); scene.fog = new THREE.FogExp2(0x0a0d16, 0.022);
const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 160);
const motel = buildMotel(); scene.add(motel.root);
const dress = dressMotel(scene); motel.colliders.push(...dress.colliders); motel.occluders.push(...dress.occluders);
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.28, 0.5, 1.4); composer.addPass(bloom); composer.addPass(new OutputPass());
const resize = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

const player = new THREE.Group(); player.position.set(spawn.x, 0, spawn.z); player.rotation.y = spawn.h; scene.add(player);
let mixer, acts = {}, cur;
// Walk and run clips carry forward drift on the pelvis; remove the straight-line part so the controller moves the body.
function inPlace(clip) { for (const t of clip.tracks) if (/Pelvis\.position$/.test(t.name)) { const v = t.values, n = v.length / 3; for (let k = 0; k < 3; k++) { const d = v[(n - 1) * 3 + k] - v[k]; for (let i = 0; i < n; i++) v[i * 3 + k] -= (d * i) / (n - 1); } } return clip; }
const ready = new GLTFLoader().loadAsync('/characters/player.glb').then((g) => {
  g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; o.material.metalness = 0; o.material.roughnessMap = null; o.material.roughness = 0.72; } }); player.add(g.scene);
  mixer = new THREE.AnimationMixer(g.scene); for (const c of g.animations) acts[c.name.replace(/^[mf]_|_neutral_01$|_01$/g, '')] = mixer.clipAction(inPlace(c)); play('idle');
});
function play(n) { const a = acts[n]; if (!a || a === cur) return; a.reset().fadeIn(0.2).play(); cur?.fadeOut(0.2); cur = a; }

const furnished = furnish(dress, { motel });
let voss; const cast = loadActor('voss').then((v) => { voss = v; scene.add(v.root); });
let snd, stride = 0; const wake = () => { if (!snd) { const c = new AudioContext(); snd = createSound(c); } };
addEventListener('pointerdown', wake); addEventListener('keydown', wake);
const keys = new Set(); let yaw = spawn.h, pitch = 0.12, camDist = 2.8;
addEventListener('keydown', (e) => { if (e.repeat) return; keys.add(e.code); if (e.code === 'KeyE') useDoor(); if (e.code === 'KeyO') { dress.ownerArrives(); snd?.play('ownerArrives'); } if (e.code === 'KeyK') { act('knock_door', 6); snd?.play('knock', { when: 0.9 }); } if (e.code === 'KeyL') act('listen_door', 7); if (e.code === 'KeyP') { dress.power(!dress.isOn()); snd?.play(dress.isOn() ? 'powerUp' : 'powerDown'); } });
addEventListener('keyup', (e) => keys.delete(e.code)); renderer.domElement.addEventListener('click', () => renderer.domElement.requestPointerLock?.());
addEventListener('mousemove', (e) => { if (document.pointerLockElement) { yaw -= e.movementX * 0.0024; pitch = Math.max(-0.5, Math.min(0.9, pitch + e.movementY * 0.002)); } });
const nearDoor = () => Object.values(motel.doors).map((d) => [d, Math.hypot(d.x - player.position.x, d.z - player.position.z)]).filter((x) => x[1] < 1.6).sort((a, b) => a[1] - b[1])[0]?.[0];
function useDoor() { const d = nearDoor(); if (!d) return; if (d.dead) act('try_door_inwards', 5); else if (d.id === 'wardrobe' && !revealed) reveal(); else { motel.setDoor(d.id, !d.open); snd?.play(d.id === 'wardrobe' && d.open ? 'reveal' : 'door'); } if (d.dead) snd?.play('locked'); }

const ray = new THREE.Raycaster(), head = new THREE.Vector3(), dir = new THREE.Vector3();
function placeCamera(snap, dt) {
  const low = crouched(); const top = low ? 0.95 : 1.55;
  head.set(player.position.x, top, player.position.z);
  dir.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  const side = new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw)); ray.set(head, side); ray.far = 0.6;
  const s = ray.intersectObjects(motel.occluders, false)[0]; head.addScaledVector(side, Math.min(0.4, s ? s.distance - 0.2 : 0.4));
  ray.set(head, dir); ray.far = 3.2; const hit = ray.intersectObjects(motel.occluders, false)[0];
  const want = Math.max(0.5, Math.min(low ? 1.4 : 2.8, hit ? hit.distance - 0.25 : 9)); camDist = snap || want < camDist ? want : camDist + (want - camDist) * Math.min(1, dt * 4);
  camera.position.copy(head).addScaledVector(dir, camDist); camera.lookAt(head);
}
let cut = -1, revealed = false; // cut: seconds into the reveal shot
function reveal() { revealed = true; cut = 0; motel.setDoor('wardrobe', true); snd?.play('reveal'); voss?.setState('nervous'); setTimeout(() => voss?.setState('talk'), 3400); }
let time = 0, busy = 0, once = '';
function act(n, secs) { once = n; busy = secs; }
// Crouch in the crawlspace and at any hatch, or a standing body cannot pass under it.
const crouched = (x = player.position.x, z = player.position.z) => motel.areaAt(x, z)?.id === 'crawl' || Object.values(motel.doors).some((d) => d.kind === 'hatch' && d.open && Math.hypot(d.x - x, d.z - z) < 0.8);
function step(dt, snap) {
  time += dt; const f = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0), r = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
  const moving = f || r, run = keys.has('ShiftLeft'), here = motel.areaAt(player.position.x, player.position.z);
  if (moving) {
    const h = yaw + Math.atan2(-r, f), sp = crouched() ? 0.8 : run ? 3.6 : 1.6; let dh = h - player.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); player.rotation.y += dh * Math.min(1, dt * 10);
    const p = motel.collide({ x: player.position.x + Math.sin(h) * sp * dt, z: player.position.z + Math.cos(h) * sp * dt }, 0.28, crouched() ? 0.9 : 1.7); player.position.x = p.x; player.position.z = p.z;
  }
  if (busy > 0) busy = moving ? 0 : busy - dt; // knock, listen and try play once and stop when you walk off
  play(busy > 0 ? once : crouched() ? 'crouch_idle' : moving ? (run ? 'run' : 'walk') : 'idle'); mixer?.update(dt); voss?.update(dt); motel.update(dt);
  if (snd) { snd.setArea(here?.id); snd.setPower(dress.isOn()); snd.update(dt); if (moving) { stride += dt * (run ? 2.9 : 1.75); if (stride > 1) { stride = 0; snd.footstep(run); } } } dress.update(dt, time, player.position); dress.batch?.show(here?.id, (id) => motel.doors[id].t > 0.02 || motel.doors[id].open); if (cut >= 0) { player.visible = false; cut += dt; if (!sampleShot(revealShot, cut, camera)) { cut = -1; player.visible = true; camera.fov = 55; camera.updateProjectionMatrix(); } } else placeCamera(snap, dt);
  $('area').textContent = here?.name || ''; const d = nearDoor(); $('use').hidden = !d; if (d) $('use').textContent = d.dead ? 'Locked' : (d.open ? 'E close' : 'E open');
}
const render = () => composer.render();
const clock = new THREE.Clock(); let auto = true;
renderer.setAnimationLoop(() => { if (!auto) return; step(Math.min(clock.getDelta(), 0.05)); render(); });
// Test and recording hooks: drive time by hand, so shots do not depend on the tab being visible.
// Scripted walkthrough, stepped frame by frame and saved to captures/. Runs even when the tab is hidden.
async function film(prefix = 'walk', fps = 24, from = 0) {
  auto = false; dress.power(false); const path = [[2, -8.5], [2, 1.2, 'power'], [3.4, 2.6], [9.0, 3.4], [10.8, 4.2], [14, 4.3], [17, 4.3], [17, 6.4], [18.6, 8.6], [20.4, 9.0], [22.6, 9.0], [24.6, 10.2, 'look'], [23.1, 11.5], [23.1, 13.0], [22.4, 13.0], [22.4, 15.2], [25.5, 17.2, 'end']];
  if (from) { dress.power(true); for (let i = 0; i < 150; i++) step(1 / 30); path.splice(0, from); }
  player.position.set(...(from ? [24.6, 0, 10.2] : [2, 0, -10.5])); yaw = player.rotation.y = 0; pitch = 0.1; let n = 0; const lost = [];
  const shoot = async () => { render(); await window.__motel.save(prefix + String(n++).padStart(5, '0') + '.jpg'); };
  for (let i = 0; i < 20; i++) step(1 / 30, true);
  for (const [x, z, cue] of path) {
    let guard = 0; keys.add('KeyW');
    while (Math.hypot(x - player.position.x, z - player.position.z) > 0.22) {
      if (guard++ > fps * 14) { lost.push([x, z]); break; }
      let d = Math.atan2(x - player.position.x, z - player.position.z) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * Math.min(1, 4 / fps); player.rotation.y = yaw + d;
      for (const q of Object.values(motel.doors)) if (!q.dead && Math.hypot(q.x - player.position.x, q.z - player.position.z) < 1.5) motel.setDoor(q.id, true);
      const want = Math.atan2(x - player.position.x, z - player.position.z); keys.delete('KeyW'); step(1 / fps); const sp = motel.areaAt(player.position.x, player.position.z)?.id === 'crawl' ? 1.1 : 1.9; const c = motel.collide({ x: player.position.x + Math.sin(want) * sp / fps, z: player.position.z + Math.cos(want) * sp / fps }, 0.28, crouched() ? 0.9 : 1.7); player.position.x = c.x; player.position.z = c.z; play(crouched() ? 'crouch_idle' : 'walk'); await shoot();
    }
    if (cue === 'power') { dress.power(true); } const hold = { power: 2.4, look: 2.2, end: 2 }[cue] || 0;
    for (let i = 0; i < hold * fps; i++) { if (cue === 'look') yaw -= 0.03; if (cue === 'end') yaw += 0.012; step(1 / fps); await shoot(); }
  }
  auto = true; return (window.__film = { frames: n, lost });
}
window.__motel = { camera, scene, furnished, reveal, film, act, cast, get voss() { return voss; }, ready, motel, dress, keys, player, step, render, canvas: renderer.domElement, info: renderer.info, manual(v = true) { auto = !v; },
  save(name) { return new Promise((r) => renderer.domElement.toBlob((b) => fetch('/__capture?name=' + name, { method: 'POST', body: b }).then(r), 'image/jpeg', 0.9)); },
  shot(x, z, h, p = 0.12) { auto = false; player.position.set(x, 0, z); player.rotation.y = yaw = h; pitch = p; for (let i = 0; i < 30; i++) step(1 / 30, true); render(); } , look(h, p) { yaw = h; if (p !== undefined) pitch = p; } };
