// npm test: builds the page, then runs every test file at the same time. Each has a server of its own.
import { spawn } from 'node:child_process';
const run = (cmd, args) => new Promise((r) => { const t = Date.now(), p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d)); p.on('close', (code) => r({ code, out, name: args.join(' '), s: ((Date.now() - t) / 1000).toFixed(1) })); });
const show = (r) => { console.log(r.code ? `FAILED ${r.name}\n${r.out}` : `${r.out.trim().split('\n').pop() || 'built'}  (${r.name}, ${r.s} s)`); return r.code; };
let bad = show(await run('npx', ['vite', 'build', '--logLevel', 'error'])); if (bad) process.exit(1);
for (const r of await Promise.all(['src/rules/rules.test.mjs', 'server/server.test.mjs', 'server/four.test.mjs'].map((f) => run(process.execPath, [f])))) bad = show(r) || bad; process.exit(bad ? 1 : 0);
