// The whole game in one tab, with nothing left out except other people: a practice mode, and a working example of every connection in INTEGRATION.md.
// One person has both bodies and swaps with Tab. Whoever you leave keeps holding what they held.
// For the real game, replace `server` below with your socket. Everything after it only sees state and events.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildMotel } from './build.js';
import { dressMotel } from './dress.js';
import { atTheCar, loadActor, revealShot, sampleShot } from './actors.js';
import { createFollowCamera } from './camera.js';
import { createOwner } from './owner.js';
import { createUmbrella } from './umbrella.js';
import { createSound } from './sound.js';
import { createVoices } from './voices.js';
import { booksDoc, documents, iceNote, paper, registerThirteen } from './documents.js';
import { furnish } from './furniture.js';
import { createLipSync } from '../lipsync.js';
import { MINUTES, OFFICE, ROUND_IN, SPOTS, act, createGame, goal, ownerPos, publicState, tick } from '../rules/rules.js';
import * as story from '../rules/story.js';

const $ = (id) => document.getElementById(id), host = (x, z) => ({ x: 4 - x, z: 7.4 - z }), motelXZ = (p) => ({ x: 4 - p.x, z: 7.4 - p.z });
// This page has its own office, so the office spots move to match it. The live game does not need this block.
const move = (id, x, z, r) => Object.assign(SPOTS[id], host(x, z), { r }); move('lid', 0.9, 4.4, 1.3); move('switches', 0.9, 4.8, 1.4); move('thaw', 0.9, 4.8, 1.4); move('tape', 1.4, 6.5, 1.2); move('safe', 3.2, 7.0, 1.0); move('register', 5.0, 3.7, 1.0); move('dolores', 6.9, 3.7, 1.3); move('keyrack', 6.3, 7.1, 1.4);
Object.assign(OFFICE, { x1: -6, x2: 4, z1: -0.6, z2: 7.4 }); ROUND_IN.splice(0, ROUND_IN.length, [2, 6.6, 0], [-2.6, 4.2, 14, Math.PI], [2, 4.2, 0], [1, 1.2, 8, Math.PI], [1.4, 4.6, 0], [-5.4, 3.4, 1, -Math.PI / 2]);

// --- the server's half ---
const P = ['p1', 'p2'], NAME = { p1: 'You', p2: 'Your partner' }, args = new URLSearchParams(location.search), T0 = performance.now(); let clockShift = 0;
const now = () => (performance.now() - T0) / 1000 + clockShift;
const game = createGame(P, { now: 0, seed: +(args.get('seed') || Math.floor(Math.random() * 1e6)), phones: true, dryer: true, owner: true }), bodies = {};
const pos = () => Object.fromEntries(P.map((p) => [p, host(bodies[p].root.position.x, bodies[p].root.position.z)]));
const server = { state: publicState(game), send(p, a) { const r = act(game, p, a, { now: now(), pos: pos() }); server.state = publicState(game); r.events.forEach((e) => onEvent(e, p)); if (!r.ok) refuse(r.why); return r; }, tick() { const r = tick(game, now(), { pos: pos() }); server.state = publicState(game); r.events.forEach((e) => onEvent(e)); } };

