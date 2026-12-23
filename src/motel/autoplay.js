// Walks the whole of play.html from start to finish with the same keys a person has, frame by frame, with real collisions. For tests only.
//   const { autoplay } = await import('/src/motel/autoplay.js'); await autoplay(window.__play, { seat: 2, burn: false, shots: 'run' })
// Finds its own way on a grid, so a prop that blocks a doorway or a spot nobody can reach shows up as a failure with a place and a reason.
export async function autoplay(g, { seat = 2, burn = false, shots = '', until = null } = {}) {
  await g.loaded; g.manual(); const T = [], fail = (m) => { throw Object.assign(new Error(m), { trail: T }); }; let shot = 0;
  const press = (code, key = code) => { dispatchEvent(new KeyboardEvent('keydown', { code, key })); dispatchEvent(new KeyboardEvent('keyup', { code, key })); };
  const step = (dt = 1 / 20) => { g.skip(dt); g.step(dt); }, wait = (sec) => { for (let i = 0; i < sec * 20; i++) step(); }, body = () => g.bodies[g.me].root.position;
  const as = (p) => { if (g.me !== p) press('Tab'); step(); }, snap = async (name) => { if (shots) await g.save(`${shots}${String(shot++).padStart(2, '0')}-${name}.jpg`); };
  const note = (what) => T.push(`${Math.floor(g.now() / 60)}:${String(Math.floor(g.now() % 60)).padStart(2, '0')} ${g.me} ${what}`);
  const free = (x, z) => { const low = g.motel.areaAt(x, z)?.id === 'crawl' || Object.values(g.motel.doors).some((d) => d.kind === 'hatch' && d.open && Math.hypot(d.x - x, d.z - z) < 0.8), q = g.motel.collide({ x, z }, 0.3, low ? 0.9 : 1.7); return Math.hypot(q.x - x, q.z - z) < 0.02; };
  function route(tx, tz, tol) { // breadth first on a 20 cm grid
    const S = 0.2, k = (i, j) => i + ',' + j, a = body(), s = [Math.round(a.x / S), Math.round(a.z / S)], from = new Map([[k(...s), null]]), q = [s];
    while (q.length) { const [i, j] = q.shift(); if (Math.hypot(i * S - tx, j * S - tz) <= tol) { const out = []; let c = k(i, j); while (c) { out.unshift(c.split(',').map((v) => v * S)); c = from.get(c); } return out; }
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = [i + di, j + dj], key = k(...n); if (from.has(key) || Math.abs(n[0] * S - a.x) > 45 || Math.abs(n[1] * S - a.z) > 45 || !free(n[0] * S, n[1] * S)) continue; from.set(key, k(i, j)); q.push(n); } }
    return null;
  }
  function go(tx, tz, tol = 0.5) {
    const path = route(tx, tz, tol); if (!path) fail(`${g.me} cannot walk to ${tx}, ${tz} from ${body().x.toFixed(1)}, ${body().z.toFixed(1)}`); g.keys.add('KeyW'); g.keys.add('ShiftLeft');
    for (const [x, z] of path.slice(1)) { let n = 0; while (Math.hypot(x - body().x, z - body().z) > 0.16) { g.bodies[g.me].yaw = Math.atan2(x - body().x, z - body().z); step(1 / 30); if (n++ > 200) { g.keys.clear(); fail(`${g.me} is stuck at ${body().x.toFixed(2)}, ${body().z.toFixed(2)} on the way to ${tx}, ${tz}`); } } }
    g.keys.clear(); step();
  }
  const spot = (id, tol) => { const s = g.spots[id]; go(4 - s.x, 7.4 - s.z, Math.min(tol ?? 0.8, s.r - 0.15)); };
  function use(re) { step(); const o = g.options(), i = o.findIndex((x) => re.test(x.label)); if (i < 0) fail(`${g.me} at ${body().x.toFixed(1)}, ${body().z.toFixed(1)} is not offered ${re}. Offered: ${o.map((x) => x.label).join(' | ') || 'nothing'}`); g.choose(i); press('KeyE'); step(); note(o[i].label); }
  const digits = (t, enter) => { for (const c of String(t)) press('Digit' + c, c); if (enter) press('Enter'); step(); }, shut = () => { if (!document.getElementById('panel').hidden) press('KeyE'); step(); };
  const door = (id, re = /Try the door|low hatch|connecting/) => { const d = g.motel.doors[id]; go(d.x, d.z, 1.15); use(re); wait(1.2); if (!g.motel.doors[id].open) fail(`${id} did not open`); };
  const show = (clue) => { const i = g.showable().indexOf(clue); if (i < 0) fail('nothing to show: ' + clue); digits(i + 1); wait(3); }, S = () => g.link.state, need = (c, m) => { if (!c) fail(m); }, G = () => g.game;

  await snap('start'); as('p1'); spot('lid', 0.9); use(/breaker lid/); as('p2'); spot('switches', 1.2); for (const n of [3, 1, 4, 2]) { digits(n); wait(0.4); } need(S().power, 'no power'); note('power'); await snap('power'); as('p1'); use(/Let go/);
  as('p2'); spot('tape'); use(/answering/); wait(15); need(S().clues.tape, 'tape'); as('p1'); spot('keyrack'); use(/key rack/); await snap('rack'); shut(); spot('dolores'); use(/Dolores/); await snap('dolores'); as('p2'); spot('register', 0.7); use(/register/); need(S().clues.register, 'register'); await snap('register'); shut();
  as('p1'); show('tape'); show('keyrack'); need(S().doors['office-corridor'], 'corridor door'); use(/Stop talking/); wait(2); go(12, 4.2); await snap('corridor'); spot('key11', 1.1); use(/note on the ice/); await snap('ice'); shut();
  as('p2'); spot('thaw', 0.9); use(/ICE/); wait(21); as('p1'); await snap('thaw'); use(/Take the key/); as('p2'); use(/Let go/); as('p1'); spot('housekeeping', 1.1); use(/log/); await snap('log'); shut(); spot('dolores'); use(/Dolores/); show('log'); need(S().items.key13, 'key 13'); use(/Stop talking/);
  door('room11'); door('room13'); await snap('door13'); go(25, 7, 0.6); await snap('thirteen'); as('p1'); spot('cord', 1.1); use(/cord/); shut(); if (until === 'phone') return done();
  as('p2'); spot('phone', 1.2); digits(G().secret.line13); wait(1); await snap('ring'); need(S().clues.answered, 'nobody answered'); wait(8); as('p1'); go(25, 7, 0.8); use(/Count/); digits(6, true); as('p2'); go(18, 7.5, 0.8); use(/Count/); await snap('count'); digits(14, true); need(S().clues.short, 'not short');
  as('p1'); spot('catchRight', 1.1); await snap('catch'); as('p2'); spot('catchLeft', 1.1); use(/catch/); as('p1'); use(/catch/); need(S().doors.wardrobe, 'wardrobe shut'); note('reveal'); wait(1); await snap('reveal1'); wait(2.5); await snap('reveal2'); wait(5); use(/Let go/); as('p2'); use(/Let go/);
  as('p1'); spot('wall', 1.3); await snap('voss'); use(/slips/); await snap('slips'); shut(); as('p2'); spot('register', 0.7); use(/register/); shut(); wait(3); spot('safe', 0.7); use(/safe/); digits(G().secret.code.join('')); need(S().ledger, 'safe'); await snap('safe');
  if (burn) { spot('dolores'); note('burn'); g.link.send(g.me, { type: 'burnLedger' }); } as('p2'); go(14, 4.2); as('p1'); go(27, 4.4); wait(Math.max(0, G().ownerAt - g.now()) + 1); need(S().ownerHere, 'no owner'); note('headlights');
  as('p1'); door('laundry'); door('hatchLaundry'); as('p2'); go(31, 10, 0.8); go(33, 13, 0.4); as('p1'); spot('dryer', 1.1); await snap('dryer'); use(/dryer/); wait(1); use(/Let go/); as('p2'); await snap('crawl'); spot('grate', 1.1); use(/grate/); need(S().doors.grate, 'grate'); wait(1.5); as('p1'); go(22.4, 15, 0.6); await snap('lot'); spot('grate', 1.4); use(/Hold: lift/);
  as('p2'); use(/Let go/); need(S().doors.grate, 'the grate fell while one hand was still on it'); go(23, 15.5, 0.6); as('p1'); use(/Let go/); // handed over, never dropped
  spot('crankA', 1.2); use(/crank/); as('p2'); spot('crankB', 1.2); await snap('crank'); use(/crank/);
  for (let n = 0; n < 900 && !S().doors.gate; n++) { const o = g.ownerPos(S(), g.now()); if (o && o.area === 'yard' && S().holds.p1) { as('p1'); for (const [x, z, y] of [[28.3, 22, Math.PI / 2]]) { g.bodies.p1.yaw = Math.atan2(40 - x, 18 - z); } if (o.walking) { for (let i = 0; i < 30; i++) step(0.05); } await snap('torch'); for (const p of ['p1', 'p2']) { as(p); use(/Let go/); } } else if (!o && !S().holds.p1 && !S().doors.gate) for (const p of ['p1', 'p2']) { as(p); use(/crank/); } step(0.05); } need(S().doors.gate, 'gate'); as('p2'); await snap('gate'); use(/Let go/); as('p1'); use(/Let go/); spot('car', 2.8); go(24, 20.1, 0.3); g.bodies.p1.yaw = Math.atan2(21.3 - 24, 21.7 - 20.1); wait(0.5); await snap('car'); as('p2'); spot('car', 3);
  digits(seat); as('p1'); digits(seat); need(S().over, 'no ending'); note('ending ' + S().over.ending); await snap('end'); return done();
  function done() { g.manual(false); return { seconds: Math.round(g.now()), trail: T }; }
}
