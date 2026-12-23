// ROOM 13 motel layout. Data only: metres, x = east, z = south, y = up. Change numbers here, not in build.js.
export const H = 2.7; // ceiling height indoors

// Areas drive lighting, ambience, the location caption and which act we are in.
export const areas = [
  { id: 'forecourt', name: 'Forecourt',   act: 1, outdoor: true, rect: [-8, -16, 18, -0.1] },
  { id: 'office',    name: 'Office',      act: 1, rect: [0, 0, 10, 8] },
  { id: 'corridor',  name: 'Corridor',    act: 2, rect: [10, 3, 34, 5.4] },
  { id: 'ice',       name: 'Ice room',    act: 2, rect: [12, 0, 16, 3] },
  { id: 'room12',    name: 'Room 12',     act: 3, rect: [23.5, 0, 32, 3] },      // sealed for years. Its door stays dead until the rules open it
  { id: 'duct',      name: 'Service crawl', act: 3, height: 1.25, rect: [16, 1.8, 23.5, 2.88] }, // from the ice room, behind Room 10, into 12
  { id: 'room11',    name: 'Room 11',     act: 2, rect: [15, 5.4, 21.5, 12.4] },
  { id: 'decoy13',   name: 'Room 13',     act: 2, rect: [21.5, 5.4, 28, 8.4] },   // what the corridor door shows: a dead store room
  { id: 'room13',    name: 'Room 13, behind the wall', act: 4, rect: [21.5, 8.4, 28, 12.4] }, // the real one
  { id: 'laundry',   name: 'Laundry',     act: 3, rect: [28, 5.4, 34, 12.4] },
  { id: 'crawl',     name: 'Crawlspace',  act: 3, height: 1.25, rect: [21.5, 12.4, 34, 13.6] },
  { id: 'lot',       name: 'Back lot',    act: 5, outdoor: true, rect: [8, 11.2, 44, 34] },
];

// Openings along a wall: at = metres from the wall start to the opening centre.
// kind: door (blocks until opened), gap (always open), window (blocks), hatch (low, crawl).
const door = (id, at, o = {}) => ({ id, at, w: 1.0, h: 2.1, sill: 0, kind: 'door', ...o });
const win = (at, w = 2.2, o = {}) => ({ at, w, h: 1.3, sill: 0.9, kind: 'window', ...o });

// Walls: [x1, z1, x2, z2, openings, material, outside, linings]
// linings: what the far side of a shared wall is covered in, so the corridor's wallpaper stops at the corridor
// outside: which side faces the weather (+1 is +z or +x), over which stretches, and from what height
export const walls = [
  // office shell
  [0, 0, 10, 0, [door('front', 2.0, { w: 1.2 }), win(6.4, 3.6)], 'plaster', { side: -1 }],
  [0, 0, 0, 8, [], 'plaster', { side: -1 }],
  [0, 8, 10, 8, [], 'plaster', { side: 1 }],
  [10, 0, 10, 8, [door('office-corridor', 4.2)], 'plaster', { side: 1, ranges: [[0, 3], [5.4, 8]] }],
  // corridor north side, with the ice room and two dressed, dead doors
  [10, 3, 34, 3, [{ at: 4, w: 2.0, h: 2.2, sill: 0, kind: 'gap' }, door('room10', 11, { dead: true }), door('room12', 17, { dead: true })], 'corridor', { side: -1, ranges: [[0, 2], [22, 24]] }, [{ side: -1, from: 2, to: 6, mat: 'tile' }, { side: -1, from: 13.5, to: 22, mat: 'room' }]],
  // room 12, behind its door on the north side: one window, boarded from the inside
  [16, 0, 23.5, 0, [], 'plaster', { side: -1 }], [16, 1.8, 23.5, 1.8, [], 'block'], [16, 2.88, 23.5, 2.88, [], 'block'],
  [23.5, 0, 23.5, 3, [{ id: 'hatch12', panel: true, at: 2.35, w: 0.9, h: 0.95, sill: 0, kind: 'hatch' }], 'room'], [32, 0, 32, 3, [], 'room', { side: 1 }], [23.5, 0, 32, 0, [win(4.3, 1.5)], 'room', { side: -1 }],
  [12, 0, 12, 3, [], 'tile', { side: -1 }], [16, 0, 16, 3, [{ id: 'hatchIce', panel: true, at: 2.35, w: 0.9, h: 0.95, sill: 0, kind: 'hatch' }], 'tile'], [12, 0, 16, 0, [win(2, 1.0, { sill: 1.4, h: 0.6 })], 'tile', { side: -1 }],
  // corridor south side
  [10, 5.4, 34, 5.4, [door('room11', 7), door('room13', 15.5), door('laundry', 21)], 'corridor', { side: 1, ranges: [[0, 5]] }, [{ side: 1, from: 5, to: 18, mat: 'room' }, { side: 1, from: 18, to: 24, mat: 'tile' }]],
  [34, 3, 34, 5.4, [door('fire-exit', 1.2, { dead: true })], 'corridor', { side: 1 }],
  // rooms
  [15, 5.4, 15, 12.4, [], 'room', { side: -1 }],
  [21.5, 5.4, 21.5, 12.4, [door('wardrobe', 3.6, { w: 0.9, h: 1.95 }), { id: 'spyhole', at: 5.0, w: 0.12, h: 0.12, sill: 1.5, kind: 'window' }], 'room'],
  [21.5, 8.4, 28, 8.4, [], 'room'], // the false wall: Room 13 is four metres shorter than Room 11, and players can pace it out
  [28, 5.4, 28, 12.4, [], 'room', null, [{ side: 1, from: 0, to: 7, mat: 'tile' }]],
  [34, 5.4, 34, 12.4, [win(3.5, 1.6)], 'tile', { side: 1 }],
  [15, 12.4, 21.5, 12.4, [win(3.2)], 'room', { side: 1 }],
  // backs of 13 and the laundry open on to the crawlspace through low hatches
  [21.5, 12.4, 28, 12.4, [{ id: 'hatch13', at: 1.6, w: 0.9, h: 0.95, sill: 0, kind: 'hatch' }], 'room', { side: 1, from: 1.36 }],
  [28, 12.4, 34, 12.4, [{ id: 'hatchLaundry', at: 4.6, w: 0.9, h: 0.95, sill: 0, kind: 'hatch' }], 'tile', { side: 1, from: 1.36 }],
  // crawlspace outer wall, with the way out to the lot at the west end
  [21.5, 13.6, 34, 13.6, [{ id: 'grate', at: 0.9, w: 0.9, h: 0.95, sill: 0, kind: 'hatch' }], 'block'],
  [21.5, 12.4, 21.5, 13.6, [], 'block'], [34, 12.4, 34, 13.6, [], 'block'],
];

export const spawn = { x: 2, z: -7, h: 0 }; // facing the office door from the car
