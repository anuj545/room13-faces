# Wiring list for the game client and server

**The short way: nothing to wire.** This repository now runs the whole game for two to four people. On the machine that hosts it:

```
git pull && npm install && npm run build && npm start
```

Then point the tunnel at port 8787. `npm test` plays a full two-person game against the real server first. The rest of this list is for keeping a different client.

Everything here is in this repository and tested on its own. In order of what a player notices most.

**Everything below is already connected in `src/motel/play.js`.** Run `npm run dev` and open `/play.html`: the whole game in one tab, one person with both bodies (Tab swaps). Read it as the worked example.

## 1. Voices

**Scripted lines** are recorded in `public/voice`. Copy the folder and use `src/motel/voices.js`:

```js
const voices = await createVoices(audioContext, { onSpeak: (on) => sound.setVolume(on ? 0.5 : 0.8) });
const line = voices.say(npc, text, { how, url, lips }) || oldBrowserSpeech(npc, text);
```

| When | how |
|---|---|
| Face to face | `room` |
| The tape | `phone`, with `voices.sayAll('owner', tape, { how: 'phone' })` |
| Voss before the wardrobe opens (`muffled`) | `wall` |
| Pleas at the car | `rain` |
| A line event with its own `how` | that one |
| A line event with `before` and `delay` | play that sound at once, and pass `delay` to `say` |

**Live replies** are spoken on the server, in the same voices. Once: `sh voice/setup.sh` (downloads 326 MB from Hugging Face, Apache 2.0, checksum checked). Then:

```js
import { createVoice, createVoiceStore } from './voice/voice.mjs';
const store = createVoiceStore(await createVoice());
// sending a reply:   { npc, text, voice: store.add(npc, text) }     the browser passes voice as url
// in the http handler, before the static files:   if (await store.handle(req, res)) return;
```

A reply takes under a second to make on an M-series Mac. Never let the browser send text to be spoken.

## 2. The camera

`src/motel/camera.js` replaces the third person camera. Your own body never covers more than a fifth of the picture, even with a wall behind you.

```js
const follow = createFollowCamera(camera, { occluders: () => [...officeWalls, ...area.occluders], body: () => me.model });
follow.update(me.position, yaw, pitch, dt, { crouch });   // each frame, instead of placing the camera yourself. yaw 0 looks towards +z
follow.reset();                                           // after a cut or a teleport, so it does not fly across the room
```

It costs about 0.1 ms a frame. It changes the opacity of `body`, so do not share that player's materials with anybody else: clone them first.

## 3. Ring a room (`createGame(players, { phones: true })`)

- Spots `phone` (host -5.4, 0.7, beside the wall phone) and `cord` (in 13). Labels from `spotLabel`: null means show nothing.
- At `phone`, keys 1 to 5 send `{ type: 'ring', n }`. At `cord`, E sends `{ type: 'read', id: 'cord' }`; show `cordNote`.
- Event `ring`: `area.ring(line, seconds)` blinks the lamp. Play the `phone` sound at `x, z` in 3D. Each player sees only their own line in `heard[playerId]`.
- Line events can carry `only` (one player) or `except` (everybody else), and `caption`: show the caption in place of the words. Send them that way from the server. The caller hears Voss on the line, the player in 13 hears him through the wall.

## 4. The dryer (`{ dryer: true }`)

- Spot `dryer`: E held sends `{ type: 'hold', id: 'dryer' }`, released sends `release`.
- `state.drum` is the seconds of noise left. `sound.setDrum(state.drum > 0)`; the machine turns by itself from `area.update`.
- Event `noise`: play `grate`, flash the clock, take the time from `state.t0`.

## 5. The owner comes in (`{ owner: true }`)

Until now nothing happened after the headlights, and both blind testers strolled out. With this on, Dolores warns people 55 seconds after he arrives. Twenty seconds later he is in the office, and then he walks the corridor with a torch. You can go behind his back. Being seen costs 45 seconds.

