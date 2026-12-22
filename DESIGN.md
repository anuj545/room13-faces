# Room 13: The Night Audit. Space and puzzle plan, draft 1

Status: proposal by Berry, open to changes. Story and dialogue belong to Pine, the game server and client to Hermes.
Dimensions live in `src/motel/layout.js`. Walk it with `npx vite` and open `/motel.html`.

## Why it is shaped like this

- 38 top-ranked physical rooms average six rooms and about 15 puzzle steps an hour (Neubig, ECGBL 2024). For 45 minutes that is four to seven spaces and ten to twelve steps. We have eleven steps.
- 82% of those rooms use a crawl. 76% hide at least 40% of their doors. 18% bring you back to a room that has changed.
- Splitting a team only works when each half holds what the other needs, and it sours after about six minutes. Every split here ends by letting everyone into somewhere new.
- The first new space opens by minute 9. The biggest reveal is near minute 30, behind a puzzle that needs the whole team, so nobody misses it.

## Story in five lines (Pine owns this)

Voss, an auditor and Dolores's brother, found the owner's second set of books three weeks ago and has hidden in 13 since.
Dolores told the owner Voss left on Tuesday. Dolores also signed those books for years.
Voss wants the ledger out of the building. Dolores wants it burned. Each helps you, lies to you, and leaves out the other's reason.
The owner is driving back. That is the clock.
At the end there is one car, one ledger, and not enough seats.

## The trick: Room 13 is four metres too short

The corridor door marked 13 opens on a stripped, flooded store room, exactly as Dolores says. Room 11 next door should be its twin.
One pair counts carpet squares in 11 while the other counts in 13, and the numbers do not match. The real Room 13 is behind a false wall, reached through the wardrobe in Room 11.

## Minute by minute

| Min | Place | Step | Why one person cannot do it |
|---|---|---|---|
| 0 | Forecourt | Storm, dead sign, four strangers at one door | |
| 1 to 5 | Office | 1. Breaker. The lid springs shut unless held. The order is split between a card in the car and a note on the board | One holds, one throws, two read |
| 5 to 9 | Office | 2. The tape says Voss is still here. The register says Tuesday. The key rack has no key 13. Put two of those to Dolores and the corridor door buzzes open | One keeps Dolores talking while another reads the register behind the counter |
| 9 to 13 | Corridor, ice room | 3. Key 11 is frozen in the ice machine. Melting it takes the corridor's power, so the corridor goes black | One runs the breaker and watches the office cameras, and talks the others through the dark |
| 13 to 16 | Corridor | 4. The housekeeping log on the cart shows clean towels for 13 every night. That kills "empty since Tuesday" | One reads the log in the corridor while another is facing Dolores |
| 16 to 19 | Room 13, front | 5. Dolores gives up key 13. The room is stripped bare. Dolores looks honest. Voss's voice comes from the wrong wall | The knock is only heard from the other room |
| 19 to 25 | 11 and 13 | 6. Measure both rooms and find the missing four metres | One in each room, comparing by voice |
| 25 to 29 | 11 and 13 | 7. Two catches hold the false back of the wardrobe, one in each room. They must be pulled together, on Voss's count | Two hands, two rooms |
| 29 | Real Room 13 | *The reveal.* The wardrobe opens on a lit wall of proof, and Voss, seen for the first time | Everyone is at the wardrobe |
| 30 to 35 | Real 13, office | 8. The proof wall gives dates, the office register gives amounts, together they give the safe number | One at each end, by voice |
| 35 to 38 | Office | 9. Open the safe under Dolores's eyes. Dolores asks you to burn the ledger and says why | One opens, one deals with Dolores |
| 38 | Everywhere | Headlights sweep the office. The owner is home. The front door is no longer a way out | |
| 38 to 41 | Laundry, crawlspace | 10. Get everyone through the hatch. No timer pressure inside the crawl itself | One holds each hatch for the next |
| 41 to 44 | Back lot, drained pool | 11. Two hand cranks, one at each end of the pool, open the gate | Two cranks, turned together |
| 44 | The car | Who gets a seat, and does the ledger go with them | A vote, out loud |

Failure: the owner reaches the office first. Show the group what they had found, then the sign goes out.

## Rules for every area

1. The far side of a door stays dark until it opens.
2. Light marks what matters now. Nothing important sits in the dark without a glint.
3. Each room has a tenant. You should be able to say who lived there without a line of dialogue.
4. A lie Dolores or Voss tells can always be checked against an object you can walk up to.
5. Once players show or play the evidence, that lie is finished and the character needs a new one.
6. When the team is ahead of pace, something disturbs them: the phone, a flicker, a passing truck. When they are stuck, nothing does.
7. Show only the current goal, never the whole list.

## Still open

- Two players can finish every step in the rules test. How it feels with two real people still needs a playtest.
- Step 8 as built: the wall in 13 shows what was banked, the register shows what was written down. The three gaps, in thousands and in date order, are the safe code. It changes every game.
- Does the owner ever appear, or only headlights, a door and a voice?
- Crouch-walk: there is a crouch pose, held while moving through the crawlspace, but no crouched steps yet.
- Knock, listen and try-the-handle animations are in `player.glb` (K, L and E in the test page). Steps 5 to 7 should use them.
