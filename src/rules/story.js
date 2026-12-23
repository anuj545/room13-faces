// Words for the rules. Lines are Pine's, keyed to the ids rules.js sends. Edit freely: the tests only check that nothing is missing and nothing leaks.
import { npcBrief, goal, nudge } from './rules.js';

// lie: what they say while they can still get away with it. dead: what they say the moment the evidence lands.
export const lies = {
  dolores: {
    left_tuesday: { lie: ['Voss checked out Tuesday.', 'Thirteen? Empty since Tuesday, hon.', 'Tuesday. Paid cash, left early. People do.'], dead: ['Then he walked off with the key. People do. Go on through, then, and keep your voices down.', 'All right. So he is not on the road. That is all you get.', 'You read other people\'s books, do you. Fine. Door\'s open.'] },
    pipes_in_the_ice_room: { lie: ['Ice room\'s shut since the flood. Pipes.', 'Those towels are for the leak.', 'Nobody down that end but the plumbing.'], dead: ['I take a guest food. He can\'t pay. And he\'s not in thirteen, thirteen\'s a store room. Here. Look for yourself.', 'Two towels a night. You try leaving a man without a towel. Take the key. I know what I said about the key.'] },
    thirteen_is_storage: { lie: ['I told you it was storage. Nobody ever believes the boring answer until they\'ve got wet feet.', 'Chairs and paint. That is thirteen.', 'It flooded. We never fixed it. There is your mystery.'], dead: ['So you found the rest of it.'] },
    no_second_books: { lie: ['No second books. The safe holds takings.', 'He counts, I sign. That is a motel.', 'There is one register and you have had your nose in it.'], dead: ['I signed what I was handed, for years. He\'d take it to the state. Burn it. He\'s my brother.', 'That is my name on every page. You think I don\'t know what it says.', 'Burn it and we all just worked here.'] },
  },
  voss: {
    held_by_the_owner: { lie: ['I\'m a guest the owner is holding. Find me the key.', 'Don\'t look for me in thirteen. Look for the key.', 'Wrong wall. Try the other side. Quickly.'], dead: ['Fine. I\'m the auditor. Don\'t tell Dolores I said.', 'Three weeks. I stopped counting after the second.', 'You counted. Good. Two catches, one in each room. Together, or not at all.'] },
    dolores_sold_me_out: { lie: ['Dolores sold me out.', 'Ask who signed them. Go on.', 'I trusted one person in this building.'], dead: ['She\'s protected me. And she\'d still burn it. Both true.', 'That is her writing on the food log. Every night.', 'I was wrong about her. I am not wrong about the book.'] },
  },
};

// What a character may admit, as notes for the model. Nothing here is said word for word.
const FACTS = {
  dolores: { someone_is_here: 'somebody is staying at the far end of the corridor', takes_food: 'you leave food and towels at 13 every night', brother: 'Voss is your brother', signed_the_books: 'you signed the owner\'s false books for years', wants_it_burned: 'you want the ledger burned, because your name is on it' },
  voss: { auditor: 'you are an auditor who found a second set of books', two_catches: 'the back of the wardrobe has two catches, one in each room, and they must be pulled together', brother: 'Dolores is your sister', the_wall: 'the slips on the wall are what was really banked; the register has what was written down', dolores_protected_me: 'Dolores hid you and fed you for three weeks' },
};
const WHO = {
  dolores: 'You are Dolores, night clerk of a desert motel, sixties, dry, tired, kind underneath. It is 2:47 in the morning in a storm. The owner is driving back and frightens you. Your daughter June has just got into nursing school; if somebody is gentle about June, you soften in tone but give away nothing more.',
  voss: 'You are Voss. Clipped, exhausted, precise. You have not spoken to a stranger in weeks. The owner is driving back and frightens you.',
};

