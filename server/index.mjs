// The game server. One small process: it serves the built page and runs the rooms. No database, no accounts, nothing is stored.
//   npm install && npm run build && npm start          then open http://localhost:8787
// PORT=8787. ROOM13_REPLY=./my-model.mjs plugs in a language model for free conversation: export default async ({ npc, prompt, text, name }) => 'the reply'.
// Without it Dolores and Voss answer from their script. If voice/setup.sh has been run, model replies are spoken too.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { brotliCompress, constants as Z } from 'node:zlib';
import { promisify } from 'node:util';
import { randomBytes, randomInt } from 'node:crypto';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';
import { START } from '../src/motel/office.js';
import { createRoom, forPlayer } from '../src/rules/room.js';

const root = resolve(fileURLToPath(new URL('..', import.meta.url))), dist = join(root, 'dist'), PORT = +(process.env.PORT || 8787), T0 = Date.now(), now = () => ((Date.now() - T0) / 1000) * SPEED, SPEED = +(process.env.ROOM13_SPEED || 1), /* faster only for tests */ log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const reply = process.env.ROOM13_REPLY ? (await import(pathToFileURL(resolve(process.env.ROOM13_REPLY)))).default : null;
let store = null; if (reply && existsSync(join(root, 'voice', 'node_modules'))) try { const v = await import('../voice/voice.mjs'); store = v.createVoiceStore(await v.createVoice()); } catch (e) { log('no live voice:', e.message); }

let BUILD = 'unknown'; try { BUILD = execFileSync('git', ['log', '-1', '--format=%h'], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* not a git checkout */ } // so nobody has to guess which version a link is showing

// --- the page ---
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };
const PACK = new Set(['.html', '.js', '.css', '.json', '.svg', '.glb']), packed = new Map(), squeeze = promisify(brotliCompress); // compressed once, then kept in memory
const pack = (file) => { if (!packed.has(file)) packed.set(file, readFile(file).then((b) => squeeze(b, { params: { [Z.BROTLI_PARAM_QUALITY]: extname(file) === '.glb' ? 5 : 9, [Z.BROTLI_PARAM_SIZE_HINT]: b.length } })).catch((e) => { packed.delete(file); throw e; })); return packed.get(file); };
const http = createServer((req, res) => {
  let path; try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (path.includes('\0')) throw 0; } catch { res.writeHead(400); return res.end('bad address'); } // one bad address must not take the building down either
  if (path === '/healthz') return res.end(JSON.stringify({ ok: true, build: BUILD, rooms: rooms.size, players: [...rooms.values()].reduce((n, r) => n + r.members.size, 0) }));
  if (store && path.startsWith('/v/')) return void store.handle(req, res);
  const file = normalize(join(dist, path === '/' ? 'play.html' : path)); if (!file.startsWith(dist + sep) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); return res.end('not found'); }
  const size = statSync(file).size, head = { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : extname(file) === '.html' ? 'no-cache' : 'public, max-age=3600', 'accept-ranges': 'bytes' };
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''); if (m && +m[1] < size) { const a = +m[1], b = Math.min(size - 1, m[2] ? +m[2] : size - 1); res.writeHead(206, { ...head, 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1 }); return createReadStream(file, { start: a, end: b }).pipe(res); }
  const plain = () => { res.writeHead(200, { ...head, 'content-length': size }); if (req.method === 'HEAD') return res.end(); createReadStream(file).pipe(res); };
  if (PACK.has(extname(file))) { head.vary = 'accept-encoding'; if (/\bbr\b/.test(req.headers['accept-encoding'] || '')) return void pack(file).then((b) => { res.writeHead(200, { ...head, 'content-encoding': 'br', 'content-length': b.length }); res.end(req.method === 'HEAD' ? undefined : b); }, plain); }
  plain();
});

// --- the rooms ---
const rooms = new Map(), LETTERS = 'BCDFGHJKLMNPQRSTVWXZ', newCode = () => { let c; do c = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join(''); while (rooms.has(c)); return c; };
const send = (m, d) => { if (m.ws?.readyState === 1) m.ws.send(JSON.stringify(d)); }, all = (r, d, but) => { const t = JSON.stringify(d); for (const m of r.members.values()) if (m !== but && m.ws?.readyState === 1) m.ws.send(t); };
const people = (r) => [...r.members.values()].map((m) => ({ id: m.id, name: m.name, here: !!m.ws })), lobby = (r) => all(r, { t: 'lobby', code: r.code, host: r.host, players: people(r), started: !!r.room });
const pos = (r) => Object.fromEntries([...r.members.values()].filter((m) => m.at).map((m) => [m.id, { x: 4 - m.at[0], z: 7.4 - m.at[1] }]));
function deliver(r, events) { if (events.length) for (const m of r.members.values()) { const mine = events.map((e) => forPlayer(e, m.id)).filter(Boolean); if (mine.length) send(m, { t: 'ev', now: now(), state: r.room.state, events: mine }); } }
const begin = (r, m) => send(m, { t: 'begin', now: now(), state: r.room.state, you: m.id, players: people(r), cards: r.room.cards[m.id] || [], model: !!reply, at: Object.fromEntries([...r.members.values()].map((q) => [q.id, q.at])) });

