// What a photograph adds and a flat colour cannot: bumps, grain, wear that never repeats, dirt where walls meet floors, rain lying in puddles.
//   surface(material, 'plaster', { size: 2, bump: 1, grain: 0.5, wear: 1, dirt: 1, wet: 0 })
// It is laid on in world space, so nothing needs unwrapping, and it multiplies the material's own colour and pattern, so the palette (and the squares people have to count) stay as designed.
// The pictures load by themselves. Until one arrives, its material looks as it did before. Photographs: Poly Haven, CC0, packed by tools/pack_surfaces.mjs.
import * as THREE from 'three';

const flat = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); flat.needsUpdate = true;
const pictures = {}, waiting = [], time = { value: 0 };
function picture(name) {
  if (!pictures[name]) { const u = (pictures[name] = { value: flat }); waiting.push(new THREE.TextureLoader().loadAsync('/surfaces/' + name + '.jpg').then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; u.value = t; }, () => {})); } // no picture, no harm
  return pictures[name];
}
export const surfacesReady = () => Promise.all(waiting);
export const surfaceTime = (t) => { time.value = t; };

const NOISE = `
  float sHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float sNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(sHash(i), sHash(i + vec3(1,0,0)), f.x), mix(sHash(i + vec3(0,1,0)), sHash(i + vec3(1,1,0)), f.x), f.y), mix(mix(sHash(i + vec3(0,0,1)), sHash(i + vec3(1,0,1)), f.x), mix(sHash(i + vec3(0,1,1)), sHash(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

export function surface(mat, name, { size = 2, bump = 1, grain = 0.5, wear = 1, dirt = 1, wet = 0, tile = 0 } = {}) { // tile: the size of one floor tile, so no two are quite the same shade
  const u = { sPic: picture(name), sSize: { value: size }, sBump: { value: bump }, sGrain: { value: grain }, sWear: { value: wear }, sDirt: { value: dirt }, sTime: time, sTile: { value: tile } };
  mat.userData.surface = [name, size, bump, grain, wear, dirt, wet, tile].join(); mat.customProgramCacheKey = () => 'surface' + (wet ? 'wet' : '');
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 sPos; varying vec3 sNor;').replace('#include <project_vertex>', '#include <project_vertex>\n sPos = (modelMatrix * vec4(transformed, 1.0)).xyz; sNor = mat3(modelMatrix) * objectNormal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 sPos; varying vec3 sNor; uniform sampler2D sPic; uniform float sTile, sSize, sBump, sGrain, sWear, sDirt, sTime; ${NOISE}
      vec3 sT, sB, sTex; float sPuddle = 0.0, sBlot = 0.5;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 a = abs(sNor); vec2 q; if (a.y > a.x && a.y > a.z) { q = sPos.xz; sT = vec3(1,0,0); sB = vec3(0,0,1); } else if (a.x > a.z) { q = vec2(sPos.z, sPos.y); sT = vec3(0,0,1); sB = vec3(0,1,0); } else { q = sPos.xy; sT = vec3(1,0,0); sB = vec3(0,1,0); }
        sTex = texture2D(sPic, q / sSize).rgb; float broad = sNoise(sPos * 0.55), fine = sNoise(sPos * 2.3 + 7.0); sBlot = broad * 0.65 + fine * 0.35;
        float c = 1.0 + (sTex.b - 0.5) * 2.0 * sGrain; c *= mix(1.0, 0.58 + 0.8 * sBlot, sWear);
        if (a.y < 0.5) { float low = smoothstep(0.42, 0.0, sPos.y - 0.1 * fine), high = smoothstep(2.45, 2.85, sPos.y + 0.2 * broad); float run = sNoise(vec3(q.x * 5.0, q.y * 0.35, 2.0)) * smoothstep(0.5, 0.72, sNoise(vec3(q.x * 0.7, 5.0, 1.0))); c *= 1.0 - sDirt * (0.5 * low + 0.25 * high + 0.42 * run * smoothstep(0.7, 2.7, sPos.y)); } // damp has run down from the ceiling in places
        else if (sTile > 0.0) { vec2 t = floor(sPos.xz / sTile); c *= 0.86 + 0.24 * sHash(vec3(t, 6.0)); float spill = smoothstep(0.52, 0.78, sNoise(vec3(sPos.xz * 1.1, 11.0)) * 0.55 + sNoise(vec3(sPos.xz * 4.3, 12.0)) * 0.27 + sNoise(vec3(sPos.xz * 13.0, 13.0)) * 0.18); c *= 1.0 - 0.26 * spill * sDirt; }
        ${wet ? `float p = sNoise(vec3(sPos.xz * 0.34, 3.0)) * 0.72 + sNoise(vec3(sPos.xz * 1.1, 9.0)) * 0.28; sPuddle = smoothstep(0.53, 0.6, p) * step(0.5, a.y); c *= mix(1.0, 0.5, sPuddle) * mix(1.0, 0.8, smoothstep(0.42, 0.53, p));` : ''}
        diffuseColor.rgb *= max(c, 0.0); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor * (1.0 + (0.5 - sBlot) * 0.5 * sWear) - (sTex.b - 0.5) * 0.25 * sGrain, 0.04, 1.0); roughnessFactor = mix(roughnessFactor, 0.05, sPuddle);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 n = (sTex.rg - 0.502) * 2.0 * sBump * (1.0 - sPuddle);
        ${wet ? `if (sPuddle > 0.01) { vec2 r = sPos.xz * 5.0; for (int i = 0; i < 2; i++) { vec2 cell = floor(r), f = fract(r) - 0.5; float h = sHash(vec3(cell, float(i))), age = fract(sTime * 1.3 + h), d = length(f - (vec2(sHash(vec3(cell, 4.0)), sHash(vec3(cell, 5.0))) - 0.5) * 0.4), ring = sin((d - age * 0.5) * 60.0) * smoothstep(0.09, 0.0, abs(d - age * 0.5)) * (1.0 - age); n += normalize(f + 1e-4) * ring * 0.22 * sPuddle; r = r * 1.37 + 3.1; } }` : ''}
        normal = normalize(normal + (viewMatrix * vec4(sT * n.x + sB * n.y, 0.0)).xyz * (gl_FrontFacing ? 1.0 : -1.0)); }`);
  };
  return mat;
}

// Something for wet ground, chrome and glass to reflect: a little painted night, and a little painted room. Rendered once, very small.
export function reflections(renderer) {
  const make = (paint) => { const s = new THREE.Scene(); paint((w, h, d, color, power, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); }); const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.02).texture; p.dispose(); return t; };
  return {
    outside: make((b) => { b(60, 60, 60, 0x0b1224, 0.5, 0, 0, 0); b(50, 9, 0.5, 0x1a2036, 0.9, 0, 2, -28); for (let i = 0; i < 7; i++) b(1.4, 0.9, 0.3, i % 3 ? 0xffb066 : 0xcfe0ff, 6, -18 + i * 6, 2 + (i % 2) * 1.5, i % 2 ? 26 : -26); b(5, 1.4, 0.3, 0xff3b4a, 5, 14, 6, 25); b(0.3, 1.2, 4, 0x35d6d0, 4, -26, 5, 4); }),
    inside: make((b) => { b(9, 3, 9, 0x4a3a2a, 0.5, 0, 0, 0); b(1.2, 0.1, 1.2, 0xffd9a0, 9, 0, 1.4, 0); b(1.6, 1, 0.1, 0x35507a, 2, 3, 0.4, -4.3); b(9, 0.1, 9, 0x15110d, 1, 0, -1.4, 0); }),
  };
}
