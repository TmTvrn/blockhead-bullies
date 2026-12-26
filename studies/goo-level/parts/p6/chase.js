// Part 6, the last round: he steps on the first loose grate and the seam behind him gives way. One lid after the other pops off the wall, a jet comes out of every hole, and what he
// just stood on drops. A cork on a jet of its own lifts him over the worst of it, onto a window cleaner's basket that rolls on round the tank with him, while two lids pop AHEAD of it: jump over
// what comes out. Whoever falls starts again at the ledge with the checkpoint, and everything hangs in its place again. Ten seconds; one second of doubt on every step is allowed, two are not.
//   place on the round = p degrees from that ledge, the way he climbs (deg = -300 - p)
//   thing 'seams' { seams: [{ x, y, z, yaw, p, warn 0..1, k 0..1 how strong, t since it popped }], p how far it has burst, go }     thing 'loose' { solid, yaw, shake 0..1 }
//   thing 'gondola' { solid, a (its angle round the tank), u 0..1 how far, go }
// Events: gondola (it starts to roll), seam { n } a lid pops, sag a grate drops, hiss.
export function chase(k, { X, Z, R, A, at, xz, step, view, spout }) {
  const { L } = k,
    { sin, cos, min, max, abs, hypot, atan2, PI } = Math,
    D = (p) => -300 - p,
    END = 173,
    hero = () => L.s.hero;
  const HIGH = [
      [-20, 81],
      [17, 81],
      [31, 82],
      [54, 83],
      [77, 83.8],
      [100, 83.8],
      [124, 84],
      [157, 84.2],
      [182, 84.2],
    ],
    high = (p) => {
      let i = 0;
      while (i < HIGH.length - 2 && p > HIGH[i + 1][0]) i++;
      const [a, b] = [HIGH[i], HIGH[i + 1]];
      return a[1] + (b[1] - a[1]) * max(0, min(1, (p - a[0]) / (b[0] - a[0])));
    };
  const where = (h) => {
    const p = (((-300 - (atan2(h.x - X, h.z - Z) * 180) / PI) % 360) + 360) % 360;
    return p > 300 ? p - 360 : p;
  };
  const first = step(D(0), 81, 7.6),
    check = k.check('The last round', at(D(-4), 12.4, 81), k.S, 4);
  k.trail(at(D(-8), 12.4, 81), at(D(8), 12.4, 81), 3);
  const last = step(D(182), 84.2, 5);
  k.sponge(at(D(183), 12.4, 84.2), [1.2], { kind: 'bale', dry: 0.9, spring: 5.2 });
  const seams = [];
  for (const p of [
    13, 22.3, 31.6, 40.9, 50.2, 59.5, 68.8, 78.1, 87.4, 96.7, 106, 115.3, 124.6, 132, 140, 147.5, 155, 163, 171,
  ]) {
    const [x, z] = xz(D(p), R);
    seams.push({
      p,
      x,
      y: high(p) + (p > 112 ? 0.42 : 0.9),
      z,
      yaw: A(D(p)),
      warn: 0,
      k: 0,
      t: 0,
      n: seams.length,
      early: p === 140 || p === 155,
    });
  }
  const run = k.thing({
    view: 'seams',
    at: { x: X, y: 83, z: Z },
    always: true,
    seams,
    p: 0,
    go: false,
    done: false,
    tick(_, dt) {
      const h = hero(),
        ph = where(h),
        up = h.y > 79.5 && hypot(h.x - X, h.z - Z) < 17,
        weak = L.flags.guzzler ? 0.7 : 1; // Guzzler has drunk half of it: it comes slower
      if (h.state === 'ground' && (h.floor === first || !up)) {
        this.go = this.done = false;
        this.p = 0;
      }
      if (!this.go && !this.done && !L.flags.drained && up && h.state === 'ground' && ph > 20 && ph < 165) {
        this.go = true;
        this.p = 12;
        L.emit('gurgle', { x: h.x, y: h.y, z: h.z, n: 4 });
      }
      if (this.go && (h.floor === last || (h.y > 86.9 && ph > 110 && h.state === 'ground'))) {
        this.go = false;
        this.done = true;
      }
      // Never far behind, never quite there: the nearer it comes the slower it is. Only who stands still is caught.
      if (this.go || this.done)
        this.p = min(END, this.p + ((this.done ? 5 : weak * max(2.6, min(5.4, (ph - this.p) * 0.18))) / 0.2164) * dt);
      if (this.go && basket.go && basket.u < 1) this.p = min(this.p, basket.p - 10); // the basket is just as quick as the seam bursts
      for (const s of seams) {
        const by = s.early && basket.u > 0 && this.go ? basket.p - s.p + 13 : -99,
          open = (this.go || this.done) && (this.p > s.p || by > 0) && !L.flags.drained;
        s.warn =
          open || !(this.go || this.done) ? 0 : max(0, min(1, 1 - (s.p - this.p) / 20), s.early ? 1 + by / 14 : 0);
        if (!open) {
          s.k = max(0, s.k - dt * 3);
          s.t = 0;
          continue;
        }
        if (!s.t) L.emit('seam', { x: s.x + sin(s.yaw), y: s.y, z: s.z + cos(s.yaw), n: s.n });
        s.t += dt;
        const to = this.done ? 0.35 : s.t < 2.6 ? 1 : 0.6;
        s.k += (to - s.k) * min(1, dt * 12);
        if (this.done || !this.go) continue;
        const dx = h.x - s.x,
          dz = h.z - s.z,
          d = dx * sin(s.yaw) + dz * cos(s.yaw),
          b = dx * cos(s.yaw) - dz * sin(s.yaw);
        if (
          d > -0.5 &&
          d < 5 * weak &&
          abs(b) < (s.early ? 0.5 : 0.65) &&
          h.y - s.y > -2 &&
          h.y - s.y < (s.p > 112 ? 0.2 : 0.6)
        ) {
          const [x, z] = xz(D(ph - 9));
          k.hurt({ x, z }, { push: s.p > 112 ? 3 : 6.5 });
        }
      }
    },
    danger: (h) => run.go && h.y > 79.5 && h.y < 88 && where(h) > 20 && where(h) < 170,
  });
  const loose = (p, w = 3.2) => {
    const y = high(p),
      s = step(D(p), y, w, { skin: 'loose', move: true }),
      o = k.thing({
        view: 'loose',
        at: { x: s.x, y, z: s.z },
        solid: s,
        yaw: A(D(p)),
        t: 0,
        shake: 0,
        before(_, dt) {
          const was = s.top,
            drop = (run.go || run.done) && run.p > p + 5;
          this.shake = drop ? 0 : run.go ? max(0, min(1, 1 - (p + 5 - run.p) / 22)) : 0;
          if (drop) {
            if (!this.t) L.emit('sag', { x: s.x, y, z: s.z });
            this.t += dt;
            if (this.t < 1.6) s.top -= this.t * 30 * dt;
            s.on = this.t < 0.2;
          } else {
            if (this.t) {
              s.top = max(y - 6, s.top);
              s.on = true;
              this.t = 0;
            }
            s.top += (y - (hero().floor === s ? 0.1 : 0) - s.top) * min(1, dt * 6);
          }
          k.moved(s, s.x, was, s.z, dt);
        },
      });
    k.gem(...at(D(p), 12.4, y + 0.4));
    return o.solid;
  };
  for (const p of [31, 54, 77]) loose(p);
  // The cork waits low, and shoots up as soon as he is on it.
  const [cx, cz] = xz(D(100), 12.8),
    low = 83.8,
    cork = k.round([cx, low, cz], 1.7, { skin: 'cork', move: true, depth: 0.8 });
  let on = 0,
    idle = 9,
    u = 0;
  k.thing({
    view: 'spout',
    at: { x: cx, y: 80.7, z: cz },
    solid: cork,
    foot: 79.9,
    before(_, dt) {
      const h = hero(),
        was = cork.top,
        stood = h.floor === cork,
        over = h.state === 'air' && hypot(h.x - cx, h.z - cz) < 2.4 && h.y > cork.top;
      on = stood ? on + dt : 0;
      idle = stood || (over && u > 0.2) ? 0 : idle + dt;
      const go = on > 0.18 || (u > 0.05 && idle < 0.5);
      if (go && !this.up) L.emit('hiss', { x: cx, y: cork.top, z: cz });
      this.up = go;
      u = max(0, min(1, u + (go ? dt / 0.75 : -dt / 1.5)));
      cork.top +=
        ((L.flags.drained || !check.rung ? 80.7 : low + 2.6 * k.ease(u) + 0.07 * sin(L.time * 9)) - was) *
        min(1, dt * 14);
      k.moved(cork, cx, was, cz, dt);
    },
  });
  // Cork and basket hang low until he has rung the last round: nobody swings up here past the cable.
  // The basket. It rolls as soon as he stands on it, and goes on while he jumps. Empty for a moment, it comes back for him.
  const P0 = 124,
    P1 = 157,
    deck = k.round(at(D(P0), 12.7, high(P0)), 2.3, { skin: 'gondola', move: true, depth: 0.7 });
  let left = 9,
    v = 0;
  const basket = k.thing({
    view: 'gondola',
    at: { x: deck.x, y: deck.top, z: deck.z },
    solid: deck,
    a: A(D(P0)),
    p: P0,
    from: P0,
    to: P1,
    u: 0,
    go: false,
    before(_, dt) {
      const h = hero(),
        on = h.floor === deck && h.state === 'ground',
        px = deck.x,
        py = deck.top,
        pz = deck.z;
      left = on || (h.state === 'air' && this.u > 0 && hypot(h.x - px, h.z - pz) < 3.6 && h.y > py - 1) ? 0 : left + dt;
      const go = check.rung && left < 0.6 && (on || this.u > 0);
      // Who jumps on it keeps its speed as long as he does not steer back: the basket never rolls away under a hop.
      if (left === 0 && !on && this.go && v > 0) {
        const tx = -cos(this.a),
          tz = sin(this.a),
          V = v * 0.2217,
          w = h.vx * tx + h.vz * tz,
          q = L.s.stick;
        if (w < V && (q?.x ?? 0) * tx + (q?.z ?? 0) * tz > -0.3) {
          h.vx += (V - w) * tx;
          h.vz += (V - w) * tz;
        }
      }

      if (go && !this.go) L.emit('gondola', { x: px, y: py, z: pz });
      this.go = go;
      v += ((go ? 12.6 : left > 1.4 ? -30 : 0) - v) * min(1, dt * 4);
      this.p = max(P0, min(P1, this.p + v * dt));
      if ((this.p === P1 && v > 0) || (this.p === P0 && v < 0)) v = 0;
      this.u = (this.p - P0) / (P1 - P0);
      this.a = A(D(this.p));
      deck.x = X + 12.7 * sin(this.a);
      deck.z = Z + 12.7 * cos(this.a);
      deck.top += (high(this.p) - (on ? 0.08 : 0) - (check.rung ? 0 : 3.6) - deck.top) * min(1, dt * 4);
      k.moved(deck, px, py, pz, dt);
    },
  });
  k.trail(at(D(100), 12.8, low + 1.2), at(D(100), 12.8, low + 4), 3);
  for (const p of [43, 66, 88]) k.gem(...at(D(p), 12.4, high(p) + 1.8));
  for (const p of [137, 151]) for (const q of [-3, 0, 3]) k.gem(...at(D(p + q), 12.7, high(p) + (q ? 1.5 : 2)));
  const eyes = (p, y, r = 5, o = {}) =>
    k.zone(at(D(p), 12.4, y), r, { look: A(D(p) - 9) + PI, pitch: 0.24, dist: 16.5, hold: 1.6, ...o });
  view(D(0), 81);
  for (const p of [31, 54, 77]) eyes(p, high(p));
  eyes(100, 85.2, 4);
  for (const p of [124, 140, 157]) eyes(p, high(p), 4, { pitch: 0.3 });
  eyes(182, 84.6, 4, { pitch: 0.36 });
  void spout;
  return { run, first, last, cork, basket, check, D, high, where };
}
