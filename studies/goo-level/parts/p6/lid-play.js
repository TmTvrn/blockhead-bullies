// Part 6, on the lid: the final exam. The great wheel is stuck, and only sponges can turn it. Three of them stand round it on turntables with a spout that shows where they squirt.
//   A is full: punch it (that is part 1). B is dry and stands under a tap: turn the yellow wheel (as at the lift), wait, punch (part 2 and 4). Then B's turntable swings round to C, which no tap reaches: fill B, squirt C full,
//   punch C. Any order goes. Every third shakes the tank and lets out one more arm of a sprinkler that sweeps the lid: jump it, or stand behind a sponge, which drinks it. Then the wheel is loose:
//   both hands on it, one great turn, and everything runs out (L.drain, with a film of it).
//   wheel { turn (in turns), thirds, wob, free 0..1 }     thing 'sprinkler' { arms: [{ a, k 0..1, warn 0..1, reach }] }     thing 'stand' { sponge, yaw, lit 0..1 }     tap view 'lidtap' { rattle }, thing 'handwheel' { a its angle, call 0..1 it asks for him }
// Events: valve { n }, stuck (too little water: it only creaks), swivel (B turns round), free (the wheel is loose), drain.
import { R, X, Z, at, rad } from './places.js';

const { sin, cos, min, max, abs, hypot, atan2, PI, asin, exp } = Math;
const Y = 87;

function wrap(a) {
  return atan2(sin(a), cos(a));
}

function post(k, wheel, deg, o) {
  const s = k.sponge(at(deg, 6.3, Y), [1.15], { kind: 'post', dry: 0.95, full: 2.3, spring: 3, aim: wheel, ...o });
  s.task = { done: false };
  s.deg = rad(deg);
  return s;
}

const OUT = 8;

// A railing all round with one way in, where the last sponge throws him up: nobody climbs past the chase, and nobody is washed off in the exam. It goes when the valve is off, because the chute begins there.
function railing(k) {
  const bars = [];
  for (let d = -100; d <= 220; d += 6) {
    const [x, , z] = at(d, R + 0.75, Y);
    bars.push(k.solid('hidden', [x, Y + 1.9, z], k.turned(k.rect(1.3, 0.5), rad(d)), 4.2, { slick: true }));
  }
  k.thing({ view: 'lidrail', at: { x: X, y: Y, z: Z }, r: R + 0.45, from: -103, to: 223, always: true });
  k.on('drain', () => {
    for (const b of bars) b.on = false;
  });
}

function greatWheel(k, deck, posts, check) {
  const { L } = k;
  const hero = () => L.s.hero;
  const wheel = k.knob(X, 88.2, Z, {
    view: 'greatvalve',
    always: true,
    turn: 0,
    turns: 0,
    thirds: 0,
    wob: 0,
    free: 0,
    x: X,
    y: 88.7,
    z: Z,
    pull(p) {
      wheel.pulled = p;
    },
    done() {
      wheel.pulled = 0;
      wheel.turns += 1;
      L.tank.shock = 1;
      L.emit('valve', { x: X, y: 88, z: Z, n: 4 });
      wheel.hold.off = true;
      L.drain();
    },
    soak(n, from) {
      const q = from?.task;
      if (L.flags.drained || !q) return;
      if (q.done || n < 0.5) {
        this.wob = 1;
        L.emit('stuck', { x: X, y: 88, z: Z, n });
        return;
      }
      q.done = true;
      const i = ++this.thirds;
      this.turns += 1 / 3;
      L.tank.shock = 1;
      L.emit('valve', { x: X, y: 88, z: Z, n: i });
      const h = hero();
      if (h.state === 'ground' && h.floor === deck) L.bounce(0.7, 0.9);
      if (from === posts.B)
        L.later(1, () => {
          const { B, C } = posts;
          B.aim = C;
          L.emit('swivel', { x: B.x, y: Y, z: B.z });
        });
      if (i === 3)
        L.later(1.2, () => {
          this.hold.off = false;
          L.emit('free', { x: X, y: 88, z: Z });
        });
    },
    tick(_, dt) {
      const to = this.turns + (this.pulled ?? 0) * 0.8;
      this.turn += (to - this.turn) * min(1, dt * 7);
      this.wob = max(0, this.wob - dt * 1.6);
      this.free += ((this.thirds > 2 && !this.hold.off ? 1 : 0) - this.free) * min(1, dt * 5);
      if (hero().floor === deck && !check.rung) check.r = 30;
    },
  });
  wheel.hold.off = true;
  return wheel;
}

