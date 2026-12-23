// The opening, about 14 seconds: the road sign in the rain, the one lit window, in through the door, and then the lights go.
// Host coordinates: office front wall at z = front, door in the middle at x = 0, the road beyond it at +z.
//   const intro = createArrival(scene, { front: 4.5 });
//   intro.play({ caption: (text) => ..., cue: (name) => ... });   // cues: 'thunder', 'door', 'chain', 'dark'
//   every frame while intro.playing: intro.update(dt, camera);    // hide players and the HUD, keep the office lights ON until 'dark'
//   intro.skip() on any key. When update returns false, hand the camera back.
import * as THREE from 'three';
import { makeCar } from './cars.js';

export const captions = [ // seconds, text. Drafts for Pine.
  [0.8, 3.6, 'The highway is under water. Both ways.'], [4.4, 3.4, 'One place has its lights on.'], [8.4, 3.0, 'The clerk says there is a room.'], [12.7, 2.4, 'Then the door chains itself shut.']];
export const CUES = [[0.5, 'thunder'], [10.4, 'door'], [12.3, 'chain'], [12.9, 'dark'], [13.0, 'thunder']];
const SHOT = (f) => [ // t, camera, look at, fov
  [0.0, [11.8, 7.2, f + 21], [7.6, 6.2, f + 11], 46], [3.6, [6.6, 5.0, f + 18.5], [3.4, 3.6, f + 4], 48], [8.0, [2.6, 2.0, f + 10.5], [0.2, 1.7, f], 50],
  [10.8, [0.15, 1.66, f + 3.4], [0, 1.6, f - 3], 50], [12.6, [0, 1.64, f - 1.6], [0.8, 1.5, f - 7], 54], [14.2, [-0.4, 1.62, f - 2.3], [-1.2, 1.4, f - 8], 55]];

function board(lines, w, h) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round((1024 * h) / w); const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [text, y, size, color, dead] of lines) { g.font = `bold ${size}px Georgia`; const W = g.measureText(text).width; let x = 512 - W / 2; for (const [i, ch] of [...text].entries()) { const cw = g.measureText(ch).width; const off = dead?.includes(i); g.shadowColor = color; g.shadowBlur = off ? 0 : 46; g.fillStyle = off ? '#2a2226' : color; g.fillText(ch, x + cw / 2, c.height * y); if (!off) { g.shadowBlur = 0; g.fillStyle = '#ffffffcc'; g.fillText(ch, x + cw / 2, c.height * y); } x += cw; } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
}

export function createArrival(parent, { front = 4.5 } = {}) {
  const g = new THREE.Group(); g.name = 'arrival'; parent.add(g); const steel = new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.4, metalness: 0.8 }), dark = new THREE.MeshStandardMaterial({ color: 0x121318, roughness: 0.6, metalness: 0.3 });
  const B = (w, h, d, m, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
  const sx = 8.0, sz = front + 11.5; // the sign, on two poles, facing the road
  for (const x of [-1.9, 1.9]) B(0.22, 7.2, 0.22, steel, sx + x, 3.6, sz); B(5.0, 1.9, 0.34, dark, sx, 6.5, sz); B(3.4, 0.7, 0.3, dark, sx, 5.0, sz);
  const name = board([['MOTOR LODGE', 0.5, 112, '#ff3b6b', [4]]], 4.9, 1.8), vac = board([['VACANCY', 0.5, 170, '#4cff8a', [2]]], 3.3, 0.68); name.position.set(sx, 6.5, sz + 0.19); vac.position.set(sx, 5.0, sz + 0.17); g.add(name, vac);
  const pink = new THREE.PointLight(0xff3b6b, 26, 18, 1.5); pink.position.set(sx, 5.9, sz + 1.6); g.add(pink);
  const car = makeCar(0x3d5563); car.position.set(-3.6, 0, front + 5.4); car.rotation.y = Math.PI - 0.12; g.add(car); // theirs, nose to the office
  for (const x of [-3.6, -0.4, 2.8]) B(1.8, 0.13, 0.2, new THREE.MeshStandardMaterial({ color: 0xb9b2a2, roughness: 0.9 }), x, 0.065, front + 2.9);
  const keys = SHOT(front), end = keys[keys.length - 1][0]; let t = -1, cb = {}, said = -1, cued = 0, clock = 0; const p = new THREE.Vector3(), q = new THREE.Vector3(), curve = (k) => new THREE.CatmullRomCurve3(keys.map((e) => new THREE.Vector3(...e[k])), false, 'centripetal'), cp = curve(1), cl = curve(2);
  return {
    group: g, seconds: end, get playing() { return t >= 0; },
    play(callbacks = {}) { cb = callbacks; t = 0; said = -1; cued = 0; }, skip() { if (t >= 0 && t < 12.2) { t = 12.2; cued = CUES.findIndex((c) => c[0] >= 12.2); } }, // skipping still shows the lights go
    update(dt, camera) {
      clock += dt; name.material.opacity = Math.sin(clock * 47) > 0.985 ? 0.35 : 1; if (t < 0) return false; t += dt;
      while (cued < CUES.length && t >= CUES[cued][0]) cb.cue?.(CUES[cued++][1]);
      const now = captions.findIndex(([a, len]) => t >= a && t < a + len); if (now !== said) { said = now; cb.caption?.(now < 0 ? '' : captions[now][2]); }
      let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], u = Math.min(1, (t - a[0]) / (b[0] - a[0])), k = (i + u) / (keys.length - 1);
      cp.getPoint(Math.min(1, k), p); cl.getPoint(Math.min(1, k), q); g.updateWorldMatrix(true, false); g.localToWorld(p); g.localToWorld(q); camera.position.copy(p); camera.fov = a[3] + (b[3] - a[3]) * u; camera.updateProjectionMatrix(); camera.lookAt(q);
      if (t >= end) { t = -1; cb.caption?.(''); return false; } return true;
    } };
}
