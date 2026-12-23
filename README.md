# Room 13: motel, rules, characters and voices for Night Audit

A co-operative 3D escape room for 2 to 4 people in a browser. This repository holds the building, the rules and story, the faces and the voices. The live client and server are kept separately.

- **Wiring any of it into the game: `INTEGRATION.md`.** Start there.
- **Play it with other people: `npm install`, `npm run build`, `npm start`, open `http://localhost:8787`.** Names, room codes, two to four players, live voice, coming back after a lost connection. One process serves the page and the rooms. `PORT` changes the port, `/healthz` says whether it is up and which commit it runs, `ROOM13_REPLY` connects a model for free conversation.
- Microphones need https or localhost, so put it behind a tunnel or a proxy with a certificate that passes WebSockets through.
- **Try it alone:** "Practise alone" on the first screen, or `npm run dev` and `/play.html?solo`. One person plays both, Tab swaps.
- Rules and story: `src/rules`. `npm test` plays the whole game with 2, 3 and 4 players.
- Voices (Kokoro-82M, Apache 2.0): `voice/setup.sh` once, then `npm run voices` after changing any line. The tests fail if a line has no recording.
- `DESIGN.md` for the space and puzzles, `PLAYTEST.md` for running a game with people, `WEAKNESSES.md` for what is not good yet.

## Faces: Rocketbox avatars and lip-sync for Three.js

What is here

- `public/characters/dolores.glb` (7.1 MB): Microsoft Rocketbox Female Adult 09, facial rig, 9k triangles,
  1k JPEG textures (colour, normal, specular-derived roughness), 32 morph targets
  (15 Oculus visemes `AA_VI_00_Sil` … `AA_VI_14_U`, plus ARKit `AK_25_JawOpen`, `AK_09/10_EyeBlink*`,
  `AK_01/02_BrowDown*`, `AK_03_BrowInnerUp`, `AK_19/20_EyeSquint*`, `AK_21/22_EyeWide*`, `AK_27_MouthClose`,
  `AK_30/31_MouthFrown*`, `AK_32_MouthFunnel`, `AK_38_MouthPucker`, `AK_44/45_MouthSmile*`),
  clips `f_idle_neutral_01`, `f_gestic_talk_neutral_01`, `f_gestic_listen_neutral_01`, `f_idle_nervous_01`,
  `f_sit_chair_idle_neutral_01`.
- `public/characters/owner.glb` (7.1 MB): Business Male 01, same rig and target set, clips `m_idle_neutral_01`,
  `m_gestic_talk_neutral_01`, `m_gestic_listen_neutral_01`, `m_idle_nervous_01`, `m_cell_phone_talk_01`.
  Meant for the failure ending (the owner comes home) or a third voice; Voss stays a grille by design.
- `src/lipsync.js`: amplitude-and-band lip-sync. No model, no network. Reads the NPC's audio through an
  AnalyserNode and drives jaw, wide and round shapes, with blinks.
- `tools/rocketbox_to_glb.py`: the Blender 5.3 conversion (hipoly only, textures rebuilt from the Textures
  folder, shape keys trimmed, animation FBX retargeted by baking world rotations through constraints,
  one GLB with skin, morphs and all clips). Any other Rocketbox avatar converts the same way.
- `viewer.html` + `src/viewer.js`: test scene in the Room 13 palette with clip buttons and a synthetic voice.

Use in the game

```js
import { createLipSync } from './lipsync.js';
const gltf = await new GLTFLoader().loadAsync('/characters/dolores.glb');
scene.add(gltf.scene);                             // already 1 unit = 1 m, Y up, feet at y = 0
const mixer = new THREE.AnimationMixer(gltf.scene);
const clips = Object.fromEntries(gltf.animations.map((c) => [c.name, mixer.clipAction(c)]));
clips.f_idle_neutral_01.play();

const lips = createLipSync(gltf.scene, audioContext);
lips.attach(ttsAudioElement);                      // or a MediaStream from the realtime voice API
// per frame
mixer.update(dt); lips.update(dt);
```

