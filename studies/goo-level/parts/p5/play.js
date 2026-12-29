// 5. The breathing room: two lungs, and HE makes them breathe. A fat sponge drinks from the pool through a straw; wring it, and it squirts into a big
// horn, the THROAT of the lung. The lung draws breath: its slime rises, stays for a while (the lamps round the horn count it down), and sinks again.
//   east lung   50 .. 54.4   teach: punch the sponge on the first deck, ride up with the corks, hop over to the stone.
//               At rest it is LOW: then there are stones, a grotto with somebody in it, and the old round door, open, with everything whirling towards it.
//   the wheel   carries him over the top to the dam. It hurries when somebody sits on it
//   the tower   in the middle of the dam: Cobra sits on the valve wheel. Beaten, it jumps onto its spindle, a pipe swings out over the west lung and fills
//               it half way, up to the pads, and it pours on the sponge in the middle of them: the reward is the way on
//   west lung   54.4, 57.4 .. 60.8   test: three pads ride round that sponge. Wring it from there, and the whole lung lifts him up to the way out
//               While it is up, the jet drives the stirrer twice as fast: wherever he stood, the way out comes past soon.
// The sigh: when the east lung sinks, all its air comes out of the horn. Jump over it then, and it holds him up in the air among the beads.
// L.breath = { p 0..1 how far a breath is drawn before the slime moves, up }. pool.phase low rise high fall, pool.p how far. Events: breath { up }, tide, valve.
// When Squeezer's press is off (L.flags.press) the acid gutter behind the wheel runs dry: a short way past the wheel, with beads.
import { cobra } from '../../foes/index.js';
import { gutter, overflowTubes } from './gutter-play.js';
import { breathLamp, firstHorn, halfRound, lung, sigh } from './lungs-play.js';
import { HUB, TOP, X, Z, loc, onWall, rad } from './places.js';
import { MID, cobrasValve, stirrer, wayOut } from './west-play.js';
import { addWheel } from './wheel-play.js';

const { sin, cos, PI, min, hypot, abs, atan2 } = Math;

// ---- what swims
function cork(k, x, z, pool, w = 3.6) {
  const { L } = k;
  const s = k.round(loc(x, pool.y + 0.62, z), w / 2, { skin: 'cork', move: true, depth: 0.9 });
  return k.thing({
    view: 'cork',
    at: { x: s.x, y: pool.y, z: s.z },
    solid: s,
    pool,
    bob: 0,
    bv: 0,
    before(_, dt) {
      const was = s.top;
      const on = L.s.hero.floor === s;
      if (on && !this.on) this.bv -= 2.2;
      this.on = on;
      this.bv += (((on ? -0.16 : 0) - this.bob) * 60 - this.bv * 5) * dt;
      this.bob += this.bv * dt;
      s.top = pool.y + 0.62 + this.bob + 0.05 * sin(L.time * 1.3 + x);
      k.moved(s, s.x, was, s.z, dt);
    },
  }).solid;
}

// A sponge pocket: a basket on the wall. Dry for ever, so it always throws. This one is the way back up from the low pads.
function pocket(k, deg, y, o = {}) {
  const p = onWall(deg, 20.2, y);
  k.decor('basket', p, { yaw: rad(deg), r: 1.5 });
  k.solid('hidden', p, k.disc(1.55, 12), 0.7);
  return k.sponge(p, [1.4], { kind: 'bale', dry: 1, spring: 4.9, ...o });
}

// A drum on a grotto that is open to the east.
function tower(k) {
  k.round(loc(-3, TOP, 0), 5.5, { depth: 6.2, skin: 'tower' });
  k.round(loc(-3, 52.2, 0), 5.7, { depth: 6, skin: 'grottofloor' });
  k.solid('hidden', loc(-7, 55.4, 0), k.rect(2.4, 9), 5);
  for (const s of [-1, 1]) k.solid('hidden', loc(-3.2, 55.4, 4.3 * s), k.rect(6, 1.6), 5);
}

// He walks on its crown.
function dam(k) {
  const crown = (z0, z1) =>
    k.solid('dam', loc(-3, TOP, (z0 + z1) / 2), k.rect(3, abs(z1 - z0)), 11.4, { w: 3, d: abs(z1 - z0), slick: true });
  crown(-21.4, -5);
  crown(5, 21.4);
  k.deck(loc(-4, TOP, -13), 5, 5.6, { depth: 0.9, skin: 'ledge', arm: 0 });
  k.check('The dam', loc(-3.4, TOP, -12), k.S, 2.8);
}

// Four stones, the grotto, and a sponge that throws him out again before the slime is back.
function lowRoad(k) {
  for (const [x, z, r, y] of [
    [10, 1.4, 1.5, 50.7],
    [6.2, 5.2, 1.4, 51.2],
    [5.4, -1.8, 1.5, 51.9],
  ]) {
    k.round(loc(x, y, z), r, { depth: 4, skin: 'stone' });
    k.gem(...loc(x, y, z));
  }
  k.sponge(loc(5.4, 51.9, -1.8), [1], { kind: 'bale', dry: 0.8, spring: 5.6, tint: 'pale' });
  k.trail(loc(6, 53.4, -3), loc(7.2, 56.6, -5), 3);
  k.trail(loc(1.6, 52.2, 0), loc(-1.4, 52.2, 0), 3);
  k.friend('snorkel', loc(-4.2, 52.2, 0.6), { yaw: PI / 2 });
}

