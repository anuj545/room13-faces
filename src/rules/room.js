// One running game, with the words chosen. The network server and the practice page both use this, so everybody hears the same line.
//   const room = createRoom(['a', 'b'], { now, seed });            const out = room.act('a', { type: 'hold', id: 'lid' }, now, pos)   // { ok, why, events }
//   const events = room.tick(now, pos)                              for (const e of events) for (const p of players) send(p, forPlayer(e, p))
// On top of the rules' own events there are two kinds with words in them:
//   { type: 'say', npc, text, how, before, delay, caption, only, except }     a character speaks. how: room, wall, phone, rain
//   { type: 'note', text, only }                                              the room itself, one line on the screen
import { act, createGame, leave, publicState, rejoin, tick } from './rules.js';
import * as story from './story.js';

export function createRoom(players, { now = 0, seed, ...features } = {}) {
  const s = createGame(players, { now, seed, phones: true, dryer: true, owner: true, ...features }), said = { dolores: [], voss: [] }; let nudged = '';
  const pick = (npc, list) => { const l = list.find((t) => !said[npc].includes(t)) || list[said[npc].filter((t) => list.includes(t)).length % list.length]; said[npc].push(l); return l; };
  const keep = (npc, l) => { if (l) said[npc].push(l); return l; }, how = () => (s.doors.gate ? 'rain' : 'room');
  function word(events) {
    const out = []; for (const e of events) {
      if (e.type === 'line' && e.npc) { const { type, text, muffled, ...rest } = e; out.push({ ...rest, type: 'say', text: pick(e.npc, story.lines[text]), how: e.how || (muffled ? 'wall' : how()) }); }
      else if (e.type === 'line') out.push({ ...e, type: 'note' });
      else if (e.type === 'lieDead') out.push(e, { type: 'say', npc: e.npc, text: keep(e.npc, story.scripted(e.npc, s, { justDied: e.id, said: said[e.npc] })), how: how() });
      else if (e.type === 'ring') { const { heard, ...rest } = e; out.push(rest); for (const [q, text] of Object.entries(heard)) if (text) out.push({ type: 'note', text, only: q }); }
      else if (e.type === 'tape') out.push({ ...e, lines: story.tape });
      else if (e.type === 'reveal') out.push(e, { type: 'say', npc: 'voss', text: pick('voss', story.firstSight), how: 'room', delay: 3.4 });
      else if (e.type === 'talk') out.push(e, { type: 'say', npc: e.npc, text: keep(e.npc, story.opening(e.npc, s, said[e.npc])), how: how() });
      else if (e.type === 'end') out.push({ ...e, lines: story.endings[e.ending] });
      else out.push(e);
    } return out;
  }
  return {
    game: s, get state() { return publicState(s); }, cards: story.deal(players),
    act(p, a, t, pos) {
      if (a.type === 'ask') { if (s.over || s.talking[p] !== a.npc) return { ok: false, why: 'not talking', events: [] }; return { ok: true, events: [{ type: 'say', npc: a.npc, text: keep(a.npc, a.reply || story.scripted(a.npc, s, { said: said[a.npc] })), how: how(), url: a.url }] }; } // reply and url: set by the server, never by a player
      const r = act(s, p, a, { now: t, pos }); return { ok: r.ok, why: r.why, events: word(r.events) };
    },
    tick(t, pos) { const events = word(tick(s, t, { pos }).events), n = story.nudgeLine(s, t); if (n && n.text !== nudged) { nudged = n.text; events.push(n.who === 'room' ? { type: 'note', text: n.text } : { type: 'say', npc: n.who, text: keep(n.who, n.text), how: n.who === 'voss' && !s.doors.wardrobe ? 'wall' : how() }); } return events; },
    prompt: (npc, name) => story.promptFor(npc, s, { player: name, said: said[npc] }), leave: (p) => leave(s, p), rejoin: (p) => rejoin(s, p),
  };
}
// What one player gets of an event, or null. Whatever only one of them can see or hear never reaches the other's machine: telling is the game.
export function forPlayer(e, p) { if ((e.only && e.only !== p) || e.except === p || (e.type === 'document' && e.to !== p)) return null; const { only, except, ...rest } = e; return only ? { ...rest, private: true } : except ? { ...rest, text: rest.caption ? null : rest.text } : rest; }
