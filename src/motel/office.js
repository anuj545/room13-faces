// play.html and the server use the motel's own office (layout.js), so the spots in it, and the owner's way through it, move to match.
// The older client has a different office: it must not import this file.
import { OFFICE, ROUND_IN, SPOTS } from '../rules/rules.js';
const put = (id, x, z, r) => Object.assign(SPOTS[id], { x: 4 - x, z: 7.4 - z, r }); // motel coordinates
put('lid', 0.9, 4.4, 1.3); put('switches', 0.9, 4.8, 1.4); put('thaw', 0.9, 4.8, 1.4); put('tape', 1.4, 6.5, 1.2); put('safe', 3.2, 7.0, 1.0); put('register', 5.0, 3.7, 1.0); put('dolores', 6.9, 3.7, 1.3); put('keyrack', 6.3, 7.1, 1.4);
Object.assign(OFFICE, { x1: -6, x2: 4, z1: -0.6, z2: 7.4 });
ROUND_IN.splice(0, ROUND_IN.length, [2, 6.6, 0], [-2.6, 4.2, 14, Math.PI], [2, 4.2, 0], [1, 1.2, 8, Math.PI], [1.4, 4.6, 0], [-5.4, 3.4, 1, -Math.PI / 2]);
export const START = [[2, 1.8], [3.2, 2.2], [2.6, 3.0], [1.4, 2.8]]; // where up to four people stand when it begins, motel coordinates
