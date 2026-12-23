// Soft dark where things meet: chair legs and carpet, a book and a counter, the corner of a room. Without it furniture floats.
//   const composer = new EffectComposer(renderer, contactTarget()); composer.addPass(renderPass); composer.addPass(new ContactPass(camera));
// Half size, twelve looks at the depth picture, then a small blur that respects edges.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
export const contactTarget = (w = 256, h = 256) => { const t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); return t; };
const V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }';
const LIN = 'uniform float cNear, cFar; float lin(float d) { return cNear * cFar / (cFar - d * (cFar - cNear)); }';
export class ContactPass extends Pass {
  constructor(camera, { radius = 0.5, strength = 1.15 } = {}) {
    super(); this.camera = camera; this.half = new THREE.WebGLRenderTarget(128, 128, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthBuffer: false });
    const shared = { tDepth: { value: null }, cNear: { value: 0.05 }, cFar: { value: 160 } };
    this.look = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...shared, radius: { value: radius }, scale: { value: new THREE.Vector2(1, 1) }, texel: { value: new THREE.Vector2() } }, vertexShader: V, fragmentShader: `
      varying vec2 vUv; uniform sampler2D tDepth; uniform float radius; uniform vec2 scale, texel; ${LIN}
      vec3 at(vec2 uv) { float z = lin(texture2D(tDepth, uv).r); return vec3((uv * 2.0 - 1.0) * scale * z, -z); }
      void main() { vec3 p = at(vUv); if (-p.z > 24.0) { gl_FragColor = vec4(1.0); return; }
        vec3 r = at(vUv + vec2(texel.x, 0.0)) - p, l = p - at(vUv - vec2(texel.x, 0.0)), u = at(vUv + vec2(0.0, texel.y)) - p, d = p - at(vUv - vec2(0.0, texel.y));
        vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d)); // the nearer neighbour each way, so edges stay clean
        float turn = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))), sum = 0.0; vec2 reach = radius / (scale * -p.z) * 0.5;
        for (int i = 0; i < 12; i++) { float f = (float(i) + 0.5) / 12.0, a = turn + float(i) * 2.39996; vec3 v = at(vUv + vec2(cos(a), sin(a)) * reach * f) - p; float q = dot(v, v); sum += max(0.0, dot(v, n) - 0.012 * -p.z * 0.35 - 0.006) / (sqrt(q) + 0.02) * smoothstep(radius * radius, 0.0, q); }
        gl_FragColor = vec4(mix(clamp(1.0 - sum / 12.0 * 2.6, 0.0, 1.0), 1.0, smoothstep(14.0, 24.0, -p.z))); }` }));
    this.lay = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...shared, tDiffuse: { value: null }, tHalf: { value: this.half.texture }, texel: { value: new THREE.Vector2() }, strength: { value: strength } }, vertexShader: V, fragmentShader: `
      varying vec2 vUv; uniform sampler2D tDiffuse, tHalf, tDepth; uniform vec2 texel; uniform float strength; ${LIN}
      void main() { vec4 c = texture2D(tDiffuse, vUv); float z = lin(texture2D(tDepth, vUv).r), sum = 0.0, w = 0.0;
        for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) { vec2 q = vUv + vec2(float(x), float(y)) * texel; float k = max(0.0001, 1.0 - abs(lin(texture2D(tDepth, q).r) - z) / (0.04 * z + 0.02)); sum += texture2D(tHalf, q).r * k; w += k; }
        float ao = pow(sum / w, strength); ao = mix(ao, 1.0, smoothstep(0.7, 2.5, max(c.r, max(c.g, c.b)))); // a lamp is never dirty
        gl_FragColor = vec4(c.rgb * ao, c.a); }` }));
  }
  setSize(w, h) { const a = Math.max(1, w >> 1), b = Math.max(1, h >> 1); this.half.setSize(a, b); this.look.material.uniforms.texel.value.set(1 / a, 1 / b); this.lay.material.uniforms.texel.value.set(1 / a, 1 / b); }
  render(renderer, write, read) {
    const c = this.camera, t = Math.tan(THREE.MathUtils.degToRad(c.fov / 2)); this.look.material.uniforms.scale.value.set(t * c.aspect, t); for (const q of [this.look, this.lay]) { const u = q.material.uniforms; u.tDepth.value = read.depthTexture; u.cNear.value = c.near; u.cFar.value = c.far; } this.lay.material.uniforms.tDiffuse.value = read.texture;
    renderer.setRenderTarget(this.half); this.look.render(renderer); renderer.setRenderTarget(this.renderToScreen ? null : write); this.lay.render(renderer);
  }
  dispose() { this.half.dispose(); this.look.material.dispose(); this.lay.material.dispose(); }
}