// --- the picture ---
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.toneMapping = THREE.AgXToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a0d16); scene.fog = new THREE.FogExp2(0x0a0d16, 0.022); const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 160);
const motel = buildMotel(); scene.add(motel.root); const dress = dressMotel(scene); motel.colliders.push(...dress.colliders); motel.occluders.push(...dress.occluders);
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.28, 0.5, 1.4)); composer.addPass(new OutputPass());
const resize = () => { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();
{ // what the office still needed: a safe, a book on the counter, the answering machine's light
  const M = (geo, color, x, y, z, rough = 0.5, metal = 0) => { const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal })); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  M(new THREE.BoxGeometry(0.62, 0.7, 0.5), 0x2c3336, 3.2, 0.35, 7.7, 0.4, 0.7); M(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 32), 0xb9b4a6, 3.2, 0.42, 7.44, 0.3, 0.8).rotation.x = Math.PI / 2; M(new THREE.BoxGeometry(0.5, 0.05, 0.36), 0x5a2a22, 5.0, 1.15, 4.6, 0.7).rotation.y = 0.1; M(new THREE.BoxGeometry(0.44, 0.012, 0.32), 0xe9dfc6, 5.0, 1.18, 4.6, 0.9).rotation.y = 0.1; M(new THREE.BoxGeometry(0.26, 0.07, 0.2), 0x1d1b1a, 1.5, 0.79, 7.2, 0.4);
}
const red = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff2200 })); red.position.set(1.58, 0.83, 7.1); scene.add(red);
function inPlace(clip) { for (const t of clip.tracks) if (/Pelvis\.position$/.test(t.name)) { const v = t.values, n = v.length / 3; for (let k = 0; k < 3; k++) { const d = v[(n - 1) * 3 + k] - v[k]; for (let i = 0; i < n; i++) v[i * 3 + k] -= (d * i) / (n - 1); } } return clip; }
const loader = new GLTFLoader(), actors = {}, lips = {}; let owner = null, voices = null, snd = null;
P.forEach((p, i) => { const root = new THREE.Group(); root.position.set(2 + i * 1.2, 0, 1.8 + i * 0.4); scene.add(root); bodies[p] = { root, yaw: 0.35, pitch: 0.12, acts: {}, play() {} }; });
const loaded = Promise.all([
  loader.loadAsync('/characters/player.glb').then((g) => P.forEach((p, i) => {
    const b = bodies[p], m = clone(g.scene); m.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false; o.material = o.material.clone(); o.material.metalness = 0; o.material.roughnessMap = null; o.material.roughness = 0.72; if (i) o.material.color.set(0xd9b48a); }); b.root.add(m); // own materials each: the camera fades yours
    b.mixer = new THREE.AnimationMixer(m); for (const c of g.animations) b.acts[c.name.replace(/^[mf]_|_neutral_01$|_01$/g, '')] = b.mixer.clipAction(i ? c : inPlace(c)); b.play = (n) => { const a = b.acts[n]; if (!a || a === b.cur) return; a.reset().fadeIn(0.2).play(); b.cur?.fadeOut(0.2); b.cur = a; }; b.play('idle'); })),
  ...['dolores', 'voss'].map((n) => loadActor(n).then((a) => { actors[n] = a; scene.add(a.root); a.setState('idle'); })), createOwner(scene, { occluders: () => motel.occluders, onStep: () => snd?.play('step', { gain: 0.7 }) }).then((o) => (owner = o)), furnish(dress, { motel }) ]);

