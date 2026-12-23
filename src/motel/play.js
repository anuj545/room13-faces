// The whole game. On its own address with server/index.mjs behind it: two to four people, real time, voice. With ?solo (or ?seed=42) it runs in one tab,
// one person has both bodies and swaps with Tab, and whoever you leave keeps holding what they held.
import * as THREE from 'three';
import { modelLoader } from './loader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ContactPass, contactTarget } from './contact.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildMotel } from './build.js';
import { dressMotel } from './dress.js';
import { atTheCar, loadActor, revealShot, sampleShot } from './actors.js';
import { reflections, surfaceTime, surfacesReady } from './surfaces.js';
import { createFollowCamera } from './camera.js';
import { createOwner } from './owner.js';
import { createUmbrella } from './umbrella.js';
import { createSound } from './sound.js';
import { createVoices } from './voices.js';
import { booksDoc, documents, iceNote, paper, registerThirteen } from './documents.js';
import { furnish } from './furniture.js';
import { createLipSync } from '../lipsync.js';
import { CUES, captions } from './arrival.js';
import { START } from './office.js';
import { createTalk } from './talk.js';
import { createRoom, forPlayer } from '../rules/room.js';
import { MINUTES, SPOTS, goal, ownerPos } from '../rules/rules.js';
import * as story from '../rules/story.js';

const $ = (id) => document.getElementById(id), motelXZ = (p) => ({ x: 4 - p.x, z: 7.4 - p.z }), args = new URLSearchParams(location.search), safe = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

// --- the link: a room in this tab (practice) or a room on the server. Everything below only sees state and events ---
const solo = args.has('solo') || args.has('seed'), bodies = {}, T0 = performance.now(), real = () => (performance.now() - T0) / 1000; let clockShift = 0, me = 'p1', P = [], NAME = {}, HERE = {}, cards = {}, model = false, begun = false;
const now = () => real() + clockShift, link = { state: null, send() { return { ok: false }; }, step() {}, room: null };
const at = () => { const b = bodies[me].root.position; return { x: 4 - b.x, z: 7.4 - b.z }; };
function practise() {
  P = ['p1', 'p2']; NAME = { p1: 'You', p2: 'Your partner' }; HERE = { p1: true, p2: true }; P.forEach((p, i) => body(p, i, START[i])); const room = (link.room = createRoom(P, { now: now(), seed: +(args.get('seed') || Math.floor(Math.random() * 1e6)) })); cards = room.cards; link.state = room.state; let since = 0;
  const pos = () => Object.fromEntries(P.map((p) => { const b = bodies[p].root.position; return [p, { x: 4 - b.x, z: 7.4 - b.z }]; }));
  const deliver = (events) => { link.state = room.state; for (const e of events) { const mine = forPlayer(e, me), theirs = forPlayer(e, P.find((p) => p !== me)); if (mine) onEvent(mine); else if (theirs && (theirs.text || theirs.caption)) onEvent({ ...theirs, overheard: true }); } };
  link.send = (p, a) => { const r = room.act(p, a, now(), pos()); deliver(r.events); if (!r.ok) refuse(r.why); return r; }; link.step = (dt) => { since += dt; if (since > 0.25) { since = 0; deliver(room.tick(now(), pos())); } }; start();
}
let socket = null, talk = null; const early = []; // voice handshakes that came before we were ready
 const mem = { get: () => { try { return JSON.parse(sessionStorage.room13 || 'null'); } catch { return null; } }, set: (v) => { try { v ? (sessionStorage.room13 = JSON.stringify(v)) : delete sessionStorage.room13; } catch { /* private window */ } } };
