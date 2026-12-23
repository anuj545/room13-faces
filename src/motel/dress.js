// Dressing, light, weather and the power state for the motel.
import { makeCar } from './cars.js';
import { buildRooms } from './rooms.js';
import { surface } from './surfaces.js';
import * as THREE from 'three';
import { documents, paper } from './documents.js';

const std = (color, roughness = 0.7, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
const glow = (color, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });

function sign(text, color, w, h, font = 'bold 150px Georgia') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round((1024 * h) / w); const g = c.getContext('2d');
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = color; g.shadowBlur = 40; g.fillStyle = color; g.fillText(text, 512, c.height / 2); g.shadowBlur = 0; g.fillStyle = '#ffffffcc'; g.fillText(text, 512, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
}

// office and forecourt: false for hosts that dress their own; sky: false leaves out ambient light, moon and lightning.
// Real lights are a pool of POOL that moves to the nearest lamps, so the cost stays flat however big the motel gets.
const POOL = 7;
export function dressMotel(scene, { office = true, forecourt = true, sky = true } = {}) {
  const g = new THREE.Group(); g.name = 'dressing'; scene.add(g);
  const add = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const occluders = [], colliders = [], swap = [], P = (...m) => { swap.push(...m); return m[0]; }; // swap: plain stand-ins that furniture.js replaces // solid furniture, so nobody walks through a bed
  const B = (w, h, d, mat, x, y, z, ry = 0) => {
    if (h > 0.31 && y - h / 2 < 0.6) { const c = Math.abs(Math.cos(ry)), q = Math.abs(Math.sin(ry)), hx = (w * c + d * q) / 2, hz = (w * q + d * c) / 2; colliders.push({ x1: x - hx, x2: x + hx, z1: z - hz, z2: z + hz, y1: y - h / 2, y2: y + h / 2 }); }
    const m = add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry); if (h > 1.5) occluders.push(m); return m; // tall furniture also stops the camera
  };
  const wood = std(0x5a3d28, 0.55), dark = std(0x17181c, 0.5, 0.3), steel = std(0x9aa0a3, 0.35, 0.85), cream = std(0xe6dcc6, 0.8), linen = std(0x9c8f7c, 1), red = std(0x7b2430, 1); surface(wood, 'wood', { size: 1.4, bump: 0.6, grain: 0.7, dirt: 0.6 }); surface(cream, 'plaster', { size: 1, bump: 0.3, grain: 0.3, dirt: 0.5 }); surface(red, 'carpet', { size: 0.5, bump: 0.8, grain: 0.4 }); surface(steel, 'plaster', { size: 1.3, bump: 0.12, grain: 0.3, dirt: 0.7 });

  if (office) {
  for (let y = 0.96; y < 2.2; y += 0.085) { const b = add(new THREE.BoxGeometry(3.55, 0.008, 0.07), cream, 6.4, y, 0.12); b.rotation.x = 0.5; } // blinds, so passing headlights throw bars
  // Office: counter, key board, desk, waiting chairs, breaker, plant
  B(4.2, 1.08, 0.7, wood, 6.6, 0.54, 4.6); B(4.4, 0.05, 0.85, surface(std(0xb9ae98, 0.38), 'lino', { size: 0.8, bump: 0.35, grain: 0.7 }), 6.6, 1.1, 4.6); B(0.7, 1.08, 2.6, wood, 8.6, 0.54, 6.2 - 0.3);
  B(2.4, 1.1, 0.05, dark, 6.4, 1.75, 7.9); for (let i = 0; i < 16; i++) B(0.06, 0.12, 0.02, std(0xc9a86a, 0.3, 0.9), 5.4 + (i % 8) * 0.29, 1.95 - Math.floor(i / 8) * 0.45, 7.86);
  B(1.7, 0.75, 0.75, wood, 1.2, 0.375, 7.3); B(0.5, 0.32, 0.03, dark, 1.2, 0.98, 7.45); B(0.45, 0.7, 0.18, std(0x59646a, 0.5, 0.6), 0.2, 1.5, 4.6, Math.PI / 2);
  for (const z of [1.6, 2.5]) { B(0.7, 0.42, 0.7, red, 9.4, 0.28, z - 0.4); B(0.14, 0.6, 0.7, red, 9.75, 0.65, z - 0.4); }
  }
  // Corridor: housekeeping cart, wall lights, skirting
  const ghost = (...list) => list.forEach((m) => { m.updateMatrixWorld(true); g.remove(m); }); // stops people and the camera, never drawn: lobby.js and rooms.js draw the real thing
  P(B(1.1, 0.9, 0.55, cream, 18.6, 0.6, 3.5)); P(B(0.4, 0.7, 0.4, red, 19.4, 0.5, 3.5));
  B(0.34, 0.015, 0.46, dark, 18.35, 1.33, 3.6); const log = paper(documents.housekeeping, 0.31, 0.42); log.position.set(18.35, 1.345, 3.6); log.rotation.set(-Math.PI / 2, 0, 0); g.add(log); // clipboard on the cart, read from the corridor side
  // Ice room: ice machine and a vending machine
  ghost(B(1.2, 1.9, 0.8, steel, 12.9, 0.95, 0.55), B(1.0, 1.9, 0.8, steel, 15.2, 0.95, 0.55));
  // Guest rooms, mirrored: bed, headboard, nightstand, TV, wardrobe
  for (const [x0, s, n] of [[15, 1, 11], [28, -1, 13]]) {
    const X = (v) => x0 + s * v; ghost(B(2.05, 0.6, 1.7, wood, X(1.15), 0.3, 9.6), B(0.08, 1.1, 1.9, wood, X(0.12), 0.75, 9.6), B(0.5, 0.55, 0.45, wood, X(0.35), 0.28, n === 13 ? 11.0 : 8.3));
    if (n === 11) { ghost(B(0.5, 0.7, 1.5, wood, 21.2, 0.35, 11.36), B(0.62, 0.45, 0.62, wood, 19.15, 0.225, 6.15), B(0.66, 0.06, 1.1, wood, 21.12, 2.12, 9.0)); for (const z of [8.5, 9.5]) ghost(B(0.62, 2.1, 0.05, wood, 21.12, 1.05, z)); }
  }
  // Room 13 is lived in: map wall, papers and string towards room 11's side
  for (let i = 0; i < 26; i++) { const p = add(new THREE.PlaneGeometry(0.2 + (i % 3) * 0.06, 0.26), cream, 21.585, 1.15 + ((i * 7) % 10) * 0.11, 9.75 + ((i * 13) % 24) * 0.1, Math.PI / 2); p.rotation.x = 0; p.rotation.z = Math.sin(i * 9) * 0.12; }
  const pins = []; for (let i = 0; i < 14; i++) pins.push(new THREE.Vector3(21.6, 1.2 + ((i * 7) % 10) * 0.11, 9.75 + ((i * 13) % 24) * 0.1));
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pins), new THREE.LineBasicMaterial({ color: 0xc02a2a })));
  P(B(1.5, 0.74, 0.7, wood, 22.1, 0.37, 11.1, Math.PI / 2), B(0.36, 0.05, 0.26, std(0x2f5a3a, 0.6), 22.1, 0.77, 11.0, 0.2), B(0.3, 0.2, 0.22, cream, 22.0, 0.84, 11.55), add(new THREE.ConeGeometry(0.13, 0.18, 20, 1, true), dark, 21.95, 1.3, 10.8), B(0.02, 0.5, 0.02, dark, 21.85, 1.0, 10.7));
  const tv = add(new THREE.PlaneGeometry(0.9, 0.52), glow(0x7fb2d8, 0.5), 25.2, 1.1, 8.5);
  // The decoy: stacked chairs, paint tins, a stripped mattress, standing water
  ghost(B(0.25, 1.9, 1.5, linen, 27.7, 0.95, 6.9)); for (let i = 0; i < 4; i++) P(B(0.5, 0.06, 0.5, red, 22.3, 0.45 + i * 0.14, 7.7, i * 0.06));
  // Laundry: machines and a folding table
  for (let i = 0; i < 4; i++) ghost(B(0.75, 0.95, 0.74, cream, 33.55, 0.48, 6.2 + i * 0.85)); ghost(B(1.8, 0.85, 0.8, wood, 30.2, 0.43, 9.4), B(0.5, 1.9, 0.8, wood, 28.36, 0.95, 6.5));
  const rooms = buildRooms({ room12: true }); g.add(rooms.group);
  // The two wardrobe catches, one in Room 11 and its twin on the wall of the 13 you are shown: a worn brass plate, a bolt and a pull.
  for (const [x, z, ry] of [[21.43, 8.02, -Math.PI / 2], [22.6, 8.33, Math.PI]]) {
    const c = new THREE.Group(), worn = std(0xa8854a, 0.38, 0.85), old = std(0x4a3a22, 0.6, 0.7), m = (geo, mat, a, b, e) => { const q = new THREE.Mesh(geo, mat); q.position.set(a, b, e); q.castShadow = q.receiveShadow = true; c.add(q); return q; };
    m(new THREE.BoxGeometry(0.1, 0.2, 0.008), worn, 0, 0, 0.004); for (const b of [-0.082, 0.082]) m(new THREE.CylinderGeometry(0.007, 0.007, 0.004, 12), old, 0, b, 0.01).rotation.x = Math.PI / 2;
    for (const b of [-0.04, 0.04]) m(new THREE.BoxGeometry(0.045, 0.018, 0.022), worn, 0, b, 0.017); m(new THREE.CylinderGeometry(0.0085, 0.0085, 0.15, 14), old, 0, 0.012, 0.022);
    m(new THREE.CylinderGeometry(0.006, 0.006, 0.045, 12), worn, 0, 0, 0.044).rotation.x = Math.PI / 2; m(new THREE.SphereGeometry(0.016, 18, 12), worn, 0, 0, 0.068);
    c.position.set(x, 1.18, z); c.rotation.y = ry; g.add(c);
  }
  // Things furniture.js and rooms.js draw that people used to walk through: centre x, z, width, depth, height. A little smaller than they look, so nobody snags.
  // Left soft on purpose: the suitcases by the low hatch in 13, the wet floor sign, the paint tins. Solid, they would crowd a way out.
  for (const [x, z, w, d, h] of [
    [28.6, 11.7, 0.54, 0.54, 0.8], [28.4, 17.6, 0.54, 0.54, 0.8], // barrels
    [19.85, 6.65, 0.9, 0.9, 0.9], [17.6, 11.98, 1.36, 0.42, 0.8], // Room 11: armchair, luggage bench
    [22.05, 6.0, 0.7, 0.65, 1.2], [25.9, 8.02, 0.34, 0.3, 0.8], [26.55, 7.97, 0.42, 0.4, 0.8], // the 13 you are shown: stacked chairs, boxes
    [22.95, 11.35, 0.4, 0.4, 0.9], [25.2, 8.75, 0.76, 0.4, 0.9], // the real 13: chair, television stand
    [33.3, 3.55, 0.56, 0.5, 1], [28.45, 10.8, 0.4, 0.4, 0.6], // corridor end, laundry sack
    [18.05, 14.75, 0.55, 0.55, 0.9], [16.6, 14.7, 0.45, 0.45, 0.9], [13.9, 14.6, 0.6, 0.5, 0.9], [14.85, 14.5, 0.55, 0.5, 0.9], [12.9, 17.25, 0.5, 0.45, 0.6], [13.45, 16.65, 0.55, 0.55, 0.6], [10.6, 17.35, 0.35, 0.4, 0.6], // back lot
    [29.2, 22, 0.5, 0.5, 1.2], [38.8, 22, 0.5, 0.5, 1.2], // the two crank posts
  ]) colliders.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, y1: 0, y2: h });
  // Outside: canopy, cars, road sign, lamp posts, wheel stops, fence
  if (forecourt) {  B(6, 0.18, 3.4, dark, 3, 3.0, -1.9); for (const x of [0.4, 5.6]) B(0.14, 3, 0.14, steel, x, 1.5, -3.4); B(34.6, 0.25, 0.4, dark, 17, 2.95, -0.12); }
  const car = (x, z, ry, col) => { const c = makeCar(col, { lights: 0.8 }); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); const k = Math.abs(Math.cos(ry)), q = Math.abs(Math.sin(ry)); colliders.push({ x1: x - (1.8 * k + 4.4 * q) / 2, x2: x + (1.8 * k + 4.4 * q) / 2, z1: z - (1.8 * q + 4.4 * k) / 2, z2: z + (1.8 * q + 4.4 * k) / 2, y1: 0, y2: 1.4 }); return c; };
  if (forecourt) { car(-1.6, -8.2, 0.12, 0x31424f); car(9.5, -8.6, 0, 0x5c2a22); } car(24, 25, -1.2, 0x5b6b73);
  const front = new THREE.Group(); front.visible = forecourt; g.add(front); // road sign and kerbs
  if (forecourt) for (let x = -4; x < 18; x += 3.2) B(1.8, 0.14, 0.2, cream, x + 1, 0.07, -5.2);
  if (forecourt) { B(0.3, 7, 0.3, steel, 14.5, 3.5, -13); B(5.2, 2.6, 0.35, dark, 14.5, 7.2, -13); }
  const motelSign = sign('ROOM 13', '#ff3b6b', 4.8, 1.3); motelSign.position.set(14.5, 7.6, -12.8); front.add(motelSign); const back = motelSign.clone(); back.position.z = -13.2; back.rotation.y = Math.PI; front.add(back);
  const vacancy = sign('VACANCY', '#4cff8a', 3.0, 0.7, 'bold 130px Georgia'); vacancy.position.set(14.5, 6.45, -12.8); front.add(vacancy);
  const officeSign = sign('OFFICE', '#ffc98a', 1.6, 0.4, 'bold 140px Georgia'); officeSign.position.set(2, 2.55, -0.12); officeSign.rotation.y = Math.PI; front.add(officeSign);
  for (const [t, x] of [['11', 17], ['13', 25.5], ['10', 21], ['12', 27]]) { const n = sign(t, '#c9a86a', 0.3, 0.3, 'bold 620px Georgia'); const south = x === 17 || x === 25.5; n.position.set(x + 0.8, 1.65, south ? 5.31 : 3.09); n.rotation.y = south ? Math.PI : 0; g.add(n); }
  for (let x = 10; x < 44; x += 3) B(0.08, 2.4, 0.08, steel, x, 1.2, 33.5);

  B(0.16, 6, 0.16, steel, 20, 3, 22); B(1.2, 0.12, 0.3, dark, 20.4, 6, 22); add(new THREE.PlaneGeometry(0.9, 0.22), glow(0xffd2a0, 3), 20.4, 5.93, 22).rotation.set(Math.PI / 2, 0, 0);
  B(9, 0.3, 0.4, cream, 34, 0.15, 19); B(9, 0.3, 0.4, cream, 34, 0.15, 25); B(0.4, 0.3, 6, cream, 29.7, 0.15, 22); B(0.4, 0.3, 6, cream, 38.3, 0.15, 22); add(new THREE.PlaneGeometry(8.4, 5.6), std(0x3f6f78, 0.35), 34, 0.02, 22).rotation.x = -Math.PI / 2;
  B(2.6, 1.3, 1.5, std(0x2c4a38, 0.6, 0.4), 11.5, 0.65, 16); B(2.7, 0.08, 1.6, dark, 11.5, 1.34, 16, 0.02); P(car(15.5, 24.5, 0.5, 0x6a5a3a)); for (const x of [16.6, 18.1]) P(B(0.5, 0.06, 0.5, cream, x, 0.42, 14.5), B(0.5, 0.5, 0.05, cream, x, 0.68, 14.28));
  for (let i = 0; i < 46; i++) { const a = i * 2.39, r = 60 + (i % 7) * 4; const q = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), new THREE.MeshBasicMaterial({ color: i % 5 ? 0xffc27a : 0xcfe0ff, fog: false })); q.position.set(14 + Math.cos(a) * r, 0.8 + (i % 4) * 0.7, 8 + Math.sin(a) * r); g.add(q); }
  // Step 11: a hand crank at each end of the pool, and the gate they open
  const wheels = [29.2, 38.8].map((x) => { B(0.16, 1.0, 0.16, steel, x, 0.5, 22); const w = add(new THREE.TorusGeometry(0.3, 0.03, 10, 32), std(0xb5342b, 0.45, 0.4), x, 1.08, 22); w.userData.dynamic = true; w.rotation.x = Math.PI / 2; for (const r of [0, Math.PI / 2]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.6, 8), steel); s.rotation.z = Math.PI / 2; s.rotation.y = r; const h = new THREE.Group(); h.rotation.x = Math.PI / 2; h.rotation.y = r; h.add(s); s.rotation.y = 0; w.add(h); } return w; });
  const gate = new THREE.Group(); gate.userData.dynamic = true; for (let i = 0; i < 15; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.2, 0.05), steel); b.position.set(i * 0.4, 1.15, 0); b.castShadow = true; gate.add(b); } for (const y of [0.15, 2.2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.08, 0.08), steel); b.position.set(2.8, y, 0); gate.add(b); } gate.position.set(21, 0, 33.4); g.add(gate); let gateOpen = false, gateT = 0, turning = 0;
  // Lights. mains lights obey the power state; the rest are always on. The count never changes, so shaders never recompile.
  const lights = []; const L = (color, i, dist, x, y, z, mains, delay = 0) => { i *= 0.38; lights.push({ color: new THREE.Color(color), i, dist, x, y, z, mains, delay, on: 0, use: 0 }); };
  const pool = Array.from({ length: POOL }, () => { const l = new THREE.PointLight(0xffffff, 0, 8, 1.7); g.add(l); return { l, k: null }; });
  if (sky) scene.add(new THREE.HemisphereLight(0x4a5c86, 0x1a1512, 0.75));
  const moon = new THREE.DirectionalLight(0x8fa6ff, 0.9); moon.position.set(-14, 22, -16); moon.target.position.set(14, 0, 6); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 70 }); moon.shadow.bias = -0.0006; if (sky) scene.add(moon, moon.target);
  L(0xffc98a, 14, 9, 6.4, 2.2, 5.0, true, 0.1); L(0xffc98a, 9, 8, 2.2, 2.2, 5.6, true, 0.5); L(0xffb070, 5, 5, 1.2, 1.3, 7.0, false);
  for (let i = 0; i < 4; i++) L(0xffb56b, 7, 7, 13 + i * 5.7, 2.3, 4.2, true, 0.9 + i * 0.35);
  L(0x9fd8ff, 7, 6, 15, 1.4, 1.5, true, 0.8); L(0xffa860, 7, 7, 15.6, 1.2, 8.3, true, 1.6); L(0xff7a45, 6, 7, 27.4, 1.1, 11.0, false); L(0xcfe6e0, 12, 8, 31, 2.4, 8.6, true, 2.0); L(0xc98a48, 5, 6, 27, 0.9, 13.0, false);
  L(0xff3b6b, 60, 24, 14.5, 7.3, -11.5, true, 2.4); L(0xffd9a0, 12, 9, 3, 2.7, -2, true, 0.3); L(0xffd2a0, 45, 20, 20, 5.5, 22, false);
  L(0xffc27a, 16, 7, 22.7, 1.6, 10.6, false); L(0x7fb2d8, 4, 4.5, 25.2, 0.95, 9.35, false); L(0xffd9a0, 26, 16, 26, 2.6, 15.2, true, 2.2); L(0xff3b6b, 30, 20, 12.0, 6.6, -9.0, true, 2.4);
  L(0xffd9a0, 5, 3.5, 18.4, 2.2, 3.9, true, 1.2); L(0xbfd0c8, 26, 8, 24.7, 2.3, 6.8, true, 1.9);
  L(0xffd2a0, 7, 3.6, 23.6, 1.95, 10.3, false);
  L(0xffb878, 24, 9, 18.9, 1.95, 7.3, true, 1.7); const floorLamp = lights.at(-1); floorLamp.only = [14, 3, 21.5, 12.4]; // Room 11's standing lamp: the wardrobe, the catch and the television need to be seen
  L(0xff8a5a, 15, 9, 29.2, 2.3, 22.6, false); L(0xff8a5a, 15, 9, 38.8, 2.3, 22.6, false); L(0xffd2a0, 40, 15, 24, 4.2, 31, false); L(0xffdcb0, 46, 11, 23.8, 3.9, 20.4, false); L(0x4fb0c4, 14, 12, 34, 0.8, 22, false); // cranks, gate, pool
  for (const [c, i, d, x, y, z] of [[0xffc890, 24, 10, 28.4, 2.15, 1.7], [0xffb878, 22, 6, 29.98, 1.25, 0.8], [0xd8a070, 9, 5, 25.2, 1.5, 1.8]]) { L(c, i, d, x, y, z, true, 0.4); lights.at(-1).only = [23.5, 0, 32, 3]; }
  L(0xffa860, 13, 6, 19.6, 1.0, 2.34, true, 0.4); lights.at(-1).only = [15.2, 1.6, 23.5, 3]; { const b = add(new THREE.SphereGeometry(0.035, 16, 12), glow(0xffa860, 2), 19.6, 1.13, 1.93); b.castShadow = false; B(0.05, 0.1, 0.05, dark, 19.6, 1.18, 1.9); } // a bulb somebody left in the service crawl
  for (const m of [B(2.2, 0.6, 1.7, wood, 24.75, 0.3, 1.0), B(0.66, 1.25, 1.5, wood, 31.58, 0.62, 1.95), B(0.36, 0.5, 0.8, wood, 30.85, 0.25, 1.95), B(1.7, 0.76, 0.6, wood, 30.6, 0.38, 0.42), B(0.7, 0.5, 0.3, wood, 26.45, 0.25, 0.4)]) { m.updateMatrixWorld(true); g.remove(m); } // Room 12: stops people and the camera, rooms.js draws the real thing
  const head = new THREE.SpotLight(0xfff5e0, 26, 6.6, 0.42, 0.7, 1.4); head.position.set(-1.6, 0.8, -6.2); head.target.position.set(1.5, 0.9, 2); if (forecourt) g.add(head, head.target);
  const shades = (office ? [[6.4, 5.0], [2.2, 5.6]] : []).map(([x, z]) => { add(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 6), dark, x, 2.5, z); return add(new THREE.SphereGeometry(0.09, 16, 12), glow(0xffc98a, 2.2), x, 2.2, z); });
  const tubes = [0, 1, 2, 3].map((i) => B(1.0, 0.05, 0.14, glow(0xffc98a, 1.5), 13 + i * 5.7, 2.67, 4.2));

  // Rain: line segments that stay outdoors
  const N = 2600, pos = new Float32Array(N * 6), drops = []; const outdoors = (x, z) => !(x > -0.3 && x < 10.3 && z > -3.7 && z < 8.3) && !(x > 9.7 && x < 34.3 && z > -0.4 && z < 13.9);
  for (let i = 0; i < N; i++) { let x, z; do { x = -14 + Math.random() * 62; z = -20 + Math.random() * 58; } while (!outdoors(x, z)); drops.push([x, Math.random() * 11, z, 13 + Math.random() * 6]); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x9fb6d8, transparent: true, opacity: 0.28 })); rain.frustumCulled = false; g.add(rain);

  // The owner comes home. One car, one shadowed light: in off the road, a swing across the office windows, then it stops and faces the door.
  const owner = car(-30, -9, Math.PI / 2, 0x0c0d10); colliders.pop(); owner.userData.dynamic = true; const lamps = [-0.62, 0.62].map((a) => { const d = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), glow(0xfff1d0, 14)); d.position.set(a, 0.72, 2.26); owner.add(d); return d; }); owner.visible = false; // no collider: nobody is out front when it comes
  const beam = new THREE.SpotLight(0xfff5e0, 0, 46, 0.55, 0.4, 1.3); beam.castShadow = true; beam.shadow.mapSize.set(1024, 1024); beam.shadow.camera.near = 2.6; beam.shadow.bias = -0.002; beam.shadow.autoUpdate = false; g.add(beam, beam.target);
  const drive = [[0, -30, -9.4, Math.PI / 2], [2.6, -3, -9.4, Math.PI / 2], [3.7, 3.4, -8.6, 0.62], [4.5, 5.0, -7.4, 0.08], [5.0, 5.05, -7.1, 0.05]]; let ownerT = -1;
  function ownerStep(dt) {
    if (ownerT < 0) return; ownerT += dt; owner.visible = true; let i = 0; while (i < drive.length - 2 && ownerT > drive[i + 1][0]) i++;
    const a = drive[i], b = drive[i + 1], u = Math.min(1, Math.max(0, (ownerT - a[0]) / (b[0] - a[0]))), m = (k) => a[k] + (b[k] - a[k]) * u, h = m(3);
    owner.position.set(m(1), 0, m(2)); owner.rotation.y = h; const sx = Math.sin(h), cz = Math.cos(h); beam.position.set(owner.position.x + sx * 2.3, 0.78, owner.position.z + cz * 2.3); beam.target.position.set(beam.position.x + sx * 10, 1.0, beam.position.z + cz * 10);
    const lit = ownerT < 9 ? 1 : Math.max(0, 1 - (ownerT - 9) * 3); beam.intensity = 420 * lit; for (const d of lamps) d.material.color.setHex(0xfff1d0).multiplyScalar(0.05 + 14 * lit); beam.shadow.needsUpdate = ownerT < 9.4; // lights go out a few seconds after the engine
  }

  let on = false, since = 0, flash = 0, nextFlash = 5;
  return {
    rooms,
    ownerArrives() { if (ownerT < 0) ownerT = 0; }, // cue the 'ownerArrives' sound at the same moment
    setGate(v) { gateOpen = v; }, setCranking(v) { turning = v ? 1 : 0; }, // wheels turn while both are held
    group: g, swap, tv, colliders, occluders, isOn: () => on, power(v) { on = v; since = 0; },
    // at: where the viewer is, in motel coordinates
    update(dt, t, at = { x: 0, z: 0 }) {
      ownerStep(dt); since += dt; gateT += ((gateOpen ? 1 : 0) - gateT) * Math.min(1, dt * 0.9); gate.position.x = 21 - gateT * 5.8; for (const w of wheels) w.rotation.z += turning * dt * 2.4;
      for (const k of lights) { const lit = !k.mains || (on && since > k.delay); let v = lit ? 1 : 0; if (k.mains && on) { const a = since - k.delay; if (a > 0 && a < 0.5) v = Math.sin(a * 90) > 0.1 ? 0.9 : 0.1; } k.on = v; }
      const near = lights.filter((k) => (office || !(k.x < 10 && k.z > 0 && k.z < 8)) && (forecourt || k.z > -0.5) && k.on > 0 && (!k.only || (at.x > k.only[0] && at.z > k.only[1] && at.x < k.only[2] && at.z < k.only[3]))).map((k) => [k, Math.hypot(k.x - at.x, k.z - at.z) / Math.sqrt(k.dist)]).sort((a, b) => a[1] - b[1]).slice(0, POOL).map((e) => e[0]);
      for (const p of pool) if (p.k && !near.includes(p.k)) { p.l.intensity *= Math.max(0, 1 - dt * 8); if (p.l.intensity < 0.05) { p.k = null; p.l.intensity = 0; } }
      for (const k of near) if (!pool.some((p) => p.k === k)) { const p = pool.find((q) => !q.k); if (p) { p.k = k; p.l.color.copy(k.color); p.l.distance = k.dist; p.l.position.set(k.x, k.y, k.z); } }
      for (const p of pool) if (p.k && near.includes(p.k)) { const want = p.k.i * p.k.on; p.l.intensity = p.k.on < 0.95 ? want : p.l.intensity + (want - p.l.intensity) * Math.min(1, dt * 9); }
      shades.forEach((s, i) => { s.material.color.setHex(0xffc98a).multiplyScalar(0.05 + 2.2 * lights[i].on); }); tubes.forEach((s, i) => s.material.color.setHex(0xffc98a).multiplyScalar(0.05 + 1.6 * lights[3 + i].on));
      rooms.setLit(lights[7].on, floorLamp.on); const neon = lights[13].on * (Math.sin(t * 31) > 0.97 ? 0.4 : 1); motelSign.material.opacity = back.material.opacity = 0.08 + 0.92 * neon; vacancy.material.opacity = 0.08 + 0.92 * neon; officeSign.material.opacity = 0.1 + 0.9 * lights[14].on;
      tv.material.color.setHex(0x7fb2d8).multiplyScalar(0.35 + Math.random() * 0.25);
      nextFlash -= dt; if (nextFlash < 0) { flash = 1; nextFlash = 9 + Math.random() * 14; } flash = Math.max(0, flash - dt * 4); moon.intensity = 0.9 + (flash > 0.75 || (flash > 0.3 && flash < 0.5) ? 5 : 0);
      for (let i = 0; i < N; i++) { const d = drops[i]; d[1] -= d[3] * dt; if (d[1] < 0) d[1] += 11; pos.set([d[0], d[1], d[2], d[0] + 0.05, d[1] + 0.42, d[2]], i * 6); } rg.attributes.position.needsUpdate = true;
    },
  };
}
