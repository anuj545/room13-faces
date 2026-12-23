// ROOM 13 rules. Pure and server-side: no Three.js, no network, no clock of its own. The server owns one state per room.
//   const s = createGame(['p1', 'p2'], { now, seed });
//   const r = act(s, 'p1', { type: 'hold', id: 'lid' }, { now, pos });   // pos: { p1: { x, z }, ... } in host coordinates
//   tick(s, now)                                                        // call about four times a second
// Both return { ok, why?, events: [...] }. Broadcast the events, send publicState(s) to clients.
// Rule for every step: the server checks that DIFFERENT players do the two halves, from where they really stand.

export const MINUTES = 45;
const H = (x, z) => ({ x: +(4 - x).toFixed(2), z: +(7.4 - z).toFixed(2) }); // motel to host coordinates, see motel/area.js

// Where each thing is used from. The first block sits in the existing office: move those to match it.
export const SPOTS = {
  lid: { x: -5.0, z: -2.4, r: 1.9 }, switches: { x: -5.0, z: -3.0, r: 1.9 }, thaw: { x: -5.0, z: -3.0, r: 1.9 }, tape: { x: -1.8, z: -3, r: 1.6 }, register: { x: 3.0, z: -1.6, r: 1.6 }, keyrack: { x: 4.6, z: -2.0, r: 2.0 }, dolores: { x: 4.2, z: -1, r: 2.2 }, safe: { x: 0, z: -3, r: 1.6 },
  key11: { ...H(12.9, 1.5), r: 1.4 }, housekeeping: { ...H(18.4, 4.1), r: 1.4 }, voss: { ...H(23.6, 9.6), r: 2.2 }, wall: { ...H(22.6, 10.6), r: 1.8 },
  catchLeft: { ...H(20.6, 9.0), r: 1.4 }, catchRight: { ...H(22.6, 7.6), r: 1.4 }, grate: { ...H(22.4, 13.6), r: 1.5 }, crankA: { ...H(29.2, 22), r: 1.6 }, crankB: { ...H(38.8, 22), r: 1.6 }, car: { ...H(24, 23), r: 3.5 },
  phone: { x: -5.4, z: 0.7, r: 1.5 }, cord: { ...H(25.3, 7.9), r: 1.3 }, dryer: { ...H(32.7, 7.05), r: 1.4 },
};
const inRoom = { room11: [15, 5.4, 21.5, 12.4], decoy13: [21.5, 5.4, 28, 8.4], real13: [21.5, 8.4, 28, 12.4] };
const within = (p, [x1, z1, x2, z2]) => { const x = 4 - p.x, z = 7.4 - p.z; return x >= x1 && x <= x2 && z >= z1 && z <= z2; };

const ORDER = [3, 1, 4, 2], SQUARES = { room11: 14, decoy13: 6 };
export const TUNE = { tapeSeconds: 14, thawSeconds: 20, refreeze: 0.5, catchWindow: 2, crankSeconds: 6, gateSeconds: 16, slip: 4, ownerDelay: 25, drumSeconds: 30, noiseCost: 45, ownerInside: 75, seenCost: 45, seenAgain: 15, homeMinutes: 900, lastMinutes: 180 };
// Where the owner is, for the server and every client alike: worked out from the time, so nothing has to be sent. Host coordinates. h 0 faces +z.
// He comes in at the front, talks to Dolores, looks at the safe, then walks the corridor up and down with a torch. [x, z, seconds he stops, way he faces while stopped]
export const OFFICE = { x1: -6, x2: 6, z1: -4.5, z2: 4.5 }; // the office floor. Change it, and ROUND_IN, in place if yours is another shape
export const ROUND_IN = [[0, 4, 0], [0.8, 0.6, 14, Math.PI * 0.6], [-0.6, -1.9, 9, Math.PI], [-5, 2.95, 1, -Math.PI / 2]];
const ROUND = [[-6.6, 2.95, 0], [-13, 2.95, 1, Math.PI], [-13, 0.7, 5, Math.PI], [-13, 2.95, 0], [-21.5, 2.95, 4, Math.PI], [-27, 2.95, 1, Math.PI], [-27, 0.9, 5, Math.PI], [-27, 2.95, 0], [-28.6, 2.95, 2, -Math.PI / 2], [-23, 2.95, 3, 0], [-17, 2.95, 3, 0], [-7.5, 2.95, 2, Math.PI / 2]];
function along(path, t, loop) { const legs = path.map((a, i) => { const b = path[(i + 1) % path.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, d, walk: i === path.length - 1 && !loop ? 0 : d }; }), total = legs.reduce((q, l) => q + l.a[2] + l.walk, 0); if (loop) t %= total; else if (t >= total) return { past: t - total }; // 1 m a second
  for (const { a, b, d, walk } of legs) { if (t < a[2]) return { x: a[0], z: a[1], h: a[3] ?? 0, walking: false }; t -= a[2]; if (t < walk) return { x: a[0] + ((b[0] - a[0]) * t) / d, z: a[1] + ((b[1] - a[1]) * t) / d, h: Math.atan2(b[0] - a[0], b[1] - a[1]), walking: true }; t -= walk; } const e = path[path.length - 1]; return { x: e[0], z: e[1], h: e[3] ?? 0, walking: false }; }
