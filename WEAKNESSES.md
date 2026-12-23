# What is weak, honestly

Updated overnight. The order is how much it matters to somebody playing.

## Nobody knows yet

- **Live voice has never been tested by people.** Connections open in automated tests. Nobody has listened to it, and there is no relay server, so some home and office networks may not connect at all.
- **Real length.** The target is 30 to 45 minutes. The only full plays were by agents who knew the answers, or in text. One newcomer, an AI playing both people from the picture alone, opened Room 13 after 11 minutes on the game clock. The machine it ran on then shut down, so nobody new has seen the second half in 3D.
- **Slow laptops.** Drawing cost is down by about two thirds, but it has only been measured on one fast Mac.
- **The sound mix.** Levels were set by measurement, not by ear.

## Weak today

- **The camera indoors.** With a wall behind you, your own head fills the picture. It cost the newcomer over a minute in the ice room. A replacement is ready in `src/motel/camera.js` and not yet in the live game.
- **The characters' voices** in the live game are still the browser's built-in ones. Recorded voices for all 107 scripted lines are in this repository and need wiring in. Nobody has listened to them critically yet, and synthetic voices are flat where a line needs feeling.
- **The link is temporary.** It stops if the Mac mini restarts or the tunnel drops, and a restart ends every game in progress.
- **Phones and tablets** do not work.
- **Hands.** Nobody visibly touches anything. Doors, switches and the ledger respond, but no arm reaches for them.
- **Dolores and Voss stay put** until the last scene. They turn and gesture, but never cross a room.
- **The office is the most finished room**, and the laundry and ice room are the least. The dryer now gives the laundry a job, once the client has it.
- **One solution.** The safe code and the phone line change each time, the rest does not. It is a game to play once, and then to watch friends play.
- **The phone puzzle, the dryer and the owner's search are not in the live game.** In the live version nothing chases anybody after the headlights. Rules, objects, sounds and recordings are done and tested. `INTEGRATION.md` lists what the client still needs.

## Known and small

- Crouched walking is made from two animations blended together, and the feet slide a little.
- The two cars in the lot are simple shapes up close.
