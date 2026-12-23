// Turns layout.js into meshes, colliders and doors. No game rules here: the game server owns door state
// and calls setDoor(id, open). Everything returned is plain Three.js.
import * as THREE from 'three';
import { H, areas, walls } from './layout.js';
import { surface, surfaceTime } from './surfaces.js';

const T = 0.14; // wall thickness

// Small procedural textures, so the module ships with no downloads.
function noiseTexture(base, spread, { size = 256, lines = null, repeat = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); const col = new THREE.Color(base);
  g.fillStyle = '#' + col.getHexString(); g.fillRect(0, 0, size, size);
  for (let i = 0; i < 5000; i++) {
    const v = Math.random() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v},${Math.random() * spread})`;
    const r = Math.random() * 3; g.fillRect(Math.random() * size, Math.random() * size, r, r);
  }
  if (lines) lines(g, size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const grid = (n, a = 0.35) => (g, s) => { g.strokeStyle = `rgba(0,0,0,${a})`; g.lineWidth = 2; for (let i = 0; i <= n; i++) { const p = (i * s) / n; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, s); g.moveTo(0, p); g.lineTo(s, p); g.stroke(); } };
// Half-metre carpet squares, light and dark. Room 11 is 14 squares deep, the 13 you are shown is 6, and the hidden part is 8.
const squares = (g, s) => { g.fillStyle = 'rgba(0,0,0,0.34)'; g.fillRect(0, 0, s / 2, s / 2); g.fillRect(s / 2, s / 2, s / 2, s / 2); grid(2, 0.5)(g, s); };
const stripes = (n, a = 0.12) => (g, s) => { g.fillStyle = `rgba(0,0,0,${a})`; for (let i = 0; i < n; i += 2) g.fillRect((i * s) / n, 0, s / n, s); };

// office: false leaves out the office shell, for hosts that already have one (Room 13 does).
export function buildMotel({ office = true, ground = true } = {}) {
  const root = new THREE.Group(); root.name = 'motel';
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const wallMat = {
    plaster: std({ map: noiseTexture(0xa79f8f, 0.05), roughness: 0.92 }),
    corridor: std({ map: noiseTexture(0x8d6f5a, 0.05, { lines: stripes(16) }), roughness: 0.9 }),
    room: std({ map: noiseTexture(0x5f7470, 0.05, { lines: stripes(24, 0.08) }), roughness: 0.92 }),
    tile: std({ map: noiseTexture(0xb9c4bf, 0.04, { lines: grid(8, 0.25) }), roughness: 0.35 }),
    block: std({ map: noiseTexture(0x57534d, 0.09, { lines: grid(4, 0.4) }), roughness: 0.98 }),
  };
  const floorMat = {
    office: std({ map: noiseTexture(0x6f6a63, 0.08, { lines: grid(2), repeat: 0.5 }), roughness: 0.5 }),
    corridor: std({ map: noiseTexture(0x6b2f2a, 0.12, { lines: grid(6, 0.2) }), roughness: 1 }),
    room11: std({ map: noiseTexture(0x7a6a4c, 0.12, { lines: squares }), roughness: 1 }), room13: std({ map: noiseTexture(0x7a6a4c, 0.12, { lines: squares }), roughness: 1 }), room12: std({ map: noiseTexture(0x5b4a3e, 0.14), roughness: 1 }), decoy13: std({ map: noiseTexture(0x5e523c, 0.16, { lines: squares }), roughness: 0.3 }),
    ice: std({ map: noiseTexture(0x8f9a97, 0.05, { lines: grid(6) }), roughness: 0.25 }), laundry: std({ map: noiseTexture(0x8f9a97, 0.05, { lines: grid(6) }), roughness: 0.3 }),
    crawl: std({ map: noiseTexture(0x3b342c, 0.2), roughness: 1 }), duct: std({ map: noiseTexture(0x4a443b, 0.2), roughness: 1 }),
  };
  const asphalt = std({ map: noiseTexture(0x23252a, 0.12, { repeat: 0.25 }), roughness: 0.32, metalness: 0.05 });
  const ceilMat = std({ map: noiseTexture(0xa8a294, 0.05, { lines: grid(2, 0.2) }), roughness: 1 });
  const doorMat = std({ color: 0x2f4a4d, roughness: 0.55 }), frameMat = std({ color: 0x15161a, roughness: 0.6, metalness: 0.3 });
  const stuccoMat = std({ map: noiseTexture(0xa8987e, 0.09), roughness: 0.97 }), tealMat = std({ map: noiseTexture(0x2c5254, 0.12), roughness: 0.85 });
  const panelMat = surface(std({ color: 0x8b938d, roughness: 0.5, metalness: 0.25 }), 'plaster', { size: 0.8, bump: 0.2, grain: 0.3, dirt: 0.8 }), screwMat = std({ color: 0x6e6a62, roughness: 0.4, metalness: 0.8 });
  const trimMat = std({ color: 0x2a1d15, roughness: 0.6 });
  const dadoMat = { plaster: std({ map: noiseTexture(0x4a3626, 0.08, { lines: stripes(12, 0.25) }), roughness: 0.7 }), corridor: std({ map: noiseTexture(0x3d2a22, 0.08, { lines: stripes(12, 0.25) }), roughness: 0.75 }), room: std({ map: noiseTexture(0x33403d, 0.08, { lines: stripes(12, 0.2) }), roughness: 0.8 }) };
  for (const m of ['plaster', 'corridor', 'room']) surface(wallMat[m], 'plaster', { size: 2.2, bump: 0.9, grain: 0.3 }); surface(wallMat.block, 'stucco', { size: 2, bump: 1.4, grain: 0.7 }); surface(wallMat.tile, 'plaster', { size: 3, bump: 0.15, grain: 0.15, wear: 0.6 });
  surface(floorMat.office, 'lino', { size: 2, bump: 0.5, grain: 0.6, tile: 0.5 }); for (const m of ['corridor', 'room11', 'room12', 'room13', 'decoy13']) surface(floorMat[m], 'carpet', { size: 0.9, bump: 1.1, grain: 0.6 }); for (const m of ['ice', 'laundry']) surface(floorMat[m], 'lino', { size: 2, bump: 0.3, grain: 0.5, tile: 1 / 6 }); surface(floorMat.duct, 'asphalt', { size: 2, bump: 0.6, grain: 0.5 }); surface(floorMat.crawl, 'asphalt', { size: 2.5, bump: 1, grain: 0.6 });
  surface(asphalt, 'asphalt', { size: 3, bump: 1.1, grain: 0.75, dirt: 0, wet: 1 }); surface(ceilMat, 'plaster', { size: 2, bump: 0.6, grain: 0.3 }); surface(stuccoMat, 'stucco', { size: 2, bump: 1.2, grain: 0.5 }); surface(tealMat, 'stucco', { size: 2, bump: 1, grain: 0.6 }); for (const m of Object.values(dadoMat)) surface(m, 'wood', { size: 1.6, bump: 0.6, grain: 0.55 }); surface(trimMat, 'wood', { size: 1.2, bump: 0.5, grain: 0.5, dirt: 0.5 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x9fb4c4, roughness: 0.08, transparent: true, opacity: 0.18, depthWrite: false });

  const colliders = []; // axis-aligned { x1, z1, x2, z2, y1, y2, door? }
  const doors = {}; const occluders = [];
  const box = (w, h, d, mat, x, y, z, shadow = true) => {
    const geo = new THREE.BoxGeometry(w, h, d); const uv = geo.attributes.uv, n = geo.attributes.normal;
    for (let i = 0; i < uv.count; i++) { // metre-scaled uvs, so textures never stretch
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
      uv.setXY(i, uv.getX(i) * (ax > 0.5 ? d : w), uv.getY(i) * (ay > 0.5 ? d : h));
    }
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; root.add(m); return m;
  };

  const isShell = (w) => w[0] <= 10 && w[2] <= 10 && w[1] <= 8 && w[3] <= 8;
  for (const wall of walls) {
    if (!office && isShell(wall) && !wall[4].some((o) => o.id === 'office-corridor')) continue;
    const [x1, z1, x2, z2, all, matName, outside, linings] = wall; const hostWall = !office && isShell(wall); // the host cuts this wall; we only hang the door
    const openings = all;
    const alongX = z1 === z2; const len = Math.abs(alongX ? x2 - x1 : z2 - z1);
    const h = matName === 'block' ? 1.3 : H + 0.06; const mat = wallMat[matName];
    const piece = (a, b, y1, y2, m = mat, t = T) => {
      if (hostWall && m !== frameMat) return null; if (b - a < 0.01 || y2 - y1 < 0.01) return null; const c = (a + b) / 2;
      return alongX ? box(b - a, y2 - y1, t, m, x1 + c, (y1 + y2) / 2, z1) : box(t, y2 - y1, b - a, m, x1, (y1 + y2) / 2, z1 + c);
    };
    // Painted stucco on the weather side, so nobody in the car park sees bedroom wallpaper
    if (outside && !hostWall) {
      const off = outside.side * (T / 2 + 0.035), clad = (a, b, y1, y2, m) => { if (b - a < 0.02 || y2 - y1 < 0.02) return; const c = (a + b) / 2, k = alongX ? box(b - a, y2 - y1, 0.02, m, x1 + c, (y1 + y2) / 2, z1 + off) : box(0.02, y2 - y1, b - a, m, x1 + off, (y1 + y2) / 2, z1 + c); k.castShadow = false; };
      const strip = (a, b, y1, y2) => { const f = Math.max(y1, outside.from || 0); clad(a, b, f, Math.min(y2, 0.95), tealMat); clad(a, b, Math.max(f, 0.95), y2, stuccoMat); };
      for (const [r1, r2] of outside.ranges || [[0, len]]) { let at = r1; for (const o of [...openings].sort((p, q) => p.at - q.at)) { const a = o.at - o.w / 2, b = o.at + o.w / 2; if (b < r1 || a > r2) continue; strip(at, a, 0, h); strip(a, b, 0, o.sill); strip(a, b, Math.min(h, o.sill + o.h), h); at = b; } strip(at, r2, 0, h); }
    }
    for (const { side, from, to, mat: m } of hostWall ? [] : linings || []) {
      const off = side * (T / 2 + 0.034), face = (a, b, y1, y2, mm, t = 0.02) => { if (b - a < 0.02 || y2 - y1 < 0.02) return; const c = (a + b) / 2, o = off + side * (t - 0.02) / 2; (alongX ? box(b - a, y2 - y1, t, mm, x1 + c, (y1 + y2) / 2, z1 + o) : box(t, y2 - y1, b - a, mm, x1 + o, (y1 + y2) / 2, z1 + c)).castShadow = false; };
      const strip = (a, b, y1, y2) => { if (!dadoMat[m]) return face(a, b, y1, y2, wallMat[m]); if (y1 > 0) return face(a, b, Math.max(y1, 0.98), y2, wallMat[m]); face(a, b, 0, 0.92, dadoMat[m]); face(a, b, 0.92, 0.98, trimMat, 0.035); face(a, b, 0.98, y2, wallMat[m]); };
      let at = from; for (const o of [...openings].sort((p, q) => p.at - q.at)) { const pad = o.kind === 'gap' ? 0 : 0.06, a = o.at - o.w / 2 - pad, b = o.at + o.w / 2 + pad; if (b < from || a > to) continue; strip(at, a, 0, H); strip(a, b, Math.min(H, o.sill + o.h + pad), H); at = b; } strip(at, to, 0, H);
    }
    const collide = (a, b, y1, y2, doorId) => {
      if (hostWall && !doorId) return;
      const c = alongX ? { x1: x1 + a, x2: x1 + b, z1: z1 - T / 2, z2: z1 + T / 2 } : { x1: x1 - T / 2, x2: x1 + T / 2, z1: z1 + a, z2: z1 + b };
      colliders.push({ ...c, y1, y2, door: doorId });
    };
    const trim = (a, b) => { if (matName === 'block' || matName === 'tile' || b - a < 0.05) return; piece(a, b, 0, 0.12, trimMat, T + 0.03); piece(a, b, 0.12, 0.92, dadoMat[matName] || dadoMat.plaster, T + 0.012); piece(a, b, 0.92, 0.98, trimMat, T + 0.04); };
    let cur = 0, eased = 0;
    for (const o of [...openings].sort((p, q) => p.at - q.at)) {
      const a = o.at - o.w / 2, b = o.at + o.w / 2, top = Math.min(h, o.sill + o.h);
      const ease = o.kind === 'door' ? 0.12 : o.kind === 'hatch' ? 0.08 : 0; // shoulders brush the frame instead of catching on it
      occluders.push(piece(cur, a, 0, h)); collide(cur - eased, a - ease, 0, h); trim(cur, a);
      occluders.push(piece(a, b, top, h)); occluders.push(piece(a, b, 0, o.sill)); collide(a, b, top, h);
      if (o.kind === 'window') { if (o.sill >= 0.98) trim(a, b); collide(a, b, 0, top); const pane = piece(a, b, o.sill, top, glass, 0.02); if (pane) { pane.castShadow = false; occluders.push(pane); } } // the camera stays indoors
      if (o.kind === 'door' || o.kind === 'hatch') {
        piece(a - 0.06, a + 0.015, 0, top + 0.06, frameMat, T + 0.1); piece(b - 0.015, b + 0.06, 0, top + 0.06, frameMat, T + 0.1); piece(a + 0.015, b - 0.015, top - 0.012, top + 0.06, frameMat, T + 0.1); // laps round the end of the wall: frame and wallpaper must never share a face, or they flicker
        const pivot = new THREE.Group(); pivot.userData.dynamic = true; // hinge on the start side
        pivot.position.set(alongX ? x1 + a : x1, 0, alongX ? z1 : z1 + a); if (!alongX) pivot.rotation.y = -Math.PI / 2;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(o.w - 0.034, o.h - 0.024, 0.05), o.panel ? panelMat : o.kind === 'hatch' ? frameMat : doorMat);
        if (o.panel) for (const s of [-1, 1]) { // a painted vent cover: louvres, and a screw in each corner
          for (let i = 0; i < 7; i++) { const v = new THREE.Mesh(new THREE.BoxGeometry(o.w - 0.26, 0.035, 0.008), panelMat); v.position.set(o.w / 2, 0.3 + i * 0.065, s * 0.033); v.rotation.x = s * 0.7; v.castShadow = v.receiveShadow = true; pivot.add(v); }
          for (const x of [0.07, o.w - 0.07]) for (const y of [0.07, o.h - 0.07]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.008, 12), screwMat); v.rotation.x = Math.PI / 2; v.position.set(x, y, s * 0.028); pivot.add(v); }
        }
        leaf.position.set(o.w / 2, o.h / 2 + 0.01, 0); leaf.castShadow = leaf.receiveShadow = true; pivot.add(leaf); occluders.push(leaf);
        if (o.kind === 'door') { const k = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), std({ color: 0xc9a86a, metalness: 0.9, roughness: 0.3 })); k.position.set(o.w - 0.1, 1.0, 0.05); pivot.add(k); const k2 = k.clone(); k2.position.z = -0.05; pivot.add(k2); }
        root.add(pivot); collide(a, b, 0, top, o.id);
        doors[o.id] = { id: o.id, pivot, base: pivot.rotation.y, open: false, t: 0, dead: !!o.dead, kind: o.kind, x: alongX ? x1 + o.at : x1, z: alongX ? z1 : z1 + o.at };
      }
      cur = b; eased = -ease;
    }
    occluders.push(piece(cur, len, 0, h)); collide(cur - eased, len, 0, h); trim(cur, len);
  }

  for (const a of areas) {
    const [x1, z1, x2, z2] = a.rect, w = x2 - x1, d = z2 - z1, cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    if (a.outdoor || (!office && a.id === 'office')) continue;
    box(w, 0.1, d, floorMat[a.id], cx, -0.05, cz, false);
    occluders.push(box(w, 0.1, d, a.height ? wallMat.block : ceilMat, cx, (a.height || H) + 0.05, cz)); const lip = a.height ? -0.16 : 0.3, roof = box(w + lip, 0.16, d + lip, frameMat, cx, (a.height || H) + 0.17, cz); roof.material = frameMat;
  }
  if (ground) box(140, 0.1, 120, asphalt, 14, -0.12, 8, false);

  let clock = 0; // rain rings in the puddles
  return {
    root, colliders, doors, asphalt, occluders: occluders.filter(Boolean),
    setDoor(id, open) { const d = doors[id]; if (d && !d.dead) d.open = open; },
    update(dt) { surfaceTime((clock += dt)); for (const d of Object.values(doors)) { const to = d.open ? 1 : 0; d.t += (to - d.t) * Math.min(1, dt * 5); d.pivot.rotation.y = d.base - d.t * 1.75; } },
    areaAt(x, z) { return areas.find((a) => x >= a.rect[0] && x <= a.rect[2] && z >= a.rect[1] && z <= a.rect[3] && !a.outdoor) || areas.find((a) => a.outdoor && x >= a.rect[0] && x <= a.rect[2] && z >= a.rect[1] && z <= a.rect[3]); },
    // Push a circle of radius r and height h out of the walls. Mutates and returns p {x, z}.
    collide(p, r = 0.28, h = 1.7) {
      for (let pass = 0; pass < 2; pass++) for (const c of colliders) {
        if (c.y1 >= h || c.y2 <= 0.2 || (c.door && doors[c.door].t > 0.6)) continue;
        const nx = Math.max(c.x1, Math.min(p.x, c.x2)), nz = Math.max(c.z1, Math.min(p.z, c.z2)), dx = p.x - nx, dz = p.z - nz, q = Math.hypot(dx, dz);
        if (q >= r) continue;
        if (q > 1e-5) { p.x = nx + (dx / q) * r; p.z = nz + (dz / q) * r; }
        else { const e = [p.x - c.x1, c.x2 - p.x, p.z - c.z1, c.z2 - p.z], i = e.indexOf(Math.min(...e)); if (i === 0) p.x = c.x1 - r; else if (i === 1) p.x = c.x2 + r; else if (i === 2) p.z = c.z1 - r; else p.z = c.z2 + r; }
      }
      return p;
    },
  };
}
