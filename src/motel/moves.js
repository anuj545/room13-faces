// Extra moves for ANY Rocketbox body: crouch, crouched walk, knock, listen at a wall, try a handle.
//   const extra = await loadMoves();                       // once
//   const acts = addMoves(mixer, extra, walkClip);         // per character: { crouch, crouchWalk, knock, listen, tryDoor }
// crouchWalk is made on the spot: the crouch pose, with the leg swing of the character's own walk added on top.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const NAMES = { crouch: 'm_crouch_idle', knock: 'm_knock_door', listen: 'm_listen_door', tryDoor: 'm_try_door_inwards' };
export async function loadMoves(url = '/characters/moves.glb', loader = new GLTFLoader()) { const g = await loader.loadAsync(url); return Object.fromEntries(Object.entries(NAMES).map(([k, n]) => [k, g.animations.find((c) => c.name === n)])); }

export function makeCrouchWalk(walk, crouch, swing = 0.62) {
  const rot = (c, bone) => c.tracks.find((t) => t.name === bone + '.quaternion'), q = new THREE.Quaternion(), tracks = [];
  for (const t of crouch.tracks) if (t.name.endsWith('.quaternion') || /Pelvis\.position$/.test(t.name)) {
    const bone = t.name.replace(/\.\w+$/, ''), size = t.getValueSize(), pose = t.values.slice(0, size), w = rot(walk, bone);
    if (size !== 4 || !w || !/(Thigh|Calf|Foot|Toe0)$/.test(bone)) { tracks.push(size === 4 ? new THREE.QuaternionKeyframeTrack(t.name, [0], pose) : new THREE.VectorKeyframeTrack(t.name, [0], pose)); continue; }
    const n = w.times.length, mean = new THREE.Quaternion(0, 0, 0, 0), ref = new THREE.Quaternion().fromArray(w.values, 0);
    for (let i = 0; i < n; i++) { q.fromArray(w.values, i * 4); if (q.dot(ref) < 0) q.set(-q.x, -q.y, -q.z, -q.w); mean.set(mean.x + q.x, mean.y + q.y, mean.z + q.z, mean.w + q.w); } mean.normalize();
    const base = new THREE.Quaternion().fromArray(pose), inv = mean.clone().invert(), id = new THREE.Quaternion(), out = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { q.fromArray(w.values, i * 4).premultiply(inv); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const d = id.clone().slerp(q, swing); base.clone().multiply(d).toArray(out, i * 4); }
    tracks.push(new THREE.QuaternionKeyframeTrack(t.name, Array.from(w.times), out));
  }
  return new THREE.AnimationClip('crouch_walk', walk.duration, tracks);
}
export function addMoves(mixer, extra, walkClip) {
  const acts = Object.fromEntries(Object.entries(extra).map(([k, c]) => [k, mixer.clipAction(c)])); if (walkClip) { acts.crouchWalk = mixer.clipAction(makeCrouchWalk(walkClip, extra.crouch)); acts.crouchWalk.timeScale = 0.7; } return acts;
}
