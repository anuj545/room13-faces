// All the motel's sound, synthesised. No files, no network. Works on a live or an offline audio context.
//   const snd = createSound(audioContext);         // call after a click or key press
//   snd.setArea('corridor'); snd.setPower(true);   // cross-fades the atmosphere
//   snd.play('knock', { times: 3, muffled: true, out: pannerNode });   // out is optional, for 3D placement
const SURFACE = { office: 'hard', corridor: 'carpet', ice: 'hard', room11: 'carpet', decoy13: 'wet', room13: 'carpet', laundry: 'hard', crawl: 'dirt', duct: 'hard', forecourt: 'wet', lot: 'wet' };

// How loud each layer is in each area. mains layers fall silent when the power is out.
const MIX = {
  forecourt: { rain: 0.5, wind: 0.35, neon: 0.1, tone: 0.2 },
  lot:       { rain: 0.55, wind: 0.5, tone: 0.2 },
  office:    { roof: 0.35, wind: 0.08, hum: 0.10, tone: 0.3 },
  corridor:  { roof: 0.16, hum: 0.22, ice: 0.10, tone: 0.45 },
  ice:       { roof: 0.10, hum: 0.12, ice: 0.55, tone: 0.3 },
  room11:    { roof: 0.30, wind: 0.10, hum: 0.05, tone: 0.35 },
  decoy13:   { roof: 0.34, drip: 0.5, tone: 0.45 },
  room13:    { roof: 0.12, tv: 0.10, tone: 0.5 },
  laundry:   { roof: 0.14, hum: 0.14, drum: 0.55, tone: 0.3 },
  duct:      { roof: 0.12, drip: 0.3, tone: 0.8 },
  crawl:     { roof: 0.05, drip: 0.35, drum: 0.12, tone: 0.75 },
};
const MAINS = ['hum', 'ice', 'drum', 'neon'];

// Trims, set from measured peaks so effects read clearly over the atmosphere.
const LEVEL = { cough: 2.4, chain: 2.4, knock: 0.7, breaker: 5, powerUp: 3.2, powerDown: 3, door: 5, locked: 3.2, catch: 4, step: 2.6, drip: 2.6, phone: 2.2, grate: 2.2, thunder: 0.9, truck: 0.55, ownerArrives: 1.1, reveal: 1 };

