// Voss's wall of proof in Room 13: bank slips ringed in red, a calendar, a plan with four metres missing, photographs, string.
// Two draw calls. Nothing on it is a readable amount: the real figures change every game and live in the document people read out.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const HAND = '"Bradley Hand", "Segoe Print", "Marker Felt", cursive', INK = '#24304f', RED = '#a8231f';
// A small seeded random, so every player sees the same wall
const dice = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

function sheet(g, w, h, tone, r) {
  g.fillStyle = tone; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 700; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,40,20' : '255,250,235'},${r() * 0.06})`; g.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 3); }
  const e = g.createLinearGradient(0, 0, w, h); e.addColorStop(0, 'rgba(70,45,20,0.16)'); e.addColorStop(0.3, 'rgba(70,45,20,0)'); e.addColorStop(1, 'rgba(70,45,20,0.2)'); g.fillStyle = e; g.fillRect(0, 0, w, h);
}
const text = (g, t, x, y, font, col) => { g.font = font; g.fillStyle = col; g.fillText(t, x, y); };
const rule = (g, x1, y1, x2, y2, col, lw = 1.5) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
// Quick handwriting that is clearly writing and clearly not a number anybody can use
function scrawl(g, x, y, w, size, col, r, lw = 3) { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); for (let u = 0; u < w; u += size * 0.42) g.quadraticCurveTo(x + u + size * 0.1, y - size * (0.3 + r() * 0.8), x + u + size * 0.42, y + (r() - 0.5) * size * 0.3); g.stroke(); }
function ring(g, x, y, rx, ry, r) { g.strokeStyle = RED; g.lineCap = 'round'; for (let k = 0; k < 2; k++) { g.lineWidth = 5 - k * 1.5; g.beginPath(); for (let a = 0; a <= 6.7; a += 0.2) { const q = 1 + (r() - 0.5) * 0.06 + k * 0.05; g[a ? 'lineTo' : 'moveTo'](x + Math.cos(a - 2) * rx * q, y + Math.sin(a - 2) * ry * q); } g.stroke(); } }

