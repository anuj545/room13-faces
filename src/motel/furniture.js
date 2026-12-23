// Real furniture over the stand-ins. Models are Poly Haven, CC0. Call once after buildMotel and dressMotel:
//   await furnish(dress);   // props.glb loads in the background, the stand-ins hide when it arrives
import * as THREE from 'three';
import { modelLoader } from './loader.js';
import { batchStatic } from './batch.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const Q = Math.PI / 2;
// [model, x, y, z, turn, scale], motel coordinates
const PLACE = [
  // corridor
  ['industrial_storage_cart', 18.68, 0, 3.52, 0, 0.72], ['trashbag', 19.62, 0, 3.42, 0.5, 0.9], ['SchoolChair_01', 33.3, 0, 3.6, -Q - 0.3, 0.9],
  ...[12.0, 19.2, 24.2, 29.6].map((x) => ['industrial_wall_lamp', x, 2.0, x === 12 ? 5.27 : 3.13, x === 12 ? Math.PI : 0, 0.8]),
  // Room 11: somebody checked in and never unpacked
  ['painted_wooden_nightstand', 15.42, 0, 8.3, Q, 0.95], ['alarm_clock_01', 15.38, 0.59, 8.16, Q - 0.4, 1], ['television_02', 21.1, 0.7, 11.3, -Q, 1.45], ['mid_century_lounge_chair', 19.9, 0, 6.7, 2.6 + Math.PI, 0.85], ['vintage_suitcase', 17.6, 0, 11.9, 0.1, 0.85],
  // the 13 you are shown: stacked, flooded, abandoned
  ...[0, 1, 2, 3].map((i) => ['SchoolChair_01', 22.35, i * 0.115, 7.65 - i * 0.02, 0.35 + i * 0.03, 0.92]), ['WetFloorSign_01', 24.9, 0, 6.5, 0.5, 1], ['cardboard_box_01', 26.6, 0, 8.0, 0.2, 1], ['cardboard_box_01', 26.55, 0.33, 7.98, -0.25, 0.9], ['cardboard_box_01', 27.2, 0, 7.95, 1.4, 1.05], ['trashbag', 25.9, 0, 8.02, 2.1, 0.9],
  // the real 13: three weeks of one man working
  ['metal_office_desk', 22.14, 0, 11.1, Q, [0.76, 0.95, 0.76]], ['binder_notebook', 22.2, 0.755, 11.3, Q + 0.2, 1], ['desk_lamp_arm_01', 21.86, 0.83, 10.62, 0.9, 0.85], ['SchoolChair_01', 23.0, 0, 11.35, -Q - 0.4, 0.92], ['painted_wooden_nightstand', 27.58, 0, 11.0, -Q, 0.95], ['painted_wooden_nightstand', 25.2, 0, 8.78, 0, 0.95], ['television_02', 25.2, 0.59, 8.74, 0, 1.25], ['cardboard_box_01', 27.6, 0, 8.86, 1.5, 1], ['vintage_suitcase', 24.6, 0, 12.15, Math.PI, 0.8], ['trashbag', 23.9, 0, 12.0, 1, 0.7],
  // laundry
  ['barrel_03', 28.6, 0, 11.7, 0.3, 0.85], ['cardboard_box_01', 29.3, 0, 11.95, 0.1, 1], ['trashbag', 28.5, 0, 10.8, 0.4, 0.95], ['WetFloorSign_01', 31.4, 0, 7.0, -0.4, 1],
  // back lot
  ['covered_car', 15.5, 0, 24.5, 0.5, 1.02], ['metal_trash_can', 14.4, 0, 14.55, 0.05, 0.95], ['trashbag', 12.9, 0, 17.3, 0.8, 1.1], ['trashbag', 10.6, 0, 17.35, 2.8, 0.95], ['SchoolChair_01', 16.6, 0, 14.6, 0.15, 0.92], ['SchoolChair_01', 18.1, 0, 14.7, -0.5, 0.92], ['barrel_03', 28.4, 0, 17.6, 0, 0.9], ['cardboard_box_01', 13.4, 0, 16.6, 0.7, 1.1],
];

