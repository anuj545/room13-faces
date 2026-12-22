// A nineties sedan in code: extruded side profile with rounded edges, separate glasshouse, wheels and lights. Faces +z, 4.5 m long.
import * as THREE from 'three';
const std = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const glow = (color, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });

function slab(points, width, bevel, mat) { // points: [z, y] along the side of the car, extruded across it
  const s = new THREE.Shape(); points.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 6 });
  g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(-Math.PI / 2); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
export function makeCar(color = 0x31424f, { lights = 1 } = {}) {
  const car = new THREE.Group(), paint = std(color, 0.26, 0.55), glass = std(0x07090d, 0.06, 0.4), rubber = std(0x101113, 0.85), chrome = std(0xb9bec4, 0.25, 0.95), dark = std(0x15161a, 0.7);
  car.add(slab([[-2.12, 0.36], [-2.16, 0.62], [-2.08, 0.86], [-1.35, 0.93], [0.95, 0.91], [1.95, 0.79], [2.14, 0.62], [2.12, 0.36]], 1.72, 0.07, paint)); // body
  car.add(slab([[-1.5, 0.9], [-0.92, 1.33], [0.18, 1.36], [0.98, 0.88]], 1.5, 0.05, glass)); // glass
  car.add(slab([[-0.98, 1.335], [-0.86, 1.385], [0.12, 1.41], [0.26, 1.36]], 1.42, 0.035, paint)); // roof
  for (const x of [-0.755, 0.755]) for (const [z, tilt, len] of [[-1.2, -0.92, 0.66], [-0.36, 0, 0.46], [0.6, 1.02, 0.84]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.035, len, 0.07), paint); p.position.set(x * 0.985, 1.12, z); p.rotation.x = -tilt; car.add(p); } // pillars
  for (const [z, y] of [[2.17, 0.47], [-2.19, 0.47]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 0.12), dark); b.position.set(0, y, z); b.castShadow = true; car.add(b); }
  for (const x of [-0.79, 0.79]) for (const z of [-1.32, 1.36]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 28), rubber), h = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.235, 20), chrome), arch = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.035, 8, 24, Math.PI), dark);
    for (const q of [w, h]) { q.rotation.z = Math.PI / 2; q.position.set(x, 0.33, z); q.castShadow = true; car.add(q); } arch.rotation.y = Math.PI / 2; arch.position.set(x * 1.09, 0.35, z); car.add(arch);
  }
  const lamp = (x, y, z, w, h, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), mat); m.position.set(x, y, z); car.add(m); return m; };
  const heads = [-0.6, 0.6].map((x) => lamp(x, 0.68, 2.17, 0.36, 0.13, glow(0xfff1d0, 1.5 * lights))), tails = [-0.62, 0.62].map((x) => lamp(x, 0.72, -2.2, 0.34, 0.14, glow(0xff2a1a, 0.9 * lights)));
  lamp(0, 0.66, 2.18, 0.7, 0.09, dark); lamp(0, 0.6, -2.21, 0.42, 0.12, std(0xd8d2c0, 0.6)); // grille, number plate
  for (const x of [-0.92, 0.92]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.09), paint); m.position.set(x, 0.98, 0.72); car.add(m); }
  car.userData = { heads, tails }; return car;
}