// Once the gate is open he comes round the end of the building: at the corner with 45 seconds left, at the car with none.
const CORNER = H(9, 19.6), CAR = H(21.2, 19.2);
function ownerOutside(s, now) { const left = MINUTES * 60 - (now - s.t0), u = Math.min(1, (22 - left) / 21); if (left > 45) return null; const h = Math.atan2(CAR.x - CORNER.x, CAR.z - CORNER.z); return { x: CORNER.x + (CAR.x - CORNER.x) * Math.max(0, u), z: CORNER.z + (CAR.z - CORNER.z) * Math.max(0, u), h, walking: u > 0 && u < 1, area: 'lot' }; }
// The first turn of the cranks brings him out to the corner by the pool, again and again, to listen. The chain is loud. He stands behind crank B, so only the person at A can see him come.
export const YARD = { every: 19, comes: 8, listens: 12, leaves: 15.5 };
const FROM = H(37, 9.5), POOLSIDE = H(42.5, 17);
export const yardPhase = (s, now) => { if (s.yardAt === null || s.yardAt === undefined || s.doors.gate) return null; const t = (now - s.yardAt) % YARD.every; return t < YARD.comes ? 'clear' : t < YARD.listens ? 'coming' : t < YARD.leaves ? 'listening' : 'leaving'; };
function ownerYard(s, now) { const ph = yardPhase(s, now); if (ph === 'clear') return null; const t = (now - s.yardAt) % YARD.every, u = ph === 'coming' ? (t - YARD.comes) / (YARD.listens - YARD.comes) : ph === 'leaving' ? 1 - (t - YARD.leaves) / (YARD.every - YARD.leaves) : 1, to = H(33, 22); return { x: FROM.x + (POOLSIDE.x - FROM.x) * u, z: FROM.z + (POOLSIDE.z - FROM.z) * u, h: ph === 'listening' ? Math.atan2(to.x - POOLSIDE.x, to.z - POOLSIDE.z) : Math.atan2(POOLSIDE.x - FROM.x, POOLSIDE.z - FROM.z) + (ph === 'leaving' ? Math.PI : 0), walking: ph !== 'listening', area: 'yard' }; }
export function ownerPos(s, now) { if (!s.features?.owner || !s.ownerHere) return null; if (s.doors.gate) return ownerOutside(s, now); if (yardPhase(s, now)) return ownerYard(s, now); const t = now - s.ownerSince - TUNE.ownerInside; if (t < 0) return null; const p = along(ROUND_IN, t, false); if (p.past === undefined) return { ...p, area: 'office' }; const c = along(ROUND, p.past, true); return { ...c, area: areaOf(c) || 'corridor' }; }
const areaOf = (w) => (w.x > OFFICE.x1 && w.x < OFFICE.x2 && w.z > OFFICE.z1 && w.z < OFFICE.z2 ? 'office' : within(w, [10, 3, 34, 5.4]) ? 'corridor' : within(w, [28, 5.4, 34, 12.4]) ? 'laundry' : within(w, inRoom.room11) ? 'room11' : within(w, [8, 13.7, 44, 34]) ? 'lot' : null);
// He sees what the torch points at, up to ten metres, and anything within arm's reach. So you can watch him and go behind his back.
export const ownerSees = (o, w) => { if (!o || !w || areaOf(w) !== o.area) return false; const dx = w.x - o.x, dz = w.z - o.z, d = Math.hypot(dx, dz); return d < 1.2 || (d < 10 && (dx * Math.sin(o.h) + dz * Math.cos(o.h)) / d > 0.55); };
// The office phone. Lines 1 to 3 are labelled 10, 11, 12. Lines 4 and 5 have lost their labels: one is the laundry, one is 13.
const PHONES = { room10: H(21, 1.6), room11: H(15.2, 10.9), room12: H(27, 1.6), laundry: H(30, 5.6), hidden13: H(27.8, 10.9) };

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function createGame(players, { now = 0, seed = Math.floor(Math.random() * 1e9), phones = false, dryer = false, owner = false } = {}) { // phones, dryer, owner: the later set pieces. Turn each on once the client has it
  const r = rng(seed), digit = () => 2 + Math.floor(r() * 7), code = [digit(), digit(), digit()];
  // Step 8: the wall in 13 has what was banked, the office register has what was written down. Each gap is one digit, in thousands.
  const days = [3 + Math.floor(r() * 4), 10 + Math.floor(r() * 4), 17 + Math.floor(r() * 4)];
  const books = days.map((day, i) => { const banked = (1 + Math.floor(r() * 8)) * 1000 + Math.floor(r() * 10) * 100; return { day, banked, written: banked + code[i] * 1000 }; });
  return { players: [...players], began: now, outside: false, t0: now, last: now, over: null, power: false, seq: [], thaw: 0, tapeAt: null, talking: {}, holds: {}, clues: {}, items: {}, counts: {}, catches: {}, crank: 0, ownerAt: null, ownerHere: false, ledger: null, votes: {}, lastProgress: now, features: { phones, dryer, owner }, drum: 0, noise: 0, bolted: false, grateLifted: false, ownerSince: null, cough: 0, yardAt: null, yardWas: null, yardHeard: false, ownerIn: null, seen: {},
    doors: { front: false, 'office-corridor': false, room11: false, room13: false, wardrobe: false, laundry: false, hatch13: false, hatchLaundry: false, grate: false, gate: false }, secret: { code, books, line13: r() < 0.5 ? 4 : 5 } };
}