- **Pass positions to `tick`:** `tick(state, now, { pos })`, the same `pos` that `act` gets. Without it he sees nobody.
- `createOwner(area.root, { occluders: () => area.occluders })` once at the start. Each frame: `owner.update(dt, ownerPos(state, serverNow))`, where `serverNow` is `state.last` plus the time since that state arrived.
- Event `ownerIn` with `area`: play `chain` for the office, `door` for the corridor. Event `seen`: flash the clock, for that player only.
- Event `hurry` with `left` in seconds: twelve minutes when his headlights arrive, three when the gate opens. Show it.
- He looks into the laundry too, and opens its door if nobody has (`door` event). Event `ownerIn` can be `laundry`: no sound needed.
- His route through the office is `ROUND_IN` in `rules.js`, in host coordinates. Check it against your furniture and your front door, and move the points if he walks through anything.

The wardrobe is also bolted until Voss has spoken to somebody on the phone, when `phones` is on. Event `bolt` has the place to play the sound `catch`.

Do not turn a switch on until its spots work, or players will be stuck.

## 6. Still waiting

- `opening(npc, state, said)` as the first line whenever a conversation opens.
- `area.needsCrouch(x, z)`: crouch for the player.
- `createUmbrella(area.root, voss.root)` at `atTheCar`, then `umbrella.update()` after `voss.update(dt)`. They now stand together under it.
- The grate can be held by two people at once, so it is handed over, not dropped.
- `createArrival`: the 14 second opening. `createOwnerSweep`: headlights through the blinds.
- `useDoor` with `wardrobe` in Room 11: the server refuses and returns a line. Show it.

**The cranks and the owner outside.** The first turn starts `state.yardAt`. `ownerPos` then puts him by the pool on a cycle (`YARD`), and `yard` events say `coming`, `listening`, `clear`. Turning while he listens costs 45 seconds and some of the gate. Tick at least four times a second.

**The dark corridor.** While anybody holds `thaw`: `dress.setDark(true)`. The `cough` event carries host x and z for the sound, and goes to everybody except the holder.

## Files added on 23 December

- `public/fast/`: the packed copies of every model, which is what the game loads. `tools/shrink.sh` makes them again from `public/characters` and `public/props.glb`.
- `public/surfaces/`: six photographed surfaces (tarmac, plaster, stucco, carpet, lino, wood), made by `tools/pack_surfaces.mjs`. `src/motel/surfaces.js` lays them over the plain colours, with wear, damp and puddles.
- `src/motel/contact.js`: the soft dark where things meet.
- `src/motel/patrol.js`: a robot that walks the whole motel looking for holes, traps and bad camera views.
- `dress.setWicket(id, 0 to 1)`: the owner's two gates in the back fence, `yard` and `corner`.
- `src/motel/lobby.js`: the office furniture. The key board is a clue: nothing hangs on 11 or 13. `dress.openSafe(true)` swings the safe open. The chairs and the plant come from `tools/pack_furniture.sh`.
- `src/motel/rooms.js`: beds, screens, wardrobe, curtains, ice machine, vending machine, laundry. No rugs in 11 or 13: people count the floor squares.
- `src/motel/tour.js`: takes a picture of every room, for looking at furniture.

## Room 12 and the service crawl (branch `room-12`)

Rooms only, no puzzle yet: the Room 12 door is still dead and both vent covers are screwed shut, so a game plays exactly as before.

- `src/motel/layout.js`: areas `room12` and `duct`, their walls, and the hatches `hatchIce` (ice room) and `hatch12` (Room 12).
- Anywhere that asked whether an area's id is `crawl` now asks whether it has a `height`, so low ceilings work wherever they are. `needsCrouch` in `area.js` already does.
- To open the way through, the rules need `hatchIce` and `hatch12` in `doors`, and `useDoor` to stop answering `screwed shut`. Crouched and open, a player gets from the ice room to 12. Standing or shut, they do not.
- The lights in 12 and in the crawl only count for somebody standing in there. They have no shadows, and would shine through the wall into the corridor. When the door of 12 starts to open, widen `only` in `dress.js` to take in the doorway.
