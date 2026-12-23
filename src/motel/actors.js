// People in the motel who are not players. The host loads them and drives their state.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Motel coordinates. face is the point the actor looks towards when idle.
export const actors = { voss: { url: '/characters/voss.glb', x: 24.7, z: 9.55, face: [21.2, 9.0], clips: { idle: 'm_idle_neutral_01', nervous: 'm_idle_nervous_01', talk: 'm_gestic_talk_neutral_01', listen: 'm_gestic_listen_neutral_01', sit: 'm_sit_chair_idle_nervous_01' } },
  dolores: { url: '/characters/dolores.glb', x: 6.9, z: 5.55, face: [6.9, 3], clips: { idle: 'f_idle_neutral_01', nervous: 'f_idle_nervous_01', talk: 'f_gestic_talk_neutral_01', listen: 'f_gestic_listen_neutral_01' } } }; // behind the counter of the test office

export async function loadActor(name, loader = new GLTFLoader()) {
  const a = actors[name], g = await loader.loadAsync(a.url), root = new THREE.Group(); root.name = name; root.add(g.scene);
  g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; o.material.metalness = 0; o.material.roughnessMap = null; o.material.roughness = 0.75; } });
  root.position.set(a.x, 0, a.z); root.rotation.y = Math.atan2(a.face[0] - a.x, a.face[1] - a.z);
  const mixer = new THREE.AnimationMixer(g.scene), acts = {}; let cur = null;
  for (const [k, n] of Object.entries(a.clips)) { const c = g.animations.find((q) => q.name === n); if (c) acts[k] = mixer.clipAction(c); }
  const setState = (s) => { const n = acts[s]; if (!n || n === cur) return; n.reset().fadeIn(0.35).play(); cur?.fadeOut(0.35); cur = n; };
  setState('nervous');
  return { root, setState, update: (dt) => mixer.update(dt), states: Object.keys(acts) }; // pass root to createLipSync for the mouth
}

// The reveal: when both catches go, every player's camera makes this move together, then control returns.
// Motel coordinates [x, y, z]. fov narrows as it goes in. Cue the 'reveal' sound at 0 and Voss's first line at 3.4 s.
export const revealShot = { seconds: 5.2, keys: [
  { t: 0.0, pos: [19.9, 1.5, 9.0], look: [21.5, 1.45, 9.0], fov: 55 },
  { t: 1.6, pos: [20.7, 1.5, 9.0], look: [23.0, 1.45, 9.2], fov: 52 },
  { t: 3.4, pos: [22.5, 1.55, 9.0], look: [24.7, 1.56, 9.55], fov: 40 },
  { t: 5.2, pos: [22.95, 1.57, 9.08], look: [24.7, 1.6, 9.55], fov: 34 },
] };
export function sampleShot(shot, t, cam) {
  const k = shot.keys; let i = 0; while (i < k.length - 2 && t > k[i + 1].t) i++;
  const a = k[i], b = k[i + 1]; let u = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))); u = u * u * (3 - 2 * u);
  const L = (p, q) => p.map((v, n) => v + (q[n] - v) * u);
  cam.position.set(...L(a.pos, b.pos)); cam.fov = a.fov + (b.fov - a.fov) * u; cam.updateProjectionMatrix(); cam.lookAt(...L(a.look, b.look));
  return t < shot.seconds;
}

// Framing for a conversation with Voss, motel coordinates, same idea as the Dolores close-up. Hide the players while it is up.
export const vossCloseUp = { pos: [23.3, 1.6, 9.2], look: [24.7, 1.53, 9.55], fov: 30 };

// Where they stand once the gate opens (rules event atTheCar): together, under one umbrella (umbrella.js), facing the players. Motel coordinates.
export const atTheCar = { voss: { x: 21.1, z: 21.5, face: [24, 19] }, dolores: { x: 21.52, z: 21.98, face: [24.4, 19.4] } };
