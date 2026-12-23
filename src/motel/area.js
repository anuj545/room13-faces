// The motel beyond the office, as a Room 13 area module: corridor, ice room, 11, 13, laundry, crawlspace, back lot.
// Office footprint x -6..6, z -4.5..4.5, front door (0, +4.5). The motel is turned half round and joined to the WEST wall:
//   host x = 4 - motel x,   host z = 7.4 - motel z
// The host must cut one opening in its west wall: centre z = 3.2, 1.0 m wide, 2.1 m high. This module hangs the door in it.
import { buildMotel } from './build.js';
import { dressMotel } from './dress.js';
import { furnish } from './furniture.js';

export const OFFSET = { x: 4, z: 7.4 };
export const toHost = (x, z) => ({ x: OFFSET.x - x, z: OFFSET.z - z });
export const toMotel = (x, z) => ({ x: OFFSET.x - x, z: OFFSET.z - z }); // a half turn is its own inverse

const LABEL = { 'office-corridor': 'Corridor door', room10: 'Room 10', room11: 'Room 11', room12: 'Room 12', room13: 'Room 13', laundry: 'Laundry', wardrobe: 'Wardrobe', hatch13: 'Low hatch', hatchIce: 'Service hatch', hatch12: 'Service hatch', hatchLaundry: 'Low hatch', grate: 'Grate', 'fire-exit': 'Fire exit' };

export { documents, iceNote, registerThirteen, booksDoc, paper } from './documents.js';
export { loadActor, revealShot, sampleShot, vossCloseUp, atTheCar } from './actors.js'; // add actor.root to ctx.root: actors stand in motel coordinates
export { createArrival, captions } from './arrival.js';
export { createOwnerSweep } from './sweep.js';
export { loadMoves, addMoves } from './moves.js';
export { createSound } from './sound.js';
export { createVoices } from './voices.js';
export { createFollowCamera } from './camera.js';
export { createOwner } from './owner.js'; // createOwner(ctx.root)
export { createUmbrella } from './umbrella.js'; // at the event atTheCar: createUmbrella(ctx.root, voss.root)

export default {
  id: 'motel',
  build(ctx) {
    const root = ctx.root; root.position.set(OFFSET.x, 0, OFFSET.z); root.rotation.y = Math.PI;
    const motel = buildMotel({ office: false, ground: ctx.ground ?? true }); root.add(motel.root);
    const dress = dressMotel(root, { office: false, forecourt: false, sky: false });
    motel.colliders.push(...dress.colliders);
    const flip = (c) => ({ minX: OFFSET.x - c.x2, maxX: OFFSET.x - c.x1, minZ: OFFSET.z - c.z2, maxZ: OFFSET.z - c.z1, minY: c.y1, maxY: c.y2, door: c.door });
    let power = null, view = { x: 0, z: 0 };
    return {
      furnish: (opts) => furnish(dress, { motel, ...opts }), // call once, not awaited: real furniture replaces the stand-ins when it has loaded
      occluders: motel.occluders.concat(dress.occluders), // meshes the camera must not pass through
      colliders: motel.colliders.map(flip), // door colliders carry .door = id; skip them while that door is open
      interactables: Object.values(motel.doors).filter((d) => d.id !== 'front').map((d) => ({ id: 'door:' + d.id, label: LABEL[d.id] || d.id, ...toHost(d.x, d.z), r: 1.3 }))
        .concat([{ id: 'read:housekeeping', label: 'Read the housekeeping log', ...toHost(18.4, 4.1), r: 0.9 }, { id: 'phone', label: 'Ring a room', x: -5.4, z: 0.6, r: 1.2 }, { id: 'read:cord', label: 'Look at the cord', ...toHost(25.3, 7.9), r: 1.1 }, { id: 'dryer', label: 'Hold: start the dryer', ...toHost(32.7, 7.05), r: 1.1 }, { id: 'read:iceLabel', label: 'Read the note on the ice machine', ...toHost(12.9, 1.5), r: 1.0 }]),
      ring: (line, seconds) => dress.ring(line, seconds), // on the rules' ring event: the lamp over that line blinks
      setViewer(x, z) { view = toMotel(x, z); }, // call each frame with the local player's position, so the light pool follows
      // True where a standing player would go through the ceiling: crouch for them, do not wait for a key.
      needsCrouch(x, z) { const p = toMotel(x, z); return motel.areaAt(p.x, p.z)?.height || Object.values(motel.doors).some((d) => d.kind === 'hatch' && d.open && Math.hypot(d.x - p.x, d.z - p.z) < 0.9); },
      areaAt: (x, z) => { const p = toMotel(x, z); return motel.areaAt(p.x, p.z); },
      update(dt, elapsed, state = {}) {
        const on = !!state.power; if (on !== power) { power = on; dress.power(on); }
        for (const [id, open] of Object.entries(state.doors || {})) motel.setDoor(id, open); dress.setGate(!!state.doors?.gate); dress.setDrum(state.drum > 0); const held = Object.values(state.holds || {}); dress.setCranking(held.includes('crankA') && held.includes('crankB'));
        if (state.ownerHere) dress.ownerArrives(); motel.update(dt); dress.update(dt, elapsed, view); dress.batch?.show(motel.areaAt(view.x, view.z)?.id, (id) => motel.doors[id].t > 0.02 || motel.doors[id].open);
      },
    };
  },
};
