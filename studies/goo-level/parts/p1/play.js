// 1. The drip. No enemy, no word. In this order he finds out: run, jump, a dry sponge throws, two jumps go further (the hand-up), a sponge that drinks grows under his boots.
// From the round deck west in a hook and back to the deck of part 2, always in sight of the great tank. y 30 -> 34.4 -> 33 -> 35.6.
//   the dominoes (dominoes-play.js): the first sponge he has to wring. What it gives back moves the world.
//   secrets: a nook behind the start; drops that fall upward west of the last deck: follow them, a little one lives up there, and a cable runs home.
//   toys: chimes to punch, behind the start.
import { dominoes } from './dominoes-play.js';

// Two more words for all parts, see sim/words.js.
function addWords(k) {
  const { L } = k;
  // Beads that only turn up later: view/people/finds.js counts them at the start, so they wait in the dark.
  k.stash = (n) =>
    Array.from({ length: n }, () => {
      const bead = k.gem(0, 1, 0);
      bead.wait = true;
      return bead;
    });
  // Whoever finds a hidden place hears it, once. own: which of them somebody else counts already.
  k.found = (list, own = {}) => {
    for (const id in list) if (!own[id]) (L.hidden ??= []).push([L.parts.at(-1).id, id]);
    const left = new Map(Object.entries(list));
    k.thing({
      at: { x: -10, z: -30 },
      always: true,
      tick() {
        const hero = L.s.hero;
        for (const [id, [x, y, z]] of left)
          if (Math.hypot(hero.x - x, hero.z - z) < 2.6 && Math.abs(hero.y - y) < 1.3 && hero.state !== 'air') {
            left.delete(id);
            L.emit('secret', { id, x, y, z });
          }
      },
    });
  };
}

// Four chimes to punch, behind the start.
function chimes(k) {
  const { L } = k;
  for (let i = 0; i < 4; i++) {
    const x = 4.35;
    const z = 12.2 + i * 0.78;
    const y = 28;
    const tube = k.thing({
      view: 'chime',
      n: i,
      at: { x, y: y + 2.3, z },
      long: 1.9 - i * 0.26,
      a: 0,
      va: 0,
      b: 0,
      vb: 0,
      tick(_, dt) {
        this.va += (-this.a * 34 - this.va * 0.9) * dt;
        this.a += this.va * dt;
        this.vb += (-this.b * 34 - this.vb * 0.9) * dt;
        this.b += this.vb * dt;
      },
    });
    tube.target = k.target({
      x,
      y,
      z,
      r: 0.34,
      h: 2,
      kind: 'chime',
      hit(b) {
        tube.va += Math.sin(b.yaw) * 4;
        tube.vb += Math.cos(b.yaw) * 4;
        L.emit('chime', { x, y: y + 1.4, z, n: i });
      },
    });
  }
}

// Rails: a hidden low wall and its picture. Only where nobody arrives or leaves.
function rail(k, y, ...points) {
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    k.solid(
      'hidden',
      [(a[0] + b[0]) / 2, y + 0.85, (a[1] + b[1]) / 2],
      k.turned(k.rect(long, 0.14), Math.atan2(a[1] - b[1], b[0] - a[0])),
      0.85,
      { slick: true },
    );
  }
  k.decor('rail', [points[0][0], y, points[0][1]], { line: points.map(([x, z]) => [x, y, z]) });
}

// Points on a circle round the start, z 3.4.
const arc = (r, from, to, n = 5) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [r * Math.sin(a), 3.4 + r * Math.cos(a)];
  });

// A little island to the right, for whoever looks round.
function island(k) {
  k.round([11.6, 29.3, -7.4], 2.7, { depth: 1.3, skin: 'toy', feet: [[0, 0, 1.1]] });
  k.decor('isle', [11.6, 29.3, -7.4]);
  k.round([12.7, 30.5, -8.6], 0.95, { skin: 'hidden', depth: 1.2 });
  k.gem(10.6, 29.3, -6.4);
  k.gem(12.7, 30.6, -8.6);
  k.gem(11, 29.3, -8.8);
}

// Behind the start: a place to put one's feet up.
function nook(k) {
  k.deck([1.5, 27.4, 12.6], 7, 5.4, {
    depth: 1,
    skin: 'toy',
    feet: [
      [-2, 0, 0.6],
      [2, 0, 0.6],
    ],
  });
  k.zone([1.5, 27.4, 12.9], 3, { look: k.E + 0.55, pitch: 0.3, dist: 11 });
  k.ring([0.2, 27.4, 12.9], 1.1, 6);
  k.sponge([3.2, 27.4, 11.4], [1, 1.4], { kind: 'bale', dry: 0.8, spring: 4.4, yaw: 0.2 });
  k.decor('nook', [1.5, 27.4, 12.6]);
  k.deck([-1, 28.1, 14.5], 1.7, 1, { skin: 'hidden', depth: 0.7, cut: 0.2 });
  k.gem(3.2, 30.6, 11.4);
}