const holder = (s, id) => Object.keys(s.holds).filter((p) => s.holds[p] === id);
const other = (s, id, me) => holder(s, id).some((p) => p !== me);
const has = (s, c) => Object.hasOwn(s.clues, c);

export function act(s, me, a, { now, pos = {} }) {
  const events = [], ev = (type, d = {}) => events.push({ type, ...d }), no = (why) => ({ ok: false, why, events });
  if (s.over) return no('over'); if (!s.players.includes(me)) return no('not a player');
  const p = pos[me]; const near = (id) => p && Object.hasOwn(SPOTS, id) && Math.hypot(p.x - SPOTS[id].x, p.z - SPOTS[id].z) <= SPOTS[id].r;
  const clue = (id) => { if (!s.clues[id]) { s.clues[id] = { by: me, at: now }; s.lastProgress = now; ev('clue', { id, by: me }); } };
  const open = (id) => { if (!s.doors[id]) { s.doors[id] = true; s.lastProgress = now; ev('door', { id, open: true }); } };
  const done = () => ({ ok: true, events });

  switch (a.type) {
    // Hold a thing with both hands: lid, thaw, catchLeft, catchRight, grate, crankA, crankB. One each. The client pins the player until release.
    case 'hold': {
      if (!['lid', 'thaw', 'catchLeft', 'catchRight', 'grate', 'crankA', 'crankB', 'dryer'].includes(a.id)) return no('cannot hold that');
      if (!near(a.id)) return no('too far'); if (a.id !== 'grate' && other(s, a.id, me)) return no('someone has it'); // two can hold the grate, so it can be handed over
      if (a.id === 'thaw' && !s.power) return no('no power'); if (a.id === 'grate' && !s.ownerHere) return no('rusted shut');
      if (a.id === 'dryer' && !(s.power && s.doors.laundry)) return no('locked');
      if (a.id === 'grate' && s.features.dryer && s.drum <= 0 && !s.doors.gate && !s.doors.grate) { s.noise++; s.t0 -= TUNE.noiseCost; ev('noise', { count: s.noise, cost: TUNE.noiseCost }); ev('line', { text: 'The grate shrieks. Out front, a torch swings round. You drop it and hold your breath.' }); return no('too loud'); } // costs time off the clock
      if (a.id === 'dryer') { if (s.drum <= 0) ev('drum', { on: true }); s.drum = TUNE.drumSeconds; }
      s.holds[me] = a.id; ev('hold', { id: a.id, by: me });
      if (a.id === 'lid' && !s.power && !s.cardsHint) { s.cardsHint = true; ev('line', { text: 'Two of your private cards have the switch order. Open your notes and read them out.' }); }
      if (a.id === 'thaw') ev('corridorDark', { dark: true });
      if (a.id === 'grate') { s.grateLifted = true; s.doors.grate = true; ev('door', { id: 'grate', open: true }); }
      if (a.id.startsWith('catch')) {
        if (!has(s, 'short')) { ev('line', { text: 'Something gives, then springs back.' }); return done(); }
        s.catches[a.id] = { by: me, at: now }; const l = s.catches.catchLeft, q = s.catches.catchRight;
        const both = l && q && l.by !== q.by && holder(s, 'catchLeft').length && holder(s, 'catchRight').length;
        if (both && Math.abs(l.at - q.at) > TUNE.catchWindow) ev('line', { text: 'Both catches are pulled, but one came late. Let go, and count to three.' });
        else if (both && s.features.phones && !has(s, 'answered')) { s.bolted = true; ev('line', { text: 'Both catches give. The panel does not. It is bolted on the other side, by somebody who does not know you.' }); } // he draws it once he has spoken to them
        else if (both) { if (!s.doors.wardrobe) { open('wardrobe'); clue('voss'); ev('reveal'); } } else ev('line', { text: 'It moves. It wants the other one at the same moment.' });
      }
      return done();
    }
    case 'release': { const id = s.holds[me]; if (!id) return no('holding nothing'); delete s.holds[me]; ev('release', { id, by: me }); if (id === 'thaw') ev('corridorDark', { dark: false }); if (id === 'lid' && !s.power) { s.seq = []; } if (id === 'grate' && !holder(s, 'grate').length) { s.doors.grate = false; ev('door', { id: 'grate', open: false }); } return done(); }

    // Step 1: one holds the lid, another throws 3, 1, 4, 2.
    case 'switch': {
      if (s.power) return no('already on'); if (!near('switches')) return no('too far'); if (!other(s, 'lid', me)) return no('the lid snaps shut unless someone holds it');
      s.seq.push(a.n); if (ORDER[s.seq.length - 1] !== a.n) { s.seq = []; ev('trip'); return done(); }
      ev('switch', { n: a.n }); if (s.seq.length === ORDER.length) { s.power = true; s.lastProgress = now; ev('power', { on: true }); } return done();
    }
    // Step 5: ring a room from the office. Whoever is near the phone that rings hears it, and only they know where it is.
    case 'ring': {
      if (!s.features.phones) return no('the line is dead'); if (!s.power) return no('dead'); if (!near('phone')) return no('too far'); if (![1, 2, 3, 4, 5].includes(a.n)) return no('no such line'); if (s.ringing && now - s.ringing < 5) return no('it is ringing');
      const room = { 1: 'room10', 2: 'room11', 3: 'room12' }[a.n] || (a.n === s.secret.line13 ? 'hidden13' : 'laundry'), at = PHONES[room], heard = {}; s.ringing = now;
      for (const q of s.players) { const w = pos[q]; if (q === me || !w) continue; const d = Math.hypot(w.x - at.x, w.z - at.z), in13 = within(w, inRoom.decoy13), real = within(w, inRoom.real13), in11 = within(w, inRoom.room11); heard[q] = room === 'hidden13' ? (real ? 'The phone on this wall rings.' : in13 ? 'A phone is ringing. Not in this room. Behind the wall.' : in11 ? 'A phone is ringing somewhere through the wall, on the 13 side.' : d < 14 ? 'A phone is ringing, faint, down by 13.' : null) : room === 'room11' && in11 ? 'The phone by the bed is ringing.' : room === 'laundry' && within(w, [28, 5.4, 34, 12.4]) ? 'The phone on this wall is ringing.' : d < 4.5 ? 'It is ringing behind this door.' : d < 12 ? 'A phone is ringing, further along.' : null; }
      ev('ring', { line: a.n, by: me, ...at, seconds: 5, heard }); const ear = s.players.find((q) => q !== me && pos[q] && within(pos[q], inRoom.decoy13));
      if (room === 'hidden13' && !s.doors.wardrobe) {
        if (ear && s.doors.room13 && !has(s, 'answered')) { clue('answered'); ev('answered', { by: me, ear }); ev('line', { npc: 'voss', text: s.clues.short ? 'you_counted' : s.hungUp ? 'now_there_is' : 'on_the_line', how: 'phone', only: me }); ev('line', { npc: 'voss', text: s.clues.short ? 'you_counted' : s.hungUp ? 'now_there_is' : 'on_the_line', how: 'wall', except: me, caption: 'It stops. A man is talking, low, on the other side of this wall.' }); ev('bolt', H(21.5, 9)); ev('line', { text: 'Somewhere inside the wall, a bolt slides back.' }); }
        else if (has(s, 'answered')) ev('line', { npc: 'voss', text: 'not_again', how: 'phone', only: me });
        else { const listens = s.doors.room13; if (listens) { s.hungUp = true; ev('line', { npc: 'voss', text: 'nobody_there', how: 'phone', only: me }); } else ev('line', { text: 'It rings, and rings. Nobody picks up.', only: me }); if (!s.deadLine) { s.deadLine = true; ev('line', { npc: 'dolores', text: 'dead_line', delay: listens ? 5 : 0 }); } } // he picks up, hears an empty room through his wall, and says so: somebody has to stand there // she only objects to one of them
      } else ev('line', { text: 'It rings, and rings. Nobody picks up.', only: me });
      return done();
    }
    // Step 2: tape, register, key rack. The register is behind the counter: somebody else has to keep Dolores talking.
    case 'playTape': { if (!s.power) return no('dead'); if (!near('tape')) return no('too far'); s.tapeAt = now; ev('tape', { seconds: TUNE.tapeSeconds }); return done(); }
    case 'talk': { if (!['dolores', 'voss'].includes(a.npc)) return no('nobody there'); if (!near(a.npc)) return no('too far'); if (a.npc === 'voss' && !s.doors.wardrobe) return no('only a voice'); s.talking[me] = a.npc; ev('talk', { npc: a.npc, by: me }); return done(); }
    case 'endTalk': { delete s.talking[me]; return done(); }
    case 'read': {
      if (a.id === 'ledger') { if (s.items.ledger !== me) return no('you are not carrying it'); ev('document', { id: 'ledger', to: me }); return done(); } // the prize can be read, anywhere
      const need = { register: 'register', keyrack: 'keyrack', housekeeping: 'housekeeping', wall: 'wall', iceLabel: 'key11', cord: 'cord' }[a.id]; if (!need) return no('nothing to read'); if (!near(need)) return no('too far');
      if (a.id === 'register' && s.doors.wardrobe && !s.readFreely) { s.readFreely = true; ev('line', { npc: 'dolores', text: 'read_it_then', before: 'drawer', delay: 1.6 }); } // her brother is found. She has nothing left to guard
      if (a.id === 'register' && !s.doors.wardrobe && !Object.entries(s.talking).some(([q, n]) => n === 'dolores' && q !== me)) { ev('line', { npc: 'dolores', text: 'dolores_guards_register' }); return no('Dolores is watching the book'); }
      if (a.id === 'cord' && !(s.doors.room13 && s.features.phones)) return no('nothing to read');
      if (a.id === 'wall' && !s.doors.wardrobe) return no('cannot see it');
      const first = a.id === 'wall' && !s.clues.wall; clue(a.id === 'housekeeping' ? 'log' : a.id === 'iceLabel' ? 'ice' : a.id);
      ev('document', { id: a.id, to: me, pages: a.id === 'register' && has(s, 'voss') ? s.secret.books.map(({ day, written }) => ({ day, written })) : a.id === 'wall' ? [1, 2, 0].map((i) => s.secret.books[i]).map(({ day, banked }) => ({ day, banked })) /* he pinned them up as he found them. Her register is in date order */ : undefined }); if (first) ev('line', { npc: 'voss', text: 'where_he_wrote_it' }); return done();
    }
    // Show a clue to a character. This, not chat, is what moves the story, so the model can never give a door away.
    case 'show': {
      if (!['dolores', 'voss'].includes(a.npc)) return no('nobody there'); if (!near(a.npc)) return no('too far'); if (!has(s, a.clue)) return no('you do not have that');
      if (a.npc === 'dolores') {
        const old = ['tape', 'register', 'keyrack'].includes(a.clue) ? s.shown?.[a.clue] : a.clue === 'log' ? s.items.key13 : false;
        if (old) ev('line', { npc: 'dolores', text: 'seen_that' });
        else if (s.doors['office-corridor'] && ['tape', 'register', 'keyrack'].includes(a.clue)) ev('line', { npc: 'dolores', text: 'already_through' });
        else if (['tape', 'register', 'keyrack'].includes(a.clue)) { (s.shown ||= {})[a.clue] = true; if (Object.keys(s.shown).filter((k) => k !== 'log').length >= 2 && !s.doors['office-corridor']) { ev('lieDead', { npc: 'dolores', id: 'left_tuesday' }); open('office-corridor'); } else ev('line', { npc: 'dolores', text: 'one_is_not_enough' }); }
        else if (a.clue === 'log') { if (s.doors['office-corridor']) { ev('lieDead', { npc: 'dolores', id: 'pipes_in_the_ice_room' }); s.items.key13 = me; s.lastProgress = now; ev('item', { id: 'key13', by: me }); } }
        else ev('line', { npc: 'dolores', text: { voss: 'on_voss', wall: 'on_slips', empty13: 'on_empty13', short: 'on_short', ice: 'on_ice', answered: s.doors.wardrobe ? 'on_voss' : 'on_answered', cord: 'on_cord' }[a.clue] || 'means_nothing' });
      } else ev('line', { npc: 'voss', text: { wall: 'voss_on_slips', register: 'voss_on_register', log: 'voss_on_log', tape: 'voss_on_tape' }[s.ledger ? 'done' : a.clue] || (s.ledger && 'voss_after_safe') || 'voss_shrug' });
      return done();
    }
    // Step 3: the key is in the ice. Thawing takes the corridor's power for as long as somebody holds the switch.
    case 'take': { if (a.id !== 'key11') return no('nothing there'); if (!near('key11')) return no('too far'); if (s.items.key11) return no('gone'); if (s.thaw < 1) return no('still frozen'); s.items.key11 = me; s.lastProgress = now; ev('item', { id: 'key11', by: me }); return done(); }
    case 'useDoor': {
      const d = a.id; if (['room10', 'room12'].includes(d)) return no('nobody answers. Locked'); if (['hatchIce', 'hatch12'].includes(d)) return no('screwed shut'); if (d === 'fire-exit') return no('chained from the outside'); if (!Object.hasOwn(s.doors, d)) return no('no such door'); if (s.doors[d] && d !== 'grate') return no('open');
      if (d === 'room11') { if (!s.items.key11) return no('locked'); open(d); return done(); }
      if (d === 'room13') { if (!s.items.key13) return no('locked'); open(d); clue('empty13'); ev('line', { npc: 'voss', text: 'wrong_wall', muffled: true }); return done(); }
      if (['laundry', 'hatch13', 'hatchLaundry'].includes(d)) { if (!s.ownerHere) return no('locked'); open(d); return done(); }
      if (d === 'wardrobe' && !has(s, 'short')) ev('line', { text: s.tried11 ? 'Locked from the other side.' : 'Locked from the other side. In there, somebody stops breathing.' }), s.tried11 = true; // Room 11 has to pay for the key it cost
      return no({ 'office-corridor': 'Dolores has the buzzer', front: s.ownerHere ? 'the owner is out there' : 'chained', wardrobe: 'the back panel gives a little, then stops', grate: 'it needs holding', gate: 'two cranks' }[d] || 'locked');
    }
    // Step 6: count the carpet, one person in each room.
    case 'count': {
      if (!p || !Object.hasOwn(inRoom, a.room) || !within(p, inRoom[a.room])) return no('not in that room'); s.counts[a.room] = { by: me, n: a.n }; ev('count', { room: a.room, n: a.n, by: me }); if (a.n === SQUARES.room11 - SQUARES.decoy13) ev('line', { text: 'That is the difference. Note this room, wall to wall.' }); const x = s.counts.room11, y = s.counts.decoy13;
      if (x && y && x.by !== y.by && x.n === SQUARES.room11 && y.n === SQUARES.decoy13 && !s.clues.short) { clue('short'); ev('line', { npc: 'voss', text: 'part_they_let_you_see', muffled: true }); }
      else if (x && y && x.by === y.by && x.n === SQUARES.room11 && y.n === SQUARES.decoy13 && !s.clues.short) ev('line', { text: 'Both numbers are yours. Stay here, and have somebody else count the other room.', only: me }); // a newcomer stood here for three minutes with the right answer
      return done(); // confirms it, never gives it away
    }
    // Steps 8 and 9
    case 'safe': {
      if (!near('safe')) return no('too far'); if (s.ledger) return no('open'); if (String(a.code) !== s.secret.code.join('')) { ev('safeWrong', { by: me }); return done(); }
      if (!has(s, 'wall') || !has(s, 'register')) { ev('safeWrong', { by: me }); return done(); } // no lucky guesses past the story
      s.ledger = 'held'; s.items.ledger = me; s.ownerAt = now + TUNE.ownerDelay; s.lastProgress = now; ev('safeOpen', { by: me }); ev('item', { id: 'ledger', by: me }); ev('line', { npc: 'dolores', text: 'ledger_out' }); return done();
    }
    case 'burnLedger': { if (s.items.ledger !== me || !(near('dolores') || (s.doors.gate && near('car')))) return no('not here'); s.ledger = 'burned'; delete s.items.ledger; ev('ledgerBurned', { by: me }); return done(); }
    // Step 12: the car. Everyone still in the game has to say the same thing.
    case 'vote': {
      if (!s.doors.gate || !near('car')) return no('not yet'); if (!['voss', 'dolores', 'nobody'].includes(a.seat)) return no('who?'); s.votes[me] = a.seat; ev('vote', { by: me, seat: a.seat }); if (s.players.some((q) => !s.votes[q])) ev('line', { text: 'One of you has chosen. Everybody has to, and it has to be the same.' });
      const v = s.players.map((q) => s.votes[q]); if (v.every((x) => x && x === v[0])) { s.over = { won: true, seat: v[0], ledger: s.ledger, ending: `${v[0]}_${s.ledger}`, seconds: Math.round(now - s.began) }; ev('end', s.over); } else if (v.every(Boolean)) ev('line', { text: 'You do not agree. One car, one seat. Say why, out loud.' }); return done();
    }
    default: return no('unknown action');
  }
}

