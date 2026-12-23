// The office furniture: a panelled counter, the key board, a desk with drawers, a safe that opens, two chairs and a plant.
//   const lobby = buildLobby(); group.add(lobby.group); lobby.openSafe(true); await lobby.load();   // load() brings the chairs and the plant
// The key board is a clue: sixteen hooks, and nothing on 11 or 13. Keep it that way, and keep other numbers out of this room.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { surface } from './surfaces.js';
import { modelLoader } from './loader.js';

const EMPTY = [11, 13];
function canvas(w, h, paint, rough = 0.85) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: rough }); }

export function buildLobby() {
  const group = new THREE.Group(); group.name = 'lobby'; const colliders = [];
  const std = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const wood = surface(std(0x5a3d28, 0.5), 'wood', { size: 1.4, bump: 0.6, grain: 0.7, dirt: 0.6 }), deep = surface(std(0x3d281a, 0.5), 'wood', { size: 1.1, bump: 0.6, grain: 0.7, dirt: 0.6 }), top = surface(std(0xb9ae98, 0.38), 'lino', { size: 0.8, bump: 0.35, grain: 0.7 });
  const brass = std(0xb08a45, 0.32, 0.9), black = std(0x141416, 0.45), iron = surface(std(0x2f3a3c, 0.42, 0.55), 'plaster', { size: 0.7, bump: 0.2, grain: 0.4 }), chrome = std(0xb9bcbd, 0.22, 0.95), cream = std(0xcfc3a6, 0.5), paperMat = std(0xe4dabf, 0.95), maroon = std(0x5a1f1f, 0.7), fob = std(0x8e2027, 0.35);
  const put = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, parent) => put(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent), soft = (w, h, d, r, mat, x, y, z, parent) => put(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z, parent), tube = (r1, r2, h, mat, x, y, z, parent, n = 24) => put(new THREE.CylinderGeometry(r1, r2, h, n), mat, x, y, z, parent);
  const wall = (x1, x2, z1, z2, y2) => colliders.push({ x1, x2, z1, z2, y1: 0, y2 });

  // The counter: a kick board, panels between rails, a worn top with a wooden lip
  box(4.1, 0.1, 0.56, black, 6.6, 0.05, 4.62); box(4.2, 0.97, 0.64, deep, 6.6, 0.585, 4.62);
  for (const [y, h] of [[0.15, 0.1], [1.02, 0.1]]) box(4.22, h, 0.03, wood, 6.6, y, 4.29); for (let i = 0; i <= 6; i++) box(0.09, 0.8, 0.03, wood, 4.545 + i * 0.685, 0.585, 4.29); for (let i = 0; i < 6; i++) soft(0.47, 0.64, 0.03, 0.012, wood, 4.8875 + i * 0.685, 0.585, 4.292);
  box(0.03, 0.97, 0.66, wood, 4.49, 0.585, 4.62); soft(4.42, 0.035, 0.87, 0.012, top, 6.6, 1.1075, 4.6); soft(4.45, 0.045, 0.9, 0.014, wood, 6.6, 1.07, 4.6);
  box(0.62, 0.1, 2.5, black, 8.6, 0.05, 5.9); box(0.66, 0.97, 2.56, deep, 8.6, 0.585, 5.9); soft(0.8, 0.045, 2.62, 0.014, wood, 8.6, 1.07, 5.93); soft(0.76, 0.035, 2.24, 0.012, top, 8.6, 1.1075, 6.14); for (let i = 0; i < 4; i++) soft(0.02, 0.7, 0.5, 0.008, wood, 8.265, 0.6, 5.15 + i * 0.58);

  // On it: the register, open, with a pen; a bell; a matchbox, an ashtray
  const lines = canvas(512, 360, (g, w, h) => { g.fillStyle = '#e6dcc0'; g.fillRect(0, 0, w, h); const s = g.createLinearGradient(w * 0.42, 0, w * 0.58, 0); s.addColorStop(0, 'rgba(60,40,20,0)'); s.addColorStop(0.5, 'rgba(60,40,20,.55)'); s.addColorStop(1, 'rgba(60,40,20,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,90,130,.4)'; for (let y = 46; y < h - 14; y += 17) { g.beginPath(); g.moveTo(16, y); g.lineTo(w - 16, y); g.stroke(); } g.strokeStyle = 'rgba(30,34,60,.75)'; g.lineWidth = 1.6; for (let y = 60, i = 0; y < h - 60; y += 17, i++) for (const x0 of [26, w / 2 + 26]) { if (x0 > 200 && i > 7) continue; g.beginPath(); g.moveTo(x0, y); for (let x = x0; x < x0 + 90 + ((i * 53) % 70); x += 4) g.lineTo(x, y - 3 - 4 * Math.abs(Math.sin(x * 0.9 + i * 2)) * ((x * 7 + i) % 5 > 0 ? 1 : 0)); g.stroke(); } });
  const book = new THREE.Group(); book.position.set(5, 1.125, 4.6); book.rotation.y = Math.PI + 0.1; group.add(book); soft(0.54, 0.014, 0.37, 0.005, maroon, 0, 0.007, 0, book); soft(0.5, 0.026, 0.34, 0.008, paperMat, 0, 0.024, 0, book); const page = put(new THREE.PlaneGeometry(0.5, 0.34), lines, 0, 0.0378, 0, book); page.rotation.x = -Math.PI / 2; const pen = tube(0.005, 0.004, 0.14, black, 0.12, 0.044, 0.08, book, 10); pen.rotation.set(Math.PI / 2, 0, 0.7);
  tube(0.052, 0.056, 0.016, black, 5.72, 1.133, 4.42); put(new THREE.SphereGeometry(0.046, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), brass, 5.72, 1.143, 4.42); tube(0.007, 0.007, 0.016, chrome, 5.72, 1.195, 4.42, group, 12);
  const mb = new THREE.Group(); mb.position.set(7.35, 1.125, 4.5); mb.rotation.y = 0.5; group.add(mb); soft(0.055, 0.016, 0.038, 0.002, fob, 0, 0.008, 0, mb); box(0.05, 0.012, 0.034, paperMat, 0.014, 0.008, 0, mb); for (let i = 0; i < 3; i++) { const m = box(0.045, 0.0025, 0.0025, cream, 0.06 + i * 0.012, 0.0015, 0.03 - i * 0.017, mb); m.rotation.y = i * 0.9; }
  put(new THREE.TorusGeometry(0.052, 0.012, 10, 32), std(0x57401f, 0.12), 7.62, 1.139, 4.46).rotation.x = Math.PI / 2; tube(0.05, 0.05, 0.008, std(0x57401f, 0.12), 7.62, 1.129, 4.46); const stub = tube(0.004, 0.004, 0.045, paperMat, 7.585, 1.148, 4.45, group, 8); stub.rotation.set(0, 0.4, Math.PI / 2 - 0.35);

  // The key board. Seen from the room, 1 is top left. Nothing hangs on 11 or 13.
  const at = (n) => [7.415 - ((n - 1) % 8) * 0.29, n > 8 ? 1.62 : 2.07];
  const face = put(new THREE.PlaneGeometry(2.4, 1.1), canvas(1440, 660, (g, w, h) => { g.fillStyle = '#4a3220'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${i % 2 ? '20,10,4' : '150,105,65'},${0.03 + (i % 5) * 0.012})`; g.fillRect(0, (i * 97) % h, w, 1 + (i % 4)); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; for (let n = 1; n <= 16; n++) { const [x, y] = at(n), px = ((7.6 - x) / 2.4) * w, py = ((2.3 - y - 0.075) / 1.1) * h; if (EMPTY.includes(n)) { g.fillStyle = 'rgba(214,176,128,.2)'; g.beginPath(); g.ellipse(px, py + 128, 24, 62, 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(px - 35, py - 21, 74, 48); g.fillStyle = '#d9cba4'; g.fillRect(px - 37, py - 24, 74, 48); g.fillStyle = '#2a1c10'; g.font = 'bold 36px Georgia'; g.fillText(n, px, py + 2); } }, 0.6), 6.4, 1.75, 7.874); face.rotation.y = Math.PI;
  for (const [w, h, x, y] of [[2.52, 0.07, 6.4, 2.32], [2.52, 0.07, 6.4, 1.18], [0.07, 1.1, 5.17, 1.75], [0.07, 1.1, 7.63, 1.75]]) soft(w, h, 0.06, 0.012, deep, x, y, 7.87);
  for (let n = 1; n <= 16; n++) { const [x, y] = at(n), hook = put(new THREE.TorusGeometry(0.014, 0.003, 8, 16, Math.PI * 1.4), brass, x, y, 7.858); hook.rotation.set(0, Math.PI / 2, Math.PI); if (EMPTY.includes(n)) continue;
    const k = new THREE.Group(); k.position.set(x, y - 0.012, 7.85); k.rotation.z = Math.sin(n * 5.3) * 0.09; group.add(k); put(new THREE.TorusGeometry(0.017, 0.0022, 8, 20), chrome, 0, -0.012, 0, k); const tag = tube(0.036, 0.036, 0.007, fob, 0, -0.085, 0, k, 4); tag.rotation.x = Math.PI / 2; tag.scale.set(0.8, 1, 1.45); put(new THREE.TorusGeometry(0.013, 0.004, 8, 18), brass, 0.022, -0.045, -0.006, k); box(0.0065, 0.06, 0.004, brass, 0.03, -0.085, -0.008, k).rotation.z = 0.16; box(0.014, 0.012, 0.003, brass, 0.041, -0.108, -0.008, k).rotation.z = 0.16; }

  // The desk: two stacks of drawers and room for knees. The set and the answering machine stand on it.
  soft(1.74, 0.045, 0.79, 0.012, wood, 1.2, 0.7475, 7.3); box(0.9, 0.42, 0.025, deep, 1.2, 0.5, 7.6);
  for (const x of [0.58, 1.82]) { box(0.44, 0.66, 0.7, deep, x, 0.395, 7.3); box(0.4, 0.07, 0.64, black, x, 0.035, 7.32); for (let i = 0; i < 3; i++) { soft(0.4, i ? 0.17 : 0.24, 0.024, 0.008, wood, x, i ? 0.36 + (i - 1) * 0.19 + 0.02 : 0.195, 6.945); const y = i ? 0.38 + (i - 1) * 0.19 : 0.2; box(0.12, 0.012, 0.012, brass, x, y, 6.915); for (const s of [-0.055, 0.055]) box(0.012, 0.012, 0.022, brass, x + s, y, 6.925); } }
  soft(0.56, 0.34, 0.022, 0.006, black, 1.05, 1.06, 7.46); const glass = box(0.535, 0.31, 0.003, std(0x07090c, 0.1, 0.3), 1.05, 1.063, 7.4475); glass.castShadow = false; box(0.05, 0.2, 0.02, chrome, 1.05, 0.86, 7.485); soft(0.24, 0.012, 0.17, 0.005, chrome, 1.05, 0.777, 7.46); soft(0.43, 0.016, 0.13, 0.006, black, 1.05, 0.779, 7.1); for (let r = 0; r < 4; r++) for (let k = 0; k < 13; k++) box(0.024, 0.005, 0.02, std(0x2a2c30, 0.6), 0.864 + k * 0.031, 0.789, 7.058 + r * 0.028); soft(0.06, 0.03, 0.1, 0.014, black, 0.72, 0.785, 7.1); const mug = tube(0.04, 0.036, 0.09, std(0xc8bfae, 0.3), 1.86, 0.815, 7.2); put(new THREE.TorusGeometry(0.026, 0.006, 8, 18), mug.material, 1.905, 0.815, 7.2); tube(0.035, 0.035, 0.002, std(0x1d0f08, 0.1), 1.86, 0.861, 7.2);
  soft(0.27, 0.06, 0.21, 0.012, black, 1.5, 0.8, 7.2); box(0.11, 0.004, 0.07, std(0x3a3f41, 0.15), 1.54, 0.832, 7.23); for (let i = 0; i < 4; i++) box(0.024, 0.008, 0.016, i ? chrome : fob, 1.41 + i * 0.034, 0.832, 7.125); // no light here: play.js owns the red one

  // The safe: hollow, with a door that swings
  const S = [3.2, 7.7], w = 0.62, h = 0.7, d = 0.5, t = 0.05; box(w, t, d, iron, S[0], h - t / 2 + 0.03, S[1]); box(w, t, d, iron, S[0], t / 2 + 0.03, S[1]); for (const s of [-1, 1]) box(t, h, d, iron, S[0] + (s * (w - t)) / 2, h / 2 + 0.03, S[1]); box(w, h, t, iron, S[0], h / 2 + 0.03, S[1] + (d - t) / 2); for (const x of [-0.24, 0.24]) for (const z of [-0.18, 0.18]) tube(0.03, 0.035, 0.03, black, S[0] + x, 0.015, S[1] + z, group, 12);
  box(w - 2 * t, 0.012, d - 0.12, iron, S[0], 0.4, S[1] + 0.03); for (let i = 0; i < 3; i++) box(0.2, 0.024, 0.13, paperMat, S[0] - 0.1 + i * 0.012, 0.095 + i * 0.026, S[1] + 0.02).rotation.y = 0.1 - i * 0.12; box(0.16, 0.05, 0.1, maroon, S[0] + 0.14, 0.105, S[1] + 0.03);
  const door = new THREE.Group(); door.userData.dynamic = true; door.position.set(S[0] - w / 2 + 0.035, h / 2 + 0.03, S[1] - d / 2 - 0.004); group.add(door); const X = (w - 0.07) / 2; soft(w - 0.07, h - 0.07, 0.055, 0.008, iron, X, 0, 0, door); soft(w - 0.17, h - 0.17, 0.012, 0.004, iron, X, 0, -0.03, door);
  tube(0.07, 0.078, 0.03, chrome, X, 0.09, -0.045, door, 40).rotation.x = Math.PI / 2; tube(0.03, 0.036, 0.03, black, X, 0.09, -0.068, door, 24).rotation.x = Math.PI / 2; box(0.005, 0.03, 0.004, fob, X, 0.142, -0.061, door);
  const wheel = new THREE.Group(); wheel.position.set(X, -0.11, -0.06); door.add(wheel); tube(0.018, 0.018, 0.05, chrome, 0, 0, 0.005, wheel, 16).rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3, spoke = tube(0.007, 0.007, 0.09, chrome, Math.sin(a) * 0.045, Math.cos(a) * 0.045, -0.012, wheel, 10); spoke.rotation.z = -a; put(new THREE.SphereGeometry(0.013, 12, 10), black, Math.sin(a) * 0.092, Math.cos(a) * 0.092, -0.012, wheel); }
  for (const y of [-0.2, 0, 0.2]) { const b = tube(0.014, 0.014, 0.05, chrome, w - 0.085, y, 0.012, door, 14); b.rotation.z = Math.PI / 2; }
  wall(2.88, 3.52, 7.42, 7.96, 0.74);

  // A picture over the chairs: the desert, on a better day
  const art = put(new THREE.PlaneGeometry(1.1, 0.62), canvas(1100, 620, (g, W, H) => { const s = g.createLinearGradient(0, 0, 0, H * 0.62); s.addColorStop(0, '#3f6f86'); s.addColorStop(0.55, '#d8a679'); s.addColorStop(1, '#e8c79a'); g.fillStyle = s; g.fillRect(0, 0, W, H); for (const [c, y, a, f] of [['#8d6a72', 0.5, 40, 0.006], ['#74505a', 0.56, 52, 0.009], ['#a8643f', 0.66, 26, 0.004], ['#8a4e30', 0.78, 20, 0.007]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, H * y + Math.round(Math.sin(x * f + y * 30) * 1.6) * a * 0.4 + Math.sin(x * f * 5) * 4); g.lineTo(W, H); g.fill(); } g.strokeStyle = '#4b5a3a'; g.lineCap = 'round'; for (const [x, y, k] of [[210, 480, 1], [820, 440, 0.7], [960, 520, 1.3]]) { g.lineWidth = 16 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 120 * k); g.moveTo(x, y - 50 * k); g.lineTo(x + 34 * k, y - 50 * k); g.lineTo(x + 34 * k, y - 92 * k); g.stroke(); } g.fillStyle = 'rgba(120,90,40,.16)'; g.fillRect(0, 0, W, H); }, 0.55), 9.925, 1.72, 1.4); art.rotation.y = -Math.PI / 2;
  for (const [a, b, y, z] of [[0.05, 1.2, 2.055, 1.4], [0.05, 1.2, 1.385, 1.4], [0.72, 0.05, 1.72, 0.825], [0.72, 0.05, 1.72, 1.975]]) soft(0.035, a, b, 0.008, deep, 9.93, y, z);

  let open = 0, want = 0;
  return { group, colliders, openSafe(on) { want = on ? 1 : 0; }, update(dt) { if (open === want) return; open += Math.sign(want - open) * Math.min(Math.abs(want - open), dt / 1.6); const e = open * open * (3 - 2 * open); wheel.rotation.z = Math.min(1, open * 4) * 2.1; door.rotation.y = Math.max(0, e) * 1.95; },
    async load(loader = modelLoader()) {
      const [chair, plant] = (await Promise.all(['modern_arm_chair_01', 'potted_plant_02'].map((n) => loader.loadAsync(`/fast/${n}.glb`)))).map((f) => f.scene);
      const stand = (o, x, y, z, turn, k) => { o.position.set(x, y, z); o.rotation.y = turn; o.scale.setScalar(k); o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); group.add(o); };
      stand(chair, 9.45, 0, 0.95, -Math.PI / 2 + 0.06, 1); stand(chair.clone(true), 9.45, 0, 1.85, -Math.PI / 2 - 0.1, 1); stand(plant, 9.6, 0.42, 2.7, 0.8, 1); soft(0.42, 0.04, 0.42, 0.01, wood, 9.6, 0.4, 2.7); for (const x of [-0.16, 0.16]) for (const z of [-0.16, 0.16]) box(0.035, 0.38, 0.035, deep, 9.6 + x, 0.19, 2.7 + z);
    } };
}
