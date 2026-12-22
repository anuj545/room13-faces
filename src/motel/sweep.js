// The owner's headlights for a room without a real window. One spotlight carries the shape of the blinds, crosses the back wall,
// stops on whoever is standing there, then dies. Host coordinates: the front wall is at +z, the room is behind it.
//   const sweep = createOwnerSweep(officeGroup, { front: 4.5, back: -4.5 });
//   on ownerArrives: sweep.start(); snd.play('ownerArrives');
//   every frame:     const k = sweep.update(dt);   // multiply the office lights by k
import * as THREE from 'three';

function blinds() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
  g.filter = 'blur(1.6px)'; g.fillStyle = '#fff'; for (let y = 150; y < 372; y += 15) { g.fillRect(56, y, 190, 8.5); g.fillRect(266, y, 190, 8.5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const KEYS = [ // seconds, light x, target x, brightness, house lights
  [0.0, -4.6, 12, 0, 1], [0.5, -4.4, 10, 0.5, 0.8], [2.6, 1.5, -3.5, 1, 0.42], [3.5, 2.2, -1.0, 1.15, 0.34], [4.6, 2.2, -0.6, 1.15, 0.3], [9.0, 2.2, -0.6, 1.1, 0.3], [9.15, 2.2, -0.6, 0, 0.3], [11.5, 2.2, -0.6, 0, 0.45]];

export function createOwnerSweep(parent, { front = 4.5, back = -4.5, height = 1.35, power = 340 } = {}) {
  const l = new THREE.SpotLight(0xfff3dc, 0, 26, 0.72, 0.15, 1.5); l.map = blinds(); l.castShadow = true; // the map only shows while castShadow is on
  l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = 0.3; l.shadow.bias = -0.0015; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; parent.add(l, l.target);
  let t = -1, house = 1;
  return { light: l, start() { if (t < 0) t = 0; }, reset() { t = -1; l.intensity = 0; house = 1; }, get running() { return t >= 0 && t < 11.5; },
    update(dt) {
      if (t < 0) return 1; t += dt; let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
      const a = KEYS[i], b = KEYS[i + 1], u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))), e = u * u * (3 - 2 * u), m = (k) => a[k] + (b[k] - a[k]) * e;
      l.position.set(m(1), height, front - 0.12); l.target.position.set(m(2), height + 0.1, back); l.intensity = power * m(3); l.shadow.needsUpdate = l.intensity > 1; house = m(4); return house;
    } };
}