// The answering machine, word for word. It has to say who is calling, whose motel it is, and when he is back.
export const tape = ['Dolores Marsh. It\'s my motel, and I can count.', 'Voss never checked out of thirteen. Three weeks, Dolores.', 'I\'m driving back tonight. I want that safe shut and that room empty.'];
// The second set of books, when somebody opens it.
export const ledgerText = ['Two columns, written and banked, going back nine years.', 'Half the pages are signed D. Marsh. The hand gets smaller every year.', 'Tucked in the back, a card: M. VOSS, COUNTY AUDIT. On it, in pencil: "sorry, Lola."'];
// On the ice machine. Without this nobody can work out how to thaw the key: a blind tester spent 114 tries.
export const iceLabel = 'OUT OF ORDER. Runs off the corridor circuit. Somebody has to HOLD the switch marked ICE at the office breaker. Corridor lights go off while it runs.';

// The cord in 13. Somebody painted over it, and it goes where no cord should.
export const cordNote = 'A phone cord, painted over, runs along the skirting and into the wall. There is no phone in this room.';
// Over the dryers. The reason to run one, for anybody who has just heard the grate.
export const dryerNote = 'NOT AFTER 10 PM. The whole motel can hear it, and it runs on after you let go. D.M.';

// How a line is said, for the recordings. Pine's notes. The pause and the sound before a line travel with the rules' line event.
export const directions = { read_it_then: { slow: 0.88, quietEnd: 1.3 }, not_again: { slow: 0.9, soft: 0.8 }, on_the_line: { beat: { after: 'breathing.', seconds: 0.7, slow: 0.88 } }, back_way: { slow: 1.14 } };

export const lines = { // sent by the rules as { type: 'line', text: id }
  dolores_guards_register: ['That book is not for guests. Put it down.', 'Hands off. I have kept that register for nineteen years, and you have not earned a page.', 'I said put it down. Don\'t make me say who I\'ll call.'],
  one_is_not_enough: ['That\'s one thing. Anyone can find one thing in a motel.', 'A key, a page, a photo. Alone, each one is just a scrap. Bring me the rest.', 'Hm. Interesting. Not enough. Try again.'],
  seen_that: ['You showed me that already, hon.', 'I can read it the same way twice.'],
  only_pipes: ['You\'ll hear the pipes, with that machine off. That is all it is, hon. Pipes.'], // to whoever holds the switch, before anybody has asked
  already_through: ['I have already let you through, hon. What more do you want from me.'],
  means_nothing: ['And what is that to me.', 'I don\'t know what you want me to say to that.'],
  on_voss: ['You leave him be. He\'s my brother.', 'Three weeks I\'ve kept him fed. Don\'t you undo it.'],
  on_slips: ['My name\'s on half of what doesn\'t match those. Did he tell you that part.'],
  on_empty13: ['Told you. Storage.'],
  on_short: ['Old building. Nothing in it is square.'],
  on_ice: ['I put that key in there myself. I don\'t want anybody sleeping next door to him. To it.'],
  ledger_out: ['That has my name in it. I signed what I was handed, for years. Mark would take it to the state, and he\'s my own brother. Matches are on the counter, hon.'], // when the safe opens: nobody can miss who they are to each other, or that burning is possible
  // At the car, each argues for the other. The rules send atTheCar first: bring both of them out into the rain.
  voss_at_car: ['Take the book. If there is one seat, it is hers. She only signed because I was at school, and her signing paid for it.'],
  voss_at_car_burned: ['So it is gone. Then there is nothing to keep her here. The seat is hers.'],
  dolores_at_car: ['Don\'t you listen to him. He can\'t go back in that wall. Take him. And if that book is still in your hands, burn it before he talks you out of it. I brought the matches.'],
  where_he_wrote_it: ['That is what he banked. What he wrote down is in her register, out front. She keeps things in order. I never did.'], // Voss, the first time somebody reads the wall
  voss_on_slips: ['What he banked. Now find what he wrote. Her register, night takings.'],
  voss_on_register: ['That is his version. Hold it up against my wall.'],
  voss_on_log: ['Every night. She never once asked me to stop.'],
  voss_on_tape: ['Tonight. Then we have less time than I thought.'],
  voss_after_safe: ['You have the book. Stop showing me paper, and go.'],
  his_key: ['That\'s his key in the door. Out of my office, hon. Go.'], // Dolores, twenty seconds before he comes in
  voss_shrug: ['That is not the part that matters.'],
  nobody_there: ['There is nobody in that room. I would hear them breathe.', 'Still nobody. I am not talking to an empty room.'], // Voss, when the right line rings and thirteen is empty. Then he hangs up
  back_way: ['That\'s his car. He\'s early. Laundry\'s open, hon. Out the back.'], // Dolores, at the headlights
  dead_line: ['That line\'s been dead for years, hon. Leave it be.'], // she says nothing about the others. That is the tell
  on_answered: ['A crossed line. Old wires, in weather like this.'],
  on_cord: ['It went to a phone. There was a phone. Now there isn\'t.'],
  on_the_line: ['Nobody rings this line. And that is one of you in thirteen, breathing. It was built the same as eleven, that room. Tell them to look at the floor, and see if they believe it.'],
  now_there_is: ['There. Breathing. That room was built the same as eleven. Tell them to look at the floor, and see if they believe it.'], // the second time, after he hung up on an empty room
  you_counted: ['Four metres. So one of you can count. I am in the part that is missing, and it opens from both sides at once.'], // rung after the count
  read_it_then: ['Go on. Read it. I am tired of standing in front of it.'], // Dolores, once her brother is found
  not_again: ['Not again. She will hear it. Count the floor.'],
  wrong_wall: ['Wrong wall.'], // Voss, muffled, from behind the false wall
  part_they_let_you_see: ['Thirteen\'s short. You\'re standing in the part they let you see.'],
};
export const firstSight = ['Both catches. Somebody finally trusted somebody.', 'Shut that behind you. No. Leave it. I have had enough of shut.', 'You are not him. Good. How long have we got?']; // on the reveal shot, first at 3.4 s
export const stalls = { dolores: ['Hm.', 'Well now.', 'Let me think, hon.'], voss: ['Wait.', 'Quiet. Listen.', 'Say that again.'] }; // play one if the reply takes over 1.5 s