function slip(g, w, h, r, circled, tone) {
  sheet(g, w, h, tone, r); g.fillStyle = '#31584f'; g.fillRect(0, 0, w, 44); text(g, 'HIGH DESERT SAVINGS', 18, 31, 'bold 24px Georgia', '#d8cfb4'); text(g, 'PAID IN', w - 112, 30, 'bold 20px Georgia', '#d8cfb4');
  ['DATE', 'NAME', 'CASH'].forEach((t, i) => { const y = 92 + i * 52; text(g, t, 18, y, '16px Georgia', '#5c5140'); rule(g, 84, y + 6, w - 190, y + 6, '#8b7d62'); scrawl(g, 92, y, 90 + r() * 90, 22, INK, r); });
  g.strokeStyle = '#6d6048'; g.lineWidth = 2.5; g.strokeRect(w - 172, 116, 152, 56); scrawl(g, w - 158, 156, 116, 28, INK, r, 4);
  g.save(); g.translate(w - 250, h - 34); g.rotate(-0.12); g.strokeStyle = g.fillStyle = 'rgba(92,52,110,0.55)'; g.lineWidth = 3; g.strokeRect(-70, -24, 130, 34); g.font = 'bold 20px Georgia'; g.fillText('TELLER 2', -56, 1); g.restore();
  if (circled) ring(g, w - 96, 145, 96, 46, r);
}
function calendar(g, w, h, r) {
  sheet(g, w, h, '#c9bd9f', r); g.fillStyle = '#7c2f26'; g.fillRect(0, 0, w, 92); text(g, 'NOVEMBER', 28, 64, 'bold 50px Georgia', '#e2d8bd');
  const cw = (w - 40) / 7, ch = 78; 'SMTWTFS'.split('').forEach((d, i) => text(g, d, 34 + i * cw, 126, 'bold 22px Georgia', '#5a4d3a'));
  for (let i = 0; i < 35; i++) { const x = 20 + (i % 7) * cw, y = 140 + Math.floor(i / 7) * ch, d = i - 1; g.strokeStyle = '#8d8066'; g.lineWidth = 1.5; g.strokeRect(x, y, cw, ch); if (d < 1 || d > 30) continue; text(g, d, x + 8, y + 26, '22px Georgia', '#40372a'); if (d >= 2 && d <= 23) { g.strokeStyle = RED; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 14, y + 34); g.lineTo(x + cw - 12, y + ch - 10); g.moveTo(x + cw - 14, y + 32); g.lineTo(x + 12, y + ch - 12); g.stroke(); } }
  text(g, 'three weeks', w - 250, h - 14, `34px ${HAND}`, RED);
}
function plan(g, w, h, r) {
  sheet(g, w, h, '#bcc4bd', r); for (let i = 0; i < w; i += 26) { rule(g, i, 0, i, h, 'rgba(60,90,110,0.18)', 1); rule(g, 0, i, w, i, 'rgba(60,90,110,0.18)', 1); }
  const box = (x, y, bw, bh) => { g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(x, y, bw, bh); }; box(54, 90, 180, 330); box(268, 90, 180, 150); g.setLineDash([12, 10]); g.strokeStyle = RED; g.lineWidth = 5; g.strokeRect(268, 246, 180, 174); g.setLineDash([]);
  text(g, '11', 112, 270, `76px ${HAND}`, INK); text(g, '13', 320, 192, `72px ${HAND}`, INK); text(g, 'ME', 304, 354, `70px ${HAND}`, RED); text(g, 'same width. not the same room.', 40, 474, `30px ${HAND}`, INK); text(g, 'CORRIDOR', 176, 66, `28px ${HAND}`, INK);
}
function clipping(g, w, h, r) {
  sheet(g, w, h, '#b8ad90', r); text(g, 'MOTEL OWNER GIVES', 22, 56, 'bold 40px Georgia', '#29231b'); text(g, 'TOWN NEW POOL', 22, 102, 'bold 40px Georgia', '#29231b'); rule(g, 22, 120, w - 22, 120, '#29231b', 2);
  g.fillStyle = '#6c6455'; g.fillRect(22, 136, w - 44, 220); g.fillStyle = '#8f8672'; g.fillRect(22, 136, w - 44, 90); g.fillStyle = '#3a352c'; g.fillRect(60, 226, 330, 70); g.fillStyle = '#9d947e'; for (let i = 0; i < 5; i++) g.fillRect(78 + i * 62, 246, 26, 50); g.fillStyle = '#2c2822'; g.beginPath(); g.arc(424, 236, 19, 0, 7); g.fill(); g.fillRect(400, 256, 48, 96); ring(g, 424, 270, 56, 92, r);
  for (let c = 0; c < 3; c++) for (let i = 0; i < 16; i++) rule(g, 22 + c * 162, 384 + i * 15, 22 + c * 162 + (i % 6 === 5 ? 80 : 140), 384 + i * 15, 'rgba(41,35,27,0.6)', 4);
}
function photo(g, w, h, r, what) {
  g.fillStyle = '#c4bca8'; g.fillRect(0, 0, w, h); g.save(); g.beginPath(); g.rect(18, 18, w - 36, w - 36); g.clip(); const s = g.createLinearGradient(0, 18, 0, w); s.addColorStop(0, '#141b2a'); s.addColorStop(1, '#2e2a24'); g.fillStyle = s; g.fillRect(0, 0, w, w);
  if (what === 'car') { g.fillStyle = '#0c0d11'; g.fillRect(48, 132, 166, 40); g.fillRect(84, 104, 92, 34); g.fillStyle = '#e8c98c'; for (const x of [58, 198]) { g.beginPath(); g.arc(x, 150, 9, 0, 7); g.fill(); } g.fillStyle = 'rgba(232,201,140,0.14)'; g.fillRect(18, 150, w, 60); }
  if (what === 'door') { g.fillStyle = '#6a4f38'; g.fillRect(0, 0, w, w); g.fillStyle = '#27474b'; g.fillRect(84, 44, 90, 200); text(g, '13', 106, 104, 'bold 40px Georgia', '#d8c99a'); }
  if (what === 'man') { g.fillStyle = '#4c4437'; g.fillRect(0, 0, w, w); g.fillStyle = '#17151a'; g.beginPath(); g.arc(132, 108, 34, 0, 7); g.fill(); g.fillRect(82, 140, 100, 110); g.fillStyle = '#c9b07c'; g.fillRect(168, 168, 44, 26); }
  g.restore(); text(g, { car: '3 a.m. again', door: 'my door', man: 'cash, every time' }[what], 22, h - 22, `29px ${HAND}`, INK);
}
function note(g, w, h, r, lines) { sheet(g, w, h, '#c2a94e', r); lines.forEach((t, i) => text(g, t, 18, 66 + i * 52, `40px ${HAND}`, INK)); }

