import assert from 'node:assert/strict'; import * as THREE from 'three'; import { dropStill, looksAt, opening } from './face.js';
const mesh = (d) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0], 3)); g.morphAttributes.position = [new THREE.Float32BufferAttribute([0, 0, 0, 0, d, 0], 3)]; g.morphTargetsRelative = true; const m = new THREE.Mesh(g); m.updateMorphTargets(); return m; };
{ const g = new THREE.Group(), head = mesh(0.01), coat = mesh(0); g.add(head, coat); assert.equal(dropStill(g), 1); assert.ok(head.morphTargetInfluences); assert.equal(coat.morphTargetInfluences, undefined); assert.deepEqual(coat.geometry.morphAttributes, {}); }
assert.equal(opening(0), 0); assert.equal(opening(0.004), 0); assert.ok(opening(0.05) > 0.3 && opening(0.05) < 0.5); assert.equal(opening(1), 1);
const me = { x: 0, z: 0 }, p = (id, x, loud = 0) => ({ id, x, z: 0, loud });
assert.equal(looksAt(me, []), null); assert.equal(looksAt(me, [p('far', 5)]), null, 'a quiet friend across the room is not stared at');
assert.equal(looksAt(me, [p('beside', 1.5), p('talks', 6, 0.3)]).id, 'talks'); assert.equal(looksAt(me, [p('beside', 1.5), p('off', 9, 0.9)]).id, 'beside'); assert.equal(looksAt(me, [p('a', 3, 0.2), p('b', 5, 0.6)]).id, 'b');
console.log('face: ok');
