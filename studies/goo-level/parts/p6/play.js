// 6. The big tank. Up the outside, once and a half round, while it fills.
//   first round: a jet with a beat, a cork that dances on a jet, a jet that sweeps to and fro (jump it), and one that hits a sponge: that makes the sponge grow, and it lifts him.
//   then a hook and a cable, the chase along the bursting seam (chase-play.js), and on the lid the exam and the great valve (lid-play.js). Then all of it runs out, and one sees it.
//   Somebody floats in the tank in a diving glass and comes along behind the pane, all the way up: his hatch is on a ledge only the dancing cork reaches.
//   Whoever drops down inside finds a bubble that brings him back up to where he last stood safely.
// L.tank = { y how high the slime stands inside, shock 0..1 after a turn of the valve, out 0..1 how far it has run out }; tank.js draws it.
// Events: valve { n }, drain, hiss { x, y, z } a jet starts, sag a loose ledge gives way, gurgle { n } every 5 m the tank fills, seam, stuck, swivel, free, blub / pop (the bubble).
import { helper } from '../../foes/index.js';
import { liftBubble } from './bubble-play.js';
import { chase } from './chase-play.js';
import { lid } from './lid-play.js';
import { R, X, Z, at, rad, step, view } from './places.js';
import { dancingCork, diversHatch, firstLedges, spongeTower, toTheCable } from './round-play.js';
import { filling, runOut } from './tank-play.js';
import { theWay } from './way-play.js';

const { PI, hypot, abs } = Math;

const SISTER = [10, 75.2, -160.6];

// The bridge from the breathing room, and who may sit there.
function bridge(k) {
  const { L } = k;
  k.deck([22, 62, -138], 18, 4, { depth: 1 });
  k.deck([13.4, 62, -134], 6, 9, { depth: 1 });
  k.check('The big tank', [14, 62, -136], k.W, 4);
  k.trail([30, 62, -138], [18, 62, -138], 5);
  // Spared, he sits on a deck of his own beside the bridge and drinks from the tank through a straw: the slime stays low and the jets are tired.
  k.round([18.5, 60.6, -147.4], 3.9, { depth: 1 });
  k.decor('straw', [18.5, 60.6, -147.4]);
  k.add(helper(k, 'guzzler', [18.5, 60.6, -147.4], { body: 'guzzler', stand: 'bomb', job: 'wave', yaw: 0.15 })).size =
    1.7;
  // Spared Cobra stands at the bridge, a polite shower: he wrings his sponges over whoever comes by. Clean, and all beads of life back, once.
  const count = k.add(
    helper(k, 'cobra5', [14.9, 62, -130.9], { body: 'cobra', stand: 'walker', job: 'wave', yaw: -2.75, look: false }),
  );
  count.act = 'waves';
  k.thing({
    view: 'shower',
    at: { x: 13.9, y: 62, z: -133.2 },
    foe: count,
    on: false,
    t: 0,
    done: false,
    tick(_, dt) {
      const h = L.s.hero;
      this.on = count.here && !L.flags.drained && hypot(h.x - this.at.x, h.z - this.at.z) < 1.9 && abs(h.y - 62) < 3;
      if (!this.on) return;
      this.t += dt;
      if (this.done || this.t < 0.7) return;
      this.done = true;
      if (h.hp < h.max) {
        h.hp = h.max;
        L.emit('heal', {});
      }
      L.emit('helper', { foe: count, x: h.x, y: h.y + 2, z: h.z });
    },
  });
}

// The cable: away from the tank, over the little sister, and back to the east side.
function cableRide(k) {
  const { L } = k;
  const line = [
    [-170, 13, 81.4],
    [-184, 16, 81.2],
    [-200, 23, 81.4],
    [-213, 27.8, 81.8],
    [-228, 27.4, 82.4],
    [-242, 21.4, 83],
    [-250, 17, 83.4],
  ].map(([d, r, y]) => at(d, r, y));
  const ride = k.cable(line);
  k.thing({
    at: { x: X, y: 80, z: Z },
    tick() {
      ride.off = !!L.flags.chute;
    },
  });
  for (const u of [0.24, 0.32, 0.4, 0.6, 0.68, 0.76]) {
    const p = ride.cable.at(ride.cable.length * u);
    k.gem(p.x, p.y - 2, p.z);
  }
}

// The little sister. She stands outside the bend. Whoever jumps off the cable to the left in time finds a ring of beads, somebody in a glass, and a sponge that throws him back up to the cable.
function littleSister(k, secret) {
  k.solid('sister', SISTER, k.disc(4, 32), 16, { r: 4, slick: true });
  k.ring(SISTER, 2.9, 8);
  k.sponge(SISTER, [1.1], { kind: 'bale', dry: 0.8, spring: 8.4, tint: 'pale' });
  k.friend('drummer', [SISTER[0] + 1.6, SISTER[1], SISTER[2] - 2.3], { jar: true, yaw: 0.4 });
  secret('sister', SISTER, 3.6);
}

// Behind the bridge, to the north: the way nobody looks. A drip, a lamp, a balcony.
function balcony(k, secret) {
  step(k, 138, 62.8, 3.4);
  step(k, 166, 63.6, 5);
  k.ring(at(166, 12.4, 63.6), 1.3, 6);
  k.decor('balcony', at(166, 12.4, 63.6), { yaw: rad(166) });
  k.trail(at(136, 12.4, 62.8), at(140, 12.4, 62.8), 2);
  secret('balcony', at(166, 12.4, 63.6), 3);
}

// Where it is looked at from: always from outside, a little ahead of him, never through the tank
function views(k) {
  k.zone([22, 62, -138], 7, { look: k.W, pitch: 0.2, dist: 15, lift: 1.5 });
  view(k, 98, 62, 4, { look: k.W + 0.3, dist: 16 });
  view(k, 64, 63.4);
  view(k, 34, 65);
  view(k, 5, 66.6);
  view(k, -26, 69, 4);
  view(k, -54, 71.4);
  view(k, -82, 73);
  view(k, -108, 77);
  view(k, -136, 79, 4, { dist: 17 });
  view(k, -166, 78.2);
  view(k, 152, 63, 6);
  k.zone(at(-205, 25, 80), 8, { look: rad(-213) + PI, pitch: 0.4, dist: 17 });
  k.zone([10, 75.2, -160.6], 5, { look: k.S + 0.5, pitch: 0.34, dist: 14 });
}

export default function (k) {
  const { L } = k;
  k.part('p6', 'The big tank');
  k.solid('tank', [X, 86, Z], k.disc(R, 32), 46, { slick: true, round: true, r: R });
  k.pool({ x: X, z: Z, r: 40, y: 40, deep: 20, over: 80 });
  filling(k);
  (L.hidden ??= []).push(['p6', 'balcony']); // hidden places without a little one of their own, for the map

  const secret = (id, p, r) => k.trigger(p, r, () => L.emit('secret', { id, x: p[0], y: p[1], z: p[2] }));
  bridge(k);
  firstLedges(k);
  const dance = dancingCork(k);
  diversHatch(k);
  const tower = spongeTower(k);
  toTheCable(k);
  cableRide(k);
  littleSister(k, secret);
  balcony(k, secret);
  runOut(k);
  views(k);
  const lap = chase(k);
  const steps = lid(k);
  const over = k.zone([X, 87, Z], 7.5, { look: k.S, pitch: 0.44, dist: 17 });
  k.on('drain', () => {
    over.yaw = over.home = rad(48) + PI;
    over.pitch = 0.34;
    over.dist = 14;
  });
  liftBubble(k);
  theWay(k, { steps, lap, tower, dance });
}
