// The follow camera for small rooms. Host or motel coordinates, it does not mind which, as long as occluders match.
//   const follow = createFollowCamera(camera, { occluders: () => area.occluders, body: () => localPlayer.model });
//   each frame:  follow.update(position, yaw, pitch, dt, { crouch })      yaw 0 looks towards +z. follow.reset() after a cut or a teleport.
// With a wall behind you it does three things: moves out over the shoulder that has more room, tightens towards first person, and thins your own body out so it never fills the picture.
import * as THREE from 'three';

export function createFollowCamera(camera, { occluders, body, far = 2.8, crouchFar = 1.4, near = 0.32, shoulder = 0.4, tight = 0.55, skin = 0.2 }) {
  const ray = new THREE.Raycaster(), head = new THREE.Vector3(), pivot = new THREE.Vector3(), back = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), from = new THREE.Vector3(), look = new THREE.Vector3();
  const list = typeof occluders === 'function' ? occluders : () => occluders, who = typeof body === 'function' ? body : () => body;
  let dist = null, side = 1, offset = shoulder, held = 0, alpha = 1;
  const clear = (o, d, max) => { ray.set(o, d); ray.near = 0; ray.far = max; const h = ray.intersectObjects(list(), false)[0]; return h ? h.distance : max; };
  // Five rays, not one: a single ray slips past a door frame and the corner of the picture ends up inside the wall
  const room = (max) => { let d = clear(pivot, back, max + skin); for (const [a, b] of [[0.14, 0.1], [-0.14, 0.1], [0.14, -0.1], [-0.14, -0.1]]) { from.copy(pivot).addScaledVector(right, a).addScaledVector(up, b); d = Math.min(d, clear(from, back, max + skin)); } return d - skin; };
  // Your own body thins out like glass, not like sand: first its depth alone, then its colour once, so an arm never shows through a chest.
  let twins = null; const paint = (b, v) => b.traverse((o) => { if (!o.isMesh || o.userData.twin) return; o.renderOrder = v < 1 ? 2 : 0; for (const m of [o.material].flat()) { m.userData.solid ??= !m.transparent; const thin = v < 1 || !m.userData.solid; if (m.transparent !== thin) { m.transparent = thin; m.needsUpdate = true; } m.opacity = v; } });
  function fade(v) {
    if (Math.abs(v - alpha) < 0.01 && v !== 0 && v !== 1 && twins?.of === who()) return; const b = who(); if (!b?.traverse) return; alpha = v; if (twins?.of !== b) { if (twins) { twins.list.forEach((t) => t.removeFromParent()); paint(twins.of, 1); } const list = [], meshes = []; b.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); }); const hide = new THREE.MeshBasicMaterial({ colorWrite: false }); for (const o of meshes) { if ([o.material].flat().some((m) => m.alphaTest > 0 || m.transparent)) continue; const t = new THREE.SkinnedMesh(o.geometry, hide); t.bind(o.skeleton, o.bindMatrix); t.bindMode = o.bindMode; t.morphTargetInfluences = o.morphTargetInfluences; t.frustumCulled = false; t.renderOrder = 1; t.raycast = () => {}; t.userData.twin = true; o.parent.add(t); t.position.copy(o.position); t.quaternion.copy(o.quaternion); t.scale.copy(o.scale); list.push(t); } twins = { of: b, list }; }
    for (const t of twins.list) t.visible = v < 1 && v > 0;
    paint(b, v);
  }
  return {
    get distance() { return dist; }, get alpha() { return alpha; }, get side() { return side; },
    reset() { dist = null; },
    update(p, yaw, pitch, dt, { crouch = false } = {}) {
      const snap = dist === null, k = (rate) => (snap ? 1 : 1 - Math.exp(-rate * dt)), max = crouch ? crouchFar : far;
      head.set(p.x, (p.y || 0) + (crouch ? 0.95 : 1.55), p.z); back.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); right.set(-Math.cos(yaw), 0, Math.sin(yaw)); up.set(0, 1, 0);
      const r = clear(head, right, 1) - skin, l = clear(head, look.copy(right).negate(), 1) - skin; held -= dt;
      if (snap || held <= 0) { const want = side > 0 ? (r < 0.3 && l > r + 0.2 ? -1 : 1) : r > 0.5 ? 1 : l < 0.3 && r > l + 0.2 ? 1 : -1; if (want !== side) { side = want; held = 0.8; } } // the right shoulder unless there is no room for it, and never flapping between the two
      const free = Math.max(0, side > 0 ? r : l); pivot.copy(head).addScaledVector(right, side * Math.min(shoulder, free)); const first = room(max), close = THREE.MathUtils.clamp((1.3 - first) / 0.8, 0, 1); // 0 with space behind, 1 against a wall
      const target = side * Math.min(free, shoulder + (tight - shoulder) * close); offset += (target - offset) * k(9); const lim = Math.max(0, offset > 0 ? r : l); offset = Math.sign(offset) * Math.min(Math.abs(offset), lim);
      const at = () => { pivot.copy(head).addScaledVector(right, offset); pivot.y += 0.08 * close; return room(max); }; let want = at();
      for (let n = 0; n < 6 && want < near && Math.abs(offset) > 0.02; n++) { offset *= n < 4 ? 0.6 : 0; want = at(); } // no room behind this shoulder: come in towards the head, never through the wall
      want = Math.max(0.04, want); dist = snap || want < dist ? want : dist + (want - dist) * k(4);
      camera.position.copy(pivot).addScaledVector(back, dist); look.copy(pivot).addScaledVector(back, -4); camera.lookAt(look);
      const gap = Math.hypot(camera.position.x - p.x, camera.position.z - p.z); fade(crouch ? THREE.MathUtils.clamp((gap - 0.45) / 0.5, 0, 1) : THREE.MathUtils.clamp((gap - 0.62) / 0.5, 0, 1));
    },
  };
}