function turntables(k, posts, wheel) {
  const { A, B, C } = posts;
  for (const s of [A, B, C])
    k.thing({
      view: 'stand',
      at: { x: s.x, y: Y, z: s.z },
      always: true,
      sponge: s,
      yaw: atan2(X - s.x, Z - s.z),
      lit: 0,
      tick(_, dt) {
        const to = atan2(s.aim.x - s.x, s.aim.z - s.z);
        const d = wrap(to - this.yaw);
        this.yaw += max(-2.4 * dt, min(2.4 * dt, d));
        this.set = abs(d) < 0.05;
        this.lit += ((s.w > 0.5 && !(s.task.done && s.aim === wheel) ? 1 : 0) - this.lit) * min(1, dt * 6);
      },
    });
}

// The tap over B, and the button that opens it for a while. Whoever hammers the dry one: the tap above it rattles and lets one drop go, and the yellow wheel begins to glow.
function tapOver(k, posts, wheel) {
  const { B, A } = posts;
  const { L } = k;
  const tap = k.tap([B.x, 91.2, B.z], B, { rate: 0.42, view: 'lidtap', foot: at(46, 7.6, Y), rattle: 0 });
  const [bx, , bz] = tap.foot;
  const button = k.thing({
    view: 'handwheel',
    at: { x: bx, y: Y, z: bz },
    always: true,
    a: 0,
    v: 0,
    call: 0,
    tap,
    yaw: rad(46) + PI,
    target: k.target({
      x: bx,
      y: Y + 0.4,
      z: bz,
      r: 0.8,
      h: 1.7,
      kind: 'valve',
      hit() {
        button.v = 15;
        tap.open(3.2);
      },
    }),
    tick(_, dt) {
      this.v *= exp(-dt * 1.6);
      this.a += this.v * dt;
      tap.rattle = max(0, tap.rattle - dt * 1.4);
      const ask = !tap.on && B.w < 0.5 && !L.flags.drained && wheel.thirds < 3 && (A.task.done || tap.asked);
      this.call += ((ask ? 1 : 0) - this.call) * min(1, dt * 3);
      if (L.flags.drained) tap.on = false;
    },
  });
  // Whoever hammers the dry one: the tap above it rattles and lets one drop go, and the yellow wheel begins to glow.
  B.onPunch = () => {
    if (B.w > 0.3 || tap.on || L.flags.drained) return;
    tap.rattle = 1;
    tap.asked = true;
    L.emit('plop', { x: B.x, y: B.solid.top, z: B.z });
  };
  k.solid('hidden', [bx, Y + 1.3, bz], k.disc(0.4, 10), 1.3, { slick: true });
  return { button, tap };
}