const D = { // name: [x, y, width, height in the atlas, draw]
  s0: [0, 0, 512, 256, (g, r) => slip(g, 512, 256, r, true, '#c6bb9d')], s1: [512, 0, 512, 256, (g, r) => slip(g, 512, 256, r, true, '#bfb596')], s2: [1024, 0, 512, 256, (g, r) => slip(g, 512, 256, r, true, '#cbbfa2')],
  s3: [1536, 0, 512, 256, (g, r) => slip(g, 512, 256, r, false, '#b9ae91')], s4: [0, 256, 512, 256, (g, r) => slip(g, 512, 256, r, false, '#c3b79a')], s5: [512, 256, 512, 256, (g, r) => slip(g, 512, 256, r, false, '#bdb297')],
  cal: [0, 512, 512, 576, (g, r) => calendar(g, 512, 576, r)], plan: [512, 512, 512, 512, (g, r) => plan(g, 512, 512, r)], clip: [1024, 256, 512, 640, (g, r) => clipping(g, 512, 640, r)],
  car: [1536, 256, 256, 310, (g, r) => photo(g, 256, 310, r, 'car')], door: [1792, 256, 256, 310, (g, r) => photo(g, 256, 310, r, 'door')], man: [1536, 566, 256, 310, (g, r) => photo(g, 256, 310, r, 'man')],
  n0: [1792, 566, 256, 256, (g, r) => note(g, 256, 256, r, ['he writes', 'one number', 'and banks', 'another'])], n1: [1024, 896, 256, 192, (g, r) => note(g, 256, 192, r, ['ask', 'Dolores'])],
};
// [what, along the wall, height, width in metres, tilt]. The gap at 0.5, 1.5 is the spyhole from Room 11.
const LAYOUT = [['cal', -0.98, 1.88, 0.3, 0.03], ['clip', -0.6, 1.93, 0.27, -0.05], ['plan', 0.05, 1.84, 0.36, 0.02], ['s0', -0.62, 1.52, 0.3, 0.07], ['s1', -0.2, 1.47, 0.3, -0.06], ['s2', 0.16, 1.34, 0.3, 0.04], ['s3', -1.0, 1.46, 0.27, -0.08], ['s4', -0.42, 1.24, 0.27, 0.09], ['s5', 0.86, 1.42, 0.28, -0.03], ['s3', 0.52, 1.2, 0.27, 0.06], ['s4', 0.84, 1.98, 0.27, 0.05], ['s5', -0.24, 2.14, 0.26, -0.04],
  ['car', 0.46, 1.95, 0.14, -0.1], ['door', -0.86, 1.2, 0.14, 0.09], ['man', 0.96, 1.71, 0.14, 0.12], ['n0', 0.64, 1.72, 0.12, -0.07], ['n1', -0.3, 1.74, 0.11, 0.1], ['car', -1.06, 1.19, 0.13, -0.12]];
const STRING = [['s0', 'plan'], ['s1', 'plan'], ['s2', 'plan'], ['s0', 'clip'], ['s1', 'man'], ['s2', 's5'], ['plan', 'car'], ['clip', 'cal'], ['man', 'n0']];

/** Hang it with its back on the wall: it faces +z, spans about 2.4 m, and heights are from the floor. */
export function proofWall() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1088; const g = c.getContext('2d'); let seed = 11;
  for (const [x, y, w, h, draw] of Object.values(D)) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, dice(seed += 97)); g.restore(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const sheets = [], bits = [], pin = {};
  LAYOUT.forEach(([k, x, y, w, tilt], i) => {
    const [ax, ay, aw, ah] = D[k]; w *= 1.2; const h = w * ah / aw, p = new THREE.PlaneGeometry(w, h, 3, 5), v = p.attributes.position, uv = p.attributes.uv;
    for (let j = 0; j < v.count; j++) { const down = 0.5 - v.getY(j) / h, side = Math.abs(v.getX(j) / w) * 2; v.setZ(j, 0.004 + i * 0.0006 + down * down * (0.012 + (i % 3) * 0.006) + side * side * 0.004 * down); uv.setXY(j, (ax + 2 + uv.getX(j) * (aw - 4)) / 2048, 1 - (ay + 2 + (1 - uv.getY(j)) * (ah - 4)) / 1088); }
    p.computeVertexNormals(); p.rotateZ(tilt); p.translate(x, y, 0); sheets.push(p);
    const at = new THREE.Vector3(x - Math.sin(tilt) * (h / 2 - 0.018), y + Math.cos(tilt) * (h / 2 - 0.018), 0.022); pin[k] ??= at; const b = new THREE.SphereGeometry(0.0075, 8, 6); b.translate(at.x, at.y, at.z); bits.push(b);
  });
  for (const [a, b] of STRING) { const p = pin[a], q = pin[b], mid = p.clone().lerp(q, 0.5); mid.y -= p.distanceTo(q) * 0.05; mid.z += 0.012; bits.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p, mid, q), 10, 0.0016, 5)); }
  const group = new THREE.Group(); group.name = 'wall of proof';
  const papers = new THREE.Mesh(mergeGeometries(sheets), new THREE.MeshStandardMaterial({ map, roughness: 0.95, side: THREE.DoubleSide })), red = new THREE.Mesh(mergeGeometries(bits), new THREE.MeshStandardMaterial({ color: 0x9c1f1c, roughness: 0.7 }));
  papers.castShadow = papers.receiveShadow = true; red.castShadow = true; group.add(papers, red); return group;
}
