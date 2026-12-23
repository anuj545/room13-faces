// Real furniture over the stand-ins. Models are Poly Haven, CC0. Call once after buildMotel and dressMotel:
//   await furnish(dress);   // props.glb loads in the background, the stand-ins hide when it arrives
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { batchStatic } from './batch.js';

const Q = Math.PI / 2;
// [model, x, y, z, turn, scale], motel coordinates
const PLACE = [
  // corridor
  ['industrial_storage_cart', 18.68, 0, 3.52, 0, 0.72], ['trashbag', 19.62, 0, 3.42, 0.5, 0.9], ['SchoolChair_01', 33.3, 0, 3.6, -Q - 0.3, 0.9],
  ...[12.0, 19.2, 24.2, 29.6].map((x) => ['industrial_wall_lamp', x, 2.0, x === 12 ? 5.27 : 3.13, x === 12 ? Math.PI : 0, 0.8]),
  // Room 11: somebody checked in and never unpacked
  ['alarm_clock_01', 15.38, 0.59, 8.16, Q - 0.4, 1], ['mid_century_lounge_chair', 19.9, 0, 6.7, 2.6 + Math.PI, 0.85], ['vintage_suitcase', 17.6, 0, 11.9, 0.1, 0.85],
  // the 13 you are shown: stacked, flooded, abandoned
  ...[0, 1, 2, 3].map((i) => ['SchoolChair_01', 22.35, i * 0.115, 7.65 - i * 0.02, 0.35 + i * 0.03, 0.92]), ['WetFloorSign_01', 24.9, 0, 6.5, 0.5, 1], ['cardboard_box_01', 26.6, 0, 8.0, 0.2, 1], ['cardboard_box_01', 26.55, 0.33, 7.98, -0.25, 0.9], ['cardboard_box_01', 27.2, 0, 7.95, 1.4, 1.05], ['trashbag', 25.9, 0, 8.02, 2.1, 0.9],
  // the real 13: three weeks of one man working
  ['metal_office_desk', 22.14, 0, 11.1, Q, [0.76, 0.95, 0.76]], ['binder_notebook', 22.2, 0.755, 11.3, Q + 0.2, 1], ['desk_lamp_arm_01', 21.86, 0.83, 10.62, 0.9, 0.85], ['SchoolChair_01', 23.0, 0, 11.35, -Q - 0.4, 0.92], ['cardboard_box_01', 27.6, 0, 8.86, 1.5, 1], ['vintage_suitcase', 24.6, 0, 12.15, Math.PI, 0.8], ['trashbag', 23.9, 0, 12.0, 1, 0.7],
  // laundry
  ['barrel_03', 28.6, 0, 11.7, 0.3, 0.85], ['cardboard_box_01', 29.3, 0, 11.95, 0.1, 1], ['trashbag', 28.5, 0, 10.8, 0.4, 0.95], ['WetFloorSign_01', 31.4, 0, 7.0, -0.4, 1],
  // back lot
  ['covered_car', 15.5, 0, 24.5, 0.5, 1.02], ['metal_trash_can', 14.4, 0, 14.55, 0.05, 0.95], ['trashbag', 12.9, 0, 17.3, 0.8, 1.1], ['trashbag', 10.6, 0, 17.35, 2.8, 0.95], ['SchoolChair_01', 16.6, 0, 14.6, 0.15, 0.92], ['SchoolChair_01', 18.1, 0, 14.7, -0.5, 0.92], ['barrel_03', 28.4, 0, 17.6, 0, 0.9], ['cardboard_box_01', 13.4, 0, 16.6, 0.7, 1.1],
];

export async function furnish(dress, { url = '/props.glb', loader = new GLTFLoader(), motel = null } = {}) {
  const [gltf] = await Promise.all([loader.loadAsync(url), dress.rooms.load().catch((e) => console.warn('some furniture is missing', e))]), kit = {}; for (const o of [...gltf.scene.children]) kit[o.name.replace(/^prop_/, '')] = o;
  const g = new THREE.Group(); g.name = 'furniture';
  for (const [name, x, y, z, turn, k] of PLACE) {
    const src = kit[name]; if (!src) { console.warn('no prop', name); continue; }
    const o = src.clone(true); o.position.set(x, y, z); o.rotation.set(0, turn, 0); Array.isArray(k) ? o.scale.set(...k) : o.scale.setScalar(k);
    o.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); g.add(o);
  }
  for (const m of dress.swap) m.visible = false; dress.group.add(g);
  dress.tv.position.set(25.2, 0.872, 8.7365); dress.tv.scale.set(0.67 / 0.9, 0.39 / 0.52, 1); // static on the screen in 13
  if (motel) dress.batch = batchStatic(dress.group.parent, [motel.root, dress.group], motel.areaAt, dress.group); // motel: from buildMotel, or the area module passes it
  return g;
}