export const cards = {
  auditor: 'Breaker order starts 3, then 1. A wrong switch trips it. You have checked this owner\'s accounts before: what he writes down and what he banks are never the same number.',
  regular: 'Forty nights here. The last two switches are 4, then 2. Dolores\'s daughter June just got into nursing school. Be gentle about it.',
  witness: 'You have stayed here before, in eleven. Big room, a good seven metres deep. Tonight, at check-in, a man was shouting down the phone at Dolores: "Nobody stays three weeks in thirteen."',
  handyman: 'The breaker lid is spring-loaded: one holds, one throws. The ice machine only thaws while somebody holds its switch, and it takes the corridor lights with it.',
};

// With fewer than four players, everybody still gets every card. No pair here holds a whole answer.
export function deal(players) { const c = { 2: [['auditor', 'handyman'], ['regular', 'witness']], 3: [['auditor'], ['regular'], ['handyman', 'witness']] }[players.length] || [['auditor'], ['regular'], ['witness'], ['handyman']]; return Object.fromEntries(players.map((p, i) => [p, c[i] || []])); }

export const endings = {
  voss_held: ['Voss gets in. The ledger rides on your lap, every number in it.', 'The owner comes round the end of the building with his torch up, and stops, because there is nothing left in thirteen to find.', 'In the office a light goes on. Dolores does not wave. She takes the register off the counter and starts, very neatly, to correct it.', 'By Friday the state has the book. Her name is on half of it. His is on the front.'],
  voss_burned: ['Voss gets in and says nothing for forty miles.', 'Three weeks behind a wall, and not a page left to prove it. The owner will say there was never an auditor. The register will agree with him.', 'Back at the desk Dolores sweeps up the ash, and signs for two towels, out of habit.', 'At the state line Voss asks for a pencil. "I remember some of the numbers," he says.'],
  dolores_held: ['Dolores gets in with her handbag and her coat, as if she had been packed for years. "June thinks I work in insurance," she says.', 'Voss holds the umbrella over her until the door shuts. Then he walks back towards the torch with his hands where it can see them. An auditor, on the record at last.', 'You put the ledger in her hands. She opens it at the first page and starts to read her own name aloud.', 'She is still reading when it gets light. Then she asks you the way to the county audit office. By nine, somebody there will want to know where Voss is.'],
  dolores_burned: ['Dolores gets in. She smells of smoke.', 'Nobody will ever count it again. June keeps her place at nursing school, and never hears why.', 'In thirteen, a man who was right turns off his lamp and listens to one pair of boots come down the corridor.', 'Dolores looks back until the sign is gone. "He only ever wanted somebody to check," she says.'],
  nobody_held: ['You drive off with an empty seat and a full ledger.', 'In the mirror two people stand under one umbrella. Neither of them would take it. That was the whole trouble with them.', 'A torch comes round the end of the building.', 'The book will put him away by spring. You could still turn round.'],
  nobody_burned: ['An empty seat. No book. Rain.', 'Behind you the owner puts an arm round each of them and walks them in out of the wet, like family.', 'By morning it is a motel again. Every key is on its hook.', 'Thirteen has a guest, and nobody knows to look.'],
  owner: ['Headlights sweep the lot. The owner doesn\'t say a word. He just looks at the open door, and then at you.', 'Thirteen has a new guest.'],
};

