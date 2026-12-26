// The way home. When the slime is gone a chute rises out of it: twice round the tank, a loop through the breathing room, past the throwing ground, the wringer hall,
// the stepping sponges, and with a last kick through a ring of beads to the goal. The hero's moves stay his own; the chute only runs under him.
//   PATH    points [x, z, y]; runs = the pieces of it, { from, to, lift(s) } in metres along the path. Between two pieces he has to jump, or drops to the lane below.
//   things  puddle (spins him round), beam (trips him), crate (run right through, there is a bead in it), one golden crate below and a stowaway above
//   The ride is a present: nothing on it takes a heart. Whoever hits something loses up to three beads, and they roll ahead of him, so that he can run them in again. Only the three holes are real.
// L.band = where he and his friends stand for the last picture, before the open door.
// L.chute = { runs: [{ line: [[x, y, z, across x, across z], ...] }], props: [{ kind, x, y, z, yaw, ... }], wide, s how far he is, all }. wait = seconds from the drain to the first piece. Events: chute, smash, whirl, clack, spill { n }, jackpot, whee, door, gong, won, topper (last gag, when both hidden bosses are beaten).
import { helper } from '../sim/foes/index.js';
export default function (k) {
  const { L } = k,
    { sin, cos, PI, min, max, hypot, abs, atan2, floor } = Math;
  k.part('slide', 'All of it runs out');
  const T = (deg, r, y) => [r * sin((deg * PI) / 180), -130 + r * cos((deg * PI) / 180), y],
    W = 5,
    clamp = (x, a, b) => max(a, min(b, x)),
    S = (u) => ((u = clamp(u, 0, 1)), u * u * (3 - 2 * u));
  const PATH = [
    T(55, 9.8, 86.6),
    T(40, 13.6, 86.1),
    T(16, 17, 85.4),
    T(-15, 18, 84.4),
    T(-50, 18, 83.2),
    T(-90, 18, 81.8),
    T(-130, 18, 80.4),
    T(-170, 18, 79),
    T(-210, 18, 77.7),
    T(-250, 18, 76.4),
    T(-290, 18, 75.2),
    T(-325, 18, 74.4),
    T(-360, 18, 73.6),
    T(-395, 18, 72.8),
    T(-430, 18, 72.2),
    T(-470, 18, 71.6),
    T(-506, 18.6, 71),
    T(-545, 18.2, 70.8),
    T(-578, 18.8, 70.4),
    [31, -150.8, 69.7],
    [46, -153.5, 69.2],
    [58, -152, 68.6],
    [66.5, -144, 67.9],
    [66, -133, 67.2],
    [57, -126.6, 66.5],
    [46, -128, 65.9],
    [40.6, -136.5, 65.3],
    [45, -143.4, 64.8],
    [55, -141, 64],
    [64, -133.4, 62.8],
    [68.4, -122, 60.8],
    [68.6, -111, 58.4],
    [67, -101, 55.8],
    [61, -93, 53.4],
    [51, -90.6, 51.6],
    [40, -90.6, 50.4],
    [29, -90.6, 49.2],
    [18.5, -89, 47.8],
    [11.4, -81.5, 46],
    [10.4, -70, 43.4],
    [10.4, -57, 40.4],
    [10.6, -44, 37.8],
    [11.6, -31, 36],
    [14, -18, 35],
    [15.4, -5, 34.2],
    [12.8, 7, 33.6],
    [5, 14.6, 33.2],
    [-4, 14.4, 33],
  ];
  // Smooth through all points, then even steps of 0.5 m.
  const fine = [];
  for (let i = 0; i < PATH.length - 1; i++) {
    const q = (j) => PATH[clamp(j, 0, PATH.length - 1)];
    for (let n = 0; n < 40; n++) {
      const u = n / 40,
        f = (a) => {
          const [p, b, c, d] = [q(i - 1)[a], q(i)[a], q(i + 1)[a], q(i + 2)[a]];
          return (
            0.5 * (2 * b + (c - p) * u + (2 * p - 5 * b + 4 * c - d) * u * u + (3 * b - p - 3 * c + d) * u * u * u)
          );
        };
      fine.push([f(0), f(1), f(2)]);
    }
  }
  fine.push(PATH.at(-1));
  const far = [0],
    mark = [];
  for (let i = 1; i < fine.length; i++)
    far.push(far[i - 1] + hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  for (let i = 0; i < PATH.length; i++) mark.push(far[min(far.length - 1, i * 40)]);
  const ALL = far.at(-1),
    D = 0.5,
    N = floor(ALL / D),
    even = [];
  for (let i = 0, j = 0; i <= N; i++) {
    const s = i * D;
    while (j < far.length - 2 && far[j + 1] < s) j++;
    const u = (s - far[j]) / (far[j + 1] - far[j]),
      a = fine[j],
      b = fine[j + 1];
    even.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]);
  }
  // The path at s: { x, y, z, dx, dz } with (dx, dz) the way it runs; o metres to the right of the middle
  const P = (s, o = 0, out = {}) => {
    const f = clamp(s / D, 0, N - 0.001),
      i = floor(f),
      u = f - i,
      a = even[i],
      b = even[i + 1],
      c = even[max(0, i - 1)],
      d = even[min(N, i + 2)],
      x = d[0] - c[0],
      z = d[1] - c[1],
      l = hypot(x, z);
    out.dx = x / l;
    out.dz = z / l;
    out.x = a[0] + (b[0] - a[0]) * u - out.dz * o;
    out.z = a[1] + (b[1] - a[1]) * u + out.dx * o;
    out.y = a[2] + (b[2] - a[2]) * u;
    return out;
  };
  // ---- the pieces. m(12.5) = half way between point 12 and 13
  const m = (i) => mark[floor(i)] + (mark[min(mark.length - 1, floor(i) + 1)] - mark[floor(i)]) * (i % 1),
    up =
      (to, by, over = 22) =>
      (s) =>
        by * S((s - (to - over)) / over);
  const g1 = m(5.2),
    fork = m(10.6),
    join = m(14.4),
    g2 = m(31.2),
    g3 = m(40.1),
    HIGH = 3.3;
  const runs = [
    { from: 0, to: g1, lift: up(g1, 1.1) },
    { from: g1 + 7, to: fork, lift: up(fork, HIGH, 34) },
    { from: fork + 0.6, to: g2, lift: up(g2, 1.2) },
    { from: fork + 8, to: join, lift: () => HIGH, upper: true },
    { from: g2 + 7, to: g3, lift: up(g3, 1.8) },
    { from: g3 + 9, to: ALL - 0.5, lift: up(ALL, 0.7, 7) },
  ];
  const gaps = [
      [g1, g1 + 7],
      [g2, g2 + 7],
      [g3, g3 + 9],
    ],
    parts = [],
    solids = [],
    V = (slope) => clamp(9.8 + 26 * slope, 9.4, 16);
  runs.forEach((r, n) => {
    const count = max(2, Math.round((r.to - r.from) / 4)),
      step = (r.to - r.from) / count;
    r.line = [];
    for (let i = 0; i <= count * 4; i++) {
      const s = r.from + (i / (count * 4)) * (r.to - r.from),
        p = P(s);
      r.line.push([p.x, p.y + r.lift(s), p.z, -p.dz, p.dx]);
    }
    for (let i = 0; i < count; i++) {
      const s0 = r.from + i * step,
        s1 = s0 + step,
        a = P(s0),
        b = P(s1),
        ya = a.y + r.lift(s0),
        yb = b.y + r.lift(s1),
        l = hypot(b.x - a.x, b.z - a.z),
        dx = (b.x - a.x) / l,
        dz = (b.z - a.z) / l,
        sl = (yb - ya) / l,
        e = i === count - 1 ? 0 : 0.6,
        v = V(-sl);
      const f = k.ramp(
        [a.x - dx * (i ? 0.3 : 0), ya - sl * (i ? 0.3 : 0), a.z - dz * (i ? 0.3 : 0)],
        [b.x + dx * e, yb + sl * e, b.z + dz * e],
        W,
        { skin: 'chute', on: false, move: true, vx: dx * v, vz: dz * v, s: s0, dx, dz, v, run: n },
      );
      parts.push(f);
      solids.push(f);
      for (const o of [-1, 1]) {
        const more = s0 < 14 ? 2.4 : 0,
          q = P(s0, o * (W / 2 + 0.2)),
          t = P(s1, o * (W / 2 + 0.2));
        if (!s0 && o < 0) {
          q.x -= q.dx * 1.6;
          q.z -= q.dz * 1.6;
        }
        solids.push(
          k.ramp([q.x, ya + 4.4 + more, q.z], [t.x, yb + 4.4 + more, t.z], 0.5, {
            skin: 'hidden',
            on: false,
            slick: true,
            depth: (r.upper || n === 2 ? 4.6 : 5) + more,
          }),
        );
      }
    }
  });
  const Y = (s, upper) => {
    const r = runs.find((q) => !!q.upper === !!upper && s >= q.from && s <= q.to);
    return P(s).y + (r ? r.lift(s) : 0);
  };
  const props = [],
    put = (kind, s, o = 0, more = {}) => {
      const p = P(s, o),
        y = Y(s, more.upper),
        t = { kind, s, o, x: p.x, y, z: p.z, yaw: atan2(p.dx, p.dz), gone: 9, ...more };
      props.push(t);
      return t;
    },
    bead = (s, o = 0, upper = false, more = 0) => {
      const p = P(s, o);
      k.gem(p.x, Y(s, upper) + more, p.z).late = true;
    };
  const weave = (from, to, n, wide, turns, upper) => {
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        bead(from + (to - from) * u, wide * sin(u * turns * PI), upper);
      }
    },
    arc = (g, n = 5, high = 1.5) => {
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1),
          s = g[0] - 1 + (g[1] - g[0] + 2) * u,
          p = P(s),
          ya = Y(g[0] - 0.1),
          yb = Y(g[1] + 0.1);
        k.gem(p.x, ya + (yb - ya) * u + 4 * high * u * (1 - u) + 0.3, p.z).late = true;
      }
    };
  const crates = (s, list, upper) => {
    for (const o of list) {
      const c = put('crate', s, o, { upper, r: 0.72 });
      bead(s, o, upper);
      k.thing({
        at: c,
        target: k.target({
          x: c.x,
          y: c.y,
          z: c.z,
          r: 0.75,
          h: 1.4,
          kind: 'crate',
          hit() {
            smash(c);
          },
        }),
        before() {
          this.target.dead = !L.flags.chute || c.gone < 9;
        },
      });
    }
  };
  const smash = (c) => {
    if (c.gone < 9) return;
    c.gone = 0;
    L.emit('smash', { x: c.x, y: c.y + 0.7, z: c.z, yaw: c.yaw, prop: c });
    if (c.gold) {
      const h = L.s.hero;
      h.hp = min(h.max, h.hp + 2);
      L.emit('jackpot', { x: c.x, y: c.y + 1, z: c.z });
      L.emit('heal', {});
    }
  };
  // once round: only how it feels and the first jump; then one puddle left, one right, a beam, a stack of crates
  weave(m(1.4), m(2.8), 6, 1.2, 1);
  weave(m(3), m(4.6), 6, 1.4, 1);
  arc(gaps[0]);
  put('puddle', m(6.4), -1.2, { w: 1.3, l: 3 });
  put('puddle', m(7.1), 1.3, { w: 1.3, l: 3 });
  weave(m(6.2), m(7.3), 5, -1.2, 1);
  put('beam', m(7.9));
  crates(m(8.6), [-1.5, 0, 1.5]);
  crates(m(8.6) + 3, [-0.75, 0.75]);
  weave(m(9.1), m(10.2), 6, 1.5, 2);
  // twice round: jump and stay on top, where the beads are, or drop and break things
  weave(fork + 9, join - 3, 14, 1.5, 5, true);
  put('puddle', m(12), 1.2, { w: 1.2, l: 2.6, upper: true });
  put('puddle', m(13.2), -1.2, { w: 1.2, l: 2.6, upper: true });
  crates(m(11.4), [-1.4, 1.4]);
  crates(m(12.1), [0]);
  crates(m(12.8), [-1.4, 0, 1.4]);
  crates(m(13.6), [-1.5, 1.5]);
  const gold = put('crate', m(13.6), 0, { r: 0.8, gold: true });
  for (let i = 0; i < 6; i++) bead(m(13.6) + 0.45 * sin((i * PI) / 3), 0.45 * cos((i * PI) / 3), false, 0.1 * (i % 2));
  k.thing({
    at: gold,
    target: k.target({
      x: gold.x,
      y: gold.y,
      z: gold.z,
      r: 0.85,
      h: 1.6,
      kind: 'crate',
      hit() {
        smash(gold);
      },
    }),
    before() {
      this.target.dead = !L.flags.chute || gold.gone < 9;
    },
  });
  {
    const q = P(m(12.7)),
      a = k.friend('stowaway', [q.x, Y(m(12.7), true), q.z], { away: true, yaw: atan2(q.dx, q.dz) + PI });
    k.on('chute', () => {
      a.away = false;
    });
  }
  put('beam', m(15.6));
  weave(m(16.2), m(18), 7, 1.6, 2);
  // the breathing room
  put('puddle', m(19), 0, { w: 1.3, l: 5 });
  weave(m(20), m(22), 8, 1.7, 3);
  put('beam', m(22.8));
  put('puddle', m(24), -1.2, { w: 1.4, l: 4 });
  crates(m(25), [-1.5, 0, 1.5]);
  weave(m(26.6), m(28.6), 8, 0.6, 2);
  put('puddle', m(29.6), 1.2, { w: 1.4, l: 3 });
  arc(gaps[1]);
  put('beam', m(33.2));
  // along the wringers: slalom
  for (let i = 0; i < 4; i++) {
    put('puddle', m(34.3 + i * 0.75), i % 2 ? 1.3 : -1.3, { w: 1.35, l: 3.2 });
    bead(m(34.3 + i * 0.75), i % 2 ? -1.4 : 1.4);
  }
  crates(m(37.7), [-1.6, 0, 1.6]);
  crates(m(38.4), [-0.8, 0.8]);
  arc(gaps[2], 7, 2);
  weave(m(41.4), m(43.4), 9, 1.5, 3);
  put('beam', m(42.4));
  crates(m(43.8), [-1.5, 0, 1.5]);
  crates(m(43.8) + 3, [-0.8, 0.8]);
  weave(m(44.4), m(45.4), 5, 1.2, 1);
  L.chute = k.chute = {
    runs,
    props,
    wide: W,
    all: ALL,
    line: Array.from({ length: floor(ALL / 2) }, (_, i) => {
      const p = P(i * 2);
      return [p.x, Y(i * 2), p.z];
    }),
    s: 0,
    at: P,
    on: false,
    wait: 2.7,
    spin: 0,
  };
  // As soon as the valve is off a railing comes up round the lid: there is one way down now, and nobody falls into the crack beside it.
  const rail = (L.chute.rail = []),
    bars = [],
    q = {};
  for (let i = 0; i < 40; i++) {
    const g = ((i + 0.5) / 40) * 2 * PI,
      x = 10.35 * sin(g),
      z = -130 + 10.35 * cos(g);
    let open = false;
    for (let s = 0; s < 10; s++) {
      P(s, 0, q);
      const dx = x - q.x,
        dz = z - q.z,
        on = dx * q.dx + dz * q.dz;
      if (on > -0.4 && on < 1.2 && abs(dx * q.dz - dz * q.dx) < 2.4) open = true;
    }
    rail.push({ a: g, open });
    bars.push(k.solid('hidden', [x, 92.5, z], k.turned(k.rect(1.75, 0.5), g), 6, { on: false, slick: true, open }));
  }
  k.on('drain', () => {
    for (const s of bars) s.on = true;
  });
  k.on('chute', () => {
    for (const s of bars) if (s.open) s.on = false;
  });
  // ---- it comes soon after the slime has begun to go
  k.on('drain', () =>
    L.later(L.chute.wait, () => {
      for (const p of solids) p.on = true;
      L.flags.chute = true;
      L.emit('chute', { x: PATH[0][0], y: PATH[0][2], z: PATH[0][1] });
    }),
  );
  // ---- the ride: where he is on it, what he runs into, where he comes back to, and a camera that looks ahead
  const cam = k.zone([0, -999, 0], -999, { pitch: 0.36, dist: 12.5, lift: 0.4 }),
    at = {},
    end = {},
    safe = {},
    mine = L.gems.filter((g) => g.partId === 'slide'),
    rolling = [];
  // Beads he has picked up on the ride jump out of his pocket and roll ahead: the very same ones, so that the count stays right.
  const spill = (n, o) => {
    let i = 0;
    const h = L.s.hero;
    for (const g of mine) {
      if (i >= n || L.beads < 1) break;
      if (!g.taken || hypot(g.x - h.x, g.z - h.z) > 60) continue;
      g.taken = false;
      L.beads--;
      rolling.push({
        g,
        s: L.chute.s + 3 + i * 0.7,
        o: clamp(o + (i - 1) * 1.1, -1.7, 1.7),
        v: 23,
        t: 0,
        up: ride.upper,
      });
      i++;
    }
    if (i) L.emit('spill', { n: i, x: h.x, y: h.y + 1, z: h.z });
  };
  const ride = k.thing({
    view: 'ride',
    always: true,
    riding: false,
    flown: 0,
    tick(_, dt) {
      const h = L.s.hero,
        c = L.chute,
        f = h.floor,
        on = h.state === 'ground' && f?.skin === 'chute';
      for (const p of props) if (p.gone < 9) p.gone = min(8.9, p.gone + dt);
      if (!L.flags.chute) return;
      if (this.flown && h.state === 'air') {
        const q = L.time - this.flown < 1.13;
        h.spent = true;
        h.vx = q ? this.vx : 0;
        h.vz = q ? this.vz : 0;
      }
      for (let i = rolling.length - 1; i >= 0; i--) {
        const q = rolling[i],
          g = q.g;
        q.t += dt;
        q.v = max(0, 9 + 14 * Math.exp(-q.t * 1.3) - max(0, q.t - 2.2) * 6);
        let to = q.s + q.v * dt;
        for (const w of gaps) if (q.s < w[0] && to > w[0] - 2.5) to = min(to, max(q.s, w[0] - 2.5));
        q.s = min(to, ALL - 4);
        P(q.s, q.o, at);
        const r = runs.find((e) => !!e.upper === !!q.up && q.s >= e.from && q.s <= e.to);
        if (!r) q.up = false;
        g.x = at.x;
        g.z = at.z;
        g.y = Y(q.s, q.up) + 0.72 + 0.9 * abs(sin(q.t * 6)) * Math.exp(-q.t * 1.1);
        if (g.taken || q.t > 5) rolling.splice(i, 1);
      }
      if (this.flown && L.time - this.flown < 2.5) {
        cam.r = -999;
        Object.assign(look, { x: h.x, y: h.y, z: h.z, r: 999, lift: -1.4, hold: 0.3, pitch: 0.42, dist: 15 });
        return;
      }
      if (look.r === 999) {
        this.flown = 0;
        this.riding = false;
        if (!L.won) Object.assign(look, wide);
      }
      if (on) {
        this.riding = true;
        c.s = f.s + (h.x - f.a[0]) * f.dx + (h.z - f.a[2]) * f.dz;
        this.upper = !!runs[f.run].upper;
      } else if (this.riding && h.state === 'ground') this.riding = false;
      if (c.spin > 0) {
        c.spin = max(0, c.spin - dt);
        const u = 1 - c.spin / 0.75;
        h.yaw = this.face + 4 * PI * u * (2 - u);
        if (on) {
          P(c.s, 0, at);
          h.vx = -at.dx * 3 * (1 - u);
          h.vz = -at.dz * 3 * (1 - u);
        }
      }
      c.on = this.riding;
      cam.r = this.riding ? 99 : -999;
      if (!this.riding) return;
      if (!on)
        for (let n = 0, best = 1e9, s0 = c.s; n < 8; n++) {
          const s = s0 + n * 0.25,
            d = hypot(P(s, 0, at).x - h.x, at.z - h.z);
          if (d < best) {
            best = d;
            c.s = s;
          }
        }
      P(c.s + 9, 0, end);
      P(c.s - 1, 0, at);
      cam.yaw = cam.home = atan2(end.x - at.x, end.z - at.z) + PI;
      cam.x = h.x;
      cam.y = h.y;
      cam.z = h.z;
      // A fall puts him back on the chute, behind the hole he fell into.
      let back = c.s;
      for (const g of gaps) if (back > g[0] - 10 && back < g[1] + 2) back = g[1] + 2;
      back = min(back, ALL - 12);
      if (on || h.state === 'fall') {
        P(back, 0, safe);
        Object.assign(h.safe, { x: safe.x, y: Y(back) + 0.05, z: safe.z, yaw: atan2(safe.dx, safe.dz) });
      }
      for (const p of props) {
        if (p.gone < 9 || abs(p.s - c.s) > 5) continue;
        const ds = c.s - p.s,
          high = h.y - p.y;
        if (high < -1.2 || high > 2.4) continue;
        P(c.s, 0, at);
        const o = (h.x - at.x) * -at.dz + (h.z - at.z) * at.dx;
        if (p.kind === 'puddle') {
          if (on && L.time > (p.next ?? 0) && (ds / (p.l / 2)) ** 2 + ((o - p.o) / p.w) ** 2 < 0.85) {
            p.next = L.time + 3;
            if (c.spin <= 0) {
              this.face = atan2(at.dx, at.dz);
              c.spin = 0.75;
            }
            L.emit('whirl', { x: h.x, y: h.y, z: h.z });
            spill(3, o);
          }
        } else if (p.kind === 'beam') {
          if (L.time > (p.next ?? 0) && abs(ds) < 0.45 && high < 0.62) {
            p.next = L.time + 3;
            L.emit('clack', { x: h.x, y: h.y + 0.4, z: h.z });
            L.bounce(1.2, 0);
            spill(1, o);
          }
        } else if (abs(ds) < 1.05 && abs(o - p.o) < 1.05 && high < 1.6) smash(p);
      }
      if (on ? c.s > ALL - 2.2 : h.state === 'air' && c.s > ALL - 3 && h.y > at.y - 2 && h.y < at.y + 5) this.kick(h); // also out of a jump: nobody falls just before the goal
    },
    kick(h) {
      // the last kick: it always lands him in the middle of the goal deck
      const t = 1.13;
      L.bounce(3.4, 2);
      this.vx = h.vx = (-12.9 - h.x) / t;
      this.vz = h.vz = (-0.9 - h.z) / t;
      h.yaw = atan2(h.vx, h.vz);
      this.flown = L.time;
      L.emit('whee', { x: h.x, y: h.y, z: h.z });
    },
  });
  // The chute's speed is already under his boots: whoever lands on it does not get it twice.
  k.on('land', () => {
    const h = L.s.hero,
      f = h.floor;
    if (f?.skin === 'chute') {
      const a = h.vx * f.dx + h.vz * f.dz,
        to = clamp(a - f.v, -1.5, 7.4);
      h.vx += f.dx * (to - a);
      h.vz += f.dz * (to - a);
    } else if (ride.flown && L.time - ride.flown < 3) {
      h.vx *= 0.3;
      h.vz *= 0.3;
      ride.flown = 0;
    }
  });
  let hurt = -9;
  k.on('hurt', () => {
    hurt = L.time;
  });
  // Whoever has climbed over the side and walks about in the empty lab: after a few seconds a bubble comes and sets him down on the chute again. Not in the two hiding places of the bosses, not where the goal is a few steps away.
  k.thing({
    view: 'liftbubble',
    at: { x: 0, y: 60, z: -90 },
    always: true,
    x: 0,
    y: 0,
    z: 0,
    size: 0,
    inside: false,
    t: 0,
    wait: 0,
    lone: 0,
    from: [0, 0, 0],
    to: [0, 0, 0],
    before(_, dt) {
      const h = L.s.hero,
        id = h.floor?.partId,
        busy =
          L.time - hurt < 3 ||
          L.s.foes.some(
            (f) =>
              !f.dead &&
              !f.over &&
              !f.beaten &&
              !f.ghost &&
              f.awake &&
              (f.phase === 'wind' || f.phase === 'strike') &&
              hypot(f.x - h.x, f.z - h.z) < 12 &&
              abs(f.y - h.y) < 5,
          );
      if (ride.riding || !L.flags.chute) this.lone = 0;
      else this.lone += dt; // he waits for a fight, but not for a bully who only stands there, and never longer than 12 s
      if (!L.flags.chute || L.won || L.show || h.state === 'fall' || h.state === 'dead') {
        this.inside = false;
        this.size = this.wait = 0;
        return;
      }
      if (this.inside) {
        this.t += dt;
        const u = min(1, this.t / this.time),
          e = u * u * (3 - 2 * u),
          [a, b] = [this.from, this.to];
        Object.assign(h, {
          x: a[0] + (b[0] - a[0]) * e,
          y: a[1] + (b[1] - a[1]) * e + 6 * sin(PI * e),
          z: a[2] + (b[2] - a[2]) * e,
          vx: 0,
          vy: 0,
          vz: 0,
          inv: 0.6,
        });
        this.x = h.x;
        this.y = h.y + 0.75;
        this.z = h.z;
        if (u >= 1) {
          this.inside = false;
          this.size = this.wait = 0;
          L.emit('pop', { x: h.x, y: h.y + 0.8, z: h.z });
        }
        return;
      }
      if (
        ride.riding ||
        (h.state === 'ground' &&
          (!['p2', 'p3', 'p4', 'p5', 'p6'].includes(id) ||
            (id === 'p6' && h.y > 86) ||
            h.y < 27 ||
            (busy && this.lone < 12)))
      ) {
        this.wait = 0;
        this.size = max(0, this.size - dt * 3);
        return;
      }
      if ((this.wait += dt) < 5) return;
      if (this.size <= 0) {
        this.x = h.x + 3;
        this.y = h.y - 5;
        this.z = h.z + 3;
        L.emit('blub', { x: this.x, y: this.y, z: this.z });
      }
      this.size = min(1, this.size + dt * 2);
      const dx = h.x - this.x,
        dy = h.y + 0.75 - this.y,
        dz = h.z - this.z,
        l = hypot(dx, dy, dz) || 1,
        v = min(l, 9 * dt) / l;
      this.x += dx * v;
      this.y += dy * v;
      this.z += dz * v;
      if (l > 0.7 || this.size < 0.9 || (h.state !== 'ground' && h.state !== 'air')) return;
      let best = 1e9,
        to = 20;
      for (let q = 8; q < ALL - 14; q += 2) {
        if (gaps.some((g) => q > g[0] - 14 && q < g[1] + 2)) continue;
        P(q, 0, safe);
        const d = hypot(safe.x - h.x, safe.z - h.z) + 0.6 * abs(Y(q) - h.y);
        if (d < best) {
          best = d;
          to = q;
        }
      }
      P(to, 0, safe);
      this.to = [safe.x, Y(to) + 1.2, safe.z];
      this.from = [h.x, h.y, h.z];
      this.time = 1.2 + hypot(safe.x - h.x, this.to[1] - h.y, safe.z - h.z) / 16;
      this.t = 0;
      this.inside = true;
      if (h.state === 'ground') L.bounce(0.3, 0.5);
    },
  });
  // Out of beads on the way: back on the chute, not up on the lid.
  k.on('restart', () => {
    rolling.length = 0;
    L.chute.spin = 0;
    if (!ride.riding || !L.flags.chute || L.chute.s < 6) return;
    const h = L.s.hero,
      s = min(L.chute.s, ALL - 12);
    let b = s;
    for (const g of gaps) if (b > g[0] - 10 && b < g[1] + 2) b = g[1] + 2;
    P(b, 0, safe);
    Object.assign(h, { x: safe.x, y: Y(b) + 0.05, z: safe.z, yaw: atan2(safe.dx, safe.dz) });
    Object.assign(h.safe, { x: h.x, y: h.y, z: h.z, yaw: h.yaw });
    L.camera.find(h);
  });
  // ---- the goal: a round deck like the one he started from, beside it and lower, its door in the first picture already. Shut, green behind its window; the glass beside it shows how much slime there still is.
  const GX = -13.4,
    GY = 28.6,
    GZ = -2,
    turn = 0.22,
    DX = GX + 0.1,
    DZ = -5.2,
    front = (r, o = 0) => [DX + sin(turn) * r + cos(turn) * o, GY, DZ + cos(turn) * r - sin(turn) * o],
    [bx, , bz] = front(1.9);
  L.band = { x: bx, y: GY, z: bz, yaw: turn };
  k.round([GX, GY, GZ], 5.9, { depth: 2, skin: 'toy', feet: [[0, 0, 2.4]], down: 14, medal: true });
  const look = k.zone([GX, GY, GZ + 0.6], 5.4, { look: turn + PI, pitch: 0.2, dist: 11.5, lift: 1.4 }),
    wide = { ...look };
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 2 * PI;
    k.gem(-8.2 + cos(a) * 0.86, 35.2 + sin(a) * 1.4, 6.9 - cos(a) * 0.52);
  }
  const last = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 2 * PI + turn;
    last.push(k.gem(GX + 2.6 * sin(a), GY, GZ + 0.3 + 2.6 * cos(a)));
  }
  {
    const [x, , z] = front(-1.25);
    k.solid('hidden', [x, GY + 5, z], k.turned(k.rect(6.6, 2.4), turn), 5, { slick: true });
  }
  for (const o of [-4.1, 4.1]) {
    const [x, , z] = front(0.5, o);
    k.solid('hidden', [x, GY + 4, z], k.disc(0.5, 10), 4, { slick: true });
  }
  // Whoever was spared down in the drain comes to see it, too: a deck of his own beside the door.
  {
    const [x, , z] = front(-0.6, -8.6);
    k.round([x, GY + 0.4, z], 2.7, { depth: 1.4, skin: 'toy', feet: [[0, 0, 1.4]], down: 14 });
    k.ring([x, GY + 0.4, z], 1.5, 3);
    k.add(
      helper(k, 'guzzler', [x, GY + 0.4, z], { body: 'guzzler', stand: 'bomb', job: 'wave', yaw: turn + 0.5 }),
    ).size = 1.5;
  }
  // Spared Slinger stands beside the last square and throws confetti out of his spoon.
  const [px, , pz] = front(3.5, -2.95),
    party = k.add(
      helper(k, 'slinger4', [px, GY, pz], {
        body: 'slinger',
        stand: 'bomb',
        job: 'wave',
        size: 0.85,
        yaw: turn + 0.6,
        look: false,
      }),
    );
  k.on('lookaround', () => {
    goal.show = false;
    Object.assign(look, wide);
  });
  const goal = k.thing({
      view: 'goal',
      at: { x: DX, y: GY, z: DZ },
      yaw: turn,
      always: true,
      open: 0,
      won: 0,
      knock: 0,
      full: 1,
      topper: 0,
      show: true,
      guest: party,
      tick(_, dt) {
        const h = L.s.hero,
          d = hypot(h.x - bx, h.z - bz),
          near = L.flags.drained && d < 9 && abs(h.y - GY) < 5;
        this.knock = max(0, this.knock - dt);
        this.full = L.flags.drained ? max(0, this.full - dt / 5) : 1;
        if (near && !this.open) L.emit('door', { x: DX, y: GY + 1, z: DZ });
        if (near || this.open) this.open = min(1, this.open + dt / 1.1);
        if (L.won && !this.show) this.won += dt;
        else if (L.won) {
          const u = smooth_((this.won += dt) / 1.6),
            g = min(1, dt * 5);
          {
            const g = last[floor((this.won - 0.5) / 0.14)];
            if (g && !g.taken) {
              g.taken = true;
              L.beads++;
              L.emit('gem', { x: g.x, y: g.y, z: g.z, n: L.beads });
            }
          }
          const both = L.flags.guzzler && L.flags.press === 'off';
          Object.assign(look, {
            dist: wide.dist + ((both ? 11.5 : 7.6) - wide.dist) * u,
            pitch: wide.pitch + (0.1 - wide.pitch) * u,
            lift: wide.lift + ((both ? 2.3 : 0.75) - wide.lift) * u,
            r: 99,
            x: h.x,
            y: h.y,
            z: h.z,
          });
          h.x += (bx - h.x) * g;
          h.z += (bz - h.z) * g;
          h.yaw += atan2(sin(turn - h.yaw), cos(turn - h.yaw)) * g;
          if (this.won > 3 && !this.topper && both) {
            this.topper = 1e-3;
            L.emit('topper', { x: DX, y: GY + 5, z: DZ });
          }
          if (this.topper) this.topper += dt;
        } else if (this.open > 0.6 && d < 1.9 && abs(h.y - GY) < 2 && h.state === 'ground') L.win();
      },
    }),
    smooth_ = S;
  goal.target = k.target({
    x: DX,
    y: GY,
    z: DZ + 0.2,
    r: 1.7,
    h: 4,
    kind: 'door',
    hit() {
      goal.knock = 1;
      L.emit('gong', { x: DX, y: GY + 2, z: DZ });
      return 'clink';
    },
  });
  goal.before = () => {
    goal.target.dead = L.flags.drained;
  };
  // For the automatic player: over holes and beams he jumps, the rest he takes as it comes.
  const line = [];
  for (let s = 2; s < ALL; s += 3) {
    const p = P(s);
    line.push([p.x, Y(s), p.z]);
  }
  const start = P(5);
  let held = 0;
  const hop = () => {
    const h = L.s.hero,
      s = L.chute.s;
    if (held && --held === 0) L.release.jump();
    if (h.state !== 'ground' || held) return;
    if (
      gaps.some((g) => s > g[0] - 4.5 && s < g[0]) ||
      (s > fork - 4 && s < fork) ||
      props.some((q) => q.kind === 'beam' && q.s > s && q.s < s + 5)
    ) {
      L.press.jump();
      held = 16;
    }
  };
  k.route(
    { wait: () => L.flags.chute, max: 12 },
    { run: [6.6, -125.4] },
    { run: [start.x, start.z], until: () => ride.riding },
    { ride: line, until: () => (hop(), ride.flown > 0), max: 90 },
    { run: [bx, bz], until: () => L.won },
  );
}
