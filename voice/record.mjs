// Records every scripted line into public/voice, as small m4a files, with an index the browser looks lines up in.
//   npm run voices         only lines that are new or changed. Add --all to redo everything, after changing the cast.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { directions, lines as LINES, spokenLines } from '../src/rules/story.js';
import { CAST, createVoice, toWav } from './voice.mjs';

const out = fileURLToPath(new URL('../public/voice/', import.meta.url)), run = promisify(execFile), all = process.argv.includes('--all'); await mkdir(out, { recursive: true });
const old = await readFile(join(out, 'index.json'), 'utf8').then(JSON.parse, () => ({ lines: {} })), index = { lines: {} }; let voice = null, made = 0, secs = 0;
const direction = Object.fromEntries(Object.entries(directions).flatMap(([id, d]) => LINES[id].map((t) => [t, d])));
// quietEnd: the last words are said more quietly. soft: the whole line is.
// beat: silence after some words, and a pace of its own for what follows.
async function perform(who, text, d) { const at = d?.beat ? text.indexOf(d.beat.after) + d.beat.after.length : 0; if (!at) return voice.say(who, text, d); if (at < d.beat.after.length) throw new Error('no such words: ' + d.beat.after); const a = await voice.say(who, text.slice(0, at), d), b = await voice.say(who, text.slice(at).trim(), { ...d, slow: d.beat.slow ?? d.slow }), rate = a.pcm.length / a.seconds, gap = Math.round(d.beat.seconds * rate), pcm = new Float32Array(a.pcm.length + gap + b.pcm.length); pcm.set(a.pcm); pcm.set(b.pcm, a.pcm.length + gap); return { pcm, seconds: pcm.length / rate }; }
const act = (pcm, { soft = 1, quietEnd = 0 }, rate) => { const n = Math.round(quietEnd * rate); return pcm.map((v, i) => { const u = n ? Math.max(0, Math.min(1, (i - (pcm.length - n)) / (n * 0.35))) : 0; return v * soft * (1 - 0.5 * u); }); };
for (const { who, text } of spokenLines()) {
  const d = direction[text];
  const key = who + '|' + text, file = `${who}-${createHash('sha1').update(key + JSON.stringify(CAST[who]) + (d ? JSON.stringify(d) : '')).digest('hex').slice(0, 10)}.m4a`;
  if (!all && old.lines[key]?.file === file) { index.lines[key] = old.lines[key]; secs += old.lines[key].seconds; continue; }
  voice ||= await createVoice(); const r = await perform(who, text, d), wav = d ? toWav(act(r.pcm, d, r.pcm.length / r.seconds)) : r.wav, tmp = join(tmpdir(), file + '.wav'); await writeFile(tmp, wav);
  await run('/usr/bin/afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '48000', tmp, join(out, file)]); await rm(tmp); index.lines[key] = { file, seconds: +r.seconds.toFixed(2) }; made++; secs += r.seconds;
}
await writeFile(join(out, 'index.json'), JSON.stringify(index, null, 1)); const used = new Set(Object.values(index.lines).map((l) => l.file));
for (const f of await readdir(out)) if (f.endsWith('.m4a') && !used.has(f)) await rm(join(out, f)); // recordings of lines nobody says any more
console.log(`${Object.keys(index.lines).length} lines, ${made} recorded now, ${Math.round(secs)} seconds of speech`);
