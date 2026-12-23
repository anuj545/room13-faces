// Who you can be. `body` is the number in /models/rocketbox-v<body>.glb. The order is the order in the lobby.
// Eight guests for four seats, so the last person in still has a choice. No imports, so the server can use this file too.
// Use this for every load. The number goes up when the bodies change, so nobody keeps an old one from their browser's cache.
export const bodyUrl = (body) => `/models/rocketbox-v${body}.glb?v=3`;
export const GUESTS = [
  { body: 2, id: 'marcus', name: 'Marcus', line: 'Driving through the night to surprise somebody. Not like this.', height: 1.8 },
  { body: 0, id: 'claire', name: 'Claire', line: 'You notice when something has been moved.', height: 1.7 },
  { body: 6, id: 'eli', name: 'Eli', line: 'Out of battery, out of petrol, nearly out of jokes.', height: 1.79 },
  { body: 4, id: 'simone', name: 'Simone', line: 'You can tell when people are lying. It is most of your job.', height: 1.72 },
  { body: 3, id: 'daniel', name: 'Daniel', line: 'You only stopped for one night. You always say that.', height: 1.77 },
  { body: 5, id: 'jess', name: 'Jess', line: 'You took the scenic road. It was not scenic.', height: 1.69 },
  { body: 7, id: 'kai', name: 'Kai', line: 'You have taken apart every lock you ever owned.', height: 1.76 },
  { body: 1, id: 'anna', name: 'Anna', line: 'You came here to be left alone.', height: 1.67 },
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