// pos: the same positions act() gets. Without it the owner walks his round and sees nobody.
export function tick(s, now, { pos = {} } = {}) {
  const events = [], ev = (type, d = {}) => events.push({ type, ...d }), dt = Math.max(0, now - s.last); const hurry = (left) => { s.t0 = Math.min(s.t0, now - MINUTES * 60 + left); ev('hurry', { left: Math.round(Math.max(0, MINUTES * 60 - (now - s.t0))) }); }; s.last = now; if (s.over) return { ok: true, events };
  if (s.tapeAt !== null && now - s.tapeAt >= TUNE.tapeSeconds) { s.tapeAt = null; if (!s.clues.tape) { s.clues.tape = { by: null, at: now }; s.lastProgress = now; ev('clue', { id: 'tape' }); } } // heard when it ends, not when it starts
  if (!s.items.key11) { const before = s.thaw; s.thaw = Math.min(1, Math.max(0, s.thaw + (holder(s, 'thaw').length ? dt / TUNE.thawSeconds : -dt * TUNE.refreeze / TUNE.thawSeconds))); if (before < 1 && s.thaw >= 1) ev('thawed');
    // With the machine off it is quiet for the first time. Whoever holds the switch hears Dolores explain a noise; everybody else hears the noise. Only talking puts the two together.
    const at = holder(s, 'thaw')[0]; if (at && !s.cough && s.thaw >= 0.3) { s.cough = 1; ev('line', { npc: 'dolores', text: 'only_pipes', only: at }); } if (at && s.cough === 1 && s.thaw >= 0.6) { s.cough = 2; ev('cough', { ...H(25, 5.6), except: at }); ev('line', { text: 'The ice machine has stopped humming. In the quiet, down by thirteen, somebody coughs.', except: at }); } }
  if (s.drum > 0) { if (holder(s, 'dryer').length) s.drum = TUNE.drumSeconds; else { s.drum = Math.max(0, s.drum - dt); if (!s.drum) ev('drum', { on: false }); } }
  if (s.ownerAt !== null && !s.ownerHere && now >= s.ownerAt) { s.ownerHere = true; s.ownerSince = now; s.lastProgress = now; ev('ownerArrives'); if (s.features.owner) hurry(TUNE.homeMinutes); /* Dolores says fifteen minutes out loud, so it is fifteen */ ev('line', { npc: 'dolores', text: 'back_way', delay: 2 }); }
  if (s.features.owner && s.ownerHere && !s.doors.gate) {
    if (!s.warned && now - s.ownerSince >= TUNE.ownerInside - 20) { s.warned = true; ev('line', { npc: 'dolores', text: 'his_key' }); }
    const o = ownerPos(s, now); if (o && o.area !== s.ownerIn) { const from = s.ownerIn; s.ownerIn = o.area; ev('ownerIn', { area: o.area }); const t = { office: 'The chain comes off the front door. He is inside.', corridor: from === 'office' && 'A torch comes round the corridor door. Keep out of the light.', laundry: 'The torch swings into the laundry and goes along the machines.', room11: 'He steps into Eleven. Somebody has pulled the wardrobe to, from the inside.' }[o.area]; if (t) ev('line', { text: t }); }
    if (o && !s.doors.laundry && Math.hypot(o.x + 27, o.z - 2.95) < 0.6) { s.doors.laundry = true; ev('door', { id: 'laundry', open: true, by: 'owner' }); }
    for (const q of s.players) if (ownerSees(o, pos[q]) && !(now - s.seen[q] < TUNE.seenAgain)) { s.seen[q] = now; s.t0 -= TUNE.seenCost; ev('seen', { player: q, cost: TUNE.seenCost }); ev('line', { text: 'The torch finds you. Get behind him, or put a wall between you.', only: q }); }
  }
  if (s.ownerHere && !s.outside && s.players.every((q) => pos[q] && areaOf(pos[q]) === 'lot')) { s.outside = true; s.lastProgress = now; ev('line', { text: 'Out in the rain. The gate is chained, and the chain runs to a red wheel at each end of the pool.' }); }
  if (!s.doors.gate && s.ownerHere) { const a = holder(s, 'crankA')[0], b = holder(s, 'crankB')[0]; if (a && b && a !== b && !s.cranking) { s.cranking = true; ev('line', { text: 'The gate grinds along its rail. Keep turning.' }); } if (!(a && b) && !s.features.owner) s.cranking = false;
    // The ratchet keeps what you have if both let go. One person alone cannot carry the weight, and it slips.
    s.crank = a && b && a !== b ? s.crank + dt : !a && !b && s.features.owner ? s.crank : Math.max(0, s.crank - dt * (s.features.owner ? 1 : 2));
    if (s.features.owner && s.cranking) { if (s.yardAt === null) s.yardAt = now; const ph = yardPhase(s, now);
      if (ph !== s.yardWas) { s.yardWas = ph; if (ph === 'coming') { s.yardHeard = false; ev('yard', { phase: ph }); if (a) ev('line', { text: 'A torch, at the corner behind the far crank. They cannot see it from there.', only: a }); } if (ph === 'listening') ev('yard', { phase: ph }); if (ph === 'clear') { ev('yard', { phase: ph }); ev('line', { text: s.yardHeard ? 'He goes back in, faster than he came.' : 'He heard rain, and nothing else. The torch goes back in.' }); } }
      const into = (now - s.yardAt) % YARD.every - YARD.listens; if (ph === 'listening' && into > 0.6 && (a || b) && !s.yardHeard) { s.yardHeard = true; s.t0 -= TUNE.seenCost; s.crank = Math.max(0, s.crank - TUNE.slip); ev('seen', { player: b || a, cost: TUNE.seenCost, how: 'chain' }); ev('line', { text: 'He hears the chain. The gate slips back. Let go when he listens, both of you.' }); } }
    if (s.crank >= (s.features.owner ? TUNE.gateSeconds : TUNE.crankSeconds)) { s.doors.gate = true; s.lastProgress = now; ev('door', { id: 'gate', open: true }); if (s.features.owner) { hurry(TUNE.lastMinutes); ev('line', { text: 'The gate screams along its rail. Inside, the torch stops. Then it starts to run.' }); } ev('atTheCar'); ev('line', { text: 'Two people come round the side of the motel under one umbrella.' }); ev('line', { npc: 'voss', text: s.ledger === 'burned' ? 'voss_at_car_burned' : 'voss_at_car' }); ev('line', { npc: 'dolores', text: 'dolores_at_car' }); } }
  if (s.features.owner && s.doors.gate && !s.atCorner && ownerOutside(s, now)) { s.atCorner = true; ev('line', { text: 'A torch comes round the end of the building.' }); }
  if (now - s.t0 >= MINUTES * 60) { s.over = { won: false, ending: 'owner', found: Object.keys(s.clues), seconds: Math.round(now - s.began) }; ev('end', s.over); }
  return { ok: true, events };
}

