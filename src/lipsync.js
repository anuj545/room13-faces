// Lip-sync for a Rocketbox facial avatar in Three.js, driven by audio amplitude plus a little
// spectral shaping, so an NPC's mouth moves with the TTS it is playing. No model, no network.
//
// Works with the *_facial Rocketbox GLB (Oculus visemes as the first 15 morph targets: sil, PP, FF, TH,
// DD, kk, CH, SS, nn, RR, aa, E, ih, oh, ou; plus ARKit AK_01..AK_52 where AK_25 is jawOpen).
// Falls back to any morph target whose name contains "jaw" or "aa" or "mouthopen".
//
// Usage:
//   const lips = createLipSync(avatarRoot, audioContext);
//   lips.attach(htmlAudioElementOrMediaStream);   // the NPC's TTS output
//   // every frame:
//   lips.update(dt);
import * as THREE from 'three';

export function createLipSync(root, ctx) {
  const meshes = [];
  root.traverse((o) => { if (o.isMesh && o.morphTargetDictionary) meshes.push(o); });
  const pick = (names) => {
    for (const m of meshes) for (const n of names) {
      const key = Object.keys(m.morphTargetDictionary).find((k) => k.toLowerCase().includes(n));
      if (key) return { mesh: m, index: m.morphTargetDictionary[key] };
    }
    return null;
  };
  // Targets, in order of preference (Rocketbox facial names first, then ARKit/RPM style names)
  const jaw = pick(['ak_25_jawopen', 'jawopen', 'jaw_open', 'aa_vi_10_aa', 'viseme_aa']);
  const wide = pick(['aa_vi_11_e', 'aa_vi_12_i', 'viseme_e', 'viseme_ih', 'mouthsmileleft']);
  const round = pick(['aa_vi_14_u', 'aa_vi_13_o', 'ak_38_mouthpucker', 'viseme_ou', 'viseme_oh', 'mouthpucker']);
  const blinkL = pick(['ak_09_eyeblinkleft', 'eyeblinkleft', 'eyeblink_l', 'blink']);
  const blinkR = pick(['ak_10_eyeblinkright', 'eyeblinkright', 'eyeblink_r']);

  let analyser = null, data = null, source = null;
  let level = 0, peak = 0.2, nextBlink = 2 + Math.random() * 3, blinkT = -1;

  const set = (t, v) => { if (t) t.mesh.morphTargetInfluences[t.index] = v; };

  return {
    attach(el) {
      try {
        if (el.connect && el.context) { if (!analyser) { analyser = ctx.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = 0.35; data = new Uint8Array(analyser.frequencyBinCount); } el.connect(analyser); return; } // a Web Audio node: listen in, change nothing
        analyser = ctx.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = 0.35;
        data = new Uint8Array(analyser.frequencyBinCount);
        source = el instanceof MediaStream ? ctx.createMediaStreamSource(el) : ctx.createMediaElementSource(el);
        source.connect(analyser);
        if (!(el instanceof MediaStream)) analyser.connect(ctx.destination); // keep the audio audible
      } catch (e) { console.warn('lipsync attach failed', e); }
    },
    update(dt) {
      // amplitude in two bands: low (voiced, jaw) and high (fricatives, lips wide)
      let target = 0, hi = 0;
      if (analyser) {
        analyser.getByteFrequencyData(data);
        let lo = 0, n = 0;
        for (let i = 2; i < 24; i++) { lo += data[i]; n++; }          // ~90 Hz to 1 kHz
        let h = 0, hn = 0;
        for (let i = 40; i < 110; i++) { h += data[i]; hn++; }        // ~1.7 kHz to 4.7 kHz
        lo = lo / n / 255; h = h / hn / 255;
        // auto-gain: follow the loudest recent voiced level so quiet and loud voices both open the jaw
        // over the full range instead of pinning at 1
        peak = Math.max(peak * (1 - dt * 0.8), lo, 0.12);
        const norm = Math.max(0, (lo - 0.05) / (peak - 0.05 + 1e-3));
        target = Math.min(1, Math.pow(norm, 1.6));
        hi = Math.min(1, Math.max(0, (h - 0.05) * 2.0));
      }
      // attack fast, release slower, so consonants read as beats
      level += (target - level) * (target > level ? Math.min(1, dt * 22) : Math.min(1, dt * 10));
      set(jaw, level * 0.75);
      set(wide, hi * 0.5);
      set(round, Math.max(0, level - hi) * 0.35);
      // blinks
      nextBlink -= dt;
      if (nextBlink <= 0 && blinkT < 0) { blinkT = 0; nextBlink = 2.5 + Math.random() * 4; }
      if (blinkT >= 0) {
        blinkT += dt; const v = blinkT < 0.08 ? blinkT / 0.08 : Math.max(0, 1 - (blinkT - 0.08) / 0.1);
        set(blinkL, v); set(blinkR, v);
        if (blinkT > 0.2) { blinkT = -1; set(blinkL, 0); set(blinkR, 0); }
      }
    },
    level: () => level,
    dispose() { try { source && source.disconnect(); analyser && analyser.disconnect(); } catch {} },
  };
}
