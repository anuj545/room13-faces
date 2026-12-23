// Shared by the network tests: starts a server of its own, ten times faster than life, and connects players to it.
import { spawn } from 'node:child_process';
import { WebSocket } from 'ws';
import '../src/motel/office.js';
import { SPOTS } from '../src/rules/rules.js';

setTimeout(() => { console.error('the network test took over a minute'); process.exit(1); }, 60000).unref();
export const PORT = 18000 + Math.floor(Math.random() * 20000), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const server = spawn(process.execPath, [new URL('./index.mjs', import.meta.url).pathname], { env: { ...process.env, PORT, ROOM13_SPEED: 10, ROOM13_REPLY: '' }, stdio: ['ignore', 'pipe', 'inherit'] }); process.on('exit', () => server.kill());
await new Promise((r) => server.stdout.on('data', (d) => /Night Audit on/.test(d) && r()));
export function client(name, room = '', extra = {}) {
  const c = { log: [], ev: [], ws: new WebSocket(`ws://localhost:${PORT}/ws`), say: (d) => c.ws.send(typeof d === 'string' ? d : JSON.stringify(d)), act: (type, more = {}) => c.say({ t: 'act', a: { type, ...more } }), go: (id, dx = 0, dz = 0) => { const s = SPOTS[id] || id; c.say({ t: 'pos', p: [4 - s.x + dx, 7.4 - s.z + dz, 0, 0] }); } };
  c.ws.on('open', () => c.say({ t: 'join', name, room, ...extra })); c.ws.on('message', (m) => { const d = JSON.parse(m); c.log.push(d); if (d.state) c.state = d.state; if (d.t === 'joined') Object.assign(c, { code: d.code, id: d.id, key: d.key }); if (d.t === 'begin') c.begin = d; if (d.t === 'ev') c.ev.push(...d.events); });
  c.until = async (f, what, ms = 9000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error(`${name}: waited too long for ${what}. Last: ${JSON.stringify(c.log.slice(-3)).slice(0, 700)}`); await sleep(15); } }; return c;
}