// If somebody disconnects their hands come off everything, and votes only wait for the people still here.
export function leave(s, me) { delete s.holds[me]; delete s.talking[me]; delete s.votes[me]; for (const k of ['key11', 'key13', 'ledger']) if (s.items[k] === me) s.items[k] = s.players.find((q) => q !== me) || null; s.players = s.players.filter((q) => q !== me); if (!holder(s, 'grate').length) s.doors.grate = false; }
export function rejoin(s, me) { if (!s.players.includes(me)) s.players.push(me); }

// One line for the screen. Never the whole list.
export function goal(s) {
  if (s.over) return ''; if (!s.power) return 'Get the lights back'; if (!s.clues.tape) return 'Somebody left a message'; if (!s.doors['office-corridor']) return 'Dolores says he left on Tuesday'; if (!s.items.key11) return s.clues.ice ? 'There is a key in the ice' : s.clues.keyrack ? 'Keys 11 and 13 are not on the rack' : 'Room 13 is down that corridor, and locked'; if (!s.items.key13) return s.clues.log ? 'Dolores signs for two towels a night. Who for?' : 'Find out who has been in 13';
  if (!s.doors.room13) return 'Open Room 13'; if (s.features.phones && !s.clues.answered && (!s.clues.short || s.bolted)) return s.clues.cord ? 'Where does the phone cord go?' : s.bolted ? 'It is bolted from the inside' : 'Thirteen is empty. Look again'; if (!s.clues.short) return 'Rooms 11 and 13 should be twins. Are they?'; if (!s.doors.wardrobe) return 'Thirteen is four metres short'; if (!s.ledger) return 'He did his sums on the wall'; if (!s.ownerHere) return 'Two people want that ledger'; if (!s.doors.gate) return s.outside ? 'The gate winds open from both ends of the pool' : s.noise && !s.grateLifted && s.drum <= 0 ? 'Get out the back, under some other noise' : s.ledger === 'held' ? 'Get out the back, with the ledger or without it' : 'Get out the back'; return 'Who gets the seat';
}
// After four quiet minutes, a nudge a character or the room can deliver. Null while the team is moving.
export function nudge(s, now) { const q = now - s.lastProgress; if (s.over || q < 240) return null; return { goal: goal(s), strength: q > 420 ? 'plain' : 'gentle' }; }