export function createSound(ctx, { volume = 0.8, destination = ctx.destination } = {}) {
  const master = ctx.createGain(); master.gain.value = volume;
  const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -10; limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.2;
  master.connect(limit).connect(destination);

  const beds = ctx.createGain(); beds.gain.value = 0.42; beds.connect(master); // atmosphere sits well under effects and voices
  const make = (sec, fn) => { const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * sec), ctx.sampleRate), d = b.getChannelData(0); fn(d); return b; };
  const white = make(5, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  const brown = make(7, (d) => { let v = 0; for (let i = 0; i < d.length; i++) { v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.5; } const f = ctx.sampleRate / 2; for (let i = 0; i < f; i++) d[i] = d[i] * (i / f) + d[d.length - f + i] * (1 - i / f); });
  const G = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const F = (type, freq, Q = 0.7) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = Q; return f; };
  const loop = (buf, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.start(); return s; };
  const osc = (type, freq) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.start(); return o; };
  const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[n.length - 1]; };
  const sway = (param, rate, depth) => chain(osc('sine', rate), G(depth)).connect(param);

  const layers = {}; const layer = (name, ...srcs) => { const g = G(0); srcs.forEach((s) => s.connect(g)); g.connect(beds); layers[name] = g; };
  layer('rain', chain(loop(white), F('highpass', 700), F('lowpass', 7500), G(0.5)), chain(loop(white, 0.37), F('bandpass', 420, 0.6), G(0.35)));
  layer('roof', chain(loop(white, 0.8), F('lowpass', 520), G(0.8)), chain(loop(white, 0.21), F('bandpass', 1500, 2.5), G(0.12)));
  { const f = F('bandpass', 340, 1.6), g = G(0.9); chain(loop(brown), f, g); sway(f.frequency, 0.07, 130); sway(g.gain, 0.11, 0.35); layer('wind', g); }
  layer('hum', chain(osc('sine', 100), G(0.5)), chain(osc('sawtooth', 100), F('bandpass', 700, 3), G(0.16)));
  layer('neon', chain(osc('sawtooth', 120), F('bandpass', 2400, 4), G(0.5)));
  { const g = G(0.6); chain(osc('sawtooth', 47), F('lowpass', 170), g); sway(g.gain, 7.3, 0.08); layer('ice', g, chain(loop(white, 0.6), F('bandpass', 900, 0.8), G(0.09))); }
  { const g = G(0.5); chain(loop(brown), F('lowpass', 260), g); sway(g.gain, 0.95, 0.42); layer('drum', g, chain(osc('sine', 58), G(0.12))); }
  layer('tv', chain(loop(white), F('highpass', 2600), F('lowpass', 9000), G(0.4)));
  layer('tone', chain(loop(brown, 0.6), F('lowpass', 110), G(1.1)));

  let drum = false; const ROAR = { laundry: 1.7, crawl: 0.9, room13: 0.35, corridor: 0.3, lot: 0.2 }; // the dryer, once it is running
  let area = null, power = false, dripRate = 0, nextDrip = 0;
  function mix(fade = 1.2) {
    const m = MIX[area] || {}; dripRate = m.drip || 0; const t = ctx.currentTime;
    for (const [n, g] of Object.entries(layers)) g.gain.setTargetAtTime(MAINS.includes(n) && !power ? 0 : n === 'drum' ? (drum ? ROAR[area] || 0 : (m.drum || 0) * 0.35) : m[n] || 0, t, fade / 3);
  }

  // One-shots. t is the start time, o the output node.
  const burst = (o, t, len, filter, peak, buf = white, rate = 1) => { const s = ctx.createBufferSource(), g = G(0); s.buffer = buf; s.playbackRate.value = rate; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len); chain(s, filter, g).connect(o); s.start(t, Math.random() * 3); s.stop(t + len + 0.05); };
  const note = (o, t, len, type, f0, f1, peak) => { const s = ctx.createOscillator(), g = G(0); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(g).connect(o); s.start(t); s.stop(t + len + 0.05); };
  const shots = {
    // muffled: heard through the wall. Knuckles close up have a click, through a wall only the thud arrives.
    knock(o, t, { times = 3, gap = 0.28, muffled = false }) { for (let i = 0; i < times; i++) { const u = t + i * gap; note(o, u, 0.12, 'sine', muffled ? 120 : 190, 70, muffled ? 0.55 : 0.6); if (!muffled) burst(o, u, 0.05, F('bandpass', 1300, 1.2), 0.5); } },
    thunder(o, t, { distance = 0.5 }) { const u = t + distance * 3; if (distance < 0.4) burst(o, u, 0.5, F('highpass', 500), 0.6); burst(o, u, 3.5 + distance * 2, F('lowpass', 420 - distance * 260), 1.1 - distance * 0.4, brown); burst(o, u + 0.6, 3, F('lowpass', 140), 0.7, brown, 0.7); },
    breaker(o, t) { burst(o, t, 0.05, F('bandpass', 2200, 1), 0.7); note(o, t, 0.16, 'square', 130, 50, 0.3); },
    powerUp(o, t) { shots.breaker(o, t); note(o, t + 0.1, 1.6, 'sawtooth', 34, 100, 0.08); [0.35, 0.8, 1.15, 1.6, 2.1].forEach((d) => { burst(o, t + d, 0.03, F('bandpass', 3800, 3), 0.35); burst(o, t + d + 0.06, 0.03, F('bandpass', 3400, 3), 0.25); }); },
    powerDown(o, t) { shots.breaker(o, t); note(o, t, 1.3, 'sawtooth', 100, 26, 0.12); },
    door(o, t) { burst(o, t, 0.04, F('bandpass', 1900, 2), 0.35); note(o, t + 0.12, 0.7, 'sawtooth', 240, 330, 0.025); burst(o, t + 0.95, 0.14, F('lowpass', 260), 0.7); },
    drawer(o, t) { burst(o, t, 0.42, F('bandpass', 520, 1.4), 0.3, brown); burst(o, t + 0.4, 0.09, F('lowpass', 380), 0.8); note(o, t + 0.4, 0.1, 'triangle', 150, 80, 0.25); }, // a wooden drawer pushed shut
    locked(o, t) { [0, 0.13, 0.24].forEach((d) => burst(o, t + d, 0.05, F('bandpass', 1500, 2), 0.4)); },
    catch(o, t) { burst(o, t, 0.03, F('bandpass', 3000, 3), 0.6); note(o, t + 0.02, 0.09, 'triangle', 520, 240, 0.25); },
    // The wardrobe opens: both catches, a long wooden groan, then air from a room nobody has opened in three weeks.
    reveal(o, t) { shots.catch(o, t); shots.catch(o, t + 0.07); note(o, t + 0.5, 1.9, 'sawtooth', 70, 118, 0.09); burst(o, t + 0.6, 1.7, F('bandpass', 380, 3), 0.25, brown); note(o, t + 1.4, 4.5, 'sine', 55, 54, 0.4); note(o, t + 1.4, 4.5, 'sine', 82.4, 82, 0.2); burst(o, t + 1.6, 3.5, F('lowpass', 900), 0.12); },
    step(o, t, { surface = 'hard', run = false }) { const k = run ? 1.5 : 1, r = 0.85 + Math.random() * 0.3; if (surface === 'carpet') burst(o, t, 0.09, F('lowpass', 300 * r), 0.32 * k); else if (surface === 'wet') { burst(o, t, 0.07, F('lowpass', 900 * r), 0.22 * k); burst(o, t + 0.02, 0.16, F('bandpass', 3600 * r, 0.9), 0.1 * k); } else if (surface === 'dirt') burst(o, t, 0.13, F('bandpass', 700 * r, 0.8), 0.22 * k); else { burst(o, t, 0.04, F('bandpass', 1700 * r, 1), 0.22 * k); note(o, t, 0.07, 'sine', 130 * r, 70, 0.22 * k); } },
    chain(o, t) { for (let i = 0; i < 9; i++) burst(o, t + i * 0.055 + Math.random() * 0.02, 0.05, F('bandpass', 2600 + Math.random() * 1800, 5), 0.5); burst(o, t + 0.62, 0.09, F('bandpass', 900, 1.5), 0.8); note(o, t + 0.62, 0.14, 'sine', 160, 70, 0.4); },
    cough(o, t) { [0, 0.34].forEach((d, i) => { burst(o, t + d, 0.05, F('bandpass', 620, 1.2), 0.8 - i * 0.25); burst(o, t + d + 0.04, 0.2, F('bandpass', 380, 1.6), 0.55 - i * 0.2, brown); note(o, t + d + 0.03, 0.16, 'sawtooth', 150, 92, 0.05); }); }, // through a wall: no highs
    drip(o, t) { note(o, t, 0.09, 'sine', 1500 + Math.random() * 700, 620, 0.12); },
    phone(o, t, { rings = 2 }) { for (let i = 0; i < rings; i++) for (let k = 0; k < 20; k++) note(o, t + i * 3 + k * 0.05, 0.06, 'triangle', k % 2 ? 1180 : 980, k % 2 ? 1170 : 975, 0.16); },
    grate(o, t) { [0, 0.21, 0.46, 0.8].forEach((d, i) => { note(o, t + d, 0.3, 'sawtooth', 640 + i * 130, 900 + i * 170, 0.09); burst(o, t + d, 0.22, F('bandpass', 2400 + i * 300, 9), 0.5); }); burst(o, t + 1.25, 0.25, F('lowpass', 500), 1); }, // rusted, and far too loud
    truck(o, t) { const s = ctx.createBufferSource(), f = F('lowpass', 200), g = G(0); s.buffer = brown; s.loop = true; f.frequency.setValueAtTime(160, t); f.frequency.linearRampToValueAtTime(900, t + 3); f.frequency.linearRampToValueAtTime(130, t + 7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.7, t + 3); g.gain.linearRampToValueAtTime(0, t + 7); chain(s, f, g).connect(o); s.start(t); s.stop(t + 7.1); },
    // The owner is home: tyres on wet gravel, engine off, a car door.
    ownerArrives(o, t) { const s = ctx.createBufferSource(), g = G(0); s.buffer = white; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35, t + 2.2); g.gain.linearRampToValueAtTime(0, t + 3.4); chain(s, F('bandpass', 1100, 0.7), g).connect(o); s.start(t); s.stop(t + 3.5); note(o, t, 3.4, 'sawtooth', 62, 44, 0.16); burst(o, t + 4.6, 0.2, F('lowpass', 420), 1.0); burst(o, t + 4.6, 0.05, F('bandpass', 1600, 1), 0.4); },
  };

  return {
    names: Object.keys(shots), areas: Object.keys(MIX),
    setArea(id, fade) { if (id && id !== area && MIX[id]) { area = id; mix(fade); } },
    setDrum(on) { if (on !== drum) { drum = on; mix(on ? 0.4 : 1.6); } }, // rules state.drum > 0
    setPower(on) { if (on !== power) { power = on; mix(0.5); } },
    play(name, { out = master, when = 0, gain = 1, ...o } = {}) { if (!shots[name]) return; const g = G((LEVEL[name] || 1) * gain); g.connect(out); shots[name](g, ctx.currentTime + when, o); setTimeout(() => g.disconnect(), (when + 12) * 1000); },
    footstep(run = false) { this.play('step', { surface: SURFACE[area] || 'hard', run }); },
    update(dt) { if (!dripRate) return; nextDrip -= dt; if (nextDrip <= 0) { this.play('drip'); nextDrip = (0.6 + Math.random() * 2.2) / (dripRate * 2); } },
    setVolume(v) { master.gain.setTargetAtTime(v, ctx.currentTime, 0.1); },
    master,
  };
}
