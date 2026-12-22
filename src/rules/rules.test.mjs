// node src/rules/rules.test.mjs
import assert from 'node:assert/strict';
import { createGame, act, tick, leave, goal, nudge, npcBrief, publicState, SPOTS, TUNE, MINUTES } from './rules.js';
import * as story from './story.js';
let passed = 0; const test = (n, f) => { f(); passed++; console.log('ok  ' + n); };
const at = (id) => ({ x: SPOTS[id].x, z: SPOTS[id].z }), room = { room11: { x: 4 - 18, z: 7.4 - 9 }, decoy13: { x: 4 - 25, z: 7.4 - 7 } };

function table(n, seed = 7) {
  const P = Array.from({ length: n }, (_, i) => 'p' + (i + 1)), w = { now: 0, pos: Object.fromEntries(P.map((p) => [p, { x: 0, z: 3 }])), s: null, log: [] }; w.s = createGame(P, { now: 0, seed });
  w.go = (p, spot) => { w.pos[p] = typeof spot === 'string' ? at(spot) : spot; }; w.do = (p, a) => { const r = act(w.s, p, a, w); w.log.push(...r.events); return r; };
  w.wait = (sec) => { for (let i = 0; i < sec * 4; i++) { w.now += 0.25; w.log.push(...tick(w.s, w.now).events); } }; w.ok = (p, a) => { const r = w.do(p, a); assert.ok(r.ok, `${p} ${JSON.stringify(a)}: ${JSON.stringify(r.why)}`); return r; }; w.had = (t) => w.log.some((e) => e.type === t); return w;
}
const steps = {
  power(w, a = 'p1', b = 'p2') { w.go(a, 'lid'); w.ok(a, { type: 'hold', id: 'lid' }); w.go(b, 'switches'); for (const n of [3, 1, 4, 2]) w.ok(b, { type: 'switch', n }); w.ok(a, { type: 'release' }); },
  dolores(w, a = 'p1', b = 'p2') { w.go(a, 'tape'); w.ok(a, { type: 'playTape' }); w.wait(TUNE.tapeSeconds + 1); w.go(a, 'dolores'); w.ok(a, { type: 'talk', npc: 'dolores' }); w.go(b, 'register'); w.ok(b, { type: 'read', id: 'register' }); w.ok(a, { type: 'show', npc: 'dolores', clue: 'tape' }); assert.equal(w.s.doors['office-corridor'], false); w.ok(a, { type: 'show', npc: 'dolores', clue: 'register' }); w.ok(a, { type: 'endTalk' }); },
  ice(w, a = 'p1', b = 'p2') { w.go(a, 'thaw'); w.ok(a, { type: 'hold', id: 'thaw' }); w.go(b, 'key11'); w.wait(TUNE.thawSeconds + 1); w.ok(b, { type: 'take', id: 'key11' }); w.ok(a, { type: 'release' }); },
  key13(w, a = 'p1', b = 'p2') { w.go(b, 'housekeeping'); w.ok(b, { type: 'read', id: 'housekeeping' }); w.go(a, 'dolores'); w.ok(a, { type: 'show', npc: 'dolores', clue: 'log' }); w.ok(b, { type: 'useDoor', id: 'room11' }); w.ok(a, { type: 'useDoor', id: 'room13' }); },
  count(w, a = 'p1', b = 'p2') { w.go(a, room.room11); w.go(b, room.decoy13); w.ok(a, { type: 'count', room: 'room11', n: 14 }); w.ok(b, { type: 'count', room: 'decoy13', n: 6 }); },
  reveal(w, a = 'p1', b = 'p2') { w.go(a, 'catchLeft'); w.go(b, 'catchRight'); w.ok(a, { type: 'hold', id: 'catchLeft' }); w.now += 0.5; w.ok(b, { type: 'hold', id: 'catchRight' }); w.ok(a, { type: 'release' }); w.ok(b, { type: 'release' }); },
  safe(w, a = 'p1', b = 'p2') { w.go(a, 'wall'); const banked = w.ok(a, { type: 'read', id: 'wall' }).events.find((e) => e.type === 'document').pages; const c = w.s.players.find((p) => p !== b && p !== a) || a; w.go(c, 'dolores'); w.ok(c, { type: 'talk', npc: 'dolores' }); w.go(b, 'register'); const written = w.ok(b, { type: 'read', id: 'register' }).events.find((e) => e.type === 'document').pages; const code = banked.map((x, i) => { assert.equal(x.day, written[i].day); return (written[i].written - x.banked) / 1000; }).join(''); w.go(b, 'safe'); w.ok(b, { type: 'safe', code }); assert.equal(w.s.ledger, 'held'); },
  out(w, a = 'p1', b = 'p2') { w.wait(TUNE.ownerDelay + 1); assert.ok(w.had('ownerArrives')); w.go(a, 'grate'); w.ok(a, { type: 'hold', id: 'grate' }); assert.ok(w.s.doors.grate); w.go(b, { x: SPOTS.grate.x, z: SPOTS.grate.z - 1 }); assert.ok(!w.do(b, { type: 'hold', id: 'grate' }).ok); w.ok(a, { type: 'release' }); w.ok(b, { type: 'hold', id: 'grate' }); w.ok(b, { type: 'release' }); w.go(a, 'crankA'); w.go(b, 'crankB'); w.ok(a, { type: 'hold', id: 'crankA' }); w.ok(b, { type: 'hold', id: 'crankB' }); w.wait(TUNE.crankSeconds + 1); assert.ok(w.s.doors.gate); w.ok(a, { type: 'release' }); w.ok(b, { type: 'release' }); },
  car(w, seat = 'voss') { for (const p of w.s.players) { w.go(p, 'car'); w.ok(p, { type: 'vote', seat }); } },
};
const upTo = (w, last) => { for (const k of Object.keys(steps)) { steps[k](w); if (k === last) break; } return w; };

