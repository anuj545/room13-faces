// Test scene for the converted Rocketbox facial avatar: motel-office lighting, clip switcher, lip-sync demo.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createLipSync } from './lipsync.js';

const params = new URLSearchParams(location.search);
const file = params.get('glb') || '/characters/dolores.glb';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0d14);
scene.fog = new THREE.FogExp2(0x0b0d14, 0.06);

const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 50);
camera.position.set(0.5, 1.55, 1.9);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.45, 0);
controls.update();

// Palette from the thread post
scene.add(new THREE.HemisphereLight(0x2a3140, 0x120d0a, 0.25));
const pendant = new THREE.PointLight(0xffc98a, 3.0, 6, 1.6); pendant.position.set(0.6, 2.4, 0.4); pendant.castShadow = true; pendant.shadow.mapSize.set(1024, 1024); scene.add(pendant);
const pendant2 = new THREE.PointLight(0xffc98a, 2.0, 6, 1.6); pendant2.position.set(-1.2, 2.4, -0.6); scene.add(pendant2);
const monitor = new THREE.PointLight(0x3fd1e8, 1.2, 4, 1.8); monitor.position.set(-0.7, 1.1, 0.6); scene.add(monitor);
const neon = new THREE.RectAreaLight(0xff3b6b, 2.5, 2.0, 0.4); neon.position.set(1.8, 2.0, -1.5); neon.lookAt(0, 1.4, 0); scene.add(neon);

// Floor and counter so the light has something to land on
const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ color: 0x6f6a63, roughness: 0.55 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 4), new THREE.MeshStandardMaterial({ color: 0xd8d2c6, roughness: 0.9 }));
wall.position.set(0, 2, -2.2); wall.receiveShadow = true; scene.add(wall);
const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.05, 0.6), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.6, metalness: 0.3 }));
counter.position.set(0, 0.525, 0.75); counter.castShadow = true; counter.receiveShadow = true; scene.add(counter);

const stat = document.getElementById('stat');
const clipsEl = document.getElementById('clips');
let mixer, actions = {}, current, lips, root;
const clock = new THREE.Clock();
const ctx = new (window.AudioContext || window.webkitAudioContext)();

new GLTFLoader().load(file, (gltf) => {
  root = gltf.scene;
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
  scene.add(root);
  mixer = new THREE.AnimationMixer(root);
  for (const clip of gltf.animations) {
    actions[clip.name] = mixer.clipAction(clip);
    const b = document.createElement('button'); b.textContent = clip.name.replace(/^f_|^m_/, '').replace(/_neutral_01|_01/g, '');
    b.onclick = () => play(clip.name); clipsEl.appendChild(b);
  }
  play(gltf.animations[0]?.name);
  lips = createLipSync(root, ctx);
  window.__v = { root, mixer, actions, get current() { return current; }, get lips() { return lips; } };
  const names = []; root.traverse((o) => { if (o.morphTargetDictionary) names.push(...Object.keys(o.morphTargetDictionary)); });
  stat.textContent = `${gltf.animations.length} clips, ${new Set(names).size} morph targets`;
}, undefined, (e) => { stat.textContent = 'load failed: ' + e.message; });

function play(name) {
  if (!actions[name]) return;
  const next = actions[name];
  if (current && current !== next) { current.fadeOut(0.35); }
  next.reset().setEffectiveWeight(1).fadeIn(0.35).play();
  current = next;
  [...clipsEl.children].forEach((b) => b.classList.toggle('on', b.textContent === name.replace(/^f_|^m_/, '').replace(/_neutral_01|_01/g, '')));
}

// Synthetic "voice": a low tone with syllable-rate amplitude modulation and a breathy noise burst, so the
// jaw and lips move like speech without any network. The real game attaches the NPC's TTS element instead.
let talking = false, voiceNodes = null;
document.getElementById('talk').onclick = async () => {
  await ctx.resume();
  if (talking) { voiceNodes.forEach((n) => { try { n.stop?.(); n.disconnect(); } catch {} }); talking = false; play('f_gestic_listen_neutral_01'); document.getElementById('talk').classList.remove('on'); return; }
  const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 180;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
  const gain = ctx.createGain(); gain.gain.value = 0;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 4.2; // syllables per second
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.5;
  lfo.connect(lfoGain).connect(gain.gain);
  const bias = ctx.createConstantSource(); bias.offset.value = 0.5; bias.connect(gain.gain);
  const noise = ctx.createBufferSource(); const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.15; noise.buffer = buf; noise.loop = true;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
  const nGain = ctx.createGain(); nGain.gain.value = 0; const nl = ctx.createOscillator(); nl.frequency.value = 2.1; const nlg = ctx.createGain(); nlg.gain.value = 0.5; nl.connect(nlg).connect(nGain.gain);
  const out = ctx.createGain(); out.gain.value = 0.25;
  osc.connect(lp).connect(gain).connect(out); noise.connect(hp).connect(nGain).connect(out);
  const dest = ctx.createMediaStreamDestination(); out.connect(dest);
  out.connect(ctx.destination);
  [osc, lfo, bias, noise, nl].forEach((n) => n.start());
  voiceNodes = [osc, lfo, bias, noise, nl, out];
  lips.attach(dest.stream);
  talking = true; play('f_gestic_talk_neutral_01'); document.getElementById('talk').classList.add('on');
};

// Expression presets, additive on top of lip-sync
const expr = { sus: 0, smile: 0 };
document.getElementById('sus').onclick = (e) => { expr.sus = expr.sus ? 0 : 1; e.target.classList.toggle('on'); };
document.getElementById('smile').onclick = (e) => { expr.smile = expr.smile ? 0 : 1; e.target.classList.toggle('on'); };
function setMorph(nameFrag, v) { root?.traverse((o) => { if (o.morphTargetDictionary) for (const k in o.morphTargetDictionary) if (k.toLowerCase().includes(nameFrag)) o.morphTargetInfluences[o.morphTargetDictionary[k]] = v; }); }

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
let t = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05); t += dt;
  mixer?.update(dt);
  lips?.update(dt);
  // neon flicker
  neon.intensity = 2.5 + (Math.random() < 0.02 ? -1.5 : 0) + Math.sin(t * 60) * 0.05;
  if (root) {
    setMorph('browdownleft', expr.sus * 0.7); setMorph('browdownright', expr.sus * 0.7); setMorph('eyesquint', expr.sus * 0.5);
    setMorph('mouthsmileleft', expr.smile * 0.6); setMorph('mouthsmileright', expr.smile * 0.6);
  }
  renderer.render(scene, camera);
});
