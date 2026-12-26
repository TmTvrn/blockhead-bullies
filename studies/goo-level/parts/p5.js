import { cobra } from '../sim/foes/index.js';
import { pay } from '../sim/foes/kit.js';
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
export default function (k) {
  const { L } = k,
    X = 54,
    Z = -140,
    { sin, cos, PI, min, max, hypot, abs, atan2 } = Math,
    A = (d) => (d * PI) / 180;
  const loc = (x, y, z) => [X + x, y, Z + z],
    at = (deg, r, y) => [X + r * sin(A(deg)), y, Z + r * cos(A(deg))],
    TOP = 61.4,
    R = 21.6;
  k.part('p5', 'The breathing room');
  // ---- the two lungs
  const half = (from, to, x) => {
    const p = [];
    for (let i = 0; i <= 24; i++) {
      const a = A(from + ((to - from) * i) / 24),
        q = R * sin(a);
      p.push([X + (x > 0 ? max(-2.4, q) : min(-3.6, q)), Z + R * cos(a)]);
    }
    return p;
  };
  const east = k.pool({ name: 'east lung', basin: { rim: 0.3 }, poly: half(-6.4, 186.4, 1), y: 50, deep: 8, over: 30 });
  const west = k.pool({
    name: 'west lung',
    basin: { rim: 0.5 },
    poly: half(189.6, 350.4, -1),
    y: 60.8,
    deep: 7,
    over: 30,
  });
  L.breath = { p: 0, up: true };
  // ---- a lung. in(): draw breath. rest: where it goes back to. Everything from L's own steps, no clock behind it.
  const lung = (p, o) => {
    const plain = p.tick;
    p.wave = { low: o.low, high: o.high };
    p.high = o.high;
    p.y = p.y0 = p.rest = o.low;
    p.phase = 'low';
    let t = 0,
      from = o.low,
      to = o.low,
      time = 1,
      wind = 0;
    const go = (phase, y, sec) => {
        p.phase = phase;
        from = p.y;
        to = y;
        time = sec;
        t = 0;
        L.emit('tide', { x: p.x, y: p.y, z: p.z, phase, pool: p.id });
      },
      say = (up) => {
        L.breath.up = up;
        L.emit('breath', { x: p.x, y: p.y, z: p.z, up });
      };
    p.in = () => {
      if (p.phase === 'rise' && to === o.high) return;
      if (p.phase === 'high') {
        t = 0;
        return;
      }
      wind = 0.6;
      say(true);
    };
    p.settle = (y) => {
      p.rest = y;
      if (p.phase === 'low') go('rise', y, o.half);
    };
    p.tick = function (L_, dt) {
      if (p.go) {
        plain.call(p, L_, dt);
        L.breath.p = 0;
        return;
      }
      const was = p.y;
      t += dt;
      if (wind > 0 && (wind -= dt) <= 0)
        go('rise', o.high, o.rise * (0.35 + (0.65 * (o.high - p.y)) / (o.high - o.low)));
      if (p.phase === 'rise' || p.phase === 'fall') {
        p.p = min(1, t / time);
        p.y = from + (to - from) * k.ease(p.p);
        if (t >= time) {
          if (to === o.high) go('high', to, o.stay);
          else {
            p.phase = 'low';
            p.p = 0;
          }
        }
      } else if (p.phase === 'high') {
        p.p = t / o.stay;
        if (t > o.stay - 1.5 && t - dt <= o.stay - 1.5) say(false);
        if (t >= o.stay) go('fall', p.rest, o.fall);
      }
      p.warn = wind > 0 ? 1 - wind / 0.6 : p.phase === 'high' ? max(0, 1 - (o.stay - t) / 1.5) : 0;
      p.vy = (p.y - was) / dt;
    };
    return p;
  };
  lung(east, { low: 50, high: 54.4, rise: 2.6, stay: 11, fall: 6, half: 2 });
  lung(west, { low: 54.4, high: 60.8, rise: 3.2, stay: 13, fall: 6, half: 3.2 });
  const MID = 57.4; // the west lung stays up longer than a pad needs to go round then (8 s): wherever he stood, he comes past the way out once
  k.thing({
    view: 'breath',
    at: { x: X, y: 58, z: Z },
    east,
    west,
    range: 60,
    before() {
      L.breath.p = max(east.warn ?? 0, west.warn ?? 0);
    },
  });
  // The horn a sponge squirts into. soak() is what the squirt calls.
  let horn = null;
  const throat = (x, y, z, pool, yaw) =>
    k.thing({
      view: 'throat',
      at: { x, y, z },
      yaw,
      pool,
      gulp: 9,
      range: 50,
      tick(_, dt) {
        this.gulp += dt;
      },
    });
  const mouth = (t) => ({
    ...t.at,
    soak(n) {
      if (n < 0.3 || L.flags.drained) return;
      t.gulp = 0;
      t.pool.in();
    },
  });
  // ---- ground
  k.deck([67.2, 55, -126.5], 9.6, 6, { depth: 3 });
  k.check('The breathing room', [67, 55, -126.2], k.N, 4.2);
  const B1 = k.sponge([64.2, 55, -128], [0.95], {
    kind: 'post',
    dry: 1,
    full: 2.2,
    w: 1,
    spring: 3.4,
    leak: -0.2,
    aim: mouth((horn = throat(61.2, 55.6, -132, east, 0.6))),
  });
  k.decor('straw', [64.2, 55, -128], { yaw: PI });
  k.deck(loc(19.4, 50.6, 0), 3.2, 4, { depth: 1, skin: 'ledge', arm: 0 }); // before the old round door
  const S1 = k.round(loc(15.6, 56.2, -11.8), 2.6, { depth: 1.2, skin: 'stand' });
  k.round(loc(7.4, 55.6, -5.6), 2, { depth: 9, skin: 'stand' });
  // The tower: a drum on a grotto that is open to the east.
  k.round(loc(-3, TOP, 0), 5.5, { depth: 6.2, skin: 'tower' });
  k.round(loc(-3, 52.2, 0), 5.7, { depth: 6, skin: 'grottofloor' });
  k.solid('hidden', loc(-7, 55.4, 0), k.rect(2.4, 9), 5);
  for (const s of [-1, 1]) k.solid('hidden', loc(-3.2, 55.4, 4.3 * s), k.rect(6, 1.6), 5);
  // The dam. He walks on its crown.
  const crown = (z0, z1) =>
    k.solid('dam', loc(-3, TOP, (z0 + z1) / 2), k.rect(3, abs(z1 - z0)), 11.4, { w: 3, d: abs(z1 - z0), slick: true });
  crown(-21.4, -5);
  crown(5, 21.4);
  k.deck(loc(-4, TOP, -13), 5, 5.6, { depth: 0.9, skin: 'ledge', arm: 0 });
  k.check('The dam', loc(-3.4, TOP, -12), k.S, 2.8);
  {
    const out = k.deck([31.2, 62, -140.7], 4.2, 6, { depth: 3, slick: true });
    let stood = false;
    k.thing({
      at: { x: 31.2, y: 62, z: -140.7 },
      range: 40,
      before() {
        stood ||= L.s.hero.floor === out;
        out.slick = !stood && west.y < 60;
      },
    });
  }
  k.exit5 = [32.6, 62, -140.7]; // too far from the dam and from Cobra's ground: only the full lung lifts him near enough
  // ---- what swims
  const cork = (x, z, pool, w = 3.6) => {
    const s = k.round(loc(x, pool.y + 0.62, z), w / 2, { skin: 'cork', move: true, depth: 0.9 });
    return k.thing({
      view: 'cork',
      at: { x: s.x, y: pool.y, z: s.z },
      solid: s,
      pool,
      bob: 0,
      bv: 0,
      before(_, dt) {
        const was = s.top,
          on = L.s.hero.floor === s;
        if (on && !this.on) this.bv -= 2.2;
        this.on = on;
        this.bv += (((on ? -0.16 : 0) - this.bob) * 60 - this.bv * 5) * dt;
        this.bob += this.bv * dt;
        s.top = pool.y + 0.62 + this.bob + 0.05 * sin(L.time * 1.3 + x);
        k.moved(s, s.x, was, s.z, dt);
      },
    }).solid;
  };
  const C1 = cork(14.7, 4.4, east),
    C2 = cork(14.9, -3.3, east);
  // A sponge pocket: a basket on the wall. Dry for ever, so it always throws. This one is the way back up from the low pads.
  const pocket = (deg, y, o = {}) => {
    const p = at(deg, 20.2, y);
    k.decor('basket', p, { yaw: A(deg), r: 1.5 });
    k.solid('hidden', p, k.disc(1.55, 12), 0.7);
    return k.sponge(p, [1.4], { kind: 'bale', dry: 1, spring: 4.9, ...o });
  };
  k.trail(loc(14.7, 55.2, 3.6), loc(14.9, 55.2, -2.4), 4);
  k.trail(loc(16.6, 50.7, 2.6), loc(19.4, 50.6, 0), 3); // over the corks when they are up; and to the old round door when they are down
  k.decor('whirl', loc(16.2, 50, -0.4), { pool: east, r: 2.3 });
  // ---- the sigh
  {
    let was = 'low',
      left = 0,
      up = false;
    const [hx, hz] = [horn.at.x, horn.at.z];
    for (let i = 0; i < 6; i++) k.gem(hx + 0.9 * sin(i * 1.7), 58.6 + i * 1.05, hz + 0.9 * cos(i * 1.7));
    horn.sigh = 0;
    k.thing({
      at: { x: hx, y: 58, z: hz },
      range: 40,
      tick(_, dt) {
        const h = L.s.hero;
        if (east.phase === 'fall' && was !== 'fall' && !L.flags.drained) {
          left = 4;
          L.emit('hiss', { x: hx, y: 57, z: hz });
        }
        was = east.phase;
        left -= dt;
        horn.sigh = left > 0 ? min(1, left / 0.6, (4 - left) / 0.25) : 0;
        if (horn.sigh > 0 && h.state === 'air' && h.y > 54 && h.y < 67 && hypot(h.x - hx, h.z - hz) < 1.9) {
          h.vy += (min(9, (64.6 - h.y) * 2.4) - h.vy) * min(1, dt * 9) * horn.sigh;
          h.spent = false;
          if (!up && h.y > 60) {
            up = true;
            L.emit('secret', { id: 'the sigh', x: hx, y: 60, z: hz });
          }
        }
      },
    });
  }
  // ---- the low road: four stones, the grotto, and a sponge that throws him out again before the slime is back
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
  // ---- the wheel: five pans that always hang level. Up on the east side, over the top, down at the dam.
  const HUB = loc(5.8, 57, -12),
    ARM = 5.5,
    pans = Array.from({ length: 5 }, () =>
      k.deck([HUB[0], 57, HUB[2]], 2.8, 3, { skin: 'scoop', move: true, depth: 0.45 }),
    );
  const wheel = k.thing({
    view: 'wheel',
    at: { x: HUB[0], y: HUB[1], z: HUB[2] },
    a: 0,
    v: 0.42,
    pans,
    arm: ARM,
    west,
    before(_, dt) {
      const flow = pans.includes(L.s.hero.floor) ? 0.62 : 0.42;
      this.v += (flow - this.v) * min(1, dt * 1.2);
      this.a += this.v * dt;
      pans.forEach((s, i) => {
        const u = this.a + (i * 2 * PI) / 5,
          px = s.x,
          py = s.top;
        s.x = HUB[0] + ARM * sin(-u + PI);
        s.top = HUB[1] + ARM * cos(-u + PI) + 0.25;
        k.moved(s, px, py, s.z, dt);
      });
    },
  });
  k.trail(loc(9, 63.6, -12), loc(-1, 63.4, -12), 5, 0.7);
  // Whoever jumps off the top of it to the north finds the nook over the wheel: beads, and the best seat in the house.
  k.deck(loc(5, 63.8, -21.4), 6, 3.6, { depth: 0.8, skin: 'ledge' });
  k.trail(loc(4, 65.6, -21), loc(4, 70.4, -21), 6); // somebody's spare hood lies there. It squeaks.
  {
    const hood = k.sponge(loc(4, 63.8, -21), [1.15], { kind: 'bale', dry: 0.95, spring: 6.6, tint: 'old' }),
      squeak = (e) => e.sponge === hood && L.emit('squeak', { x: hood.x, y: 64.6, z: hood.z });
    k.on('boing', squeak);
    k.on('squish', squeak);
  }
  k.decor('nook', loc(5, 63.8, -23), { yaw: 0 });
  // ---- on the tower
  const cob = k.add(cobra(k, loc(-4, TOP, 1.6), { id: 'cobra5', sight: 9 }));
  k.ring(loc(-3, TOP, 0), 3.8, 8);
  // ---- the west lung: a stirrer. Three pads on arms, slowly round, up and down with the slime, and a sponge on the hub.
  const M = loc(-11.5, 0, 9),
    LONG = 4.6,
    HUB2 = 1.2,
    pads = Array.from({ length: 3 }, () => k.round([M[0], 55, M[2]], 1.75, { skin: 'pad', move: true, depth: 0.5 }));
  const B2 = k.sponge([M[0], west.y + HUB2, M[2]], [0.85], {
    kind: 'post',
    dry: 0.8,
    full: 2,
    spring: 2.4,
    aim: mouth(throat(...at(296, 20.6, 62.2), west, A(116))),
  });
  k.thing({
    view: 'stirrer',
    at: { x: M[0], y: 58, z: M[2] },
    a: 0.6,
    v: 0.38,
    pads,
    long: LONG,
    pool: west,
    before(_, dt) {
      const up = west.phase === 'rise' || west.phase === 'high';
      this.v += ((up && west.y > MID + 0.3 ? 0.78 : 0.38) - this.v) * min(1, dt * 1.4);
      this.a += dt * this.v;
      pads.forEach((s, i) => {
        const u = this.a + (i * 2 * PI) / 3,
          px = s.x,
          py = s.top,
          pz = s.z;
        s.x = M[0] + LONG * sin(u);
        s.z = M[2] + LONG * cos(u);
        s.top = west.y + 0.6;
        k.moved(s, px, py, pz, dt);
      });
      B2.y = west.y + HUB2;
    },
  });
  // His valve. t: seconds since he was beaten. The wheel jumps onto the spindle (0.7 s), the pipe swings round (to 1.7 s), then it pours.
  const SPIN = loc(-6.1, TOP, 4),
    FROM_ = cob.home ?? { x: cob.x, y: TOP, z: cob.z };
  const valve = k.thing({
    view: 'cobravalve',
    at: { x: SPIN[0], y: TOP, z: SPIN[2] },
    from: { x: FROM_.x, z: FROM_.z },
    hub: { x: M[0], z: M[2] },
    sponge: B2,
    t: -1,
    turn: 0,
    on: false,
    range: 50,
    tick(_, dt) {
      if (this.t < 0) {
        if (cob.beaten || cob.dead) this.t = 0;
        return;
      }
      const was = this.t,
        past = (s) => was < s && this.t >= s;
      this.t += dt;
      if (past(0.7)) {
        L.emit('lock', { x: SPIN[0], y: TOP + 1, z: SPIN[2] });
        L.emit('valve', { x: SPIN[0], y: TOP + 1, z: SPIN[2], n: 1 });
        west.settle(MID);
      }
      if (past(1.7)) {
        L.emit('tap', { x: M[0], y: 64, z: M[2] });
        this.on = true;
        B2.leak = -0.32;
      }
      this.turn = k.ease(max(0, min(1, (this.t - 0.7) / 1)));
      if (L.flags.drained) {
        this.on = false;
        B2.leak = 0.2;
      }
    },
  });
  k.trail(loc(-7.6, 60, 5.4), loc(-9.4, 58.6, 6), 2);
  k.trail([38.6, 61.8, -135], [35, 62, -138.4], 3);
  pocket(341, 61.2);
  // As long as the west lung is not full: a niche in its wall. Its sponge throws him up to the pocket, and from there he is on the dam again.
  k.deck(at(320, 23.4, 57.8), 4.6, 3.4, { yaw: A(320), depth: 1, skin: 'ledge', arm: 1 });
  k.friend('bather', at(319.4, 24.4, 57.8), { jar: true, yaw: A(320) + PI });
  k.sponge(at(325, 22.5, 57.8), [0.95], { kind: 'bale', dry: 0.8, spring: 7.4, tint: 'pale' });
  k.decor('niche', at(320, 23.4, 57.8), { yaw: A(320) });
  // ---- the gutter of the acid press, along the north wall behind the wheel. Full, nobody walks there. Dry, it is the short way past the wheel.
  k.deck([60.4, 57.2, -158], 12.8, 2.7, { skin: 'gutter', depth: 0.7, cut: 0.05, leg: false });
  const acid = k.pool({
    name: 'gutter',
    x: 60.4,
    z: -158,
    w: 12.3,
    d: 2.2,
    y: 58.15,
    deep: 1.3,
    over: 1.2,
    bare: true,
    acid: true,
  });
  for (let i = 0; i < 8; i++) k.gem(65.6 - i * 1.15, 57.2, -158);
  k.sponge([55.4, 57.2, -158], [0.9], { kind: 'bale', dry: 0.8, spring: 7 });
  let dry = false;
  k.thing({
    view: 'gutter',
    at: { x: 60.4, y: 58, z: -158 },
    pool: acid,
    range: 80,
    tick() {
      if (!dry && L.flags.press === 'off') {
        dry = true;
        acid.to(57.0, 2.6);
        L.later(2.2, () => (acid.on = false));
      }
      this.dry = dry;
    },
  });
  // Once it is dry one can play on its five overflow tubes. All five: beads.
  {
    const tubes = Array.from({ length: 5 }, (_, i) => ({ x: 64.6 - i * 1.6, z: -159.05, t: 9, on: false }));
    let paid = false;
    k.thing({
      view: 'tubes',
      at: { x: 61.4, y: 57.2, z: -159.05 },
      tubes,
      tick(_, dt) {
        for (const o of tubes) o.t += dt;
      },
    });
    tubes.forEach((o, i) =>
      k.thing({
        at: { x: o.x, y: 57.2, z: o.z },
        target: k.target({
          x: o.x,
          y: 57.4,
          z: o.z,
          r: 0.35,
          h: 1.5,
          kind: 'tube',
          hit() {
            o.t = 0;
            o.on = true;
            L.emit('chime', { x: o.x, y: 59, z: o.z, n: i });
            if (!paid && tubes.every((q) => q.on)) {
              paid = true;
              L.later(0.5, () => {
                L.emit('gong', { x: 61.4, y: 59, z: o.z });
                pay(L, { x: 61.4, y: 57.2, z: -157.8 }, 10);
              });
            }
          },
        }),
      }),
    );
  }
  k.found(
    { snorkel: loc(-3, 52.2, 0), nook: loc(5, 63.8, -21.4), niche: at(320, 23.4, 57.8), gutter: [60.4, 57.2, -158] },
    { snorkel: 1, niche: 1 },
  );
  (L.hidden ??= []).push(['p5', 'the sigh']);
  // ---- where it is looked at from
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
      const h = L.s.hero,
        d = hypot(cob.x - h.x, cob.z - h.z),
        on = !cob.beaten && !cob.dead,
        now = ring.yaw - PI,
        turn = (a) => atan2(sin(a), cos(a)),
        e = turn((on ? atan2(cob.x - h.x, cob.z - h.z) : -0.78) - now),
        slack = on ? 0.5 : 0;
      if (on && d < 1.6) return;
      if (abs(e) > slack) ring.yaw += (e - (e > 0 ? slack : -slack)) * min(1, dt * 2.5);
    },
  });
  k.zone(loc(-11.5, 59, 9), 7, { look: k.W - 0.5, pitch: 0.46, dist: 16 });
  k.zone(loc(-20, 62, 0), 5, { look: k.W, pitch: 0.34, dist: 16 });
  k.zone([39.6, 57.8, -122.4], 2.8, { look: -0.73, pitch: 0.24, dist: 10, lift: 0.6 });
  k.zone([60.4, 57.2, -158], 4, { look: k.N + 0.5, pitch: 0.5, dist: 13 });
  const near = (list, f) => list.find(f);
  let pan = null,
    pad = null;
  const boards = () => (pan = near(pans, (s) => s.vy > 0 && s.top > 55.2 && s.top < 56)),
    high = () => pan && pan.x < HUB[0] - 1 && pan.top > 60;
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
    { wait: () => west.y > 57 && !!(pad = near(pads, (s) => hypot(s.x - X + 8.4, s.z - Z - 5.6) < 1.3)), max: 40 },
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
      wait: () => west.y > 60.2 && (pad = near(pads, (s) => L.s.hero.floor === s)) && pad.z < Z + 7 && pad.x < X - 12.4,
      max: 60,
      again: () => west.phase === 'low' && !west.warn,
      back: 2,
    },
    { jump: [32.4, -139.6], double: true },
  );
  void wheel;
}