State to animation: listening = `f_gestic_listen_neutral_01`, speaking = `f_gestic_talk_neutral_01`,
suspicion above 60 = `f_idle_nervous_01`, otherwise `f_idle_neutral_01`; crossfade 0.35 s.
Expressions on top of the lip-sync: suspicious = BrowDown 0.7 + EyeSquint 0.5; pleased = MouthSmile 0.6;
alarmed = EyeWide 0.8 + BrowInnerUp 0.6. Set them by morph target name, additive, every frame.

Rebuild a character

```
assets/tools/Blender.app/Contents/MacOS/Blender -b -P tools/rocketbox_to_glb.py -- \
  <avatar>_facial.fbx public/characters/<name>.glb <anim1>.max.fbx <anim2>.max.fbx ...
```

Licences: Microsoft Rocketbox avatars and animations are MIT (github.com/microsoft/Microsoft-Rocketbox).
Code here is MIT. Furniture models and the photographed surfaces are Poly Haven, CC0.

## The motel (new)

`npx vite`, then open `/motel.html`: nine connected areas you can walk, with doors, storm, staged power and furniture you cannot walk through.

- `DESIGN.md`: the space, the puzzles and the minute by minute plan.
- `src/motel/layout.js`: every wall, door and dimension as data. Change numbers here.
- `src/motel/build.js`: turns the layout into meshes, colliders and doors. `setDoor(id, open)` is the only call a game server needs.
- `src/motel/dress.js`: furniture, lights, weather and the power state.
- `media/motel-walkthrough-1.mp4`: a walk from the car to the back lot.

This is a blockout for judging space, light and flow. It has no puzzles or networking, and crouched movement slides rather than steps.

### Plugging the motel into Room 13

`src/motel/area.js` is an area module in the `src/areas` shape: `{ id, build(ctx) }`. It leaves out the office, forecourt, sky and moon, because the game already has them.

- It joins the office's west wall. Cut one opening there: centre z = 3.2, 1.0 m wide, 2.1 m high. The module hangs the door.
- `colliders` are `{ minX, maxX, minZ, maxZ, minY, maxY, door }`. Skip those with a `door` id while that door is open. Compare `minY` with the player's height: 1.7 standing, 0.9 crouched. Hatches need a crouch.
- `interactables` have ids like `door:room11`. Feed the server's answer back as `state.doors = { room11: true }`.
- Call `setViewer(x, z)` each frame. Seven real lights follow the player, however big the motel gets.
- `areaAt(x, z)` names the area, for ambience and captions.

### Voss, the reveal and sound

- `public/characters/voss.glb`: Rocketbox Male Adult 03, same 32 face shapes as Dolores, clips for idle, nervous, listen, talk and sit.
- `src/motel/actors.js`: `loadActor('voss')` places Voss in the hidden half of 13. `setState('nervous' | 'listen' | 'talk' | 'idle' | 'sit')`. Pass `actor.root` to `createLipSync` for the mouth.
- `revealShot` and `sampleShot(shot, t, camera)` in the same file: the 5.2 second camera move when the wardrobe opens. Run it for every player at once, then hand control back. `media/voss-reveal.mp4` shows it.
- These use motel coordinates. Inside the area module, put the actor in `ctx.root`. For the camera, convert with `toHost(x, z)`.
- `src/motel/sound.js`: `createSound(audioContext)`, then `setArea(id)`, `setPower(on)`, `update(dt)`, `footstep(run)` and `play(name)`. Ten atmospheres and fourteen effects, all synthesised, no files. `play('knock', { muffled: true })` is a knock heard through a wall. Pass `out: pannerNode` to place a sound in the room.
- `src/motel/documents.js`: the housekeeping log as text, for a readable close-up.

### The rules (server side)

`src/rules/rules.js` is the whole puzzle chain as one pure module: no Three.js, no network. `npm test` plays it with 2, 3 and 4 bots and tries to cheat.

