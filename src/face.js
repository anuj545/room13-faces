// A player's face: they blink, their lips follow their own voice, and they turn to whoever is talking.
//   dropStill(scene);                          // once for each file, before it is first drawn
//   const face = createFace(root);             // root faces +Z; before the first clip has played
//   face.update(dt, { mouth: 0..1, look });    // every frame after mixer.update; look is a point in the world, or null
import { createLipSync } from './lipsync.js';
import { createGaze } from './gaze.js';

/** Clothes carry every shape the head has, and none of them moves the clothes. Take those off: a shape costs something to draw even when it does nothing. */
export function dropStill(scene) {
  let kept = 0;
  scene.traverse((o) => {
    const shapes = o.isMesh && o.geometry.morphAttributes?.position; if (!shapes) return;
    if (shapes.some((a) => { for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i)) + Math.abs(a.getY(i)) + Math.abs(a.getZ(i)) > 1e-6) return true; return false; })) { kept++; return; }
    o.geometry.morphAttributes = {}; o.morphTargetInfluences = undefined; o.morphTargetDictionary = undefined;
  });
  return kept;
}

/** How loud a voice is, 0 to 1, to how far a mouth opens. Speech sits low on that scale, so quiet talkers still move. */
export const opening = (loud) => (loud > 0.008 ? Math.min(1, Math.sqrt(loud) * 1.7) : 0);

export function createFace(root) {
  const lips = createLipSync(root, null), gaze = createGaze(root);
  return {
    gaze, lips,
    update(dt, { mouth = 0, look = null } = {}) { gaze.update(dt, look); if (mouth > 0) lips.drive(mouth, mouth * 0.45); else lips.stopDrive(); lips.update(dt); },
  };
}

// Who somebody looks at. people: [{ id, x, z, loud }], everybody but them. Whoever is talking within 7 m, the loudest first; or a friend right beside them.
const HEARS = 7, BESIDE = 2.2;
export function looksAt(me, people) {
  let best = null, score = 0;
  for (const p of people) { const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < 0.35) continue; const s = p.loud > 0 && d < HEARS ? 10 + p.loud : d < BESIDE ? 1 - d / BESIDE + 0.01 : 0; if (s > score) { best = p; score = s; } }
  return best;
}
