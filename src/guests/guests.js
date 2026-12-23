// Who you can be. `body` is the number in /models/rocketbox-v<body>.glb. The order is the order in the lobby.
// Eight guests for four seats, so the last person in still has a choice. No imports, so the server can use this file too.
export const GUESTS = [
  { body: 7, id: 'trucker', name: 'The Trucker', line: 'Eleven hours in, and the road closed behind you.', height: 1.79 },
  { body: 0, id: 'student', name: 'The Student', line: 'Driving home for the holidays. You took the scenic road.', height: 1.68 },
  { body: 3, id: 'photographer', name: 'The Photographer', line: 'You notice when something has been moved.', height: 1.75 },
  { body: 4, id: 'nurse', name: 'The Nurse', line: 'Off a double shift. You can tell when people are lying.', height: 1.68 },
  { body: 2, id: 'writer', name: 'The Writer', line: 'You wanted somewhere nobody would look for you.', height: 1.78 },
  { body: 6, id: 'captain', name: 'The Captain', line: 'They cancelled your flight, and then the hotel.', height: 1.72 },
  { body: 5, id: 'logger', name: 'The Logger', line: 'You know what a chained door sounds like.', height: 1.81 },
  { body: 1, id: 'teacher', name: 'The Teacher', line: 'You have heard every excuse there is.', height: 1.7 },
];
const known = new Set(GUESTS.map((g) => g.body));

// Server side. players: [{ id, body }]. Both change the player they are given and nothing else.
// giveBody: call when somebody joins. A returning player keeps the body they had.
export function giveBody(players, id) {
  const me = players.find((p) => p.id === id); if (!me) return null;
  if (known.has(me.body) && !players.some((p) => p !== me && p.body === me.body)) return me.body;
  const free = GUESTS.find((g) => !players.some((p) => p !== me && p.body === g.body)); me.body = free ? free.body : GUESTS[0].body; return me.body;
}
// pickBody: call on { t: 'pick', body }, in the lobby only. True if it was free: then send everybody the room again.
export function pickBody(players, id, body) {
  const me = players.find((p) => p.id === id); if (!me || !Number.isInteger(body) || !known.has(body)) return false;
  if (players.some((p) => p !== me && p.body === body)) return false;
  me.body = body; return true;
}