- `createGame(playerIds, { now, seed })` makes the state. `act(state, player, action, { now, pos })` handles one action. Call `tick(state, now)` about four times a second. Times are in seconds.
- Each returns `events` to broadcast: `power`, `door`, `clue`, `document`, `reveal`, `ownerArrives`, `end` and others. Send clients `publicState(state)`, which leaves out the safe code.
- Actions: `hold`, `release`, `switch`, `playTape`, `talk`, `endTalk`, `read`, `show`, `take`, `useDoor`, `count`, `safe`, `burnLedger`, `vote`.
- `SPOTS` says where each thing is used from, in host coordinates. The first block is the existing office and is my estimate: check those against the real furniture.
- Doors open because a clue was shown, never because of what the model said. `npcBrief(state)` gives the one lie each character is on and the facts they may admit. Give the model only that.
- `goal(state)` is the single line for the screen. `nudge(state, now)` returns a hint level after four quiet minutes.
- The safe code changes every game. `booksDoc('wall' | 'register', pages)` in `documents.js` draws the two pages players compare.

### The words, and the owner

- `src/rules/story.js`: every line the rules can call for, keyed to the ids they send, plus role cards, endings, nudges and stall lines. `npm test` fails if one is missing.
- `promptFor(npc, state, { player, said })` builds the system prompt from only what that character may know now. `scripted(npc, state, { said, justDied })` gives a written line when a lie dies or the model is slow. `nudgeLine(state, now)` gives the hint and who says it.
- The owner: `state.ownerHere` starts it in the area module. Play the `ownerArrives` sound at the same moment. The light needs the office front window to be a real opening, and blinds in it. `media/owner-arrives.mp4` shows it.

### Moves for the live players

- `public/characters/moves.glb` (0.7 MB): crouch, knock, listen and try-the-handle, animation only. They fit any Rocketbox body, and were tested on the live game's `rocketbox-v0.glb`.
- `src/motel/moves.js`: `loadMoves()` once, then `addMoves(mixer, extra, walkClip)` for each character gives `crouch`, `crouchWalk`, `knock`, `listen` and `tryDoor`. Crouched head height is 0.91 m, and the crawlspace is 1.25 m.
- `story.js` also has `opening(npc, state)` and `spotLabel(id, state)`, which returns null while a prompt would spoil something.
- `registerThirteen` in `documents.js` is the register page before the wardrobe opens, with the checked-out box blank.

### Furniture

- `public/props.glb` (3.5 MB, one file) and `src/motel/furniture.js`. In the area module, call `area.furnish()` once after `build`. Do not await it: the plain stand-ins show until it has loaded, then hide.
- Models are from Poly Haven (polyhaven.com), CC0. `tools/pack_props.py` rebuilds the file from their glTF downloads. The beds and bedside lamps are made in code.
- `vossCloseUp` in `actors.js` frames Voss for a conversation.

### Drawing cost

`furnish()` also merges everything that never moves (`src/motel/batch.js`) and hides furniture in rooms you cannot see into. Draw calls per frame, shadows included, measured at 1280 x 720 on the test page:

| View | Before | After |
|---|---|---|
| Office | 1488 | 542 |
| Corridor | 1192 | 389 |
| Room 11 | 775 | 279 |
| Room 13 | 1207 | 332 |
| Back lot | 565 | 215 |

It relies on `setViewer(x, z)` being called each frame. Give anything of yours that moves inside the motel `userData.dynamic = true` before calling `furnish()`.

### The owner's headlights in an office with no window

`src/motel/sweep.js`: `createOwnerSweep(group, { front, back })` needs no window and no blinds in the model, the light carries them. `front` and `back` are the z of the front and back walls. Call `start()` on `ownerArrives` and multiply the office lights by what `update(dt)` returns. The player has to cast shadows. `media/owner-arrives.mp4` shows it.

`area.needsCrouch(x, z)` says when to crouch a player automatically: in the crawlspace and at an open hatch.

### The opening

`src/motel/arrival.js`: `createArrival(scene, { front: 4.5 })`, then `play({ caption, cue })`, and `update(dt, camera)` each frame while `playing`. It runs 14 seconds: the road sign, the car park, in at the door, and the lights die. It brings its own sign, car and kerbs, in host coordinates.

- Play it for everybody when the host locks the door, and start the clock when it ends. Any key can call `skip()`, which still shows the lights go.
- Keep the office lights on until the `dark` cue. Hide players and the HUD. `cue` names match `sound.js`: `thunder`, `door`, `chain`. For `dark` play `powerDown`.
- Captions are in `captions`. `media/arrival.mp4` shows the shot without them.

`src/motel/cars.js` has a proper sedan, used everywhere the boxes were.