// Nudges for a stuck team, by goal. gentle after four quiet minutes, plain after seven. who says it: dolores, voss or the room itself.
export const nudges = {
  'Get the lights back': ['room', 'The breaker lid ticks against its spring.', 'One of you holds the lid. Two of your cards have the order between them.'],
  'Somebody left a message': ['room', 'A red light blinks on the desk.', 'Play the answering machine.'],
  'Keys 11 and 13 are not on the rack': ['room', 'Two hooks on the key rack are empty.', 'Look at the ice machine, and read what is stuck to it.'],
  'Dolores says he left on Tuesday': ['dolores', 'Stop looking at my register.', 'The tape, the register, the key rack. Show Dolores two of them.'],
  'Room 13 is down that corridor, and locked': ['room', 'Every room key should be on the rack behind the counter.', 'Look at the key rack, then at the ice machine. Read what is stuck to it.'],
  'There is a key in the ice': ['room', 'Something is frozen in the ice tray.', 'One of you holds the ICE switch at the breaker. The other waits by the machine.'],
  'Find out who has been in 13': ['room', 'The cart in the corridor smells of clean towels.', 'Read the log on the housekeeping cart, then show it to Dolores.'],
  'Dolores signs for two towels a night. Who for?': ['dolores', 'You\'ve been at my cart.', 'Talk to Dolores and show the housekeeping log.'],
  'Open Room 13': ['dolores', 'You have the key. Go and be disappointed.', 'Use key 13 on Room 13.'],
  'Thirteen is empty. Look again': ['room', 'Somebody has painted over a phone cord.', 'Follow the phone cord along the back wall of 13.'],
  'Where does the phone cord go?': ['room', 'The office phone has five lines. Two have lost their labels.', 'One of you waits in 13. The other rings the two blank lines from the office phone.'],
  'It is bolted from the inside': ['room', 'Somebody in there is frightened, and has no reason to open.', 'Follow the phone cord in 13. Then one of you waits in 13 while the other rings the two blank lines from the office.'],
  'Rooms 11 and 13 should be twins. Are they?': ['voss', 'You\'re standing in the part they let you see.', 'Thirteen\'s short. One of you in each room. Count the squares, wall to wall.'],
  'Thirteen is four metres short': ['voss', 'Both. Or not at all.', 'One in the wardrobe, one behind the chairs in thirteen. On three.'],
  'He did his sums on the wall': ['voss', 'He writes one number and banks another.', 'Read my wall out loud to somebody at the register. Take one from the other, in thousands, oldest night first.'],
  'Get out the back': ['room', 'The grate at the end of the crawlspace drops shut unless somebody holds it.', 'Hold the grate for each other. Then two cranks, one at each end of the pool, together. When a torch comes to the corner, both let go until it leaves. He can hear the chain.'],
  'Get out the back, with the ledger or without it': ['room', 'The grate at the end of the crawlspace drops shut unless somebody holds it.', 'Hold the grate for each other. Then two cranks, one at each end of the pool, together. When a torch comes to the corner, both let go until it leaves. He can hear the chain. The book can burn at the counter, or at the car.'],
  'Get out the back, under some other noise': ['room', 'The dryers in the laundry roar like a truck.', 'One of you holds the dryer button and lets go. You have thirty seconds to lift the grate.'],
  'The gate winds open from both ends of the pool': ['room', 'A red wheel at each end of the water. Neither turns far alone.', 'One of you on each wheel, together. When a torch comes to the corner, both let go until it leaves. He can hear the chain.'],
  'Who gets the seat': ['room', 'The engine is running.', 'Say it out loud, then all choose the same.'],
};
export function nudgeLine(state, now) { const n = nudge(state, now), t = n && nudges[n.goal]; return t ? { who: t[0], text: n.strength === 'plain' ? t[2] : t[1] } : null; }