// It comes out of the hub, always on the far side of him first, and never reaches the rim.
function sprinkler(k, wheel, posts) {
  const { L } = k;
  const hero = () => L.s.hero;
  const { A, B, C } = posts;
  const arms = [0, 1].map(() => ({ a: 0, k: 0, warn: 0, t: 0, reach: 0 }));
  k.thing({
    view: 'sprinkler',
    at: { x: X, y: Y, z: Z },
    always: true,
    arms,
    tick(_, dt) {
      const h = hero();
      const n = wheel.thirds > 2 || L.flags.drained ? 0 : wheel.thirds;
      const r = hypot(h.x - X, h.z - Z);
      const ha = atan2(h.x - X, h.z - Z);
      const here = r < 13 && h.y > Y - 1 && h.y < Y + 14;
      arms.forEach((o, i) => {
        if (i >= n || !here) {
          o.k = max(0, o.k - dt * 3);
          o.t = o.warn = 0;
          return;
        }
        if (!o.t) o.a = i ? arms[0].a + PI : ha + PI;
        o.t += dt;
        o.warn = o.t < 2 ? min(1, o.t / 2) : 0;
        if (o.t < 2) return;
        if (!o.k) L.emit('hiss', { x: X, y: Y, z: Z });
        o.k = min(1, o.k + dt * 2.5);
        o.a = wrap(o.a + (n > 1 ? 0.8 : 0.7) * dt);
        let reach = OUT * o.k;
        for (const s of [A, B, C])
          if (abs(wrap(o.a - s.deg)) < asin(1.2 / 6.3)) {
            reach = min(reach, 5.4);
            if (!s.task.done || s === B) s.soak(0.55 * dt);
          }
        o.reach += (reach - o.reach) * min(1, dt * 24);
        const da = wrap(ha - o.a);
        if (h.y < Y + 0.95 && r > 1.4 && r < o.reach + 0.2 && abs(da) < PI / 2 && abs(r * sin(da)) < 0.62)
          k.hurt({ x: h.x - cos(o.a) + 0.5 * sin(ha), z: h.z + sin(o.a) + 0.5 * cos(ha) }, { push: 5 });
      });
    },
    danger: (h) => wheel.thirds > 0 && wheel.thirds < 3 && h.y > Y - 1 && hypot(h.x - X, h.z - Z) < 8.4,
  });
  return arms;
}

// For the automatic player: jump what comes round, and one step after the other.
function examSteps(k, { posts, button, wheel, arms, tap }) {
  const { A, B, C } = posts;
  const { L } = k;
  const hero = () => L.s.hero;
  let held = 0;
  const hop = () => {
    const h = hero();
    if (held && --held === 0) L.release.jump();
    if (!held && h.state === 'ground') {
      const r = hypot(h.x - X, h.z - Z);
      const a = atan2(h.x - X, h.z - Z);
      if (r < 8.4 && arms.some((o) => o.k > 0.3 && wrap(a - o.a) > 0 && wrap(a - o.a) * r < 1.5)) {
        L.press.jump();
        held = 14;
      }
    }
    return false;
  };
  const hit = (s, until) => ({
    punch: () => s,
    until: () => {
      hop();
      return until();
    },
    max: 25,
  });
  const steps = [
    hit(A, () => wheel.thirds >= 1),
    hit(button.target, () => tap.on || B.w > 0.9),
    {
      wait: () => {
        hop();
        return B.w > 0.85;
      },
      max: 14,
    },
    hit(B, () => B.task.done),
    {
      wait: () => {
        hop();
        return B.aim === C;
      },
      max: 5,
    },
    hit(button.target, () => tap.on || B.w > 0.9),
    {
      wait: () => {
        hop();
        return B.w > 0.85;
      },
      max: 14,
    },
    hit(B, () => C.w > 0.5),
    hit(C, () => wheel.thirds > 2),
    {
      wait: () => {
        hop();
        return !wheel.hold.off;
      },
      max: 6,
    },
    { tug: wheel, until: () => L.flags.drained },
  ];
  return steps;
}

export function lid(k) {
  const { L } = k;
  const posts = {}; // A, B and C, as told above
  const deck = k.round([X, Y, Z], R + 0.6, { depth: 1, skin: 'lid' });
  const check = k.check('The valve', at(-116, 8.9, Y), k.E, 3.5);
  k.solid('hidden', [X, 88, Z], k.disc(0.9, 12), 1);
  railing(k);
  const wheel = greatWheel(k, deck, posts, check);
  Object.assign(posts, {
    A: post(k, wheel, -48, { w: 1 }),
    B: post(k, wheel, 8, { w: 0 }),
    C: post(k, wheel, 122, { w: 0 }),
  });
  turntables(k, posts, wheel);
  const { button, tap } = tapOver(k, posts, wheel);
  const arms = sprinkler(k, wheel, posts);
  k.ring([X, Y, Z], 9.4, 12);
  const steps = examSteps(k, { posts, button, wheel, arms, tap });
  L.wheel = wheel;
  return steps;
}