// --- words and sound ---
const wake = async () => { if (snd) return; const ctx = new AudioContext(); snd = createSound(ctx); for (const n of ['dolores', 'voss']) if (actors[n]) lips[n] = createLipSync(actors[n].root, ctx); voices = await createVoices(ctx, { onSpeak: (on) => snd.setVolume(on ? 0.5 : 0.85) }); };
let me = 'p1'; const said = { dolores: [], voss: [] }, log = [], WHO = { dolores: 'Dolores', voss: 'Voss', owner: 'The owner' };
function show(text, cls = '', secs = 3 + text.length * 0.055) { const d = document.createElement('div'); d.textContent = text; d.className = cls; $('sub').append(d); while ($('sub').children.length > 3) $('sub').firstChild.remove(); setTimeout(() => d.remove(), secs * 1000); log.push(text); if (log.length > 60) log.shift(); }
function speak(npc, text, { how = 'room', delay = 0, caption, only, except, stranger = how === 'wall' || how === 'phone' } = {}) {
  const hears = (only && only !== me) || except === me ? P.find((p) => p !== me) : me; // two ears, one screen: say whose they are
  setTimeout(() => { show((hears !== me ? '(your partner hears) ' : '') + (caption || `${stranger && npc === 'voss' ? 'A man' : WHO[npc]}: ${text}`)); if (hears === me) voices?.say(npc, text, { how, lips: lips[npc] }); const a = actors[npc]; if (a && how !== 'wall' && how !== 'phone') { a.setState('talk'); setTimeout(() => a.setState('listen'), 1500 + text.length * 60); } }, delay * 1000);
}
const pick = (npc, list) => { const l = list.find((t) => !said[npc]?.includes(t)) || list[list.length - 1]; said[npc]?.push(l); return l; };
function refuse(why) { const T = { 'too far': 'Not from here.', 'someone has it': 'Your partner has it.', 'locked': 'Locked.', 'still frozen': 'Still frozen solid.', 'holding nothing': '', 'too loud': '', 'the line is dead': 'Dead.', 'not yet': 'Not yet.' }; const t = T[why] ?? why[0].toUpperCase() + why.slice(1) + '.'; if (t) show(t); if (/lock|chain|buzzer/i.test(why)) snd?.play('locked'); }
const DOCS = { register: (e) => (e.pages ? booksDoc('register', e.pages) : registerThirteen), wall: (e) => booksDoc('wall', e.pages), housekeeping: () => documents.housekeeping, iceLabel: () => iceNote, keyrack: () => null, cord: () => null, ledger: () => null };
const DOC_TEXT = { keyrack: 'Sixteen hooks. Every key is there except 11 and 13.', cord: story.cordNote, ledger: story.ledgerText.join('\n') };
let cut = -1, umbrella = null;
function onEvent(e, by) {
  const T = { power: 'The lights stutter, then hold.', trip: 'The breaker trips. The switches reset.', thawed: 'In the ice room, something brass drops loose.', safeWrong: 'The safe does not open.', safeOpen: 'Three bolts turn. Inside, a second set of books.', ledgerBurned: 'The ledger burns.', count: e.type === 'count' && `Noted: ${e.n} squares.`, noise: `${e.cost} seconds lost.`, seen: `${e.cost} seconds lost.`, hurry: `${Math.round(e.left / 60)} minutes, at most.` }[e.type]; if (T) show(T);
  const S = { power: 'powerUp', trip: 'breaker', switch: 'breaker', reveal: 'reveal', ownerArrives: 'ownerArrives', noise: 'grate', bolt: 'catch', thawed: 'catch', safeOpen: 'chain' }[e.type]; if (S) snd?.play(S);
  if (e.type === 'line') { if (e.before) snd?.play(e.before); if (e.npc) speak(e.npc, pick(e.npc, story.lines[e.text]), { ...e, how: e.how || (e.muffled ? 'wall' : server.state.doors.gate ? 'rain' : 'room') }); else show((e.only && e.only !== me ? '(your partner) ' : '') + e.text); }
  else if (e.type === 'lieDead') speak(e.npc, scripted(e.npc, e.id)); else if (e.type === 'tape') { snd?.play('catch'); story.tape.reduce((t, l) => { setTimeout(() => show('The owner: ' + l), t * 1000); return t + 4.6; }, 0.4); voices?.sayAll('owner', story.tape, { how: 'phone' }); }
  else if (e.type === 'door') { if (e.open && e.id !== 'wardrobe') snd?.play(e.id === 'gate' ? 'chain' : 'door'); } else if (e.type === 'item') show(`${e.by === me ? 'You have' : 'Your partner has'} ${{ key11: 'key 11', key13: 'key 13', ledger: 'the ledger' }[e.id]}.`);
  else if (e.type === 'ring') { dress.ring(e.line, e.seconds); snd?.play('phone', { gain: 0.5 }); for (const [p, t] of Object.entries(e.heard)) if (t) show((p === me ? '' : '(your partner hears) ') + t); }
  else if (e.type === 'drum') snd?.setDrum(e.on); else if (e.type === 'ownerArrives') { dress.ownerArrives(); show('Headlights. He is home.'); } else if (e.type === 'ownerIn' && e.area !== 'laundry') snd?.play(e.area === 'office' ? 'chain' : 'door');
  else if (e.type === 'seen' || e.type === 'noise') { $('clock').classList.add('hit'); setTimeout(() => $('clock').classList.remove('hit'), 1600); }
  else if (e.type === 'reveal') { cut = 0; actors.voss?.setState('nervous'); setTimeout(() => speak('voss', pick('voss', story.firstSight)), 3400); }
  else if (e.type === 'atTheCar') for (const n of ['voss', 'dolores']) { const a = actors[n], c = atTheCar[n]; if (a) { a.root.position.set(c.x, 0, c.z); a.root.rotation.y = Math.atan2(c.face[0] - c.x, c.face[1] - c.z); } umbrella ||= createUmbrella(scene, actors.voss.root); }
  else if (e.type === 'document') { const d = DOCS[e.id]?.(e); panel(d ? `<img alt="" src="${paper(d).material.map.image.toDataURL('image/jpeg', 0.85)}">` : `<p style="white-space:pre-line">${DOC_TEXT[e.id]}</p>`); }
  else if (e.type === 'end') { panel(`<h2>${e.won ? 'You are out' : 'He found you'}</h2><p>${(story.endings[e.ending] || []).join('</p><p>')}</p>`); }
}
const scripted = (npc, justDied) => { const l = story.scripted(npc, game, { justDied, said: said[npc] }); said[npc].push(l); return l; };

