// 1. The drip. No enemy, no word. In this order he finds out: run, jump, a dry sponge throws, two jumps go further (the hand-up), a sponge that drinks grows under his boots.
// From the round deck west in a hook and back to the deck of part 2, always in sight of the great tank. y 30 -> 34.4 -> 33 -> 35.6.
//   the dominoes: the first sponge he has to wring. What it gives back moves the world: six dominoes lie down one after the other and are the bridge.
//     lying there they are a xylophone: every one he steps on dips and rings a tone higher, and a bead hops up from each as it lands. The brass bell at the end answers a fist (three beads, once).
//   secrets: a nook behind the start; drops that fall upward west of the last deck: follow them, a little one lives up there, and a cable runs home.
//   toys: chimes to punch, behind the start.
export default function (k) {
  const { L } = k;
  // Beads that only turn up later: view/finds.js counts them at the start, so they wait in the dark.
  k.stash = (n) =>
    Array.from({ length: n }, () => {
      const g = k.gem(0, 1, 0);
      g.wait = true;
      return g;
    });
  k.part('p1', 'The drip');
  k.pool({ x: 0, z: -4, w: 74, d: 47, y: 26, deep: 12, over: 60 });
  k.round([0, 30, 3.4], 5.4, { depth: 2.2, skin: 'toy', feet: [[0, 0, 2.6]], medal: true });
  k.check('The drip', [-1.3, 30, 4], k.N, 4);
  // The first picture: low, wide, the tank over his head, the dominoes in front of it. A step on and the camera comes up to show where they lead.
  k.zone([-0.6, 30, 4], 3.4, { look: k.N, pitch: 0.05, dist: 13, lift: 3.6 });
  k.zone([0, 30, -6], 4.6, { look: k.N, pitch: 0.26, dist: 14, lift: 2 });
  // ---- the first blow of the level: a full sponge beside a row of dominoes as big as he is. It squirts, the first one goes over, and they lie down one after the other: a bridge.
  // A fist alone only makes them rock. Whoever wrings the sponge in any way (blow, jump on it) or lands on a domino sets them off. They never stand up again.
  const N = 6,
    STEP = 1.88,
    TALL = 2.02,
    Z0 = -2.2,
    row = k.thing({
      view: 'dominoes',
      at: { x: 0, y: 30, z: -8 },
      always: true,
      tiles: [],
      tall: TALL,
      wide: 2.8,
      thick: 0.34,
      gone: false,
      done: false,
      before(_, dt) {
        const h = L.s.hero;
        this.target.dead = this.gone;
        this.tiles.forEach((t, i) => {
          if (!t.falls) {
            t.v += (-t.a * 60 - t.v * 2.4) * dt;
            t.a += t.v * dt;
            if (h.floor === t.up) {
              this.push();
              this.tip(t);
            }
            return;
          }
          if (t.gem && t.hit && !t.gem.taken) {
            t.gv -= 24 * dt;
            t.gem.y += t.gv * dt;
            if (t.gem.y < 31.06) {
              t.gem.y = 31.06;
              t.gv = t.gv < -1.5 ? t.gv * -0.45 : 0;
            }
          }
          if (t.rest) {
            const on = h.floor === t.down,
              py = t.down.top;
            if (on && !t.on) {
              t.dv -= 1;
              if (this.done) L.emit('domino', { x: 0, y: 30.3, z: t.z - 1, n: i, step: true });
            }
            t.on = on;
            t.dv += (((on ? -0.05 : 0) - t.dip) * 190 - t.dv * 9) * dt;
            t.dip = Math.max(-0.12, t.dip + t.dv * dt);
            t.down.top = 30 + t.dip;
            k.moved(t.down, 0, py, t.down.z, dt);
            return;
          }
          t.v += (13 * Math.sin(t.a) + 2) * dt;
          t.a += t.v * dt;
          const next = this.tiles[i + 1];
          if (next && !next.falls && TALL * Math.sin(t.a) > STEP - 0.36) {
            next.falls = true;
            next.v = 1.5;
            next.up.on = false;
            next.down.on = true;
            L.emit('chime', { x: 0, y: 31.6, z: next.z, n: i });
          }
          const flat = Math.PI / 2 - 0.02;
          if (t.a > flat) {
            t.a = flat;
            if (t.v > 0.9) {
              t.v *= -0.2;
              if (!t.hit) {
                t.hit = true;
                t.gv = 7;
                L.emit('domino', { x: 0, y: 30.1, z: t.z - 1, n: i });
              }
            } else {
              t.v = 0;
              t.rest = true;
              if (!next) {
                this.done = true;
                L.emit('gong', { x: 0, y: 31, z: t.z - 2 });
              }
            }
          }
        });
      },
      tip(t) {
        if (t.falls) return;
        t.falls = true;
        t.v = Math.max(t.v, 1.1);
        t.up.on = false;
        t.down.on = true;
      },
      push() {
        if (this.gone) return;
        this.gone = true;
        this.tip(this.tiles[0]);
      },
      soak() {
        this.push();
      },
      x: 0,
      y: 31.7,
      z: Z0,
    });
  for (let i = 0; i < N; i++) {
    const z = Z0 - i * STEP;
    row.tiles.push({
      z,
      a: 0,
      v: 0,
      falls: false,
      rest: false,
      hit: false,
      on: false,
      dip: 0,
      dv: 0,
      gv: 0,
      gem: null,
      up: k.solid('hidden', [0, 30 + TALL, z], k.rect(2.8, 0.34), TALL, { slick: true, move: true }),
      down: k.solid('hidden', [0, 30, z - STEP / 2 - 0.02], k.rect(2.8, STEP + 0.08), 0.34, { on: false, move: true }),
    });
  }
  row.target = k.target({
    x: 0,
    y: 30,
    z: Z0,
    r: 1,
    h: 2,
    kind: 'domino',
    hit() {
      row.tiles.forEach((t, i) =>
        L.later(0.045 * i, () => {
          if (!t.falls) t.v += 1.1 * 0.8 ** i;
        }),
      ); // the whole row shivers
      L.emit('chime', { x: 0, y: 31, z: Z0, n: 0 });
      return 'clink';
    },
  });
  const first = k.sponge([2.7, 30, 0.2], [1.2], { dry: 1, full: 2.1, spring: 4.6, w: 1, aim: row });
  k.tap([2.7, 38.4, 0.2], first, { on: true, rate: 0.12, slow: true });
  for (let i = 0; i < N; i++) row.tiles[i].gem = k.gem(0, 30, Z0 - (i + 0.5) * STEP);
  {
    const x = 2.68,
      z = Z0 - (N - 1) * STEP - 2.6,
      stash = k.stash(3),
      bell = k.thing({ at: { x, y: 30, z } });
    bell.target = k.target({
      x,
      y: 30.9,
      z,
      r: 0.5,
      h: 1.3,
      kind: 'bell',
      hit() {
        L.emit('gong', { x, y: 32, z });
        stash
          .splice(0)
          .forEach((g, i) => Object.assign(g, { x: x - 1.1 - i * 0.75, y: 30.72, z: z - 0.6 - i * 0.5, wait: false }));
      },
    });
  }
  for (let i = 0; i < 4; i++) {
    const x = 4.35,
      z = 12.2 + i * 0.78,
      y = 28,
      t = k.thing({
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
    t.target = k.target({
      x,
      y,
      z,
      r: 0.34,
      h: 2,
      kind: 'chime',
      hit(b) {
        t.va += Math.sin(b.yaw) * 4;
        t.vb += Math.cos(b.yaw) * 4;
        L.emit('chime', { x, y: y + 1.4, z, n: i });
      },
    });
  }
  // Rails: a hidden low wall and its picture. Only where nobody arrives or leaves.
  const rail = (y, ...P) => {
    for (let i = 0; i < P.length - 1; i++) {
      const [a, b] = [P[i], P[i + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      k.solid(
        'hidden',
        [(a[0] + b[0]) / 2, y + 0.85, (a[1] + b[1]) / 2],
        k.turned(k.rect(l, 0.14), Math.atan2(a[1] - b[1], b[0] - a[0])),
        0.85,
        { slick: true },
      );
    }
    k.decor('rail', [P[0][0], y, P[0][1]], { line: P.map(([x, z]) => [x, y, z]) });
  };
  const arc = (r, from, to, n = 5) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / n;
      return [r * Math.sin(a), 3.4 + r * Math.cos(a)];
    });
  rail(30, ...arc(4.95, 0.75, 2, 5));
  rail(30, [3.65, -14], [3.65, -17.7], [-3, -17.7]);
  rail(30, [-7.6, -18], [-12.5, -18]);
  rail(34.4, [-20.6, -14.6], [-20.6, -8.4], [-14.2, -8.4]);
  // ---- a little island to the right, for whoever looks round
  k.round([11.6, 29.3, -7.4], 2.7, { depth: 1.3, skin: 'toy', feet: [[0, 0, 1.1]] });
  k.decor('isle', [11.6, 29.3, -7.4]);
  k.round([12.7, 30.5, -8.6], 0.95, { skin: 'hidden', depth: 1.2 });
  k.gem(10.6, 29.3, -6.4);
  k.gem(12.7, 30.6, -8.6);
  k.gem(11, 29.3, -8.8);
  // ---- behind the start: a place to put one's feet up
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
  // ---- run and jump
  k.deck([0, 30, -15.7], 8, 4.6, { depth: 1.6, skin: 'toy', feet: [[0, 0, 1.6]] });
  k.deck([-10, 30, -15.4], 6, 6, { depth: 1.6, skin: 'toy', feet: [[0, 0, 1.3]] });
  k.trail([-3.6, 30, -15.4], [-7.9, 30, -15.3], 3, 0.9);
  k.zone([-6, 30, -15], 5, { look: k.N + 0.42, pitch: 0.3, dist: 14, lift: 1.6 });
  // ---- a dry sponge throws
  const up = k.sponge([-10.6, 30, -15.8], [1.6], { kind: 'bale', dry: 1.15, spring: 5.4 });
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
  // ---- one jump is not enough: twice
  k.trail([-17.4, 34.4, -15.6], [-17.2, 33.4, -21.6], 6, 2.5);
  k.deck([-17, 33, -23.7], 6.4, 4.8, { depth: 1.4, skin: 'toy', feet: [[0, 0, 1.2]] });
  k.zone([-16, 33, -24.6], 3.6, { look: k.N - 0.5, pitch: 0.28, dist: 13.5, lift: 1.4 });
  // ---- a sponge under a drip is tall. Under his boots it gives, drinks again and carries him up
  k.round([-9.8, 32.3, -23.6], 1.75, { depth: 1, skin: 'toy', feet: [[0, 0, 1]] });
  const step = k.sponge([-9.8, 32.3, -23.6], [1.5], { dry: 0.7, full: 2.9, spring: 2.2, w: 1 });
  k.tap([-9.8, 41, -23.6], step, { on: true, rate: 0.42 });
  step.dripped = true;
  k.trail([-9.8, 35.4, -23.6], [-5.2, 35.9, -23.2], 3, 1);
  // ---- drops that fall upward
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
  // Whoever finds a hidden place hears it, once.
  k.found = (list, own = {}) => {
    for (const id in list) if (!own[id]) (L.hidden ??= []).push([L.parts.at(-1).id, id]);
    const left = new Map(Object.entries(list));
    k.thing({
      at: { x: -10, z: -30 },
      always: true,
      tick() {
        const h = k.L.s.hero;
        for (const [id, [x, y, z]] of left)
          if (Math.hypot(h.x - x, h.z - z) < 2.6 && Math.abs(h.y - y) < 1.3 && h.state !== 'air') {
            left.delete(id);
            k.L.emit('secret', { id, x, y, z });
          }
      },
    });
  };
  k.found({ 'behind the start': [1.5, 27.4, 12.6], 'where drops go': [-25.6, 43, -16.6] }, { 'where drops go': true });
  void up;
}
