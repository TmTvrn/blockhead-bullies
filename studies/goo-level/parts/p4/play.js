// 4. The slime lift. Soak the hanging sponge and it pulls him up; wring it and he comes down again. The main way needs both:
//   up      slap the valve, green runs up the pipe, the sponge drinks, the lift rises, and half way its roof jams under a striped machine.grate. The fat sponge hangs
//           right behind him, a little dry one hangs on the grate's lever to his left. All four are in one picture.
//   down    punch the fat one: it squirts across him into the little one, that gets heavy and pulls the lever: the grate claps open, for good. Only then
//           is the lift free, and with an empty sponge it sinks.
//   up      slap the valve again and ride through to the top.
// Secret: the same lever lifts the shutter of the room half way. On the second ride one passes it: step off.
// Then somebody throws sponges at him, and they are just the steps he needs.
//   Round 1: two blocks to the iron island. Round 2: they last shorter, and every third one is meant for HIM: it lands where he stood when it
//   left. Move, or clap to catch it and throw it back. On the island a missed one bounces on to the right and floats there: secret ledge.
//   Hitting the thrower ends it, from near or far. He empties his whole basket in a huff, and those stay for good.
// The topper: his spare spoon at the back of the deck comes alive when he is beaten. Stand in the bowl, and it throws him in a high arc of beads
//   over the breathing room to its door. Whoever does not dare walks: the decks touch.

import { helper } from '../../foes/index.js';
import { LEVER_Y, addValve, grateAcross, lodgerRoom, pulley, shaftWays } from './lift-play.js';
import { HALF, HI, LO, X } from './places.js';
import { addSpoon, arcOfBeads } from './spoon-play.js';
import { addThrower, rafts, softEdge } from './thrower-play.js';

// The ledge out there. A sponge throws him back.
const LEDGE = [89.4, HI + 0.4, -109.6];

function step(p) {
  return [{ wait: () => p.sponge.on && p.sponge.life > 1.5, max: 14 }, { jump: [p.x, p.z] }];
}

// up there: the throwing ground
function throwingGround(k) {
  k.deck([X, HI, -90.1], 9, 7, { depth: 2 });
  k.check('Thrown sponges', [X, HI, -91], k.N, 3.5);
  k.add(helper(k, 'punchy3', [79.9, HI, -92.5], { yaw: -0.66, job: 'wave', body: 'punchy', unseenFrom: 4 }));
  k.zone([X, HI, -89.6], 4, { look: k.N, pitch: 0.42, dist: 9.6, lift: 0.4 });
  k.zone([X, HI, -100], 6, { look: k.N + 0.0, pitch: 0.38, dist: 14.5, lift: 0.9 });
  k.zone([X, HI, -109.5], 7, { look: k.N - 0.17, pitch: 0.38, dist: 15.5, lift: 0.9 }); // the island: the ledge out there on the right is in it
  k.zone([X, HI, -125.6], 4.4, { look: k.N, pitch: 0.46, dist: 14, lift: 0.8 }); // his deck has its own
  const pool = k.pool({ x: 81, z: -106, w: 34, d: 24, y: HI - 2, deep: 4, over: 40 });
  const isle = k.deck([X, HI, -107.7], 5.4, 2.8, { depth: 1.6, cut: 0.7 }); // both gaps are 12.7 m: nobody gets over them without his sponges
  const his = k.deck([X, HI, -125.9], 10, 8.2, { depth: 4 }); // from the island even the hand-up falls short of it: only his sponges lead there
  return { pool, isle, his };
}

function ledge(k) {
  k.deck(LEDGE, 4.4, 4.4, { depth: 1 });
  k.ring([LEDGE[0] + 0.5, LEDGE[1], LEDGE[2] - 0.6], 1.2, 6);
  k.sponge([88.1, HI + 0.4, -108.3], [0.8], { kind: 'bale', dry: 0.8, spring: 5.2 });
  k.friend('catcher', [90.3, LEDGE[1], -110.6], { yaw: -1.35 });
}

function theWay(k, { spots, seat, valve, tap, machine, C, lift, spoon }) {
  k.route(
    { run: [77.6, -83.5] },
    { punch: () => valve.target, until: () => tap.on },
    { wait: () => machine.grate.stuck && C.w > 0.9 },
    { punch: () => C.target, until: () => machine.grate.open },
    { wait: () => lift.top < LO + 0.6 },
    { punch: () => valve.target, until: () => tap.on },
    { wait: () => lift.top > HI - 0.5 },
    { jump: [X, -89.5] },
    { run: [X, -93.6] },
    ...spots.slice(0, 2).flatMap((p) => step(p)),
    { jump: [X, -107.3] },
    { run: [X + 0.4, -107.8] },
    ...spots.slice(2, 4).flatMap((p) => step(p)),
    { jump: [X, -122.9] },
    { fight: 40, max: 40 },
    { wait: () => spoon.live },
    { run: [seat.x, seat.z], until: () => spoon.fly },
    { wait: () => !spoon.fly },
  );
}

export default function (k) {
  const { L } = k;
  k.part('p4', 'The slime lift');
  k.pool({ x: 80, z: -82.5, w: 18, d: 16, y: 38.6, deep: 4, over: 14 });
  k.deck([71, LO, -83.5], 8, 12, { depth: 8 });
  k.check('The slime lift', [70.5, LO, -83.5], k.E, 4.5);
  k.zone([75, 46, -83], 9, { look: k.E, pitch: 0.2, dist: 17.5, lift: 3.4 }); // the whole question in one picture: valve, pipe, sponge up there, chain, cage
  const machine = { grate: null, jam: 0 }; // jam: while the grate opens, the roof still hangs in it for so many seconds
  const lift = k.deck([X + 0.6, LO, -83.5], 4.4, 4.4, { skin: 'lift', move: true, depth: 0.6 });
  const C = k.sponge([X + 4.9, 52, -83.5], [1.25], { kind: 'post', dry: 1.1, full: 2.3, spring: 3, cage: true });
  const tap = k.tap([X + 5.6, 58.6, -84.2], C, { rate: 0.24 });
  const valve = addValve(k, tap);
  const D = k.sponge([X - 0.7, LEVER_Y, -87.05], [0.72], { kind: 'post', dry: 0.8, full: 1.55, spring: 2.6 });
  C.aim = D;
  lodgerRoom(k, machine);
  pulley(k, lift, C, tap, machine);
  grateAcross(k, machine, D, C);
  shaftWays(k);
  const { pool, isle, his } = throwingGround(k);
  const { spots, side } = rafts(k, pool);
  ledge(k);
  const { foe, S } = addThrower(k, { spots, side, pool, isle, his });
  softEdge(k, his, foe);
  k.add(foe); // who is through to the breathing room is no longer his business
  const { spoon, seat } = addSpoon(k, S);
  arcOfBeads(k, seat);
  k.found({ 'lift room': [X + 0.6, HALF, -78.3], 'throwing ledge': LEDGE }, { 'lift room': 1, 'throwing ledge': 1 }); // both have a little one of their own
  L.lift = { C, D, tap, lift, S, grate: machine.grate, spoon };
  theWay(k, { spots, seat, valve, tap, machine, C, lift, spoon });
}