// --- using things ---
let ask = null; // { text, digits, done }: waiting for numbers
function panel(html) { $('panel').hidden = !html; $('panel').firstElementChild.innerHTML = html || ''; }
const SHOW = { tape: 'the tape', register: 'the register', keyrack: 'the empty hooks', log: 'the housekeeping log', empty13: 'the empty room', short: 'that 13 is short', ice: 'the note on the ice machine', cord: 'the phone cord', answered: 'that somebody picked up', wall: 'the bank slips', voss: 'that you met Voss' };
const near = (id) => { const p = pos()[me], s = SPOTS[id]; return Math.hypot(p.x - s.x, p.z - s.z) <= s.r; };
function options() { // what E and the number keys do from where you stand, nearest first
  const s = server.state, send = (a) => () => server.send(me, a), hold = (id, label) => ({ id, label: 'Hold: ' + label, run: send({ type: 'hold', id }) }), o = [], add = (id, x) => { if (near(id) && x) o.push({ d: Math.hypot(pos()[me].x - SPOTS[id].x, pos()[me].z - SPOTS[id].z), ...x }); };
  if (s.holds[me]) return [{ label: 'Let go', run: send({ type: 'release' }) }]; if (s.talking[me]) return [{ label: 'Stop talking', run: send({ type: 'endTalk' }) }];
  add('lid', s.power ? (s.items.key11 ? null : hold('thaw', 'the switch marked ICE')) : hold('lid', 'the breaker lid')); if (!s.power && near('switches') && Object.entries(s.holds).some(([p, h]) => h === 'lid' && p !== me)) o.push({ d: 0, label: 'Throw a switch: keys 1 to 4', keys: (n) => n <= 4 && server.send(me, { type: 'switch', n }), run() {} });
  add('tape', { label: 'Play the answering machine', run: send({ type: 'playTape' }) }); add('register', { label: 'Read the register', run: send({ type: 'read', id: 'register' }) }); add('keyrack', { label: 'Look at the key rack', run: send({ type: 'read', id: 'keyrack' }) });
  if (!s.doors.gate) add('dolores', { label: 'Talk to Dolores', run: () => talk('dolores') }); add('safe', !s.ledger && { label: 'Open the safe', run: () => (ask = { text: 'Three digits', digits: 3, done: (n) => server.send(me, { type: 'safe', code: n }) }) });
  add('phone', story.spotLabel('phone', s) && { label: story.spotLabel('phone', s), keys: (n) => n <= 5 && server.send(me, { type: 'ring', n }), run() {} });
  add('key11', s.items.key11 ? null : s.thaw >= 1 ? { label: 'Take the key', run: send({ type: 'take', id: 'key11' }) } : { label: 'Read the note on the ice machine', run: send({ type: 'read', id: 'iceLabel' }) }); add('housekeeping', { label: 'Read the housekeeping log', run: send({ type: 'read', id: 'housekeeping' }) });
  add('catchLeft', story.spotLabel('catchLeft', s) && hold('catchLeft', 'a catch, stiff with paint')); add('catchRight', story.spotLabel('catchRight', s) && hold('catchRight', 'a catch, stiff with paint')); add('cord', story.spotLabel('cord', s) && { label: 'Look at the cord', run: send({ type: 'read', id: 'cord' }) });
  if (s.doors.wardrobe && !s.doors.gate) { add('voss', { label: 'Talk to Voss', run: () => talk('voss') }); add('wall', { label: 'Read the slips on the wall', run: send({ type: 'read', id: 'wall' }) }); } add('dryer', story.spotLabel('dryer', s) && hold('dryer', 'start the dryer'));
  if (s.ownerHere) { if (!s.doors.gate) for (const c of ['crankA', 'crankB']) add(c, hold(c, 'turn the crank')); add('grate', hold('grate', 'lift the grate')); }
  if (s.doors.gate && !s.over) add('car', { label: `Who gets the seat? 1 Voss, 2 Dolores, 3 nobody${s.items.ledger === me ? '. 4 burn the ledger' : ''}`, keys: (n) => (n === 4 ? server.send(me, { type: 'burnLedger' }) : n <= 3 && server.send(me, { type: 'vote', seat: ['voss', 'dolores', 'nobody'][n - 1] })), run() {} });
  const b = bodies[me].root.position; for (const d of Object.values(motel.doors)) { if (d.id === 'grate' || d.open) continue; const l = Math.hypot(d.x - b.x, d.z - b.z); if (l < 1.4 && !(d.id === 'wardrobe' && s.clues.short)) o.push({ d: l, label: d.id === 'wardrobe' ? 'Try the connecting door' : d.kind === 'hatch' ? 'Open the low hatch' : 'Try the door', run: send({ type: 'useDoor', id: d.id }) }); }
  const room = { room11: 'room11', decoy13: 'decoy13' }[motel.areaAt(b.x, b.z)?.id]; if (room && story.spotLabel('count', s)) o.push({ d: 2, label: 'Count the squares, wall to wall', run: () => (ask = { text: 'How many squares from the corridor wall to the far wall?', digits: 2, done: (n) => server.send(me, { type: 'count', room, n: +n }) }) });
  return o.sort((x, y) => x.d - y.d);
}
function talk(npc) { if (!server.send(me, { type: 'talk', npc }).ok) return; const l = story.opening(npc, server.state, said[npc]); said[npc].push(l); speak(npc, l); }
const showable = () => Object.keys(server.state.clues).filter((c) => SHOW[c]);
let choice = 0; // which of the nearby things E means. Q steps through them
const keys = new Set();
addEventListener('keydown', (e) => {
  if (e.code === 'Tab') e.preventDefault(); if (e.repeat) return; wake(); keys.add(e.code); const n = +(e.key >= '0' && e.key <= '9' ? e.key : NaN);
  if (ask) { if (e.code === 'Escape' || e.code === 'KeyE') ask = null; else if (e.code === 'Backspace') ask.got = (ask.got || '').slice(0, -1); else if (e.code === 'Enter' && ask.got) { const a = ask; ask = null; a.done(a.got); } else if (!Number.isNaN(n)) { ask.got = (ask.got || '') + n; if (ask.got.length >= ask.digits && ask.digits === 3) { const a = ask; ask = null; a.done(a.got); } } return; }
  if (!$('panel').hidden && !server.state.over) { if (['KeyE', 'KeyN', 'Escape', 'Space'].includes(e.code)) panel(); return; }
  if (e.code === 'Tab') { me = P.find((p) => p !== me); choice = 0; follow.reset(); for (const m of [bodies[P.find((p) => p !== me)].root]) m.traverse((o) => { if (o.isMesh) { o.material.opacity = 1; o.material.alphaHash = false; o.material.needsUpdate = true; } }); return; }
  if (e.code === 'KeyN') { const c = story.deal(P); panel(`<h2>Notes</h2><ul>${P.map((p) => c[p].map((k) => `<li><b>${p === me ? 'You' : 'Your partner'}, the ${k}.</b> ${story.cards[k]}</li>`).join('')).join('')}</ul><p>${showable().map((k) => SHOW[k]).join(', ')}</p>`); return; }
  const npc = server.state.talking[me]; if (npc && n > 0) { const c = showable()[n - 1]; if (c) server.send(me, { type: 'show', npc, clue: c }); return; } if (npc && e.code === 'KeyT') { speak(npc, scripted(npc)); return; }
  const o = options(); if (e.code === 'KeyQ') { choice++; return; } const it = o[choice % (o.length || 1)]; if (!Number.isNaN(n)) o.find((x) => x.keys)?.keys(n); else if (e.code === 'KeyE' && it) { it.run(); choice = 0; }
});
addEventListener('keyup', (e) => keys.delete(e.code)); renderer.domElement.addEventListener('click', () => { wake(); renderer.domElement.requestPointerLock?.(); });
addEventListener('mousemove', (e) => { if (!document.pointerLockElement) return; const b = bodies[me]; b.yaw -= e.movementX * 0.0024; b.pitch = Math.max(-0.5, Math.min(0.9, b.pitch + e.movementY * 0.002)); });