// Whoever jumps off the top of the wheel to the north finds it: beads, and the best seat in the house.
function nook(k) {
  const { L } = k;
  k.trail(loc(9, 63.6, -12), loc(-1, 63.4, -12), 5, 0.7);
  // Whoever jumps off the top of it to the north finds the nook over the wheel: beads, and the best seat in the house.
  k.deck(loc(5, 63.8, -21.4), 6, 3.6, { depth: 0.8, skin: 'ledge' });
  k.trail(loc(4, 65.6, -21), loc(4, 70.4, -21), 6); // somebody's spare hood lies there. It squeaks.
  const hood = k.sponge(loc(4, 63.8, -21), [1.15], { kind: 'bale', dry: 0.95, spring: 6.6, tint: 'old' });
  const squeak = (e) => e.sponge === hood && L.emit('squeak', { x: hood.x, y: 64.6, z: hood.z });
  k.on('boing', squeak);
  k.on('squish', squeak);
  k.decor('nook', loc(5, 63.8, -23), { yaw: 0 });
}

// As long as the west lung is not full: a niche in its wall. Its sponge throws him up to the pocket, and from there he is on the dam again.
function niche(k) {
  k.deck(onWall(320, 23.4, 57.8), 4.6, 3.4, { yaw: rad(320), depth: 1, skin: 'ledge', arm: 1 });
  k.friend('bather', onWall(319.4, 24.4, 57.8), { jar: true, yaw: rad(320) + PI });
  k.sponge(onWall(325, 22.5, 57.8), [0.95], { kind: 'bale', dry: 0.8, spring: 7.4, tint: 'pale' });
  k.decor('niche', onWall(320, 23.4, 57.8), { yaw: rad(320) });
}

// Where it is looked at from.
function views(k, cob) {
  const { L } = k;
  k.zone([67, 55, -126.5], 5, { look: k.N + 0.12, pitch: 0.4, dist: 16, lift: 0.8 });
  k.zone(loc(14.8, 55.4, 0), 5, { look: k.N + 0.2, pitch: 0.42, dist: 15 });
  k.zone([70, 50.8, -139], 5.5, { look: k.N - 0.14, pitch: 0.5, dist: 12.5, lift: 0.6 });
  k.zone(loc(8, 51, 1), 5.5, { look: k.W, pitch: 0.36, dist: 12, lift: 0.5 });
  k.zone(loc(-2, 52.2, 0), 2.5, { look: k.W, pitch: 0.24, dist: 10 });
  k.zone(loc(13, 57, -11), 5, { look: k.N + 0.5, pitch: 0.3, dist: 16 });
  k.zone(loc(4, 62.5, -12), 4, { look: k.N + 0.7, pitch: 0.36, dist: 16 });
  k.zone(loc(-3.5, TOP, -13), 4, { look: k.W + 0.45, pitch: 0.34, dist: 16, lift: 1 });
  const ring = k.zone(loc(-3, TOP, 0), 6.5, { look: -0.78, pitch: 0.3, dist: 16.5, lift: 1.7 });
  // His face is in the picture from wherever one comes: the camera of the tower swings round behind the hero, but only when he has gone well to the side.
  k.thing({
    at: { x: cob.x, y: TOP, z: cob.z },
    range: 14,
    tick(_, dt) {
      const h = L.s.hero;
      const d = hypot(cob.x - h.x, cob.z - h.z);
      const on = !cob.beaten && !cob.dead;
      const now = ring.yaw - PI;
      const turn = (a) => atan2(sin(a), cos(a));
      const e = turn((on ? atan2(cob.x - h.x, cob.z - h.z) : -0.78) - now);
      const slack = on ? 0.5 : 0;
      if (on && d < 1.6) return;
      if (abs(e) > slack) ring.yaw += (e - (e > 0 ? slack : -slack)) * min(1, dt * 2.5);
    },
  });
  k.zone(loc(-11.5, 59, 9), 7, { look: k.W - 0.5, pitch: 0.46, dist: 16 });
  k.zone(loc(-20, 62, 0), 5, { look: k.W, pitch: 0.34, dist: 16 });
  k.zone([39.6, 57.8, -122.4], 2.8, { look: -0.73, pitch: 0.24, dist: 10, lift: 0.6 });
  k.zone([60.4, 57.2, -158], 4, { look: k.N + 0.5, pitch: 0.5, dist: 13 });
}

