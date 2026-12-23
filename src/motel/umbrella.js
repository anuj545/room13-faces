// One umbrella for two people, held up by whoever you pass in. Add it at the rules event atTheCar.
//   const umbrella = createUmbrella(area.root, voss.root);
//   every frame, after voss.update(dt):  umbrella.update();
import * as THREE from 'three';

export function createUmbrella(parent, holder) {
  const g = new THREE.Group(); g.name = 'umbrella'; parent.add(g); const R = 0.74, N = 8, pos = [], idx = [], top = 0.98;
  const cloth = new THREE.MeshStandardMaterial({ color: 0x5b1b22, roughness: 0.55, side: THREE.DoubleSide, flatShading: true }), steel = new THREE.MeshStandardMaterial({ color: 0x8c9198, roughness: 0.35, metalness: 0.8 }), wood = new THREE.MeshStandardMaterial({ color: 0x3a2316, roughness: 0.6 });
  pos.push(0, 0, 0); for (let ring = 1; ring <= 4; ring++) for (let i = 0; i < N * 2; i++) { const a = (i / (N * 2)) * Math.PI * 2, u = ring / 4, sag = i % 2 ? 0.93 : 1; pos.push(Math.cos(a) * R * u * sag, -0.27 * u * u - (i % 2 ? 0 : 0.02 * u), Math.sin(a) * R * u * sag); } // eight ribs, the cloth hanging in between them
  const at = (r, i) => (r === 0 ? 0 : 1 + (r - 1) * N * 2 + (i % (N * 2))); for (let r = 0; r < 4; r++) for (let i = 0; i < N * 2; i++) { if (r) idx.push(at(r, i), at(r, i + 1), at(r + 1, i + 1)); idx.push(at(r, i), at(r + 1, i + 1), at(r + 1, i)); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const canopy = new THREE.Mesh(geo, cloth); canopy.position.y = top; canopy.castShadow = canopy.receiveShadow = true;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, top + 0.12, 10), steel); pole.position.y = top / 2; const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.16, 12), wood); g.add(canopy, pole, grip); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.09, 10), steel); tip.position.y = top + 0.04; g.add(tip);
  const bone = (n) => { let b = null; holder.traverse((o) => { if (!b && o.isBone && o.name.replace(/[ _]/g, '') === n) b = o; }); return b; }, arm = bone('Bip01RUpperArm'), fore = bone('Bip01RForearm'), hand = bone('Bip01RHand');
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), pq = new THREE.Quaternion(), wq = new THREE.Quaternion();
  const point = (from, to, dir) => { from.getWorldPosition(a); to.getWorldPosition(b); b.sub(a).normalize(); q.setFromUnitVectors(b, dir); from.getWorldQuaternion(wq).premultiply(q); from.parent.getWorldQuaternion(pq).invert(); from.quaternion.copy(pq.multiply(wq)); from.updateMatrixWorld(true); }; // swings a bone until it points along dir
  return { root: g, dispose() { parent.remove(g); }, update() {
    if (!(arm && fore && hand)) return; holder.updateMatrixWorld(true); const f = holder.rotation.y, side = [-Math.cos(f), Math.sin(f)], fwd = [Math.sin(f), Math.cos(f)]; holder.parent.getWorldQuaternion(wq); const turn = wq.clone();
    d.set(fwd[0] * 0.35 + side[0] * 0.3, -0.85, fwd[1] * 0.35 + side[1] * 0.3).normalize().applyQuaternion(turn); point(arm, fore, d.clone()); d.set(fwd[0] * 0.45 + side[0] * 0.25, 0.8, fwd[1] * 0.45 + side[1] * 0.25).normalize().applyQuaternion(turn); point(fore, hand, d.clone());
    hand.getWorldPosition(g.position); parent.worldToLocal(g.position); g.position.x += fwd[0] * 0.03 + side[0] * 0.02; g.position.z += fwd[1] * 0.03 + side[1] * 0.02; g.rotation.set(side[1] * 0.1, 0, -side[0] * 0.1); // leans over the other one
  } };
}
