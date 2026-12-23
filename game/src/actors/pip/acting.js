// The order in which a pose comes together: at ease, then what he is doing, then
// what his hands are doing, then whatever has the last word, and his eyes.
import { clampSym } from '../../core/math.js';
import { look } from './parts.js';
import { MITT, PAIR, both } from './pose.js';
import { ground, landing } from './acts/ground.js';
import { air, fly, hoist, zip } from './acts/air.js';
import { cable, hang, ride, sling, swing, tug } from './acts/ropes.js';
import { carry, caught, clap, fists, punch } from './acts/fists.js';
import { grin } from './acts/idle.js';
import { dead, hurt, rest, win } from './acts/endings.js';

const { PI, sin, abs, max, floor } = Math;
// Every act takes the pose so far, the words to change it, his memory and the
// hero of the sim.
const MOVES = { ground, air, hoist, hang, ride, zip, fly, swing, cable, sling, tug };
const LAST = { hurt, dead, rest, win };

function atEase(P, { boot1, mitt1 }, { clock }) {
  // Breath rises through the bell, then the head, then the hands.
  const late = sin(clock * 2.7 - 0.9);
  P.pivot = 0.5;
  P.bel = 1.02;
  P.baz = 0.98;
  P.bhook = 0.6;
  P.bess = 0.22;
  P.lid = 0.04;
  P.sq = 0.016 * sin(clock * 2.7);
  P.hup = 0.008 * late;
  for (const i of PAIR) {
    const f = sin(clock * 2.7 - 1.3 - 0.7 * i);
    mitt1(i, 1, look.reach, 0.63 + 0.035 * f, 0.06 + 0.012 * late, 1.28 + 0.07 * f, 0.1, 0.22);
    P[MITT[i].size] = 1;
  }
  both(boot1, 1, 0.155, 0, 0.03, 0, 0.2);
}

const lids = (x) => (x > 0 && x < 0.13 ? sin((PI * x) / 0.13) : 0);
// A loose rhythm: usually one blink, sometimes two. On top of any open mood.
function blink(P, { to }, { clock, still }, h) {
  if (still || h.state === 'dead' || ((h.state === 'air' || h.state === 'hoist') && h.air < 0.3)) return;
  const n = floor(clock / 2.9),
    t = clock - n * 2.9 - 0.7 * abs(sin(n * 12.9)),
    x = max(lids(t), n % 3 === 1 ? lids(t - 0.21) : 0);
  const shut = max(P.happy, P.strain, P.blink, P.dizzy);
  if (x > shut) to('blink', 1, x * (1 - shut) * (1 - P.shock));
}

export function act(P, words, me, h) {
  const s = h.state,
    standing = s === 'ground' || s === 'air',
    out = s === 'hurt' || s === 'dead';
  atEase(P, words, me);
  MOVES[s]?.(P, words, me, h);
  if (standing && h.carry) carry(P, words, me, h);
  else if (standing && me.big > 0) fists(P, words, me, h);
  punch(P, words, me, h);
  if (h.clap < 0.5 && !out && s !== 'win') clap(P, words, me, h);
  if (h.caught < 0.75 && s === 'ground' && h.clap >= h.caught) caught(P, h.caught);
  if (h.land < 0.55 && s === 'ground') landing(P, words, me, h);
  LAST[s]?.(P, words, me, h);
  if (!out && s !== 'win') grin(P, words, me, h);
  blink(P, words, me, h);
  if (out || s === 'zip' || s === 'fly') return;
  // Follow-through on the head, always behind the body.
  P.hx += clampSym(-me.nodX.at * 0.055, 0.3);
  P.hz += clampSym(me.nodZ.at * 0.05, 0.3);
  P.hup += clampSym(-(h.vy - me.vy.at) * 0.006, 0.05);
}
