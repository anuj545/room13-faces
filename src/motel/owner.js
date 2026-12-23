// The owner, once he is inside: walks his round with a torch. Where he is comes from the rules (ownerPos), so every player sees the same thing.
//   const owner = await createOwner(area.root, { onStep: (x, z) => sound3d('step', x, z) });     // once, while people are still on the first puzzles
//   occluders: () => area.occluders   keeps the beam from coming out the far side of a wall
//   every frame:  owner.update(dt, ownerPos(state, serverNow))                                   // null hides him. serverNow: state.last plus the time since that state arrived
// Add it at the start and leave it: the light exists from the first frame, so switching it on never stalls the picture.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const inPlace = (clip) => { for (const t of clip.tracks) if (/Pelvis\.position$/.test(t.name)) { const v = t.values, n = v.length / 3; for (let k = 0; k < 3; k++) { const d = v[(n - 1) * 3 + k] - v[k]; for (let i = 0; i < n; i++) v[i * 3 + k] -= (d * i) / (n - 1); } } return clip; };

function beam() { // a cone of lit dust. Bright at the glass, gone by five metres
  const g = new THREE.ConeGeometry(1.35, 5, 40, 1, true); g.translate(0, -2.5, 0); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { power: { value: 0 } },
    vertexShader: 'varying float d; varying vec3 n; varying vec3 v; void main(){ d = position.z / 5.0; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float power; varying float d; varying vec3 n; varying vec3 v; void main(){ float edge = pow(abs(dot(n, v)), 1.6); float a = power * edge * pow(1.0 - clamp(d, 0.0, 1.0), 2.2) * 0.34; gl_FragColor = vec4(vec3(1.0, 0.93, 0.78) * a, a); }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; return o;
}

export async function createOwner(parent, { loader = new GLTFLoader(), base = '/characters/', onStep = () => {}, shadow = true, occluders = () => [] } = {}) {
  const [g, walker] = await Promise.all([loader.loadAsync(base + 'owner.glb'), loader.loadAsync(base + 'player.glb')]);
  const root = new THREE.Group(); root.name = 'owner'; root.visible = false; root.add(g.scene); parent.add(root);
  g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; o.material.metalness = 0; o.material.roughnessMap = null; o.material.roughness = 0.75; } });
  const mixer = new THREE.AnimationMixer(g.scene), find = (l, n) => l.find((c) => c.name === n), idle = mixer.clipAction(find(g.animations, 'm_idle_neutral_01')), walk = mixer.clipAction(inPlace(find(walker.animations, 'm_walk_neutral_01').clone())); walk.timeScale = 0.74; idle.play(); let cur = idle;
  const bone = (n) => { let b = null; g.scene.traverse((o) => { if (!b && o.isBone && o.name.replace(/[ _]/g, '') === n) b = o; }); return b; }, arm = bone('Bip01RUpperArm'), fore = bone('Bip01RForearm'), hand = bone('Bip01RHand');
  const lamp = new THREE.SpotLight(0xfff0cf, 0, 13, 0.34, 0.55, 1.4), aim = new THREE.Object3D(), cone = beam(), torch = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.018, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.4, metalness: 0.6 })), glass = new THREE.Mesh(new THREE.CircleGeometry(0.025, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.4, 4.2), side: THREE.DoubleSide }));
  lamp.castShadow = shadow; lamp.shadow.mapSize.set(512, 512); lamp.shadow.camera.near = 0.2; lamp.shadow.bias = -0.002; lamp.target = aim; const rig = new THREE.Group(); rig.add(torch, glass, cone); torch.rotation.x = Math.PI / 2; glass.position.z = 0.101; cone.position.z = 0.1; parent.add(lamp, aim, rig); rig.visible = false;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), want = new THREE.Vector3(), q = new THREE.Quaternion(), pq = new THREE.Quaternion(), wq = new THREE.Quaternion(); let t = 0, stride = 0, seen = false; const ray = new THREE.Raycaster(); ray.far = 5;
  // Swings a bone, in world space, until the line from it to the child points along dir
  const point = (from, to, dir) => { from.getWorldPosition(a); to.getWorldPosition(b); b.sub(a).normalize(); q.setFromUnitVectors(b, dir); from.getWorldQuaternion(wq).premultiply(q); from.parent.getWorldQuaternion(pq).invert(); from.quaternion.copy(pq.multiply(wq)); from.updateMatrixWorld(true); };
  return {
    root, lamp, get visible() { return seen; },
    update(dt, p) {
      seen = !!p; root.visible = rig.visible = seen; if (!p) { lamp.intensity = 0; cone.material.uniforms.power.value = 0; return; } t += dt;
      root.position.set(4 - p.x, 0, 7.4 - p.z); const h = p.h + Math.PI; let turn = h - root.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); root.rotation.y += turn * Math.min(1, dt * 5);
      const n = p.walking ? walk : idle; if (n !== cur) { n.reset().fadeIn(0.3).play(); cur.fadeOut(0.3); cur = n; } mixer.update(dt); if (p.walking) { stride += dt; if (stride > 0.62) { stride = 0; onStep(p.x, p.z); } }
      root.updateMatrixWorld(true); const sway = p.walking ? Math.sin(t * 2.1) * 0.1 : Math.sin(t * 0.9) * 0.42, f = root.rotation.y + sway; root.getWorldQuaternion(wq); parent.getWorldQuaternion(pq);
      if (arm && fore && hand) { want.set(Math.sin(f) * 0.55, -0.83, Math.cos(f) * 0.55).normalize().applyQuaternion(pq); point(arm, fore, want.clone()); parent.getWorldQuaternion(pq); want.set(Math.sin(f), 0.05, Math.cos(f)).normalize().applyQuaternion(pq); point(fore, hand, want.clone()); hand.getWorldPosition(rig.position); parent.worldToLocal(rig.position); } else rig.position.set(root.position.x, 1.15, root.position.z);
      rig.position.x += Math.sin(f) * 0.12; rig.position.z += Math.cos(f) * 0.12; aim.position.set(rig.position.x + Math.sin(f) * 6, rig.position.y - 0.25, rig.position.z + Math.cos(f) * 6); aim.updateMatrixWorld(); parent.getWorldPosition(a); rig.rotation.set(0.04, f, 0, 'YXZ'); lamp.position.copy(rig.position); lamp.position.x += Math.sin(f) * 0.12; lamp.position.z += Math.cos(f) * 0.12;
      lamp.intensity = 95 + Math.sin(t * 31) * 2; cone.material.uniforms.power.value = 1;
      rig.updateMatrixWorld(true); cone.getWorldPosition(a); b.set(0, 0, 1).transformDirection(rig.matrixWorld); ray.set(a, b); const hit = ray.intersectObjects(occluders(), false)[0]; cone.scale.setScalar(Math.max(0.05, (hit ? hit.distance : 5) / 5)); // the beam ends where the wall does
    },
  };
}
