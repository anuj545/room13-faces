# Choosing a guest

Eight guests, picked in the lobby. Nobody can take one that is already taken. Try it with two pretend players: `npx vite`, then `/guests.html`.

| File | What it is |
| --- | --- |
| `src/guests/guests.js` | The list (body number, name, line, height) and the two server rules. No imports, so the server can use it. |
| `src/guests/picker.js` | The lobby panel: turning figure, name, line, eight portraits. |
| `public/models/rocketbox-v0..v7.glb` | Eight ordinary people in everyday clothes. They replace all the earlier bodies, on the same rig, with the same names, clips (`idle`, `walk`, `run`, `talk`) and folder. About 2 MB each. Skin and clothes are twice as sharp as before. |
| `public/guests/*.jpg` | The portraits, 6 to 9 KB each. The eight names changed too, so remove the old files. |
| `tools/rocketbox_to_glb.py`, `tools/finish_guest.py` | How the bodies were made. |

## Server

`body` is a new field on the player, separate from `colorIndex`. The dot colours stay as they are.

1. On join: `giveBody(players, player.id)`. Somebody coming back keeps the body they had.
2. On `{ t: 'pick', body }`, while in the lobby: `if (pickBody(players, player.id, msg.body)) sendRoomToAll()`.
3. Send `body` with each player in `welcome` and `room`.

## Client

1. In the lobby:

   ```js
   const picker = createGuestPicker({ onPick: (body) => net.send({ t: 'pick', body }) });
   document.querySelector('.lobby-panel').before(picker.el);
   picker.update(players, myId); // after every welcome and room message
   picker.stop();                // when the game starts. Make a new one if the lobby comes back.
   ```

2. Load eight bodies, not four, or only the ones in the room. Heights are in `GUESTS`, by `body`.
3. Choose the body from `player.body`, not `colorIndex`, for the other players and for your own. Your own is now set when the game starts, not at `welcome`, because it can change in the lobby.

The private cards (The Auditor, The Witness and so on) are separate from this and do not change.

The file names are the same as before, so load them with `bodyUrl(body)` from `guests.js`. It adds a version, so nobody gets an old body from their browser's cache.

Bodies are from Microsoft Rocketbox, MIT licence.
