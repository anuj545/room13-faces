// Merge everything that never moves, by room and by material, so a frame costs a few hundred draw calls instead of fifteen hundred.
// Originals are only hidden: colliders do not use them and the camera ray still can. Anything under an object with
// userData.dynamic is left alone (doors, gate, cranks, cars that drive), and so are glowing and see-through materials.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const keyOf = (m) => [m.type, m.color?.getHex(), m.roughness?.toFixed(2), m.metalness?.toFixed(2), m.map?.uuid, m.normalMap?.uuid, m.roughnessMap?.uuid, m.metalnessMap?.uuid, m.aoMap?.uuid, m.emissive?.getHex(), m.emissiveMap?.uuid, m.side, m.alphaTest, m.normalScale?.x, m.userData.surface].join('|');

function plain(geo) { // only position, normal, uv, all indexed, so any two can merge
  const g = new THREE.BufferGeometry(), n = geo.attributes.position.count;
  const copy = (name, size) => { const a = geo.attributes[name], out = new Float32Array(n * size); if (a) for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) out[i * size + k] = a.getComponent(i, k); g.setAttribute(name, new THREE.BufferAttribute(out, size)); };
  copy('position', 3); copy('normal', 3); copy('uv', 2);
  const idx = geo.index, count = idx ? idx.count : n, out = new Uint32Array(count); for (let i = 0; i < count; i++) out[i] = idx ? idx.getX(i) : i; g.setIndex(new THREE.BufferAttribute(out, 1)); return g;
}

// Which rooms can be seen from which: through an open door, or a window that is always there.
const LINKS = [['office', 'corridor', 'office-corridor'], ['office', 'forecourt', null], ['corridor', 'ice', null], ['ice', 'forecourt', null], ['corridor', 'room11', 'room11'], ['corridor', 'room12', 'room12'], ['ice', 'duct', 'hatchIce'], ['duct', 'room12', 'hatch12'], ['corridor', 'decoy13', 'room13'], ['corridor', 'laundry', 'laundry'], ['room11', 'room13', 'wardrobe'], ['room11', 'lot', null], ['room13', 'crawl', 'hatch13'], ['laundry', 'crawl', 'hatchLaundry'], ['laundry', 'lot', null], ['crawl', 'lot', 'grate'], ['forecourt', 'lot', null]];
// Three steps, so the reveal still finds Room 13 furnished for a player standing in the front half of it.
export function visibleAreas(from, isOpen, steps = 3) { const seen = new Set([from || 'lot']); for (let i = 0; i < steps; i++) for (const a of [...seen]) for (const [p, q, d] of LINKS) if ((p === a || q === a) && (!d || isOpen(d))) seen.add(p === a ? q : p); return seen; }

export function batchStatic(parent, roots, areaAt, hideable = null) {
  parent.updateMatrixWorld(true); const toLocal = parent.matrixWorld.clone().invert(), M = new THREE.Matrix4(), box = new THREE.Box3(), c = new THREE.Vector3(), size = new THREE.Vector3(), bins = new Map();
  let before = 0;
  let loose = false; // true while walking furniture, which may be hidden. Walls never are, or moonlight gets in.
  const walk = (o) => {
    if (!o.visible || o.userData.dynamic) return;
    if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !Array.isArray(o.material) && /Standard|Physical/.test(o.material.type) && !o.material.transparent) {
      before++; M.multiplyMatrices(toLocal, o.matrixWorld); box.setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(M); box.getCenter(c); box.getSize(size);
      const casts = o.castShadow && Math.max(size.x, size.y, size.z) > 0.35, area = areaAt(c.x, c.z)?.id || 'out', k = [area, loose, casts, keyOf(o.material)].join('~'); // nobody misses the shadow of an alarm clock
      if (!bins.has(k)) bins.set(k, { mat: o.material, casts, area, loose, list: [] }); bins.get(k).list.push([o, M.clone()]);
    }
    for (const ch of o.children) walk(ch);
  };
  for (const r of roots) { loose = r === hideable; walk(r); }
  const g = new THREE.Group(); g.name = 'batched';
  const rooms = {};
  for (const { mat, casts, area, loose: free, list } of bins.values()) {
    const geo = mergeGeometries(list.map(([o, m]) => plain(o.geometry).applyMatrix4(m)), false); if (!geo) continue;
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = casts; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; g.add(mesh); if (free && area !== 'out') (rooms[area] ||= []).push(mesh);
    for (const [o] of list) { if (o.children.length) { o.material = o.material.clone(); o.material.visible = false; } else o.visible = false; }
  }
  parent.add(g); let last = '';
  return { before, after: g.children.length, group: g,
    show(from, isOpen) { const seen = visibleAreas(from, isOpen), key = [...seen].sort().join(); if (key === last) return; last = key; for (const [a, list] of Object.entries(rooms)) for (const m of list) m.visible = seen.has(a); } };
}