// What each character may say right now. Give the model only this. A dead lie never comes back.
export function npcBrief(s) {
  const shown = Object.keys(s.shown || {}).filter((k) => k !== 'log').length;
  const d = !s.doors['office-corridor'] ? { lie: 'left_tuesday', admits: [] } : !s.items.key13 ? { lie: 'pipes_in_the_ice_room', admits: ['someone_is_here'] } : !s.doors.wardrobe ? { lie: 'thirteen_is_storage', admits: ['someone_is_here', 'takes_food'] } : !s.ledger ? { lie: 'no_second_books', admits: ['someone_is_here', 'takes_food', 'brother'] } : { lie: null, admits: ['someone_is_here', 'takes_food', 'brother', 'signed_the_books', 'wants_it_burned'] };
  const v = !s.doors['office-corridor'] ? null : !s.clues.short ? { voiceOnly: true, lie: 'held_by_the_owner', admits: [] } : !s.doors.wardrobe ? { voiceOnly: true, lie: null, admits: ['auditor', 'two_catches'] } : { voiceOnly: false, lie: s.ledger ? null : 'dolores_sold_me_out', admits: ['auditor', 'brother', 'the_wall', ...(s.ledger ? ['dolores_protected_me'] : [])] };
  return { dolores: { ...d, evidenceShown: shown }, voss: v };
}
export function publicState(s) { const { secret, ...rest } = s; return { ...rest, goal: goal(s) }; } // the code and the books never leave the server