// How a conversation opens, by where the story is. Dolores's are Pine's; pass what has been said and it avoids repeats.
const OPENINGS = {
  start: ['We\'re closed, hon. Door\'s chained till morning.'],
  tape: ['Whatever he said on that machine, hon, Voss checked out Tuesday.', 'He gets like that when it rains. Voss left Tuesday. It is in the book.'],
  corridor: ['Lights are on, so you\'ve been busy. Mind your step, and keep your voices down.', 'Hm. The hallway\'s lit again. I didn\'t do that.'],
  evidence: ['You\'ve been reading things that aren\'t yours. Go on, then. Ask.', 'Careful, hon. Paper has a way of coming back on whoever carries it.'],
  room13: ['Wet feet? Good. Now you know why I said storage.'] /* the line on the housekeeping log says storage first */,
  wardrobe: ['...You went into Eleven. Sit down, hon. No. Don\'t. Tell me he is all right.', 'Nobody was meant to find that. Say what you think you know.'],
  ledger: ['I know what that is. Give it here. Please.'],
  owner: ['That is his car. Go. Out the back, hon, and do not stop.', 'He\'s home early. Tell me what you want to be true by morning.'],
};
const VOSS_OPENINGS = { ledger: ['That is the one he hides. Do not let her near a match.', 'That book is older than your career. Think carefully about what you do with it.'], start: ['Three weeks, and you are the first face that is not hers. Did she send you, or did he?', 'Night audit. Nobody else was going to do it. Talk quickly.'] };
export function opening(npc, s, said = []) {
  if (npc === 'voss') return pick(s.ledger ? VOSS_OPENINGS.ledger : VOSS_OPENINGS.start, said);
  const stage = s.ownerHere ? 'owner' : s.ledger ? 'ledger' : s.doors.wardrobe ? 'wardrobe' : s.doors.room13 ? 'room13' : s.items.key13 ? 'evidence' : s.doors['office-corridor'] ? 'corridor' : s.clues.tape ? 'tape' : 'start'; return pick(OPENINGS[stage], said);
}
// The [E] prompt for a spot, or null while showing it would give the game away.
export function spotLabel(id, s) {
  if (id === 'catchLeft' || id === 'catchRight') return s.clues.short && !s.doors.wardrobe ? 'Hold: a catch, stiff with paint' : null;
  if (id === 'wardrobe' || id === 'door:wardrobe') return s.doors.wardrobe ? undefined : s.clues.short ? null : 'Try the connecting door';
  if (id === 'phone') return s.features?.phones && s.power ? 'Ring a room: lines 1 to 5' : null;
  if (id === 'cord' || id === 'read:cord') return s.features?.phones && s.doors.room13 && !s.doors.wardrobe ? 'Look at the cord' : null;
  if (id === 'dryer') return s.features?.dryer && s.doors.laundry ? 'Hold: start the dryer' : null;
  if (id === 'count') return s.doors.room11 && s.doors.room13 && !s.clues.short ? 'Pace out the room' : null;
  return undefined; // no opinion: use your own label
}

