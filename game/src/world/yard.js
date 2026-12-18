// Four islands, three voices and a single visible destination. All coordinates
// below are shared by the simulation, bells, camera, pocket map and scenery.
import { ALL_ISLAND_MASK } from '../core/math.js';
import { catchIn } from '../core/timing.js';
import { enemy } from '../combat/fight.js';
import { machine } from './course.js';
import { createCrownSweep } from './crownSweepSim.js';
import { finale } from './song.js';

const deck = (index, x, y, z, w, d, bx = x, bz = z, type = 'court') => (
  { type, index, district: 0, x, y, z, w, d, bx, bz }
);
const start = deck(0, 0, 0, 0, 31, 20, 1.95, -5.3);
const left = deck(1, -19.5, 1.9, -25, 27, 21, -25, -30.8);
const right = deck(2, 19.5, 1.9, -25, 27, 21, 25, -30.8);
const crown = deck(finale, 0, 3.5, -50, 30, 19, 0, -57.6);
start.name = 'Breaker Beach';
left.name = 'Sawtooth Glacier';
right.name = 'Lava Launch';
crown.name = 'Crown Peak';
const key = deck(undefined, -2.48, 2.76, -31, 3.8, 4, 0, 0, 'key');
const heart = deck(undefined, 2.48, 3.34, -31, 3.8, 4, 0, 0, 'heart');
key.name = 'Heart Hop';
heart.name = 'Heart Hop';
// One normal forward jump from either Heart Hop pad and one more to
// Crown Peak. The singers raise this last instrument together.
const soundcheck = deck(undefined, 0, 3.5, -36, 9, 4.3, 0, 0, 'soundcheck');
soundcheck.name = 'Soundcheck';
soundcheck.requires = ALL_ISLAND_MASK;
const road = (a, b, x, w, locked = false) => {
  const from = a.z - a.d / 2;
  const to = b.z + b.d / 2;
  return {
    axis: 'z',
    span: 'd',
    dir: -1,
    x,
    y: a.y,
    z: (from + to) / 2,
    w,
    d: from - to,
    from,
    to,
    a,
    b,
    gate: locked ? 0 : -1,
    requires: locked ? ALL_ISLAND_MASK : 0,
    district: 0,
  };
};
const spring = road(start, left, -10, 8);
spring.gap = { start: -11.16, end: -13.34 };
const stairs = road(start, right, 10, 8);
const crossing = {
  name: 'Spike Crossing',
  axis: 'x',
  span: 'w',
  dir: 1,
  x: 0,
  y: left.y,
  z: -23,
  w: 12,
  d: 8,
  from: -6,
  to: 6,
  a: left,
  b: right,
  gate: -1,
  district: 0,
};
export const yard = {
  compact: true,
  district: 0,
  front: 0,
  back: crown.z,
  first: start,
  last: crown,
  decks: [start, left, right, crown, key, heart, soundcheck],
  heart,
  steps: [left, key, heart],
  soundcheck,
  roads: [spring, stairs, crossing, road(left, crown, -10, 7, true), road(right, crown, 10, 7, true)],
};