// Drops that fall upward, west of the last deck: up two sponges to a little one, and a cable home.
function whereDropsGo(k) {
  const drops = (x, y, z, to) => k.thing({ view: 'updrip', at: { x, y, z }, to });
  k.round([-23.9, 33, -24.1], 2, { depth: 1, skin: 'toy', feet: [[0, 0, 0.9]] });
  k.sponge([-24.1, 33, -24.1], [1.25], { kind: 'bale', dry: 1, spring: 5.4 });
  drops(-24.1, 34, -24.1, 41.4);
  k.trail([-24.1, 36, -24.1], [-24.1, 39, -24.1], 3);
  k.deck([-28.8, 38, -22.6], 4.6, 5, { depth: 0.9, skin: 'toy' });
  k.decor('hung', [-28.8, 38, -22.6], { w: 3.9, d: 4.2 });
  k.sponge([-29.2, 38, -21.4], [1.2], { kind: 'bale', dry: 1, spring: 5.4 });
  drops(-29.2, 39, -21.4, 46.6);
  k.zone([-29, 38.5, -22.2], 3.4, { look: 0.39, pitch: 0.42, dist: 14, lift: 0.6 });
  k.zone([-26, 34, -24], 3, { look: k.N + 0.35, pitch: 0.24, dist: 14, lift: 2.4 });
  k.deck([-25.6, 43, -16.6], 6, 6, { depth: 1.2, skin: 'toy' });
  k.decor('hung', [-25.6, 43, -16.6], { w: 5.2, d: 5.2 });
  k.zone([-25.6, 43, -16.6], 4, { look: k.N - 0.55, pitch: 0.2, dist: 14, lift: 1.6 });
  k.friend('drip', [-27, 43, -15.4], { yaw: 0.6 });
  k.ring([-25.6, 43, -17], 1.7, 7);
  k.cable(
    [
      [-23.4, 47, -17.2],
      [-18, 44.4, -18.4],
      [-12.4, 42, -21.2],
      [-6.7, 40.4, -23.2],
    ],
    { speed: 13 },
  );
}

export default function (k) {
  addWords(k);
  k.part('p1', 'The drip');
  k.pool({ x: 0, z: -4, w: 74, d: 47, y: 26, deep: 12, over: 60 });
  k.round([0, 30, 3.4], 5.4, { depth: 2.2, skin: 'toy', feet: [[0, 0, 2.6]], medal: true });
  k.check('The drip', [-1.3, 30, 4], k.N, 4);
  // The first picture: low, wide, the tank over his head, the dominoes in front of it. A step on and the camera comes up to show where they lead.
  k.zone([-0.6, 30, 4], 3.4, { look: k.N, pitch: 0.05, dist: 13, lift: 3.6 });
  k.zone([0, 30, -6], 4.6, { look: k.N, pitch: 0.26, dist: 14, lift: 2 });
  const { row, sponge: first } = dominoes(k);
  chimes(k);
  rail(k, 30, ...arc(4.95, 0.75, 2, 5));
  rail(k, 30, [3.65, -14], [3.65, -17.7], [-3, -17.7]);
  rail(k, 30, [-7.6, -18], [-12.5, -18]);
  rail(k, 34.4, [-20.6, -14.6], [-20.6, -8.4], [-14.2, -8.4]);
  island(k);
  nook(k);
  // run and jump
  k.deck([0, 30, -15.7], 8, 4.6, { depth: 1.6, skin: 'toy', feet: [[0, 0, 1.6]] });
  k.deck([-10, 30, -15.4], 6, 6, { depth: 1.6, skin: 'toy', feet: [[0, 0, 1.3]] });
  k.trail([-3.6, 30, -15.4], [-7.9, 30, -15.3], 3, 0.9);
  k.zone([-6, 30, -15], 5, { look: k.N + 0.42, pitch: 0.3, dist: 14, lift: 1.6 });
  // a dry sponge throws
  k.sponge([-10.6, 30, -15.8], [1.6], { kind: 'bale', dry: 1.15, spring: 5.4 });
  k.trail([-10.9, 32.6, -15.6], [-13.6, 35.2, -13.8], 4, 0.6);
  k.deck([-17.4, 34.4, -11.6], 7, 7, {
    depth: 1.2,
    skin: 'toy',
    feet: [
      [-1.5, 0, 0.9],
      [1.6, 1, 0.7],
    ],
  });
  k.zone([-17.4, 34.4, -12.6], 4.4, { look: k.N - 0.12, pitch: 0.3, dist: 14, lift: 1.4 });
  // one jump is not enough: twice
  k.trail([-17.4, 34.4, -15.6], [-17.2, 33.4, -21.6], 6, 2.5);
  k.deck([-17, 33, -23.7], 6.4, 4.8, { depth: 1.4, skin: 'toy', feet: [[0, 0, 1.2]] });
  k.zone([-16, 33, -24.6], 3.6, { look: k.N - 0.5, pitch: 0.28, dist: 13.5, lift: 1.4 });
  // a sponge under a drip is tall. Under his boots it gives, drinks again and carries him up
  k.round([-9.8, 32.3, -23.6], 1.75, { depth: 1, skin: 'toy', feet: [[0, 0, 1]] });
  const step = k.sponge([-9.8, 32.3, -23.6], [1.5], { dry: 0.7, full: 2.9, spring: 2.2, w: 1 });
  k.tap([-9.8, 41, -23.6], step, { on: true, rate: 0.42 });
  k.trail([-9.8, 35.4, -23.6], [-5.2, 35.9, -23.2], 3, 1);
  whereDropsGo(k);
  k.route(
    { run: [0, 1.6] },
    { punch: () => first, until: () => row.gone },
    { wait: () => row.done },
    { run: [0, -14.6] },
    { run: [-2.8, -15.4] },
    { jump: [-8.6, -14] },
    { jump: [-10.6, -15.8], bounce: true },
    { fly: [-15.4, -12.6] },
    { run: [-17.4, -13.6] },
    { jump: [-17, -23.4] },
    { run: [-14.6, -23.8] },
    { jump: [step.x, step.z] },
    { wait: () => step.solid.top > 34.6 && step.w > 0.8, max: 8 },
    { jump: [-4, -23.2] },
    { run: [-1, -23] },
  );
  k.found({ 'behind the start': [1.5, 27.4, 12.6], 'where drops go': [-25.6, 43, -16.6] }, { 'where drops go': true });
}