function cloth(color, stripe) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 2) { g.fillStyle = `rgba(0,0,0,${0.03 + (i % 4) * 0.012})`; g.fillRect(i, 0, 1, 256); g.fillRect(0, i, 256, 1); } if (stripe) { g.fillStyle = stripe; for (const y of [40, 52, 200, 212]) g.fillRect(0, y, 256, 7); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: 1 });
}
// Creases, so cloth does not look moulded. Same seed, same creases.
function crease(geo, amount, seed) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 9 + seed) * Math.sin(z * 7 + seed * 2) + 0.5 * Math.sin(x * 21 + z * 17 + seed); if (y > 0) p.setY(i, y + n * amount); } geo.computeVertexNormals(); return geo; }

function bed(x, z, head, sheets, cover, rumpled) { // head: -1 when the pillows are at the low-x end
  const b = new THREE.Group(), M = (w, h, d, r, mat, px, py, pz, am, sd) => { const m = new THREE.Mesh(crease(new RoundedBoxGeometry(w, h, d, 6, r), am, sd), mat); m.position.set(px, py, pz); m.castShadow = m.receiveShadow = true; b.add(m); return m; };
  M(2.0, 0.27, 1.62, 0.1, sheets, 0, 0.48, 0, 0.004, 1);
  const c = M(rumpled ? 1.05 : 1.35, 0.13, 1.72, 0.06, cover, -head * (rumpled ? -0.42 : -0.3) * -1, 0.6, rumpled ? 0.12 : 0, rumpled ? 0.035 : 0.012, 3); if (rumpled) c.rotation.y = 0.16;
  for (const [i, pz] of [-0.4, 0.4].entries()) { const p = M(0.44, 0.17, 0.66, 0.085, sheets, head * 0.72, 0.68, pz, 0.014, 5 + i); p.rotation.z = -head * 0.16; if (rumpled && i) { p.rotation.y = 0.5; p.position.x -= head * 0.12; } }
  b.position.set(x, 0, z); return b;
}
function bedsideLamp(x, y, z, on) {
  const g = new THREE.Group(), base = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.07, 0.24, 20), new THREE.MeshStandardMaterial({ color: 0x3a5a55, roughness: 0.3 })); base.position.y = 0.12;
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.14, 0.18, 28, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(on).multiplyScalar(1.15), side: THREE.DoubleSide })); shade.position.y = 0.32; g.add(base, shade); g.position.set(x, y, z); return g;
}

export async function furnish(dress, { url = '/fast/props.glb', loader = modelLoader(), motel = null } = {}) {
  const [gltf] = await Promise.all([loader.loadAsync(url), dress.lobby?.load(loader)]), kit = {}; for (const o of [...gltf.scene.children]) kit[o.name.replace(/^prop_/, '')] = o;
  const g = new THREE.Group(); g.name = 'furniture';
  for (const [name, x, y, z, turn, k] of PLACE) {
    const src = kit[name]; if (!src) { console.warn('no prop', name); continue; }
    const o = src.clone(true); o.position.set(x, y, z); o.rotation.set(0, turn, 0); Array.isArray(k) ? o.scale.set(...k) : o.scale.setScalar(k);
    o.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); g.add(o);
  }
  const white = cloth('#d9d2c2'), red = cloth('#7b2430', '#c9a86a55'), grey = cloth('#a79c8b'), blue = cloth('#3c4a55', '#c9a86a44');
  g.add(bed(16.15, 9.6, -1, white, red, false), bed(26.85, 9.6, 1, grey, blue, true)); // 11 is made, 13 is slept in
  g.add(bedsideLamp(15.46, 0.59, 8.42, 0xffa860), bedsideLamp(27.55, 0.59, 11.0, 0xff7a45));
  for (const m of dress.swap) m.visible = false; dress.group.add(g);
  dress.tv.position.set(25.185, 0.915, 8.962); dress.tv.scale.set(0.37, 0.5, 1); // static on the set in 13
  if (motel) dress.batch = batchStatic(dress.group.parent, [motel.root, dress.group], motel.areaAt, dress.group); // motel: from buildMotel, or the area module passes it
  return g;
}