const wss = new WebSocketServer({ server: http, path: '/ws', maxPayload: 64 * 1024 });
wss.on('connection', (ws) => {
  let r = null, me = null, budget = 60; ws.alive = true; ws.on('pong', () => (ws.alive = true)); const refill = setInterval(() => (budget = Math.min(120, budget + 40)), 1000), bad = (why) => ws.send(JSON.stringify({ t: 'bad', why }));
  ws.on('message', (raw) => hear(raw).catch((e) => log(r?.code || '-', 'dropped a message:', e.message))); // one bad message must never take the building down
  async function hear(raw) {
    if (budget-- <= 0) return; let d; try { d = JSON.parse(raw); } catch { return; } if (!d || typeof d !== 'object') return;
    if (d.t === 'join') {
      if (me) return; const name = String(d.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 18) || 'Guest', code = String(d.room || '').toUpperCase().slice(0, 4);
      if (code) { r = rooms.get(code); if (!r) return bad('There is no room with that code.'); } else { if (rooms.size > 200) return bad('The motel is full. Try again later.'); r = { code: newCode(), members: new Map(), host: null, room: null, empty: null }; rooms.set(r.code, r); }
      const old = d.id && r.members.get(d.id); if (old && old.key === d.key) { old.ws?.close(); me = old; me.ws = ws; if (r.room) r.room.rejoin(me.id); } // same person, new connection
      else { if (r.room) { r = null; return bad('They have started without you.'); } if (r.members.size >= 4) { r = null; return bad('That room has four people already.'); } me = { id: 'p' + randomBytes(3).toString('hex'), key: randomBytes(12).toString('hex'), name, ws, at: null }; r.members.set(me.id, me); r.host ||= me.id; log(r.code, name, 'joined'); }
      r.empty = null; send(me, { t: 'joined', code: r.code, id: me.id, key: me.key }); lobby(r); if (r.room) begin(r, me); return;
    }
    if (!me || me.ws !== ws) return;
    if (d.t === 'start') { if (me.id !== r.host || r.room) return; if (r.members.size < 2) return bad('It takes at least two.'); r.room = createRoom([...r.members.keys()], { now: now() }); [...r.members.values()].forEach((m, i) => (m.at = [...START[i], 0.35, 0])); lobby(r); for (const m of r.members.values()) begin(r, m); log(r.code, 'started with', r.members.size); return; }
    if (d.t === 'rtc') { const to = r.members.get(d.to); if (to && to !== me) send(to, { t: 'rtc', from: me.id, data: d.data }); return; } // voice between players: only the handshake passes through here
    if (!r.room) return;
    if (d.t === 'pos') { const [x, z, h, m] = d.p || []; if ([x, z, h].every(Number.isFinite) && Math.abs(x) < 60 && Math.abs(z) < 60) { me.at = [x, z, h, m ? 1 : 0]; me.moved = true; } return; }
    if (d.t === 'act' && d.a && typeof d.a === 'object') {
      const { reply: _r, url: _u, ...a } = d.a; // a player cannot put words in a character's mouth
      if (a.type === 'ask' && reply && a.text && r.room.game.talking[me.id] === a.npc && !me.asking) { me.asking = true; try { const prompt = r.room.prompt(a.npc, me.name), text = String(a.text).slice(0, 200), t = await Promise.race([reply({ npc: a.npc, prompt, text, name: me.name }), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 6000))]); a.reply = String(t || '').trim().slice(0, 240) || undefined; if (a.reply && store) a.url = store.add(a.npc, a.reply); } catch (e) { log(r.code, 'reply:', e.message); } me.asking = false; }
      const o = r.room.act(me.id, a, now(), pos(r)); if (!o.ok) send(me, { t: 'no', why: o.why }); deliver(r, o.events); return;
    }
  }
  ws.on('close', () => { clearInterval(refill); if (!me || me.ws !== ws) return; me.ws = null; if (r.room) { r.room.leave(me.id); deliver(r, []); } else { r.members.delete(me.id); if (r.host === me.id) r.host = r.members.keys().next().value || null; } lobby(r); if (![...r.members.values()].some((m) => m.ws)) r.empty = now(); });
  ws.on('error', () => {});
});
setInterval(() => { for (const r of rooms.values()) if (r.room) try { deliver(r, r.room.tick(now(), pos(r))); } catch (e) { log(r.code, 'tick:', e.stack); } }, 250 / SPEED);
setInterval(() => { for (const r of rooms.values()) if (r.room) { const at = [...r.members.values()].filter((m) => m.moved).map((m) => [m.id, ...m.at]); for (const m of r.members.values()) m.moved = false; if (at.length) all(r, { t: 'pos', at }); } }, 66);
setInterval(() => { for (const r of rooms.values()) { if (r.room) all(r, { t: 'state', now: now(), state: r.room.state }); if (r.empty !== null && now() - r.empty > 300) { rooms.delete(r.code); log(r.code, 'closed'); } } }, 1000);
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 20000);
if (!existsSync(join(dist, 'play.html'))) log('no build yet: run npm run build');
http.listen(PORT, () => log(`Night Audit on http://localhost:${PORT}`, reply ? 'with a model' : 'scripted', store ? 'and live voices' : ''));