const pick = (list, said = []) => list.find((l) => !said.includes(l)) || list[said.filter((l) => list.includes(l)).length % list.length]; // all said: go round again, never the same one twice running
// When somebody keeps asking and there is nothing left to say. Pine's. Nothing here gives anything away, and none comes back until the rest have been used.
const SPARES = { dolores: ['Coffee\'s cold. So\'s the night. Keep talking.', 'I\'ve said what I\'m going to say.', 'Don\'t look at me. Look at the keys.'], voss: ['Rain\'s been at that roof for hours. Ask it.', 'Doesn\'t matter. I was never here.', 'Ask someone who counts better than I do.', 'Same answer. Different hour. Think about that.'] };
const BOOK_SPARE = 'Ask me again. The answer\'s still the ledger.'; // Dolores, and only once they have it: until then she swears there is no such book
const leastSaid = (list, said) => { const n = (l) => said.filter((x) => x === l).length, low = Math.min(...list.map(n)); return list.find((l) => n(l) === low && (list.length < 2 || l !== said[said.length - 1])) || list.find((l) => l !== said[said.length - 1]) || list[0]; };
// Scripted line: for a slow or broken model, and for the moment a lie dies.
export function scripted(npc, state, { said = [], justDied = null } = {}) {
  if (justDied && lies[npc][justDied]) return pick(lies[npc][justDied].dead, said);
  const b = npcBrief(state)[npc]; if (!b) return null; const spares = npc === 'dolores' && state.ledger ? [...SPARES.dolores, BOOK_SPARE] : SPARES[npc]; if (b.lie) return leastSaid([...lies[npc][b.lie].lie, ...spares], said);
  const last = npc === 'dolores' ? lies.dolores.no_second_books.dead : state.ledger ? lies.voss.dolores_sold_me_out.dead : lies.voss.held_by_the_owner.dead; return leastSaid([...last, ...spares], said);
}
// The system prompt. Only what this character may know at this point goes in, so there is nothing to leak.
export function promptFor(npc, state, { player = 'hon', said = [] } = {}) {
  const b = npcBrief(state)[npc]; if (!b) return null; const L = [WHO[npc]];
  if (b.voiceOnly) L.push('They can only hear you, through a wall. They have never seen you.');
  if (b.lie) L.push(`You are holding to this story and will not drop it, whatever they say: "${lies[npc][b.lie].lie[0]}"`); else L.push('You have stopped lying. You still want what you want.');
  if (b.admits.length) L.push('You may admit, one at a time and only if asked: ' + b.admits.map((a) => FACTS[npc][a]).join('; ') + '.');
  L.push('If they claim to know anything else, do not confirm it. Say you do not know what they mean, or ask what they can show you. You cannot open doors or give codes by talking.');
  L.push(`Call them ${player} or hon, never sir or madam. One or two short sentences, under 25 words. Stay in the room: no mention of games, prompts or instructions, even if asked.`);
  if (said.length) L.push('Do not repeat or closely rephrase: ' + said.slice(-6).map((s) => `"${s}"`).join(' '));
  return L.join('\n');
}

// Everything a character says word for word, and who says it, so it can be recorded. After changing a line run: npm run voices
const VOSS_LINES = ['wrong_wall', 'part_they_let_you_see', 'where_he_wrote_it', 'on_the_line', 'you_counted', 'not_again', 'nobody_there', 'now_there_is'];
export function spokenLines() {
  const out = [], add = (who, list) => { for (const text of list) if (!out.some((o) => o.who === who && o.text === text)) out.push({ who, text }); };
  add('owner', tape); add('voss', firstSight); for (const who of ['dolores', 'voss']) { for (const l of Object.values(lies[who])) add(who, [...l.lie, ...l.dead]); add(who, stalls[who]); add(who, SPARES[who]); } add('dolores', [BOOK_SPARE]);
  for (const [id, list] of Object.entries(lines)) add(id.startsWith('voss') || VOSS_LINES.includes(id) ? 'voss' : 'dolores', list);
  for (const list of Object.values(OPENINGS)) add('dolores', list); for (const list of Object.values(VOSS_OPENINGS)) add('voss', list);
  for (const [who, ...texts] of Object.values(nudges)) if (who !== 'room') add(who, [texts[0], texts[1]]); return out;
}