for (const n of [2, 3, 4]) test(`${n} players can finish`, () => { const w = upTo(table(n, n * 11), 'car'); assert.equal(w.s.over.won, true); assert.equal(w.s.over.ending, 'voss_held'); assert.equal(w.log.filter((e) => e.type === 'reveal').length, 1); });
test('200 seeds: code is always three single digits and always solvable', () => { const seen = new Set(); for (let i = 1; i <= 200; i++) { const w = upTo(table(2, i * 7919), 'safe'); seen.add(w.s.secret.code.join('')); assert.match(w.s.secret.code.join(''), /^[2-8]{3}$/); } assert.ok(seen.size > 100); });
test('one player cannot pass any two-person step', () => {
  let w = table(2); w.go('p1', 'lid'); w.ok('p1', { type: 'hold', id: 'lid' }); assert.ok(!w.do('p1', { type: 'switch', n: 3 }).ok);
  w = upTo(table(2), 'power'); w.go('p1', 'dolores'); w.do('p1', { type: 'talk', npc: 'dolores' }); w.go('p1', 'register'); assert.ok(!w.do('p1', { type: 'read', id: 'register' }).ok);
  w = upTo(table(2), 'dolores'); w.go('p1', 'thaw'); w.ok('p1', { type: 'hold', id: 'thaw' }); w.wait(30); w.ok('p1', { type: 'release' }); w.wait(12); w.go('p1', 'key11'); assert.equal(w.do('p1', { type: 'take', id: 'key11' }).why, 'still frozen');
  w = upTo(table(2), 'key13'); w.go('p1', room.room11); w.do('p1', { type: 'count', room: 'room11', n: 14 }); w.go('p1', room.decoy13); w.do('p1', { type: 'count', room: 'decoy13', n: 6 }); assert.ok(!w.s.clues.short);
  w = upTo(table(2), 'count'); w.go('p1', 'catchLeft'); w.do('p1', { type: 'hold', id: 'catchLeft' }); w.do('p1', { type: 'release' }); w.go('p1', 'catchRight'); w.do('p1', { type: 'hold', id: 'catchRight' }); assert.ok(!w.s.doors.wardrobe);
  w = upTo(table(2), 'safe'); w.wait(30); w.go('p1', 'crankA'); w.ok('p1', { type: 'hold', id: 'crankA' }); w.wait(20); assert.ok(!w.s.doors.gate);
});
test('catches pulled too far apart do nothing', () => { const w = upTo(table(2), 'count'); w.go('p1', 'catchLeft'); w.go('p2', 'catchRight'); w.do('p1', { type: 'hold', id: 'catchLeft' }); w.now += 3; w.do('p2', { type: 'hold', id: 'catchRight' }); assert.ok(!w.s.doors.wardrobe); });
test('the tape only counts once it has finished', () => { const w = upTo(table(2), 'power'); w.go('p1', 'tape'); w.ok('p1', { type: 'playTape' }); w.wait(5); assert.ok(!w.s.clues.tape); w.wait(12); assert.ok(w.s.clues.tape); });
test('seeing the empty 13 does not kill the first lie, and a dead lie stays dead', () => { const w = upTo(table(2), 'power'); assert.equal(npcBrief(w.s).dolores.lie, 'left_tuesday'); steps.dolores(w); assert.notEqual(npcBrief(w.s).dolores.lie, 'left_tuesday'); const seen = []; for (const k of ['ice', 'key13', 'count', 'reveal', 'safe']) { steps[k](w); seen.push(npcBrief(w.s).dolores.lie); } assert.ok(!seen.includes('left_tuesday')); });
test('nobody hears about the brother before the wardrobe opens', () => { const w = table(2); for (const k of ['power', 'dolores', 'ice', 'key13', 'count']) { steps[k](w); assert.ok(!JSON.stringify(npcBrief(w.s)).includes('"brother"')); } steps.reveal(w); assert.ok(npcBrief(w.s).voss.admits.includes('brother')); });
test('knowing the code is not enough', () => { const w = upTo(table(2), 'power'); w.go('p1', 'safe'); w.do('p1', { type: 'safe', code: w.s.secret.code.join('') }); assert.equal(w.s.ledger, null); });
test('clients never receive the code or the books', () => { const t = JSON.stringify(publicState(table(2).s)); assert.ok(!t.includes('secret') && !t.includes('banked')); });
test('you cannot act from across the building', () => { const w = table(2); w.go('p1', { x: 5, z: 4 }); assert.equal(w.do('p1', { type: 'hold', id: 'lid' }).why, 'too far'); });
test('a wrong switch trips and resets', () => { const w = table(2); w.go('p1', 'lid'); w.ok('p1', { type: 'hold', id: 'lid' }); w.go('p2', 'switches'); w.do('p2', { type: 'switch', n: 3 }); w.do('p2', { type: 'switch', n: 2 }); assert.ok(w.had('trip')); for (const n of [3, 1, 4, 2]) w.do('p2', { type: 'switch', n }); assert.ok(w.s.power); });
test('a player leaving with the key passes it on, and the rest can finish', () => { const w = upTo(table(3), 'ice'); assert.equal(w.s.items.key11, 'p2'); leave(w.s, 'p2'); assert.ok(['p1', 'p3'].includes(w.s.items.key11)); for (const k of ['key13', 'count', 'reveal', 'safe', 'out']) steps[k](w, 'p1', 'p3'); steps.car(w, 'nobody'); assert.ok(w.s.over.won); });
test('the vote has to be unanimous, and the endings differ', () => { const w = upTo(table(2), 'out'); w.go('p1', 'car'); w.go('p2', 'car'); w.do('p1', { type: 'vote', seat: 'voss' }); w.do('p2', { type: 'vote', seat: 'dolores' }); assert.equal(w.s.over, null); w.do('p1', { type: 'vote', seat: 'dolores' }); assert.equal(w.s.over.ending, 'dolores_held'); });
test('burning the ledger changes the ending', () => { const w = upTo(table(2), 'safe'); w.go('p2', 'dolores'); w.ok('p2', { type: 'burnLedger' }); steps.out(w); steps.car(w); assert.equal(w.s.over.ending, 'voss_burned'); });
test('time runs out into a real ending', () => { const w = upTo(table(2), 'power'); w.wait(MINUTES * 60); assert.equal(w.s.over.won, false); assert.equal(w.s.over.ending, 'owner'); });
test('one goal at a time, and a nudge only when stuck', () => { const w = table(2); assert.equal(goal(w.s), 'Get the lights back'); assert.equal(nudge(w.s, 100), null); assert.equal(nudge(w.s, 300).strength, 'gentle'); assert.equal(nudge(w.s, 500).strength, 'plain'); });
test('every id the rules can send has words, and no line is said twice while there is a choice', () => {
  const w = table(2); w.go('p1', 'register'); w.do('p1', { type: 'read', id: 'register' }); for (const k of Object.keys(steps)) { const g = goal(w.s); if (g) assert.ok(k === 'out' || story.nudges[g], 'no nudge for: ' + g); for (const n of ['dolores', 'voss']) { const b = npcBrief(w.s)[n]; if (b?.lie) assert.ok(story.lies[n][b.lie], n + ' ' + b.lie); if (b) assert.ok(story.scripted(n, w.s)); } steps[k](w); }
  for (const e of w.log) { if (e.type === 'lieDead') assert.ok(story.lies[e.npc][e.id], e.id); if (e.type === 'line' && e.npc) assert.ok(story.lines[e.text], e.text); }
  for (const seat of ['voss', 'dolores', 'nobody']) for (const l of ['held', 'burned']) assert.equal(story.endings[`${seat}_${l}`].length, 2); assert.ok(story.endings.owner);
  const s = table(2).s, said = []; for (let i = 0; i < 3; i++) said.push(story.scripted('dolores', s, { said })); assert.equal(new Set(said).size, 3);
});
test('prompts never carry a secret early, and never the code', () => {
  const w = table(2); for (const k of ['power', 'dolores', 'ice', 'key13', 'count', 'reveal', 'safe']) { const d = story.promptFor('dolores', w.s), v = story.promptFor('voss', w.s); for (const t of [d, v]) if (t && !w.s.doors.wardrobe) assert.ok(!/brother|sister|second set of books, hid|signed the owner/i.test(t), k + ': ' + t); if (d && !w.s.ledger) assert.ok(!/signed the owner|burned/i.test(d), k); assert.ok(!(d + v).includes(w.s.secret.code.join(''))); steps[k](w); }
  assert.ok(/brother/.test(story.promptFor('dolores', w.s))); assert.equal(story.promptFor('voss', table(2).s), null);
});
test('prompts on screen do not spoil the wardrobe or the count', () => { const w = table(2); for (const k of ['power', 'dolores', 'ice']) { steps[k](w); assert.equal(story.spotLabel('catchLeft', w.s), null); assert.equal(story.spotLabel('count', w.s), null); } steps.key13(w); assert.ok(story.spotLabel('count', w.s)); assert.equal(story.spotLabel('catchLeft', w.s), null); steps.count(w); assert.ok(story.spotLabel('catchLeft', w.s)); });
test('Dolores never opens with the same line in two acts', () => { const w = table(2), seen = []; for (const k of ['power', 'dolores', 'key13x', 'reveal']) { if (k === 'key13x') { steps.ice(w); steps.key13(w); } else { if (k === 'reveal') steps.count(w); steps[k](w); } seen.push(story.opening('dolores', w.s)); } assert.equal(new Set(seen).size, 4); });
test('the cards give nobody the whole answer, and nobody the brother', () => { const c = Object.values(story.cards); for (const t of c) { assert.ok(!/brother|sister/i.test(t)); assert.ok(!(/\b3\b/.test(t) && /\b4\b/.test(t))); } });
console.log(`\n${passed} passed`);