function theWay(k, { C1, C2, S1, pans, B1, east, west, pads, B2 }) {
  const { L } = k;
  let pan = null;
  let pad = null;
  const boards = () => (pan = pans.find((s) => s.vy > 0 && s.top > 55.2 && s.top < 56));
  const high = () => pan && pan.x < HUB[0] - 1 && pan.top > 60;
  k.route(
    { run: [66, -127.4] },
    { punch: () => B1.target, until: () => east.phase !== 'low' || east.warn > 0 },
    { run: [68, -128.7] },
    {
      wait: () => east.y > 53.2 && east.phase !== 'fall',
      max: 60,
      again: () => east.phase === 'low' && !east.warn,
      back: 2,
    },
    { jump: [C1.x, C1.z] },
    { jump: [C2.x, C2.z] },
    { jump: [S1.x, S1.z] },
    { run: [67.6, -151.9] },
    { wait: () => !!boards(), max: 25 },
    { run: [65.2, -152], until: () => pans.includes(L.s.hero.floor) && (pan = L.s.hero.floor) },
    { wait: high, max: 25 },
    { jump: [X - 3.4, Z - 12.6] },
    { run: [X - 3, Z - 5.6] },
    { fight: 40, max: 40 },
    { run: [X - 6.8, Z + 2.6] },
    { wait: () => west.y > 57 && !!(pad = pads.find((s) => hypot(s.x - X + 8.4, s.z - Z - 5.6) < 1.3)), max: 40 },
    { jump: () => [pad.x + pad.vx * 0.3, pad.z + pad.vz * 0.3] },
    { wait: () => B2.w > 0.5, max: 20 },
    {
      punch: () => B2.target,
      until: () =>
        west.phase === 'high' ||
        (west.phase === 'rise' && west.y > MID + 0.2) ||
        (west.warn > 0 && west.phase === 'low'),
    },
    {
      wait: () => west.y > 60.2 && (pad = pads.find((s) => L.s.hero.floor === s)) && pad.z < Z + 7 && pad.x < X - 12.4,
      max: 60,
      again: () => west.phase === 'low' && !west.warn,
      back: 2,
    },
    { jump: [32.4, -139.6], double: true },
  );
}

export default function (k) {
  const { L } = k;
  k.part('p5', 'The breathing room');
  const east = k.pool({
    name: 'east lung',
    basin: { rim: 0.3 },
    poly: halfRound(-6.4, 186.4, 1),
    y: 50,
    deep: 8,
    over: 30,
  });
  const west = k.pool({
    name: 'west lung',
    basin: { rim: 0.5 },
    poly: halfRound(189.6, 350.4, -1),
    y: 60.8,
    deep: 7,
    over: 30,
  });
  L.breath = { p: 0, up: true };
  lung(k, east, { low: 50, high: 54.4, rise: 2.6, stay: 11, fall: 6, half: 2 });
  lung(k, west, { low: 54.4, high: 60.8, rise: 3.2, stay: 13, fall: 6, half: 3.2 });
  breathLamp(k, east, west);

  // ---- ground
  k.deck([67.2, 55, -126.5], 9.6, 6, { depth: 3 });
  k.check('The breathing room', [67, 55, -126.2], k.N, 4.2);
  const { horn, B1 } = firstHorn(k, east);
  k.deck(loc(19.4, 50.6, 0), 3.2, 4, { depth: 1, skin: 'ledge', arm: 0 }); // before the old round door
  const S1 = k.round(loc(15.6, 56.2, -11.8), 2.6, { depth: 1.2, skin: 'stand' });
  k.round(loc(7.4, 55.6, -5.6), 2, { depth: 9, skin: 'stand' });
  tower(k);
  dam(k);
  wayOut(k, west);
  const C1 = cork(k, 14.7, 4.4, east);
  const C2 = cork(k, 14.9, -3.3, east);
  k.trail(loc(14.7, 55.2, 3.6), loc(14.9, 55.2, -2.4), 4);
  k.trail(loc(16.6, 50.7, 2.6), loc(19.4, 50.6, 0), 3); // over the corks when they are up; and to the old round door when they are down
  k.decor('whirl', loc(16.2, 50, -0.4), { pool: east, r: 2.3 });
  sigh(k, horn, east);
  lowRoad(k);
  const pans = addWheel(k, west);
  nook(k);
  // ---- on the tower
  const cob = k.add(cobra(k, loc(-4, TOP, 1.6), { id: 'cobra5', sight: 9 }));
  k.ring(loc(-3, TOP, 0), 3.8, 8);
  const { B2, pads } = stirrer(k, west);
  cobrasValve(k, cob, B2, west);
  k.trail(loc(-7.6, 60, 5.4), loc(-9.4, 58.6, 6), 2);
  k.trail([38.6, 61.8, -135], [35, 62, -138.4], 3);
  pocket(k, 341, 61.2);
  niche(k);
  gutter(k);
  overflowTubes(k);
  k.found(
    {
      snorkel: loc(-3, 52.2, 0),
      nook: loc(5, 63.8, -21.4),
      niche: onWall(320, 23.4, 57.8),
      gutter: [60.4, 57.2, -158],
    },
    { snorkel: 1, niche: 1 },
  );
  (L.hidden ??= []).push(['p5', 'the sigh']);
  views(k, cob);
  theWay(k, { C1, C2, S1, pans, B1, east, west, pads, B2 });
}
