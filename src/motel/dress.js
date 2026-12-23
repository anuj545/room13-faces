// Dressing, light, weather and the power state for the motel.
import { buildLobby } from './lobby.js';
import { surface } from './surfaces.js';
import * as THREE from 'three';
import { makeCar } from './cars.js';
import { documents, dryerPaper, iceNote, paper } from './documents.js';

const std = (color, roughness = 0.7, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
const glow = (color, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });

function sign(text, color, w, h, font = 'bold 150px Georgia') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round((1024 * h) / w); const g = c.getContext('2d');
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = color; g.shadowBlur = 40; g.fillStyle = color; g.fillText(text, 512, c.height / 2); g.shadowBlur = 0; g.fillStyle = '#ffffffcc'; g.fillText(text, 512, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
}

// The drinks machine: a lit case of cans, one row sold out
function vendFront() {
  const c = document.createElement('canvas'); c.width = 480; c.height = 768; const g = c.getContext('2d'); g.fillStyle = '#c8e2ee'; g.fillRect(0, 0, 480, 768); g.fillStyle = '#14303c'; g.fillRect(0, 0, 480, 104); g.fillStyle = '#e8f6ff'; g.font = 'bold 64px Georgia'; g.textAlign = 'center'; g.fillText('ICE COLD', 240, 74);
  const cans = ['#b3262e', '#1f5f8f', '#d58a1e', '#2f7a4a', '#5b3a7a'];
  for (let r = 0; r < 5; r++) { const y = 128 + r * 122; for (let i = 0; i < 6; i++) if (r !== 3 || i > 4) { const x = 30 + i * 72; g.fillStyle = cans[(r * 2 + (i >> 1)) % 5]; g.fillRect(x, y, 52, 84); g.fillStyle = '#ffffff55'; g.fillRect(x + 8, y, 8, 84); g.fillStyle = '#d9dee0'; g.fillRect(x + 3, y - 5, 46, 7); g.fillStyle = '#ffffffcc'; g.fillRect(x + 6, y + 32, 40, 14); } g.fillStyle = '#26363d'; g.fillRect(14, y + 88, 452, 12); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshBasicMaterial({ map: t });
}

// A plain wall phone with a coiled cord
function wallPhone() {
  const g = new THREE.Group(), body = std(0x26211c, 0.35), M = (geo, x, y, z, m = body) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  M(new THREE.BoxGeometry(0.19, 0.25, 0.07), 0, 0, 0.035); M(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 28), 0, -0.02, 0.08, std(0xc8bfa8, 0.4)).rotation.x = Math.PI / 2; M(new THREE.CylinderGeometry(0.026, 0.026, 0.026, 20), 0, -0.02, 0.085).rotation.x = Math.PI / 2;
  M(new THREE.CapsuleGeometry(0.02, 0.17, 6, 12), 0, 0.125, 0.1).rotation.z = Math.PI / 2; for (const x of [-0.095, 0.095]) M(new THREE.CylinderGeometry(0.032, 0.028, 0.04, 18), x, 0.105, 0.1);
  const pts = []; for (let i = 0; i <= 90; i++) { const u = i / 90, a = i * 0.9; pts.push(new THREE.Vector3(-0.09 + 0.05 * u + Math.cos(a) * 0.012, 0.08 - Math.sin(Math.PI * u) * 0.34 - 0.18 * u, 0.06 + Math.sin(a) * 0.012)); } M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.0045, 5), 0, 0, 0); return g;
}
// Five lines out of the office. Labels on three.
function lineBox() {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 900; c.height = 420; const q = c.getContext('2d'); q.fillStyle = '#3a3f40'; q.fillRect(0, 0, 900, 420); q.fillStyle = '#d9cfb4'; q.font = 'bold 44px Georgia'; q.textAlign = 'center'; q.fillText('ROOM LINES', 450, 62);
  ['10', '11', '12', '', ''].forEach((t, i) => { const x = 130 + i * 160; q.fillStyle = '#16191a'; q.beginPath(); q.arc(x, 175, 42, 0, 7); q.fill(); q.fillStyle = '#e9dfc4'; q.font = 'bold 34px Georgia'; q.fillText(String(i + 1), x, 262); if (t) { q.fillRect(x - 52, 292, 104, 72); q.fillStyle = '#2a2522'; q.font = 'bold 52px Georgia'; q.fillText(t, x, 346); } else { q.fillStyle = '#5d5f58'; q.fillRect(x - 52, 292, 104, 72); q.fillStyle = '#b8ab8a'; q.beginPath(); q.moveTo(x - 52, 292); q.lineTo(x - 8, 292); q.lineTo(x - 30, 322); q.lineTo(x - 52, 332); q.fill(); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const box = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.28, 0.06), std(0x24292a, 0.5, 0.4)), face = new THREE.Mesh(new THREE.PlaneGeometry(0.585, 0.273), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); face.position.z = 0.0315; g.add(box, face); g.userData.dynamic = true;
  const lamps = [0, 1, 2, 3, 4].map((i) => { const l = new THREE.Mesh(new THREE.CircleGeometry(0.019, 20), glow(0xffb347, 0.06)); l.position.set(-0.2925 + ((130 + i * 160) / 900) * 0.585, 0.0227, 0.034); g.add(l); return l; }); return { group: g, lamps };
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

  let lobby = null; if (office) {
  for (let y = 0.96; y < 2.2; y += 0.085) { const b = add(new THREE.BoxGeometry(3.55, 0.008, 0.07), cream, 6.4, y, 0.12); b.rotation.x = 0.5; } // blinds, so passing headlights throw bars
  // Office: counter, key board, desk, waiting chairs, breaker, plant
  // Plain blocks, never seen: they keep people from walking through what lobby.js draws
  for (const m of [B(4.2, 1.08, 0.7, wood, 6.6, 0.54, 4.6), B(0.7, 1.08, 2.6, wood, 8.6, 0.54, 5.9), B(1.7, 0.75, 0.75, wood, 1.2, 0.375, 7.3), B(0.74, 0.7, 0.74, wood, 9.45, 0.35, 0.95), B(0.74, 0.7, 0.74, wood, 9.45, 0.35, 1.85), B(0.42, 0.9, 0.42, wood, 9.6, 0.45, 2.7)]) g.remove(m);
  lobby = buildLobby(); g.add(lobby.group); colliders.push(...lobby.colliders); B(0.45, 0.7, 0.18, std(0x59646a, 0.5, 0.6), 0.2, 1.5, 4.6, Math.PI / 2); // and the breaker box
  }
  // Corridor: housekeeping cart, wall lights, skirting
  P(B(1.1, 0.9, 0.55, cream, 18.6, 0.6, 3.5)); B(1.0, 0.25, 0.45, linen, 18.6, 1.18, 3.5); P(B(0.4, 0.7, 0.4, red, 19.4, 0.5, 3.5));
  B(0.34, 0.015, 0.46, dark, 18.35, 1.33, 3.6); const log = paper(documents.housekeeping, 0.31, 0.42); log.position.set(18.35, 1.345, 3.6); log.rotation.set(-Math.PI / 2, 0, 0); g.add(log); // clipboard on the cart, read from the corridor side
  // Ice room: ice machine and a vending machine
  B(1.2, 1.9, 0.8, steel, 12.9, 0.95, 0.55); B(1.0, 1.9, 0.8, std(0x7b1f2a, 0.4), 15.2, 0.95, 0.55); const vend = add(new THREE.PlaneGeometry(0.75, 1.2), vendFront(), 15.2, 1.15, 0.96);
  const note = paper(iceNote, 0.3, 0.4); note.position.set(12.9, 1.42, 0.965); note.rotation.z = 0.05; g.add(note);
  // Guest rooms, mirrored: bed, headboard, nightstand, TV, wardrobe
  for (const [x0, s, n] of [[15, 1, 11], [28, -1, 13]]) {
    const X = (v) => x0 + s * v; B(2.05, 0.35, 1.7, wood, X(1.15), 0.18, 9.6); P(B(2.0, 0.25, 1.6, n === 13 ? linen : cream, X(1.15), 0.47, 9.6), B(1.2, 0.08, 1.64, red, X(1.6), 0.61, 9.6));
    for (const z of [9.2, 10.0]) P(B(0.4, 0.14, 0.6, cream, X(0.4), 0.66, z)); B(0.08, 1.1, 1.9, wood, X(0.12), 0.75, 9.6); P(B(0.5, 0.55, 0.45, wood, X(0.35), 0.28, n === 13 ? 11.0 : 8.3));
    if (n === 11) { B(0.5, 0.7, 1.5, wood, 21.1, 0.35, 11.3); P(B(0.06, 0.6, 1.0, dark, 21.1, 1.05, 11.3)); for (const z of [8.5, 9.5]) B(0.62, 2.1, 0.05, wood, 21.12, 1.05, z); B(0.66, 0.06, 1.1, wood, 21.12, 2.12, 9.0); B(0.03, 0.03, 0.96, steel, 21.1, 1.85, 9.0); for (const z of [8.62, 8.72, 9.4]) B(0.42, 0.95, 0.05, z > 9 ? red : linen, 21.1, 1.35, z); }
  }
  // Room 13 is lived in: map wall, papers and string towards room 11's side
  for (let i = 0; i < 26; i++) { const p = add(new THREE.PlaneGeometry(0.2 + (i % 3) * 0.06, 0.26), cream, 21.585, 1.15 + ((i * 7) % 10) * 0.11, 9.75 + ((i * 13) % 24) * 0.1, Math.PI / 2); p.rotation.x = 0; p.rotation.z = Math.sin(i * 9) * 0.12; }
  const pins = []; for (let i = 0; i < 14; i++) pins.push(new THREE.Vector3(21.6, 1.2 + ((i * 7) % 10) * 0.11, 9.75 + ((i * 13) % 24) * 0.1));
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pins), new THREE.LineBasicMaterial({ color: 0xc02a2a })));
  P(B(1.5, 0.74, 0.7, wood, 22.1, 0.37, 11.1, Math.PI / 2), B(0.36, 0.05, 0.26, std(0x2f5a3a, 0.6), 22.1, 0.77, 11.0, 0.2), B(0.3, 0.2, 0.22, cream, 22.0, 0.84, 11.55), add(new THREE.ConeGeometry(0.13, 0.18, 20, 1, true), dark, 21.95, 1.3, 10.8), B(0.02, 0.5, 0.02, dark, 21.85, 1.0, 10.7));
  const tv = add(new THREE.PlaneGeometry(0.9, 0.52), glow(0x7fb2d8, 0.5), 25.2, 1.1, 8.5);
  // The decoy: stacked chairs, paint tins, a stripped mattress, standing water
  B(0.25, 1.9, 1.5, linen, 27.7, 0.95, 6.9); for (let i = 0; i < 4; i++) P(B(0.5, 0.06, 0.5, red, 22.3, 0.45 + i * 0.14, 7.7, i * 0.06)); for (const [x, z] of [[24.2, 8.1], [24.55, 8.0], [24.35, 7.7]]) add(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 18), steel, x, 0.15, z);
  // Laundry: machines and a folding table
  for (let i = 0; i < 4; i++) { B(0.75, 0.95, 0.7, i < 2 ? cream : steel, 33.55, 0.48, 6.2 + i * 0.85, 0); const d = add(new THREE.TorusGeometry(0.22, 0.035, 10, 28), steel, 33.16, 0.52, 6.2 + i * 0.85, Math.PI / 2); } B(1.8, 0.85, 0.8, wood, 30.2, 0.43, 9.4); B(0.6, 0.3, 0.4, linen, 30, 1.0, 9.4);
  // Outside: canopy, cars, road sign, lamp posts, wheel stops, fence
  if (forecourt) {  B(6, 0.18, 3.4, dark, 3, 3.0, -1.9); for (const x of [0.4, 5.6]) B(0.14, 3, 0.14, steel, x, 1.5, -3.4); B(34.6, 0.25, 0.4, dark, 17, 2.95, -0.12); }
  const car = (x, z, ry, col) => { const c = makeCar(col, { lights: 0.8 }); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); const k = Math.abs(Math.cos(ry)), q = Math.abs(Math.sin(ry)); colliders.push({ x1: x - (1.8 * k + 4.4 * q) / 2, x2: x + (1.8 * k + 4.4 * q) / 2, z1: z - (1.8 * q + 4.4 * k) / 2, z2: z + (1.8 * q + 4.4 * k) / 2, y1: 0, y2: 1.4 }); return c; };
  if (forecourt) { car(-1.6, -8.2, 0.12, 0x31424f); car(9.5, -8.6, 0, 0x5c2a22); } car(24, 25, -1.2, 0x5b6b73);
  const front = new THREE.Group(); front.visible = forecourt; g.add(front); // road sign and kerbs
  if (forecourt) for (let x = -4; x < 18; x += 3.2) B(1.8, 0.14, 0.2, cream, x + 1, 0.07, -5.2);
  if (forecourt) { B(0.3, 7, 0.3, steel, 14.5, 3.5, -13); B(5.2, 2.6, 0.35, dark, 14.5, 7.2, -13); }
  const motelSign = sign('MOTOR LODGE', '#ff3b6b', 4.8, 1.3, 'bold 116px Georgia'); motelSign.position.set(14.5, 7.6, -12.8); front.add(motelSign); const back = motelSign.clone(); back.position.z = -13.2; back.rotation.y = Math.PI; front.add(back);
  const vacancy = sign('VACANCY', '#4cff8a', 3.0, 0.7, 'bold 130px Georgia'); vacancy.position.set(14.5, 6.45, -12.8); front.add(vacancy); const vback = vacancy.clone(); vback.position.z = -13.2; vback.rotation.y = Math.PI; front.add(vback);
  const officeSign = sign('OFFICE', '#ffc98a', 1.6, 0.4, 'bold 140px Georgia'); officeSign.position.set(2, 2.55, -0.12); officeSign.rotation.y = Math.PI; front.add(officeSign);
  for (const [t, x] of [['11', 17], ['13', 25.5], ['10', 21], ['12', 27]]) { const n = sign(t, '#c9a86a', 0.3, 0.3, 'bold 620px Georgia'); const south = x === 17 || x === 25.5; n.position.set(x + 0.8, 1.65, south ? 5.31 : 3.09); n.rotation.y = south ? Math.PI : 0; g.add(n); }
  // ICE hangs out over the corridor, so it reads from both ends
  B(0.72, 0.34, 0.07, dark, 14, 2.4, 3.42, Math.PI / 2); for (const s of [-1, 1]) { const n = sign('ICE', '#9fd8ff', 0.62, 0.28, 'bold 330px Georgia'); n.position.set(14 + s * 0.045, 2.4, 3.42); n.rotation.y = s * Math.PI / 2; g.add(n); }
  // Step 5. The line box beside the office phone: five lamps, two labels gone. A wall phone in 11, its twin in 13, and the cord between them.
  const lamp5 = lineBox(); lamp5.group.position.set(9.905, 1.52, 6.98); lamp5.group.rotation.y = -Math.PI / 2; g.add(lamp5.group);
  const p11 = wallPhone(), p13 = wallPhone(), pL = wallPhone(); p11.position.set(15.1, 1.35, 10.95); p11.rotation.y = Math.PI / 2; p13.position.set(27.9, 1.35, 10.72); p13.rotation.y = -Math.PI / 2; pL.position.set(29.6, 1.35, 5.52); g.add(p11, p13, pL);
  { const pts = [[26.35, 0.14], [25.9, 0.15], [25.42, 0.13], [25.31, 0.2], [25.3, 0.5], [25.3, 0.82]].map(([x, y]) => new THREE.Vector3(x, y, 8.3)), cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.013, 8), std(0xb9ad93, 0.5)); cord.castShadow = true; g.add(cord); const hole = add(new THREE.CircleGeometry(0.055, 14), std(0xcfc4ae, 1), 25.3, 0.84, 8.318, Math.PI); add(new THREE.CircleGeometry(0.02, 12), std(0x050505, 1), 25.3, 0.84, 8.314, Math.PI); add(new THREE.BoxGeometry(0.08, 0.05, 0.03), std(0x8b7f68, 0.6), 26.37, 0.14, 8.31); for (const x of [26.1, 25.65]) add(new THREE.BoxGeometry(0.02, 0.035, 0.03), steel, x, 0.15, 8.305); }
  // Step 10. The dryer that covers the noise of the grate
  const dryer = new THREE.Group(); dryer.userData.dynamic = true; const button = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 24), std(0xb5342b, 0.4)); button.rotation.z = Math.PI / 2; button.position.set(33.16, 0.84, 7.3); const run = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), glow(0xffb347, 1)); run.position.set(33.165, 0.84, 7.12); run.rotation.y = -Math.PI / 2; const tumble = new THREE.Mesh(new THREE.CircleGeometry(0.19, 6), std(0x7b2430, 1)); tumble.position.set(33.15, 0.52, 7.05); tumble.rotation.y = -Math.PI / 2; dryer.add(button, run, tumble); g.add(dryer);
  for (let i = 0; i < 4; i++) add(new THREE.CircleGeometry(0.21, 28), std(0x0b0d0f, 0.15, 0.2), 33.16, 0.52, 6.2 + i * 0.85, -Math.PI / 2);
  const notice = paper(dryerPaper, 0.42, 0.52); notice.position.set(33.9, 1.55, 7.05); notice.rotation.y = -Math.PI / 2; g.add(notice); let drumOn = false, ringLine = 0, ringLeft = 0;
  // The edge of the world: chain link round the back lot. Two small gates in it belong to the owner. They open for him and for nobody else.
  const link = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); q.strokeStyle = '#aab3b8'; q.lineWidth = 3.2; for (let i = -4; i < 9; i++) { q.beginPath(); q.moveTo(i * 64, 0); q.lineTo(i * 64 + 256, 256); q.moveTo(i * 64, 0); q.lineTo(i * 64 - 256, 256); q.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const mesh = (len, h = 2.2) => { const t = link.clone(); t.repeat.set(len / 0.3, h / 0.3); const m = new THREE.Mesh(new THREE.PlaneGeometry(len, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 })); m.userData.dynamic = true; return m; };
  const bar = (x1, z1, x2, z2, y) => { const len = Math.hypot(x2 - x1, z2 - z1); add(new THREE.BoxGeometry(len, 0.05, 0.05), steel, (x1 + x2) / 2, y, (z1 + z2) / 2, -Math.atan2(z2 - z1, x2 - x1)); };
  const fence = (x1, z1, x2, z2) => { const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 3)), m = mesh(len); m.position.set((x1 + x2) / 2, 1.2, (z1 + z2) / 2); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); g.add(m); bar(x1, z1, x2, z2, 2.3); for (let i = 0; i <= n; i++) add(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 10), steel, x1 + ((x2 - x1) * i) / n, 1.2, z1 + ((z2 - z1) * i) / n); };
  for (const r of [[8, 33.5, 21, 33.5], [26.6, 33.5, 44, 33.5], [44, 11.2, 44, 33.5], [34, 11.2, 37.5, 11.2], [39, 11.2, 44, 11.2], [8, 13.7, 21.5, 13.7], [8, 13.7, 8, 18.9], [8, 20.3, 8, 33.5]]) fence(...r);
  for (const [x1, z1, x2, z2] of [[7, 33.45, 45, 34.4], [43.95, 10, 45, 34.4], [34, 10.2, 45, 11.25], [7, 12.7, 21.5, 13.75], [7, 12.7, 8.05, 34.4]]) colliders.push({ x1, z1, x2, z2, y1: 0, y2: 3 }); // a metre thick, so nobody runs through it on a slow frame
  const wicket = (x, z, len, ry) => { const p = new THREE.Group(), m = mesh(len, 2.1); m.position.set(len / 2, 1.15, 0); p.add(m); for (const [w, h, X, Y] of [[0.05, 2.2, 0.025, 1.15], [0.05, 2.2, len - 0.025, 1.15], [len, 0.05, len / 2, 2.25], [len, 0.05, len / 2, 0.1]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), steel); b.position.set(X, Y, 0); p.add(b); } p.userData.dynamic = true; p.position.set(x, 0, z); p.rotation.y = ry; g.add(p); return { p, ry, t: 0, open: false }; };
  const wickets = { yard: wicket(37.5, 11.2, 1.5, 0), corner: wicket(8, 18.9, 1.4, -Math.PI / 2) };

  B(0.16, 6, 0.16, steel, 20, 3, 22); B(1.2, 0.12, 0.3, dark, 20.4, 6, 22); add(new THREE.PlaneGeometry(0.9, 0.22), glow(0xffd2a0, 3), 20.4, 5.93, 22).rotation.set(Math.PI / 2, 0, 0);
  B(9, 0.3, 0.4, cream, 34, 0.15, 19); B(9, 0.3, 0.4, cream, 34, 0.15, 25); B(0.4, 0.3, 6, cream, 29.7, 0.15, 22); B(0.4, 0.3, 6, cream, 38.3, 0.15, 22); add(new THREE.PlaneGeometry(8.4, 5.6), std(0x3f6f78, 0.35), 34, 0.02, 22).rotation.x = -Math.PI / 2; colliders.push({ x1: 29.5, x2: 38.5, z1: 18.8, z2: 25.2 });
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
  for (let i = 0; i < 4; i++) { L(0xffb56b, 7, 7, 13 + i * 5.7, 2.3, 4.2, true, 0.9 + i * 0.35); lights.at(-1).corridor = true; }
  L(0x9fd8ff, 7, 6, 15, 1.4, 1.5, true, 0.8); L(0xffa860, 7, 7, 15.6, 1.2, 8.3, true, 1.6); L(0xff7a45, 6, 7, 27.4, 1.1, 11.0, false); L(0xcfe6e0, 12, 8, 31, 2.4, 8.6, true, 2.0); L(0xc98a48, 5, 6, 27, 0.9, 13.0, false);
  L(0xff3b6b, 60, 24, 14.5, 7.3, -11.5, true, 2.4); L(0xffd9a0, 12, 9, 3, 2.7, -2, true, 0.3); L(0xffd2a0, 45, 20, 20, 5.5, 22, false);
  L(0xffc27a, 16, 7, 22.7, 1.6, 10.6, false); L(0x7fb2d8, 4, 4.5, 25.2, 0.95, 9.35, false); L(0xffd9a0, 26, 16, 26, 2.6, 15.2, true, 2.2); L(0xff3b6b, 30, 20, 12.0, 6.6, -9.0, true, 2.4);
  L(0xffd9a0, 5, 3.5, 18.4, 2.2, 3.9, true, 1.2); L(0xbfd0c8, 26, 8, 24.7, 2.3, 6.8, true, 1.9);
  L(0xffd2a0, 7, 3.6, 23.6, 1.95, 10.3, false);
  L(0xff8a5a, 15, 9, 29.2, 2.3, 22.6, false); L(0xff8a5a, 15, 9, 38.8, 2.3, 22.6, false); L(0xffd2a0, 40, 15, 24, 4.2, 31, false); L(0xffdcb0, 46, 11, 23.8, 3.9, 20.4, false); L(0x4fb0c4, 14, 12, 34, 0.8, 22, false); // cranks, gate, pool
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

  let blackout = false, on = false, since = 0, flash = 0, nextFlash = 5;
  return {
    ownerArrives() { if (ownerT < 0) ownerT = 0; }, // cue the 'ownerArrives' sound at the same moment
    setGate(v) { gateOpen = v; }, setWicket(id, v) { const w = wickets[id], was = w.open; w.open = !!v; return w.open !== was; }, // the owner's own gates. true when it has just moved, for the sound
    setDrum(v) { drumOn = !!v; }, // the dryer turns and its lamp is lit
    ring(line, seconds = 5) { ringLine = line; ringLeft = seconds; }, // the lamp over that line blinks
    setDark(v) { blackout = !!v; }, // the ice switch takes the corridor lights with it
    setCranking(v) { turning = v ? 1 : 0; }, // wheels turn while both are held
    openSafe(v) { lobby?.openSafe(v); }, lobby,
    group: g, swap, tv, colliders, occluders, isOn: () => on, power(v) { on = v; since = 0; },
    // at: where the viewer is, in motel coordinates
    update(dt, t, at = { x: 0, z: 0 }) {
      if (drumOn) tumble.rotation.z += dt * 7; run.material.color.setHex(0xffb347).multiplyScalar(drumOn ? 1.8 + Math.sin(t * 9) * 0.4 : 0.05); ringLeft -= dt; lamp5.lamps.forEach((l, i) => l.material.color.setHex(0xffb347).multiplyScalar(ringLeft > 0 && ringLine === i + 1 && Math.sin(t * 14) > -0.2 ? 2.4 : 0.012));
      ownerStep(dt); lobby?.update(dt); since += dt; gateT += ((gateOpen ? 1 : 0) - gateT) * Math.min(1, dt * 0.9); gate.position.x = 21 - gateT * 5.8; for (const w of Object.values(wickets)) { w.t += ((w.open ? 1 : 0) - w.t) * Math.min(1, dt * 2.5); w.p.rotation.y = w.ry + w.t * 1.5; } for (const w of wheels) w.rotation.z += turning * dt * 2.4;
      for (const k of lights) { const lit = !k.mains || (on && since > k.delay); let v = lit && !(blackout && k.corridor) ? 1 : 0; if (v && k.mains && on) { const a = since - k.delay; if (a > 0 && a < 0.5) v = Math.sin(a * 90) > 0.1 ? 0.9 : 0.1; } k.on = v; }
      const near = lights.filter((k) => (office || !(k.x < 10 && k.z > 0 && k.z < 8)) && (forecourt || k.z > -0.5) && k.on > 0).map((k) => [k, Math.hypot(k.x - at.x, k.z - at.z) / Math.sqrt(k.dist)]).sort((a, b) => a[1] - b[1]).slice(0, POOL).map((e) => e[0]);
      for (const p of pool) if (p.k && !near.includes(p.k)) { p.l.intensity *= Math.max(0, 1 - dt * 8); if (p.l.intensity < 0.05) { p.k = null; p.l.intensity = 0; } }
      for (const k of near) if (!pool.some((p) => p.k === k)) { const p = pool.find((q) => !q.k); if (p) { p.k = k; p.l.color.copy(k.color); p.l.distance = k.dist; p.l.position.set(k.x, k.y, k.z); } }
      for (const p of pool) if (p.k && near.includes(p.k)) { const want = p.k.i * p.k.on; p.l.intensity = p.k.on < 0.95 ? want : p.l.intensity + (want - p.l.intensity) * Math.min(1, dt * 9); }
      shades.forEach((s, i) => { s.material.color.setHex(0xffc98a).multiplyScalar(0.05 + 2.2 * lights[i].on); }); tubes.forEach((s, i) => s.material.color.setHex(0xffc98a).multiplyScalar(0.05 + 1.6 * lights[3 + i].on));
      vend.material.color.setScalar(0.03 + 0.85 * lights[7].on); const neon = lights[13].on * (Math.sin(t * 31) > 0.97 ? 0.4 : 1); motelSign.material.opacity = back.material.opacity = 0.08 + 0.92 * neon; vacancy.material.opacity = 0.08 + 0.92 * neon; officeSign.material.opacity = 0.1 + 0.9 * lights[14].on;
      tv.material.color.setHex(0x7fb2d8).multiplyScalar(0.35 + Math.random() * 0.25);
      nextFlash -= dt; if (nextFlash < 0) { flash = 1; nextFlash = 9 + Math.random() * 14; } flash = Math.max(0, flash - dt * 4); moon.intensity = 0.9 + (flash > 0.75 || (flash > 0.3 && flash < 0.5) ? 5 : 0);
      for (let i = 0; i < N; i++) { const d = drops[i]; d[1] -= d[3] * dt; if (d[1] < 0) d[1] += 11; pos.set([d[0], d[1], d[2], d[0] + 0.05, d[1] + 0.42, d[2]], i * 6); } rg.attributes.position.needsUpdate = true;
    },
  };
}
