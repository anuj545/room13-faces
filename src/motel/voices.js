// The characters' real voices. Scripted lines are recorded in /voice; live replies come from the game server (voice/voice.mjs).
//   const voices = await createVoices(audioContext);               // small index, the lines load when needed
//   const line = voices.say('dolores', text, { how: 'room', url, lips, out });
//   if (!line) fallBackToBrowserSpeech(text);                      // no recording and no url
//   line.done.then(hideSubtitle);  line.stop();
// how:  'room' in front of you   'wall' muffled, through the false wall   'phone' the answering machine   'rain' at the car
// url:  the path the server sent with a live reply. lips: from createLipSync(avatar, audioContext). out: a PannerNode, for 3D placement.
// Pass onSpeak(true | false) to dip the atmosphere while somebody talks.
export async function createVoices(ctx, { base = '/voice/', destination = ctx.destination, volume = 1, onSpeak = () => {} } = {}) {
  const index = await fetch(base + 'index.json').then((r) => (r.ok ? r.json() : { lines: {} })).catch(() => ({ lines: {} }));
  const master = ctx.createGain(); master.gain.value = volume; master.connect(destination);
  const cache = new Map(), playing = new Map(); // one line at a time from each mouth
  const load = (url) => { if (!cache.has(url)) { cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).catch((e) => { cache.delete(url); throw e; })); if (cache.size > 80) cache.delete(cache.keys().next().value); } return cache.get(url); };
  const G = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; }, F = (type, f, Q = 0.7, gain = 0) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = Q; n.gain.value = gain; return n; };
  const impulse = (sec, decay) => { const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); } return b; };
  const ROOM = impulse(0.45, 4), HOLLOW = impulse(0.7, 2.5), HISS = (() => { const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.5; return b; })();
  const grit = new Float32Array(257).map((_, i) => Math.tanh(((i - 128) / 128) * 2.4) / Math.tanh(2.4));

  // Builds the path from the raw voice to the listener. Returns the way in and what to switch off afterwards.
  function path(how, out) {
    const input = G(1), end = G(1), off = []; end.connect(out || master); const line = (...n) => n.reduce((a, b) => (a.connect(b), b));
    const verb = (buf, wet, from) => { const c = ctx.createConvolver(); c.buffer = buf; line(from, c, G(wet), end); };
    if (how === 'phone') { const w = ctx.createWaveShaper(); w.curve = grit; const last = line(input, F('highpass', 420), F('lowpass', 2900), F('peaking', 1500, 1, 5), w, G(0.55)); last.connect(end); const h = ctx.createBufferSource(); h.buffer = HISS; h.loop = true; line(h, F('highpass', 900), F('lowpass', 4200), G(0.012), end); h.start(); off.push(h); verb(ROOM, 0.05, last); }
    else if (how === 'wall') { const last = line(input, F('highpass', 110), F('lowpass', 620, 0.6), F('lowpass', 1100, 0.5), G(0.95)); last.connect(end); verb(HOLLOW, 0.28, last); }
    else if (how === 'rain') { const last = line(input, F('highpass', 150), F('highshelf', 3000, 0.7, 2)); last.connect(end); }
    else { input.connect(end); verb(ROOM, 0.07, input); }
    return { input, off: () => { for (const n of off) try { n.stop(); } catch {} setTimeout(() => end.disconnect(), 900); } };
  }

  const file = (who, text) => index.lines[who + '|' + text]?.file;
  const stop = (who) => playing.get(who)?.stop();
  return {
    has: (who, text) => !!file(who, text), volume: (v) => master.gain.setTargetAtTime(v, ctx.currentTime, 0.05), stop, stopAll: () => { for (const who of [...playing.keys()]) stop(who); },
    preload: (who, list) => Promise.allSettled(list.map((t) => file(who, t) && load(base + file(who, t)))), // worth doing for the tape while the breaker is being solved
    say(who, text, { how = 'room', url = null, lips = null, out = null, delay = 0 } = {}) {
      const src = file(who, text) ? base + file(who, text) : url; if (!src) return null; stop(who);
      let node = null, chain = null, over = false, finish; const done = new Promise((r) => { finish = r; });
      const end = () => { if (over) return; over = true; if (playing.get(who) === me) playing.delete(who); chain?.off(); if (!playing.size) onSpeak(false); finish(); };
      const me = { done, seconds: index.lines[who + '|' + text]?.seconds ?? null, stop: () => { try { node?.stop(); } catch {} end(); } }; playing.set(who, me);
      load(src).then((buf) => { if (over) return; me.seconds = buf.duration; chain = path(how, out); node = ctx.createBufferSource(); node.buffer = buf; node.connect(chain.input); if (lips && how !== 'wall' && how !== 'phone') lips.attach(node); node.onended = end; node.start(ctx.currentTime + delay); onSpeak(true); }).catch((e) => { me.failed = String(e); end(); });
      return me; // done also settles when loading fails: check line.failed and use the old speech for that line
    },
    // Several lines from one mouth, with a breath between them: the tape, a plea at the car.
    async sayAll(who, list, opts = {}, gap = 0.45, onLine = () => {}) { for (const [i, t] of list.entries()) { const l = this.say(who, t, opts); onLine(t, i); if (!l) { await new Promise((r) => setTimeout(r, 1200 + t.length * 55)); continue; } await l.done; await new Promise((r) => setTimeout(r, gap * 1000)); } },
  };
}
