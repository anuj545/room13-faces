// A robot that walks everywhere looking for trouble, the way a bored player does. For tests only.
//   const { patrol } = await import('/src/motel/patrol.js'); await patrol(window.__play)
// It reports: ways out of the world, pockets a body can be in but not leave, spots nobody can stand at, and places where the camera ends up in a wall.
import * as THREE from 'three';
export async function patrol(g, { step = 0.2, view = 0.6, turns = 8, camera = true } = {}) {
  await g.loaded; g.manual(); const m = g.motel, rest = () => new Promise((r) => setTimeout(r)), out = {}; const was = {}; for (const [id, d] of Object.entries(m.doors)) { was[id] = d.open; d.open = !d.dead && id !== 'front'; } /* the front is chained all game */ for (let i = 0; i < 60; i++) m.update(0.1); m.root.updateMatrixWorld(true);
  const S = step, key = (i, j) => i + ',' + j, low = (x, z) => m.areaAt(x, z)?.id === 'crawl' || Object.values(m.doors).some((d) => d.kind === 'hatch' && Math.hypot(d.x - x, d.z - z) < 0.8);
  const free = (x, z) => { const q = m.collide({ x, z }, 0.28, low(x, z) ? 0.9 : 1.7); return Math.hypot(q.x - x, q.z - z) < 0.02; }, near = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const flood = (x, z, ok) => { const s = [Math.round(x / S), Math.round(z / S)], seen = new Set([key(...s)]), q = [s]; for (let n = 0; n < q.length; n++) for (const [a, b] of near) { const c = [q[n][0] + a, q[n][1] + b], k = key(...c); if (seen.has(k) || Math.abs(c[0] * S - 14) > 70 || Math.abs(c[1] * S - 8) > 70 || !ok(c[0] * S, c[1] * S)) continue; seen.add(k); q.push(c); } return { seen, q }; };
  const span = (a) => a.reduce(([lo, hi], v) => [Math.min(lo, v), Math.max(hi, v)], [Infinity, -Infinity]);
  // group cells into blobs, so the report says "here", not a thousand dots
  const blobs = (cells) => { const left = new Set(cells.map((c) => key(...c))), list = []; for (const c of cells) { if (!left.has(key(...c))) continue; const q = [c]; left.delete(key(...c)); for (let n = 0; n < q.length; n++) for (const [a, b] of near) { const k = key(q[n][0] + a, q[n][1] + b); if (left.delete(k)) q.push([q[n][0] + a, q[n][1] + b]); } const xs = q.map((p) => p[0] * S), zs = q.map((p) => p[1] * S); list.push({ cells: q.length, x: span(xs).map((v) => +v.toFixed(1)), z: span(zs).map((v) => +v.toFixed(1)), area: m.areaAt(q[0][0] * S, q[0][1] * S)?.id || 'nowhere' }); } return list.sort((a, b) => b.cells - a.cells); };
  const start = g.bodies[g.me].root.position, { seen, q } = flood(start.x, start.z, free); await rest(); out.walked = q.length;
  out.leaks = blobs(q.filter(([i, j]) => !m.areaAt(i * S, j * S))).slice(0, 6); // standing somewhere that is not a place
  const trapped = []; for (let i = -40; i < 220; i++) for (let j = -80; j < 170; j++) { const x = i * S, z = j * S, a = m.areaAt(x, z); if (a && a.id !== 'forecourt' && !(z < 13.7 && a.id === 'lot') && !seen.has(key(i, j)) && free(x, z)) trapped.push([i, j]); } out.pockets = blobs(trapped).filter((b) => b.cells > 3).slice(0, 12); await rest();
  out.unreachable = Object.entries(g.spots).filter(([, s]) => ![...seen].some((k) => { const [i, j] = k.split(','); return Math.hypot(i * S - (4 - s.x), j * S - (7.4 - s.z)) <= s.r - 0.1; })).map(([id]) => id);
  if (camera) { // stand on a coarse grid, look eight ways, and ask what fills the picture
    const every = Math.round(view / S), at = q.filter(([i, j]) => i % every === 0 && j % every === 0 && m.areaAt(i * S, j * S) && !m.areaAt(i * S, j * S).outdoor), ray = new THREE.Raycaster(), v = new THREE.Vector2(), head = new THREE.Vector3(), dir = new THREE.Vector3(), bad = []; let looks = 0, t = performance.now();
    for (const [i, j] of at) { const x = i * S, z = j * S, crouch = low(x, z); for (let n = 0; n < turns; n++) { const yaw = (n / turns) * Math.PI * 2; g.follow.reset(); g.follow.update({ x, y: 0, z }, yaw, 0.12, 0.05, { crouch }); g.camera.updateMatrixWorld(true); looks++;
      let close = 0; for (const px of [-0.8, 0, 0.8]) for (const py of [-0.7, 0, 0.7]) { ray.setFromCamera(v.set(px, py), g.camera); ray.near = 0; ray.far = 0.25; if (ray.intersectObjects(m.occluders, false).length) close++; }
      head.set(x, crouch ? 0.95 : 1.55, z); dir.copy(g.camera.position).sub(head); const far = dir.length(); ray.set(head, dir.normalize()); ray.near = 0; ray.far = far; const through = far > 0.05 && ray.intersectObjects(m.occluders, false).length > 0; if (through || close >= 4) bad.push({ x: +x.toFixed(1), z: +z.toFixed(1), yaw: +yaw.toFixed(2), side: g.follow.side, far: +far.toFixed(2), door: Object.values(m.doors).some((d) => d.open && Math.hypot(d.x - x, d.z - z) < 1.6), why: through ? 'through a wall' : `${close} of 9 against a wall`, area: m.areaAt(x, z).id }); }
      if (performance.now() - t > 200) { await rest(); t = performance.now(); } }
    out.looks = looks; out.badViews = bad.length; out.byArea = bad.reduce((o, b) => ((o[b.area] = (o[b.area] || 0) + 1), o), {}); out.worst = bad.filter((b, i, a) => a.findIndex((c) => c.x === b.x && c.z === b.z) === i).slice(0, 40);
  }
  for (const [id, d] of Object.entries(m.doors)) d.open = was[id]; g.follow.reset(); return out;
}