export function populateYard(mask) {
  const patrols = [];
  const machines = [];
  function bully(kind, zone, x, z, delay, element) {
    const voice = zone.index;
    if (voice !== undefined && (mask & (1 << voice))) return;
    const a = enemy(kind, x, z, delay);
    a.range = Math.min(a.range, 10);
    if (element === 'arcane') Object.assign(a, { name: 'Star Conductor', range: 11.5, speed: 3.1, wind: 1.25 });
    if (element === 'kiln') a.name = 'Big Bellows';
    // Vault guards the back corner. Keep a clear lane between its rack
    // and Nell so the player can see the rockets on either approach.
    if (kind === 'vault' && element === 'lava') a.speed = 1.3;
    patrols.push(Object.assign(a, { zone, voice, element, dormant: true, locked: false, enraged: false }));
  }
  // Keep the first two hammers a beat apart. The crab guards the tide
  // pools beyond the presses and joins only as Pip approaches the bell.
  bully('bonk', start, -2.65, 0.67, 1.32);
  bully('bonk', start, 3.4, -2.2, 3.16);
  bully('pincer', start, -8.8, -8.8, 2.1);

  bully('saw', left, -10.45, -24.7, 0.67, 'frost');
  bully('bunker', left, -26.8, -23.5, 1.24, 'frost');
  bully('die', left, -18.9, -31.5, 0.92, 'frost');

  // Launchers cover different lanes. Take the inner path to fight
  // Walker first, or run wide to interrupt Vault's four landings.
  bully('walker', right, 16.5, -22.6, 0.54, 'lava');
  bully('vault', right, 31.5, -33.7, 1.25, 'lava');
  bully('die', right, 18.8, -31.8, 0.83, 'kiln');

  bully('stepper', crown, -10.1, -46.7, 0.65, 'arcane');
  bully('stepper', crown, 10.1, -46.7, 1.34, 'arcane');
  bully('wizard', crown, -3.08, -55.6, 0.95);
  bully('wheel', { x: 0, y: crossing.y, z: crossing.z, w: 26, d: crossing.d }, 0, crossing.z, 0.84);
  for (const a of patrols) a.yaw = Math.atan2(-a.x, 7.65 - a.z);
  const place = (kind, targetDeck, x, z, shift, scale = 1) => machines.push(machine(kind, targetDeck, x, z, shift, scale));
  for (const s of [-1, 1]) {
    place('hammer', start, s * 8.47, 2.33, s < 0 ? 1.5 : 4.5, 1.45);
    place('clam', start, s * 6.73, -5.34, s < 0 ? 3.24 : 0.24, 1.03);
  }
  place('spring', start, spring.x, -9.15, 0);
  place('rail', left, -16.4, -18.2, 0.83);
  place('saw', left, -26.95, -19.2, 3.1, 2.32);
  place('icicle', left, -19.4, -25.8, 1.58, 1.18);
  place('icicle', left, -10.8, -30.3, 4.58, 0.86);

  // The central caldera erupts first. Two smaller cones answer along
  // opposite diagonals. Both paths leave a dry lane to the bell.
  place('flame', right, 20.85, -23.6, 3.5, 2.85);
  place('flame', right, 13, -29.24, 2.36, 1.73);
  place('flame', right, 28.12, -18.37, 1.22, 1.73);
  machines.push(createCrownSweep(crown));
  return { patrols, machines };
}

export const islandLines = [
  'My laugh is back! Let’s take the crown!',
  'That ice was starting to crack!',
  'I thought I was toast!',
];
export const yardOpen = (mask, i) => (i === finale ? mask === ALL_ISLAND_MASK : !(mask & (1 << i)));
const SINGERS = ['Kit', 'Otto', 'Nell'];
export const salvoLesson = 'Catch two blasts for a Duet';

// Once both fists have left, only a pair actually aimed at this stand
// keeps its note gold. A hit on a defender can open a bell without gold.
export function goldReady(f, i) {
  return i < 3 && f.surface.index === i && f.ringing(i)
    && (f.hero.riposte > 0 || f.hands.some((hand) => hand.phase === 'out' && hand.power && hand.bell === i));
}

function bellTip(f) {
  const bellIndex = f.bell.index;
  if (bellIndex === finale) return 'V to challenge the Bruiser';
  const spent = f.spentEncore && f.opened === bellIndex && f.time - f.openedAt < 2;
  const hint = goldReady(f, bellIndex)
    ? 'Gold note ready!'
    : spent ? 'Encore spent! Catch for gold' : 'Catch a hit for gold';
  return `V to free ${SINGERS[bellIndex]}   ·   ${hint}`;
}

function springTip(f, h, p) {
  if (Math.abs(h.x - spring.x) >= spring.w / 2) return null;
  const south = h.move && Math.cos(h.moveYaw) > 0.45;
  if ((p === left && south && h.z > -16.6) || (p === spring && h.z < spring.z && !f.air && (!h.move || south))) {
    return 'C at the edge   ·   Jump back to the beach';
  }
  if (p === spring || (p === start && h.z < -5)) {
    return 'Hold ↑ over the spring   ·   C jumps the gap';
  }
  return null;
}

function soundcheckTip(f, p) {
  if (p !== soundcheck) return null;
  if (f.soundcheck?.hit) return 'Roller stopped!   ·   C toward the triangle';
  if (f.soundcheck?.returned != null) return 'Keys reversed!   ·   C toward the triangle';
  return 'Practice   ·   X catches the keys to stop the roller';
}

