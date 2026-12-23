// Voices for the characters. Kokoro-82M (Apache 2.0) on the CPU, no network once it is set up, no account, no cost per line.
//   import { createVoice } from './voice.mjs';
//   const voice = await createVoice();                       // loads once, about a second
//   const { wav, seconds } = await voice.say('dolores', 'We are closed, hon.');   // wav is a Buffer, 24 kHz mono
// Only ever pass it text the game itself is about to show. Do not put it behind a URL that takes free text.
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// mix: which stock voices, in what proportion. speed: how fast they speak. pitch: below 1 is deeper (and a little older).
export const CAST = {
  dolores: { mix: { af_sarah: 0.5, af_bella: 0.3, af_kore: 0.2 }, speed: 0.9, pitch: 0.9 },   // sixties, dry, tired
  voss: { mix: { am_michael: 0.7, am_echo: 0.3 }, speed: 0.98, pitch: 0.97 },                  // clipped, exhausted, precise
  owner: { mix: { am_onyx: 0.6, am_fenrir: 0.4 }, speed: 0.94, pitch: 0.88 },                   // in no hurry at all
};
export const RATE = 24000;
const here = dirname(fileURLToPath(import.meta.url));

export async function createVoice({ home = here, cast = CAST } = {}) {
  home = resolve(home); const req = createRequire(join(home, 'package.json'));
  const { env, Tensor } = req('@huggingface/transformers'); env.localModelPath = join(home, 'models'); env.allowRemoteModels = false; // nothing is fetched at run time
  const { KokoroTTS } = req('kokoro-js'), dir = join(dirname(req.resolve('kokoro-js')), '..', 'voices');
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
  const styles = {}; for (const [who, c] of Object.entries(cast)) { let out = null; for (const [name, k] of Object.entries(c.mix)) { const b = await readFile(join(dir, name + '.bin')), v = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); out ||= new Float32Array(v.length); for (let i = 0; i < v.length; i++) out[i] += v[i] * k; } styles[who] = out; }
  tts.generate_from_ids = async (ids, { voice, speed }) => { const at = 256 * Math.min(Math.max(ids.dims.at(-1) - 2, 0), 509); const { waveform } = await tts.model({ input_ids: ids, style: new Tensor('float32', styles[voice].slice(at, at + 256), [1, 256]), speed: new Tensor('float32', [speed], [1]) }); return waveform.data; };
  tts._validate_voice = () => 'a'; // our own cast names, American English
  let queue = Promise.resolve(); // one line at a time: two at once on one CPU makes both late
  const say = async (who, text, { slow = 1 } = {}) => {
    const c = cast[who]; if (!c) throw new Error('no such voice: ' + who);
    const clean = text.replace(/\[.*?\]|\*.*?\*/g, '').replace(/^\.{2,}\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 400); if (!clean) return null;
    const raw = await tts.generate(clean, { voice: who, speed: (c.speed * slow) / c.pitch }); const pcm = finish(raw, c.pitch); return { wav: toWav(pcm), pcm, seconds: pcm.length / RATE };
  };
  return { cast: Object.keys(cast), say: (who, text, how) => (queue = queue.catch(() => {}).then(() => say(who, text, how))) };
}

// Slower tape for a deeper voice, silence trimmed, loudness matched so nobody has to reach for the volume.
function finish(raw, pitch) {
  const n = Math.floor(raw.length / pitch), a = new Float32Array(n); for (let i = 0; i < n; i++) { const p = i * pitch, k = Math.floor(p), f = p - k; a[i] = raw[k] * (1 - f) + (raw[k + 1] ?? 0) * f; }
  const loud = (i) => Math.abs(a[i]) > 0.008; let s = 0, e = n - 1; while (s < e && !loud(s)) s++; while (e > s && !loud(e)) e--; s = Math.max(0, s - RATE * 0.04 | 0); e = Math.min(n, e + RATE * 0.16 | 0); const o = a.slice(s, e);
  let sum = 0, m = 0, peak = 0; for (const v of o) { const q = Math.abs(v); if (q > 0.02) { sum += v * v; m++; } if (q > peak) peak = q; } const g = Math.min(0.11 / Math.sqrt(sum / Math.max(1, m)), 0.92 / Math.max(peak, 1e-4)); const fade = RATE * 0.01 | 0;
  for (let i = 0; i < o.length; i++) o[i] *= g * Math.min(1, i / fade, (o.length - 1 - i) / fade); return o;
}
// For replies written on the spot. The game server adds a line and sends the path along with the words; the browser fetches it once.
//   const store = createVoiceStore(voice);
//   socket.send({ ..., text, voice: store.add('dolores', text) });   // '/v/3f2a....wav', starts speaking at once
//   http: if (await store.handle(req, res)) return;
// Ids are random and only made here, so nobody outside can make it say anything.
export function createVoiceStore(voice, { keep = 200, prefix = '/v/' } = {}) {
  const lines = new Map();
  return {
    add(who, text) { const id = randomUUID(), job = voice.say(who, text).then((r) => r && r.wav, () => null); lines.set(id, job); if (lines.size > keep) lines.delete(lines.keys().next().value); return prefix + id + '.wav'; },
    async handle(req, res) {
      const path = (req.url || '').split('?')[0]; if (!path.startsWith(prefix)) return false; const wav = await lines.get(path.slice(prefix.length).replace(/\.wav$/, ''));
      if (!wav) { res.writeHead(404); res.end(); return true; } res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': wav.length, 'Cache-Control': 'private, max-age=3600' }); res.end(wav); return true;
    },
  };
}
export function toWav(pcm) { const b = Buffer.alloc(44 + pcm.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + pcm.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(pcm.length * 2, 40); for (let i = 0; i < pcm.length; i++) b.writeInt16LE(Math.max(-1, Math.min(1, pcm[i])) * 32767 | 0, 44 + i * 2); return b; }

if (process.argv[1] === fileURLToPath(import.meta.url)) { const t = Date.now(), v = await createVoice(), t2 = Date.now(), r = await v.say('dolores', process.argv[2] || 'We are closed, hon.'); console.log(`voice ready in ${t2 - t} ms; ${r.seconds.toFixed(1)} s of speech made in ${Date.now() - t2} ms`); }