function connect(name, code) {
  const old = mem.get(), again = old && old.code === code ? old : null, ws = (socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`)); let joined = false;
  const say = (d) => ws.readyState === 1 && ws.send(JSON.stringify(d)); ws.onopen = () => say({ t: 'join', name, room: code, id: again?.id, key: again?.key });
  link.start = () => say({ t: 'start' }); link.send = (p, a) => { say({ t: 'act', a }); return { ok: true }; }; link.signal = (to, data) => say({ t: 'rtc', to, data });
  let since = 0, last = ''; link.step = (dt) => { since += dt; if (since < 0.066) return; since = 0; const b = bodies[me], p = [+b.root.position.x.toFixed(2), +b.root.position.z.toFixed(2), +b.root.rotation.y.toFixed(2), b.gait === 'idle' ? 0 : 1], k = p.join(); if (k !== last) { last = k; say({ t: 'pos', p }); } };
  const clock = (t) => { const off = t - real(); if (!link.off || off > link.off || Math.abs(off - link.off) > 2) link.off = off; clockShift = link.off; }; // the quickest message is the truest
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.now) clock(d.now); if (d.state) link.state = d.state;
    if (d.t === 'joined') { joined = true; me = d.id; wake().then((ctx) => { talk ||= createTalk({ ctx, me, signal: (to, data) => link.signal(to, data) }); talk.people(Object.keys(NAME).filter((p) => HERE[p])); for (const [f, x] of early.splice(0)) talk.signal(f, x); }); mem.set({ code: d.code, id: d.id, key: d.key, name }); history.replaceState(null, '', '?room=' + d.code); }
    else if (d.t === 'lobby') { for (const p of d.players) { NAME[p.id] = p.name; HERE[p.id] = p.here; } if (!d.started) lobby(d); talk?.people(d.players.filter((p) => p.here).map((p) => p.id)); }
    else if (d.t === 'begin') { model = d.model; P = d.players.map((p) => p.id); P.forEach((p, i) => { if (!bodies[p]) body(p, i, d.at[p] || START[i]); }); cards = { [me]: d.cards }; start(); }
    else if (d.t === 'pos') { for (const [id, x, z, h, m] of d.at) if (id !== me && bodies[id]) bodies[id].to = { x, z, h, m }; }
    else if (d.t === 'ev') d.events.forEach(onEvent); else if (d.t === 'no') refuse(d.why); else if (d.t === 'rtc') talk ? talk.signal(d.from, d.data) : early.push([d.from, d.data]);
    else if (d.t === 'bad') { mem.set(null); joined = false; title(d.why); } };
  ws.onclose = () => { if (socket !== ws) return; if (joined) { show('Connection lost. Trying again.'); setTimeout(() => connect(name, mem.get()?.code), 2000); } else if (!$('title').hidden && !$('err').textContent) title('There is no game server at this address. You can still practise alone.'); };
}

// --- the picture ---
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.toneMapping = THREE.AgXToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a0d16); scene.fog = new THREE.FogExp2(0x0a0d16, 0.022); const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 160);
const motel = buildMotel(); scene.add(motel.root); const dress = dressMotel(scene); motel.colliders.push(...dress.colliders); motel.occluders.push(...dress.occluders);
const glint = reflections(renderer); motel.asphalt.envMap = glint.outside; motel.asphalt.envMapIntensity = 1; scene.environment = glint.inside; scene.environmentIntensity = 0.05; const composer = new EffectComposer(renderer, contactTarget()); composer.addPass(new RenderPass(scene, camera)); composer.addPass(new ContactPass(camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.28, 0.5, 1.4)); composer.addPass(new OutputPass());
const resize = () => { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();
{ // what the office still needed: a safe, a book on the counter, the answering machine's light
  const M = (geo, color, x, y, z, rough = 0.5, metal = 0) => { const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal })); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  M(new THREE.BoxGeometry(0.62, 0.7, 0.5), 0x2c3336, 3.2, 0.35, 7.7, 0.4, 0.7); M(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 32), 0xb9b4a6, 3.2, 0.42, 7.44, 0.3, 0.8).rotation.x = Math.PI / 2; M(new THREE.BoxGeometry(0.5, 0.05, 0.36), 0x5a2a22, 5.0, 1.15, 4.6, 0.7).rotation.y = 0.1; M(new THREE.BoxGeometry(0.44, 0.012, 0.32), 0xe9dfc6, 5.0, 1.18, 4.6, 0.9).rotation.y = 0.1; M(new THREE.BoxGeometry(0.26, 0.07, 0.2), 0x1d1b1a, 1.5, 0.79, 7.2, 0.4);
}
const red = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff2200 })); red.position.set(1.58, 0.83, 7.1); scene.add(red);
function inPlace(clip) { for (const t of clip.tracks) if (/Pelvis\.position$/.test(t.name)) { const v = t.values, n = v.length / 3; for (let k = 0; k < 3; k++) { const d = v[(n - 1) * 3 + k] - v[k]; for (let i = 0; i < n; i++) v[i * 3 + k] -= (d * i) / (n - 1); } } return clip; }
const loader = modelLoader(), actors = {}, lips = {}, TINT = [0xffffff, 0xd9b48a, 0x9fc2a0, 0xc79a9a]; let owner = null, voices = null, snd = null;
const people = loader.loadAsync('/fast/player.glb').then((g) => { for (const c of g.animations) if (!/pinned/.test(c.name)) inPlace(c); return g; });
function label(text) { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.font = '600 52px Georgia'; g.textAlign = 'center'; g.shadowColor = '#000'; g.shadowBlur = 12; g.fillStyle = '#efe6d0'; g.fillText(text, 256, 62); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.85 })); s.scale.set(0.9, 0.17, 1); s.position.y = 1.98; return s; }
function body(p, i, [x, z, h = 0.35]) {
  const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = h; scene.add(root); const b = (bodies[p] = { root, yaw: h, pitch: 0.12, acts: {}, gait: 'idle', play() {} }); if (!solo && p !== me) { b.tag = label(NAME[p]); root.add(b.tag); }
  b.ready = people.then((g) => { const m = clone(g.scene); m.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false; o.material = o.material.clone(); o.material.metalness = 0; o.material.roughnessMap = null; o.material.roughness = 0.72; if (i) o.material.color.set(TINT[i % 4]); }); root.add(m); // own materials each: the camera fades yours
    b.mixer = new THREE.AnimationMixer(m); for (const c of g.animations) b.acts[c.name.replace(/^[mf]_|_neutral_01$|_01$/g, '')] = b.mixer.clipAction(c); b.play = (n) => { const a = b.acts[n]; if (!a || a === b.cur) return; a.reset().fadeIn(0.2).play(); b.cur?.fadeOut(0.2); b.cur = a; }; b.play('idle'); });
}
const loaded = Promise.all([surfacesReady(), people, ...['dolores', 'voss'].map((n) => loadActor(n).then((a) => { actors[n] = a; scene.add(a.root); a.setState('idle'); })), createOwner(scene, { occluders: () => motel.occluders, onStep: (x, z) => snd?.play('step', { gain: 0.8 * near3(x, z) }) }).then((o) => (owner = o)), furnish(dress, { motel }) ]); loaded.then(() => stand());

// --- words and sound ---
const near3 = (x, z) => { const a = at(); return Math.min(1, 4 / Math.max(1, Math.hypot(a.x - x, a.z - z))); };
let waking = null; const wake = () => (waking ||= (async () => { const ctx = new AudioContext(); snd = createSound(ctx); for (const n of ['dolores', 'voss']) loaded.then(() => (lips[n] = createLipSync(actors[n].root, ctx))); voices = await createVoices(ctx, { onSpeak: (on) => snd.setVolume(on ? 0.5 : 0.85) }); voices.preload('owner', story.tape); return ctx; })());
const log = [], WHO = { dolores: 'Dolores', voss: 'Voss', owner: 'The owner' };
function show(text, secs = 3 + text.length * 0.055) { const d = document.createElement('div'); d.textContent = text; $('sub').append(d); while ($('sub').children.length > 3) $('sub').firstChild.remove(); setTimeout(() => d.remove(), secs * 1000); log.push(text); if (log.length > 80) log.shift(); }
function speak({ npc, text, how = 'room', delay = 0, caption, url, overheard }) {
  setTimeout(() => { const far = how === 'wall' || how === 'phone', shown = caption || text; if (shown) show((overheard ? '(your partner hears) ' : '') + (caption || `${far && npc === 'voss' ? 'A man' : WHO[npc]}: ${text}`)); if (!text) return;
    if (!overheard) voices?.say(npc, text, { how, url, lips: lips[npc] }); const a = actors[npc]; if (a && !far) { a.setState('talk'); setTimeout(() => a.setState('listen'), 1500 + text.length * 60); } }, delay * 1000);
}
function refuse(why) { const T = { 'too far': 'Not from here.', 'someone has it': 'Somebody has it already.', 'locked': 'Locked.', 'still frozen': 'Still frozen solid.', 'holding nothing': '', 'too loud': '', 'not talking': '', 'over': '', 'open': '', 'the line is dead': 'Dead.', 'not yet': 'Not yet.' }; const t = T[why] ?? why[0].toUpperCase() + why.slice(1) + '.'; if (t) show(t); if (/lock|chain|buzzer/i.test(why)) snd?.play('locked'); }
const DOCS = { register: (e) => (e.pages ? booksDoc('register', e.pages) : registerThirteen), wall: (e) => booksDoc('wall', e.pages), housekeeping: () => documents.housekeeping, iceLabel: () => iceNote };
const DOC_TEXT = { keyrack: 'Sixteen hooks. Every key is there except 11 and 13.', cord: story.cordNote, ledger: story.ledgerText.join('\n') };
const THING = { lid: 'the breaker lid', thaw: 'the ice switch', catchLeft: 'a catch', catchRight: 'a catch', grate: 'the grate', crankA: 'a crank', crankB: 'a crank', dryer: 'the dryer button' }, minutes = (s) => { const m = Math.max(1, Math.round(s / 60)); return `${['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'][m] || m} minute${m > 1 ? 's' : ''}, at most.`; };
let cut = -1, umbrella = null, told13 = false;
function onEvent(e) {
  const T = { power: 'The lights stutter, then hold.', trip: 'The breaker trips. The switches reset.', thawed: 'In the ice room, something brass drops loose.', safeWrong: 'The safe does not open.', safeOpen: 'Three bolts turn. Inside, a second set of books.', ledgerBurned: 'The ledger burns.', count: e.type === 'count' && `Noted: ${e.n} squares.`, noise: `${e.cost} seconds lost.`, seen: e.type === 'seen' && `${e.player === me || e.how === 'chain' ? '' : NAME[e.player] + ' was seen. '}${e.cost} seconds lost.`, hurry: e.type === 'hurry' && minutes(e.left) }[e.type]; if (T) show(T);
  const S = { power: 'powerUp', trip: 'breaker', switch: 'breaker', reveal: 'reveal', ownerArrives: 'ownerArrives', noise: 'grate', bolt: 'catch', thawed: 'catch', safeOpen: 'chain' }[e.type]; if (S) snd?.play(S);
  if (e.type === 'say') { if (e.before && !e.overheard) snd?.play(e.before); speak(e); } else if (e.type === 'note') show((e.overheard ? '(your partner) ' : '') + e.text);
  else if (e.type === 'tape') { snd?.play('catch'); e.lines.reduce((t, l) => { setTimeout(() => show('The owner: ' + l), t * 1000); return t + 4.6; }, 0.4); voices?.sayAll('owner', e.lines, { how: 'phone' }); }
  else if (e.type === 'door') { const d = motel.doors[e.id]; if (e.open && e.id !== 'wardrobe') snd?.play(e.id === 'gate' ? 'chain' : 'door', { gain: d ? 0.25 + 0.75 * near3(4 - d.x, 7.4 - d.z) : 1 }); } else if (e.type === 'item') show(`${e.by === me ? 'You have' : NAME[e.by] + ' has'} ${{ key11: 'key 11', key13: 'key 13', ledger: 'the ledger' }[e.id]}.`);
  else if (e.type === 'cough') snd?.play('cough', { gain: 0.5 + 0.5 * near3(e.x, e.z) });
  else if (e.type === 'ring') { dress.ring(e.line, e.seconds); snd?.play('phone', { gain: 0.6 * near3(e.x, e.z) }); }
  else if (e.type === 'drum') snd?.setDrum(e.on); else if (e.type === 'ownerArrives') { dress.ownerArrives(); show('Headlights. He is home.'); } else if (e.type === 'ownerIn') { if (e.area === 'office') snd?.play('chain'); else if (e.area === 'corridor' && !told13) { told13 = true; snd?.play('door'); } }
  else if (e.type === 'seen' || e.type === 'noise') { $('clock').classList.add('hit'); setTimeout(() => $('clock').classList.remove('hit'), 1600); }
  else if (e.type === 'reveal') { cut = 0; panel(); actors.voss?.setState('nervous'); }
  else if (e.type === 'atTheCar') sheltered();
  else if (e.type === 'document') { const d = DOCS[e.id]?.(e); panel(d ? `<img alt="" src="${paper(d).material.map.image.toDataURL('image/jpeg', 0.85)}">` : `<p style="white-space:pre-line">${DOC_TEXT[e.id]}</p>`); }
  else if (e.type === 'end') setTimeout(() => { document.exitPointerLock?.(); const m = Math.floor(e.seconds / 60); panel(`<h2>${e.won ? 'You are out' : 'He found you'}</h2>${e.lines.map((l) => `<p>${l}</p>`).join('')}<p class="dim">${e.won ? `${m} minutes. ` : ''}There are other ways this ends.</p><button id="again">Back to the front desk</button>`); $('again').onclick = () => { mem.set(null); location.href = location.pathname + (solo ? '?solo' : ''); }; }, e.won ? 1500 : 600);
}
const bodiesInTheWay = { voss: { r: 0.2, x1: -99, x2: -99, z1: -99, z2: -99, y1: 0, y2: 1.7 }, dolores: { r: 0.2, x1: -99, x2: -99, z1: -99, z2: -99, y1: 0, y2: 1.7 } }; motel.colliders.push(...Object.values(bodiesInTheWay)); // nobody walks through Dolores
function stand() { for (const n in bodiesInTheWay) { const p = actors[n]?.root.position, c = bodiesInTheWay[n]; if (p) Object.assign(c, { x1: p.x - c.r, x2: p.x + c.r, z1: p.z - c.r, z2: p.z + c.r }); } }
function sheltered() { if (umbrella || !actors.voss || !actors.dolores) return; for (const n of ['voss', 'dolores']) { const a = actors[n], c = atTheCar[n]; a.root.position.set(c.x, 0, c.z); a.root.rotation.y = Math.atan2(c.face[0] - c.x, c.face[1] - c.z); } stand(); umbrella = createUmbrella(scene, actors.voss.root); }

// --- using things ---
let ask = null; // { text, digits, done }: waiting for numbers. With words: true, for a sentence
function panel(html) { $('panel').hidden = !html; $('panel').firstElementChild.innerHTML = html || ''; }
const SHOW = { tape: 'the tape', register: 'the register', keyrack: 'the empty hooks', log: 'the housekeeping log', empty13: 'the empty room', short: 'that 13 is short', ice: 'the note on the ice machine', cord: 'the phone cord', answered: 'that somebody picked up', wall: 'the bank slips', voss: 'that you met Voss' };
const near = (id) => { const p = at(), s = SPOTS[id]; return Math.hypot(p.x - s.x, p.z - s.z) <= s.r; };
function options() { // what E and the number keys do from where you stand, nearest first
  const s = link.state, send = (a) => () => link.send(me, a), hold = (id, label) => ({ id, label: 'Hold: ' + label, run: send({ type: 'hold', id }) }), o = [], add = (id, x) => { if (near(id) && x) o.push({ d: Math.hypot(at().x - SPOTS[id].x, at().z - SPOTS[id].z), ...x }); };
  if (s.holds[me]) return [{ label: 'Let go of ' + THING[s.holds[me]], run: send({ type: 'release' }) }]; if (s.talking[me]) return [{ label: 'Stop talking', run: send({ type: 'endTalk' }) }];
  add('lid', s.power ? (s.items.key11 ? null : hold('thaw', 'the switch marked ICE')) : hold('lid', 'the breaker lid')); if (!s.power && near('switches') && Object.entries(s.holds).some(([p, h]) => h === 'lid' && p !== me)) o.push({ d: 0, label: 'Throw a switch: keys 1 to 4', keys: (n) => n <= 4 && link.send(me, { type: 'switch', n }), run() {} });
  if (s.power) add('tape', { label: 'Play the answering machine', run: send({ type: 'playTape' }) }); add('register', { label: 'Read the register', run: send({ type: 'read', id: 'register' }) }); add('keyrack', { label: 'Look at the key rack', run: send({ type: 'read', id: 'keyrack' }) });
  if (!s.doors.gate) add('dolores', { label: 'Talk to Dolores', run: send({ type: 'talk', npc: 'dolores' }) }); add('safe', !s.ledger && { label: 'Open the safe', run: () => (ask = { text: 'Three digits', digits: 3, done: (n) => link.send(me, { type: 'safe', code: n }) }) }); if (s.items.ledger === me && !s.doors.gate) add('dolores', { label: 'Burn the ledger', run: send({ type: 'burnLedger' }) });
  add('phone', story.spotLabel('phone', s) && { label: story.spotLabel('phone', s), keys: (n) => n <= 5 && link.send(me, { type: 'ring', n }), run() {} });
  add('key11', s.items.key11 ? null : s.thaw >= 1 ? { label: 'Take the key', run: send({ type: 'take', id: 'key11' }) } : { label: 'Read the note on the ice machine', run: send({ type: 'read', id: 'iceLabel' }) }); add('housekeeping', { label: 'Read the housekeeping log', run: send({ type: 'read', id: 'housekeeping' }) });
  add('catchLeft', story.spotLabel('catchLeft', s) && hold('catchLeft', 'a catch, stiff with paint')); add('catchRight', story.spotLabel('catchRight', s) && hold('catchRight', 'a catch, stiff with paint')); add('cord', story.spotLabel('cord', s) && { label: 'Look at the cord', run: send({ type: 'read', id: 'cord' }) });
  if (s.doors.wardrobe && !s.doors.gate && motel.areaAt(bodies[me].root.position.x, bodies[me].root.position.z)?.id !== 'decoy13') { add('voss', { label: 'Talk to Voss', run: send({ type: 'talk', npc: 'voss' }) }); add('wall', { label: 'Read the slips on the wall', run: send({ type: 'read', id: 'wall' }) }); } add('dryer', story.spotLabel('dryer', s) && hold('dryer', 'start the dryer'));
  if (s.ownerHere) { if (!s.doors.gate) for (const c of ['crankA', 'crankB']) add(c, hold(c, 'turn the crank marked GATE')); add('grate', hold('grate', 'lift the grate')); }
  if (s.doors.gate && !s.over) add('car', { label: `Who gets the seat? 1 Voss, 2 Dolores, 3 nobody${s.items.ledger === me ? '. 4 burn the ledger' : ''}`, keys: (n) => (n === 4 ? link.send(me, { type: 'burnLedger' }) : n <= 3 && link.send(me, { type: 'vote', seat: ['voss', 'dolores', 'nobody'][n - 1] })), run() {} });
  const b = bodies[me].root.position; for (const d of Object.values(motel.doors)) { if (d.id === 'grate' || d.open) continue; const l = Math.hypot(d.x - b.x, d.z - b.z); if (l < 1.4 && !(d.id === 'wardrobe' && s.clues.short)) o.push({ d: l, label: d.id === 'wardrobe' ? 'Try the connecting door' : d.kind === 'hatch' ? 'Open the low hatch' : 'Try the door', run: send({ type: 'useDoor', id: d.id }) }); }
  const room = { room11: 'room11', decoy13: 'decoy13' }[motel.areaAt(b.x, b.z)?.id]; if (room && story.spotLabel('count', s)) o.push({ d: 2, label: 'Count the squares, wall to wall', run: () => (ask = { text: 'How many squares from the corridor wall to the far wall?', digits: 2, done: (n) => link.send(me, { type: 'count', room, n: +n }) }) });
  return o.sort((x, y) => x.d - y.d);
}
const found = () => Object.keys(link.state.clues).filter((c) => SHOW[c]), showable = () => found().slice(-9).reverse(); // newest first, and never more than there are number keys
const notes = () => panel(`<h2>What you know</h2><ul>${(solo ? P : [me]).map((p) => (cards[p] || []).map((k) => `<li><b>${solo ? (p === me ? 'You' : 'Your partner') + ', the ' : 'You are the '}${k}.</b> ${story.cards[k]}</li>`).join('')).join('')}</ul>${solo ? '' : '<p class="dim">The others cannot see this. Tell them.</p>'}${found().length ? `<h2>Found</h2><p>${found().map((k) => SHOW[k]).join(', ')}.</p>` : ''}<p class="dim">N closes this.</p>`);
let choice = 0; // which of the nearby things E means. Q steps through them
const keys = new Set();
addEventListener('keydown', (e) => {
  if (!begun) return; if (e.code === 'Tab') e.preventDefault(); if (e.repeat) return; if (intro >= 0) return void (intro = Math.max(intro, 12.2)); wake(); const n = +(e.key >= '0' && e.key <= '9' ? e.key : NaN);
  if (ask?.words) { e.preventDefault(); if (e.code === 'Escape') ask = null; else if (e.code === 'Backspace') ask.got = ask.got.slice(0, -1); else if (e.code === 'Enter') { const a = ask; ask = null; if (a.got.trim()) a.done(a.got.trim()); } else if (e.key.length === 1 && ask.got.length < 160) ask.got += e.key; return; }
  keys.add(e.code); if (ask) { if (e.code === 'Escape' || e.code === 'KeyE') ask = null; else if (e.code === 'Backspace') ask.got = (ask.got || '').slice(0, -1); else if (e.code === 'Enter' && ask.got) { const a = ask; ask = null; a.done(a.got); } else if (!Number.isNaN(n)) { ask.got = (ask.got || '') + n; if (ask.got.length >= ask.digits && ask.digits === 3) { const a = ask; ask = null; a.done(a.got); } } return; }
  if (!$('panel').hidden) { if (!link.state.over && ['KeyE', 'KeyN', 'Escape', 'Space'].includes(e.code)) panel(); return; }
  if (e.code === 'KeyN') return notes(); if (e.code === 'KeyM' && talk) return void show(talk.mute() ? 'Your microphone is off.' : 'Your microphone is on.');
  if (e.code === 'Tab' && solo) { me = P.find((p) => p !== me); choice = 0; follow.reset(); return; }
  const npc = link.state.talking[me]; if (npc && n > 0) { const c = showable()[n - 1]; if (c) link.send(me, { type: 'show', npc, clue: c }); return; }
  if (npc && e.code === 'KeyT') { if (model) { e.preventDefault(); keys.clear(); ask = { words: true, got: '', text: 'Say', done: (text) => { show('You: ' + text); link.send(me, { type: 'ask', npc, text }); } }; } else link.send(me, { type: 'ask', npc }); return; }
  const o = options(); if (e.code === 'KeyQ') { choice++; return; } const it = o[choice % (o.length || 1)]; if (!Number.isNaN(n)) o.find((x) => x.keys)?.keys(n); else if (e.code === 'KeyE' && it) { it.run(); choice = 0; }
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear()); renderer.domElement.addEventListener('click', () => { if (!begun) return; wake(); renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); });
addEventListener('mousemove', (e) => { if (!document.pointerLockElement) return; const b = bodies[me]; b.yaw -= e.movementX * 0.0024; b.pitch = Math.max(-0.5, Math.min(0.9, b.pitch + e.movementY * 0.002)); });

// --- the front desk: names, a code, who is here ---
function title(err = '') { $('title').hidden = false; $('err').textContent = err; $('form').hidden = false; $('lobby').hidden = true; }
function lobby(d) { $('title').hidden = false; $('form').hidden = true; $('lobby').hidden = false; $('code').textContent = d.code; $('names').replaceChildren(...d.players.map((p) => { const li = document.createElement('li'); li.textContent = p.name + (p.id === d.host ? ', holding the key' : ''); return li; })); const mine = d.host === me; $('lock').hidden = !mine; $('lock').disabled = d.players.length < 2; $('waiting').textContent = d.players.length < 2 ? 'Waiting for one more. Send them the address of this page.' : mine ? 'Everybody here? Then lock the door.' : 'Waiting for the door to be locked.'; }
const enter = async (code) => { const name = $('name').value.trim(); if (!name) { $('err').textContent = 'What do they call you?'; return $('name').focus(); } try { localStorage.room13name = name; } catch { /* private window */ } $('err').textContent = ''; wake().then((ctx) => ctx.resume()); connect(name, code); };
$('form').onsubmit = (e) => { e.preventDefault(); enter($('room').value.trim().toUpperCase()); }; $('new').onclick = () => enter(''); $('alone').onclick = () => (location.search = '?solo'); $('lock').onclick = () => link.start(); $('copy').onclick = async () => { try { await navigator.clipboard.writeText(location.href); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = location.href; } };
$('mic').onclick = async () => { await wake(); try { await talk.mic(); $('mic').textContent = 'Microphone on'; $('mic').disabled = true; } catch { $('mic').textContent = 'No microphone. You can still hear them.'; } };
let intro = -1; const ROAD = [[0, [24, 1.5, -22.5], [9.5, 4.7, -5], 50], [3.8, [15.5, 2.6, -20.5], [6, 3.9, -4], 48], [8, [2.9, 1.9, -7.6], [2.1, 1.6, 0], 50], [10.8, [2, 1.66, -1.7], [2, 1.55, 4], 50], [12.6, [2.1, 1.64, 0.9], [3.4, 1.4, 6], 54], [14.2, [2.2, 1.7, 1.0], [3.0, 1.3, 6], 55]]; // time, camera, look at, field of view. Motel coordinates
const curve = (k) => new THREE.CatmullRomCurve3(ROAD.map((r) => new THREE.Vector3(...r[k])), false, 'centripetal'), eye = curve(1), look = curve(2), va = new THREE.Vector3(), vb = new THREE.Vector3();
function road(t) { let i = 0; while (i < ROAD.length - 2 && t > ROAD[i + 1][0]) i++; const a = ROAD[i], b = ROAD[i + 1], u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))), k = (i + u) / (ROAD.length - 1); camera.position.copy(eye.getPoint(k, va)); camera.fov = a[3] + (b[3] - a[3]) * u; camera.updateProjectionMatrix(); camera.lookAt(look.getPoint(k, vb)); }
let cued = 0, told = -1;
function start() { begun = true; panel(); $('title').hidden = true; document.body.classList.remove('desk'); follow.reset(); if (link.state.over) return; const fresh = !link.state.power && now() - link.state.t0 < 20; if (!solo && fresh) { intro = 0; cued = 0; told = -1; dress.power(true); } if (link.state.doors.gate) loaded.then(sheltered); if (args.has('solo') || !fresh) wake(); }
function arrive(dt) { // the road, the one lit window, in through the door, and then the lights go
  intro += dt; while (cued < CUES.length && intro >= CUES[cued][0]) { const c = CUES[cued++][1]; if (c === 'door') { motel.setDoor('front', true); snd?.play('door'); } else if (c === 'chain') { motel.setDoor('front', false); snd?.play('chain'); } else if (c === 'dark') { dress.power(false); snd?.play('breaker'); } else snd?.play(c); }
  const i = captions.findIndex(([a, len]) => intro >= a && intro < a + len); if (i !== told) { told = i; if (i >= 0) show(captions[i][2], captions[i][1]); } road(Math.min(intro, 14.2)); if (intro >= 14.2) { intro = -1; camera.fov = 55; camera.updateProjectionMatrix(); follow.reset(); powered = false; notes(); }
}

// --- every frame ---
const follow = createFollowCamera(camera, { occluders: () => motel.occluders, body: () => bodies[me]?.root });
const crouched = (p) => motel.areaAt(p.x, p.z)?.id === 'crawl' || Object.values(motel.doors).some((d) => d.kind === 'hatch' && d.open && Math.hypot(d.x - p.x, d.z - p.z) < 0.8);
let time = 0, stride = 0, powered = false, lit = false; const desk = new THREE.Vector3(5, 0, -4);
function step(dt) {
  time += dt; surfaceTime(time); scene.environmentIntensity += ((powered ? 0.13 : 0.03) - scene.environmentIntensity) * Math.min(1, dt * 3); if (!begun) { motel.update(dt); if (!lit) { lit = true; dress.power(true); } dress.update(dt, time, desk); dress.batch?.show('forecourt', () => false); road(0.5 + Math.sin(time * 0.08) * 0.5); for (const n in actors) actors[n].update(dt); return; }
  link.step(dt); const s = link.state, busy = !!s.holds[me] || !!s.talking[me] || !!ask || !$('panel').hidden || cut >= 0 || intro >= 0, hidden = cut >= 0 || intro >= 0;
  for (const p of P) { const b = bodies[p], q = b.root.position, low = crouched(q); let gait = 'idle'; b.root.visible = !hidden && (solo || p === me || HERE[p]);
    if (solo || p === me) { const k = (c) => p === me && !busy && keys.has(c), f = k('KeyW') - k('KeyS'), r = k('KeyD') - k('KeyA'), run = k('ShiftLeft') && !low;
      if (f || r) { gait = run ? 'run' : 'walk'; const h = b.yaw + Math.atan2(-r, f), sp = low ? 0.8 : run ? 3.6 : 1.6; let dh = h - b.root.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); b.root.rotation.y += dh * Math.min(1, dt * 10); const c = motel.collide({ x: q.x + Math.sin(h) * sp * dt, z: q.z + Math.cos(h) * sp * dt }, 0.28, low ? 0.9 : 1.7); q.x = c.x; q.z = c.z; stride += dt * (run ? 2.9 : 1.75); if (stride > 1) { stride = 0; snd?.footstep(run); } } }
    else if (b.to) { const dx = b.to.x - q.x, dz = b.to.z - q.z, d = Math.hypot(dx, dz), u = d > 4 ? 1 : Math.min(1, dt * 11); q.x += dx * u; q.z += dz * u; let dh = b.to.h - b.root.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); b.root.rotation.y += dh * Math.min(1, dt * 12); b.pace = (b.pace || 0) * 0.85 + ((d * u) / Math.max(dt, 1e-3)) * 0.15; gait = b.pace > 2.4 ? 'run' : b.pace > 0.25 ? 'walk' : 'idle'; if (gait !== 'idle') { b.stride = (b.stride || 0) + dt * (gait === 'run' ? 2.9 : 1.75); if (b.stride > 1) { b.stride = 0; snd?.play('step', { gain: 0.5 * near3(4 - q.x, 7.4 - q.z) }); } } if (b.tag) b.tag.material.opacity = 0.85 * Math.min(1, Math.max(0, 1.4 - q.distanceTo(camera.position) / 9)); talk?.place(p, q.distanceTo(bodies[me].root.position), motel.areaAt(q.x, q.z)?.id === motel.areaAt(bodies[me].root.position.x, bodies[me].root.position.z)?.id); }
    b.gait = gait; b.play(low ? 'crouch_idle' : gait); b.mixer?.update(dt); }
  if (intro < 0) { const boss = ownerPos(s, now()); for (const [id, on] of Object.entries(s.doors)) { const open = on && !(id === 'wardrobe' && boss?.area === 'room11'); /* Voss pulls it to while he is in there */ if (motel.doors[id] && motel.doors[id].open !== open) motel.setDoor(id, open); } if (s.power !== powered) { powered = s.power; dress.power(powered); } } dress.setGate(s.doors.gate); { const o = ownerPos(s, now()); for (const [id, x, z] of [['yard', 38.25, 11.2], ['corner', 8, 19.6]]) { const near = !!o && Math.hypot(4 - o.x - x, 7.4 - o.z - z) < 3; if (dress.setWicket(id, near)) snd?.play('grate', { gain: 0.4 * near3(x, z) }); } } dress.setDrum(s.drum > 0); dress.setDark(Object.values(s.holds).includes('thaw')); const held = Object.values(s.holds); dress.setCranking(held.includes('crankA') && held.includes('crankB'));
  const b = bodies[me], q = b.root.position, here = intro >= 0 && intro < 10.8 ? { id: 'forecourt' } : motel.areaAt(q.x, q.z); motel.update(dt); dress.update(dt, time, intro >= 0 && intro < 10.8 ? desk : q); dress.batch?.show(here?.id, (id) => motel.doors[id].t > 0.02 || motel.doors[id].open); for (const n in actors) actors[n].update(dt); umbrella?.update(); for (const n in lips) lips[n].update(dt); owner?.update(dt, ownerPos(s, now()));
  if (snd) { snd.setArea(here?.id); snd.setPower(s.power); snd.update(dt); } red.visible = !s.clues.tape && s.power && Math.sin(time * 5) > 0; document.body.classList.toggle('film', hidden); if (intro >= 0) return arrive(dt);
  if (cut >= 0) { cut += dt; if (!sampleShot(revealShot, cut, camera)) { cut = -1; camera.fov = 55; camera.updateProjectionMatrix(); follow.reset(); } } else follow.update(q, b.yaw, b.pitch, dt, { crouch: crouched(q) });
  const left = Math.max(0, MINUTES * 60 - (now() - s.t0)), o = options(), it = o[choice % (o.length || 1)], npc = s.talking[me]; $('goal').textContent = goal(s); $('clock').textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
  $('who').textContent = solo ? `${me === 'p1' ? 'Player one' : 'Player two'}${here?.name ? ', ' + here.name : ''}${s.holds[P.find((p) => p !== me)] ? '. The other one is holding ' + THING[s.holds[P.find((p) => p !== me)]] : ''}` : [here?.name, ...P.filter((p) => p !== me).map((p) => `${NAME[p]}: ${!HERE[p] ? 'gone' : s.holds[p] ? 'holding ' + THING[s.holds[p]] : motel.areaAt(bodies[p].root.position.x, bodies[p].root.position.z)?.name || ''}${talk && talk.level(p) > 0.04 ? ' (speaking)' : ''}`)].filter(Boolean).join('  |  ');
  const text = ask ? `${ask.text}: ${(ask.got || '') + '_'}${ask.digits === 3 ? '' : '  then Enter'}` : npc ? `T ${model ? 'say something' : 'ask'}. Show: ${showable().map((c, i) => `${i + 1} ${SHOW[c]}`).join(', ') || 'nothing yet'}. E stop talking` : it ? `${it.keys ? '' : 'E  '}${it.label}${o.length > 1 ? '   (Q: something else)' : ''}` : ''; $('use').textContent = text; $('use').hidden = !text || hidden;
}
const timer = new THREE.Clock(); let auto = true; renderer.setAnimationLoop(() => { if (!auto) return; let dt = Math.min(timer.getDelta(), 0.5); while (dt > 0) { step(Math.min(dt, 0.05)); dt -= 0.05; } composer.render(); /* a slow machine drops pictures, never time */ });
if (solo) practise(); else { try { $('name').value = localStorage.room13name || ''; } catch { /* private window */ } const code = (args.get('room') || '').toUpperCase(), old = mem.get(); $('room').value = code; title(); if (old && code === old.code) connect(old.name, code); }
window.__play = { link, ownerPos, bodies, loaded, step, keys, options, log, motel, dress, camera, follow, renderer, actors, spots: SPOTS, showable, choose(i) { choice = i; }, get me() { return me; }, get game() { return link.room?.game; }, get talk() { return talk; }, get owner() { return owner; }, now, render: () => composer.render(), manual(v = true) { auto = !v; }, skip(sec) { clockShift += sec; }, // for tests: drive frames by hand, move the clock on
  save: (name) => new Promise((r) => { composer.render(); renderer.domElement.toBlob((b) => fetch('/__capture?name=' + name, { method: 'POST', body: b }).then(r), 'image/jpeg', 0.9); }) };