function heartPadTip(f, h, p, i) {
  const nearPads = p === key || p === heart
    || (Math.abs(h.z - key.z) < 2.5 && Math.abs(h.x) < 10 && (i === 1 || i === 2) && ((f.mask & (1 << i)) || !f.heart));
  if (!nearPads) return null;
  if (f.mask === ALL_ISLAND_MASK) {
    return p === key || p === heart
      ? 'C north to the keys   ·   Try a practice catch'
      : `${f.heart ? 'Heart Hop' : 'Spare heart'}   ·   C to the pad, then north`;
  }
  if (!f.heart) return 'C across the pads   ·   Spare heart revives you once';
  return f.mask === 3 ? 'C east to Nell' : f.mask === 5 ? 'C west to Otto' : 'C to return to an island';
}

function openIslandTip(f, i) {
  if (i == null || !yardOpen(f.mask, i)) return null;
  if (f.ringing(i)) return `${f.hero.riposte > 0 ? 'Save your shot for gold' : 'Follow the mint arrows'}   ·   V near ${SINGERS[i]}`;
  if (i === 0) return 'Catch a hammer or beat a guard   ·   Jump the claws';
  if (i === 1) return 'Jump the saws   ·   Fire after a catch or KO a guard';
  if (f.foes.some((a) => a.element === 'lava' && a.shots && a.hp && (a.phase === 'strike' || a.phase === 'wind'))) {
    return salvoLesson;
  }
  return 'Catch a rocket   ·   Land an Encore or KO a guard';
}

export function yardTip(f) {
  const h = f.hero;
  const p = f.surface;
  const i = p.index;
  if (!f.started) return 'X catches   ·   Move + X dashes   ·   Hold V to fire';
  // Teach the diamonds on the beach. After that they carry the timing
  // themselves. A salvo can change the hand state four times a second.
  if (!f.mask && !f.tuned && i === 0 && !h.parry && h.phase !== 'dash' && h.phase !== 'stun' && catchIn(f) < 0.42) {
    return 'Tap X when the diamonds fill';
  }
  if (f.bell) return bellTip(f);
  // Warn on approach. A singer can still be talking as Pip reaches the gap.
  const bridgeHint = springTip(f, h, p);
  if (bridgeHint) return bridgeHint;
  const practiceHint = soundcheckTip(f, p);
  if (practiceHint) return practiceHint;
  if (f.soundcheck?.hit && (p === key || p === heart)) return 'Roller stopped!   ·   C north to Crown Peak';
  if (i !== finale && f.heart === 1 && f.time - f.pickedAt < 2.6) {
    return f.mask === ALL_ISLAND_MASK
      ? 'Spare heart   ·   Revive once! C north to the keys'
      : 'Spare heart   ·   Revive once with 3 health';
  }
  const padHint = heartPadTip(f, h, p, i);
  if (padHint) return padHint;
  if (i === finale && Math.abs(h.x) < 8 && h.z > -54.7 && f.nearby.some((m) => m.kind === 'crown' && (m.phase === 'wind' || m.phase === 'strike'))) {
    return 'Jump the roller   ·   X catches the spikes';
  }
  if (f.flashTime > 0 && i === f.checkpoint && f.time - (f.sungAt || 0) < 1.85) return f.message;
  if (i === finale) {
    return f.ringing(i)
      ? 'Follow the arrows   ·   Strike his triangle'
      : 'Catch one hit or KO a guard to unlock the triangle';
  }
  if (f.mask === ALL_ISLAND_MASK) {
    if ((p === left || p === right) && !f.soundcheck?.hit) {
      return 'North bridge to Crown Peak   ·   Or hop the pads to stop the roller';
    }
    return 'Head north   ·   Find the Bruiser’s triangle';
  }
  const islandHint = openIslandTip(f, i);
  if (islandHint) return islandHint;
  if (f.targetFoe?.kind === 'wheel') return 'Watch the rebound   ·   X stops the wheel';
  if (!(f.mask & 1)) return 'Kit is waiting on Breaker Beach';
  if (f.mask === 1) return 'Choose a side   ·   Spring on the left, ramp on the right';
  return `${f.mask & 2 ? 'East to Nell' : 'West to Otto'}   ·   Take the bridge or jump the pads`;
}