// --- every frame ---
const follow = createFollowCamera(camera, { occluders: () => motel.occluders, body: () => bodies[me].root });
const crouched = (p) => motel.areaAt(p.x, p.z)?.id === 'crawl' || Object.values(motel.doors).some((d) => d.kind === 'hatch' && d.open && Math.hypot(d.x - p.x, d.z - p.z) < 0.8);
let time = 0, stride = 0, sinceTick = 0, powered = false, nudged = '';
function step(dt) {
  time += dt; sinceTick += dt; if (sinceTick > 0.25) { sinceTick = 0; server.tick(); const n = story.nudgeLine(game, now()); if (n && n.text !== nudged) { nudged = n.text; n.who === 'room' ? show(n.text) : speak(n.who, n.text, { how: n.who === 'voss' && !server.state.doors.wardrobe ? 'wall' : 'room' }); } }
  const s = server.state, busy = !!s.holds[me] || !!s.talking[me] || !!ask || !$('panel').hidden || cut >= 0;
  for (const p of P) { const b = bodies[p], q = b.root.position, low = crouched(q), k = (c) => p === me && !busy && keys.has(c), f = k('KeyW') - k('KeyS'), r = k('KeyD') - k('KeyA'), moving = f || r, run = k('ShiftLeft') && !low;
    if (moving) { const h = b.yaw + Math.atan2(-r, f), sp = low ? 0.8 : run ? 3.6 : 1.6; let dh = h - b.root.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); b.root.rotation.y += dh * Math.min(1, dt * 10); const c = motel.collide({ x: q.x + Math.sin(h) * sp * dt, z: q.z + Math.cos(h) * sp * dt }, 0.28, low ? 0.9 : 1.7); q.x = c.x; q.z = c.z; stride += dt * (run ? 2.9 : 1.75); if (stride > 1) { stride = 0; snd?.footstep(run); } }
    b.play(low ? 'crouch_idle' : moving ? (run ? 'run' : 'walk') : 'idle'); b.mixer?.update(dt); b.root.visible = cut < 0; }
  for (const [id, open] of Object.entries(s.doors)) if (motel.doors[id] && motel.doors[id].open !== open) motel.setDoor(id, open); if (s.power !== powered) { powered = s.power; dress.power(powered); } dress.setGate(s.doors.gate); dress.setDrum(s.drum > 0); const held = Object.values(s.holds); dress.setCranking(held.includes('crankA') && held.includes('crankB'));
  const b = bodies[me], here = motel.areaAt(b.root.position.x, b.root.position.z); motel.update(dt); dress.update(dt, time, b.root.position); dress.batch?.show(here?.id, (id) => motel.doors[id].t > 0.02 || motel.doors[id].open); for (const n in actors) actors[n].update(dt); umbrella?.update(); for (const n in lips) lips[n].update(dt); owner?.update(dt, ownerPos(s, now()));
  if (snd) { snd.setArea(here?.id); snd.setPower(s.power); snd.update(dt); } red.visible = !s.clues.tape && Math.sin(time * 5) > 0;
  if (cut >= 0) { cut += dt; if (!sampleShot(revealShot, cut, camera)) { cut = -1; camera.fov = 55; camera.updateProjectionMatrix(); follow.reset(); } } else follow.update(b.root.position, b.yaw, b.pitch, dt, { crouch: crouched(b.root.position) });
  const left = Math.max(0, MINUTES * 60 - (now() - s.t0)), o = options(), it = o[choice % (o.length || 1)], npc = s.talking[me]; $('goal').textContent = goal(s); $('clock').textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`; $('who').textContent = `${me === 'p1' ? 'Player one' : 'Player two'}${here ? ', ' + here.name : ''}${s.holds[P.find((p) => p !== me)] ? '. The other one is holding something' : ''}`;
  const text = ask ? `${ask.text}: ${(ask.got || '') + '_'}${ask.digits === 2 ? '  then Enter' : ''}` : npc ? `T ask. Show: ${showable().map((c, i) => `${i + 1} ${SHOW[c]}`).join(', ') || 'nothing yet'}. E stop talking` : it ? `${it.keys ? '' : 'E  '}${it.label}${o.length > 1 ? '   (Q: something else)' : ''}` : ''; $('use').textContent = text; $('use').hidden = !text || cut >= 0;
}
const timer = new THREE.Clock(); let auto = true; renderer.setAnimationLoop(() => { if (!auto) return; step(Math.min(timer.getDelta(), 0.05)); composer.render(); });
window.__play = { game, server, bodies, loaded, step, keys, options, log, motel, dress, camera, follow, renderer, actors, spots: SPOTS, showable, choose(i) { choice = i; }, get me() { return me; }, get owner() { return owner; }, now, render: () => composer.render(), manual(v = true) { auto = !v; }, skip(sec) { clockShift += sec; }, // for tests: drive frames by hand, move the clock on
  save: (name) => new Promise((r) => { composer.render(); renderer.domElement.toBlob((b) => fetch('/__capture?name=' + name, { method: 'POST', body: b }).then(r), 'image/jpeg', 0.9); }) };
