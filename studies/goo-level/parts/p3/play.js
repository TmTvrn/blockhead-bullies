// 3. The wringer hall. Long sponge belts run through rollers.
//   first belt   slow, two rollers, a dry drip pan under it: nothing can happen
//   log pile     three rollers one above the other to climb while they turn
//   upper belt   runs AGAINST him, through a wringer that opens and closes
//   scale        the machine of part 2 once more, now he is the weight himself: a slow ride down with a view of what waits
//   press room   a deck to fight on, and somebody's own roller, which also takes the somebody (things 'press')
//   wet belt     soaked cushions ride along; every one that goes through a roller squirts. Stamp them flat first, or time the hop
// Below the upper belt the return belt brings back whoever fell. Under there: a friend. High up behind the press room: a rail home.
import { helper, pay } from '../../foes/kit.js';
import { punchy } from '../../foes/punchy.js';
const { abs, min, max, hypot, sin, cos } = Math;
export default function (k) {
  const { L } = k;
  const Y = 43;
  const UP = 48.7;
  const h_ = () => L.s.hero;
  k.part('p3', 'The wringer hall');
  // Two corners are cut out: part 2 has its hook and its scale down there, and the breathing room its walk in the north.
  k.pool({
    x: 35,
    z: -78.6,
    w: 62,
    d: 17.2,
    y: 39,
    deep: 4,
    over: 60,
    poly: [
      [4, -87.2],
      [66, -87.2],
      [66, -70],
      [28.6, -70],
      [28.6, -79.2],
      [4, -79.2],
    ],
  });
  k.deck([0, Y, -83.5], 14, 10, { depth: 8 });
  k.check('The wringer hall', [-1, Y, -83], k.E, 5);
  k.zone([10, Y, -83], 9, { look: k.E, pitch: 0.4, dist: 13.5 });

  // ---- the machines
  // A belt of sponge pads from x0 to x1 that runs at v. Its rollers press the pads (picture: things 'belt').
  const belt = (x0, x1, y, z, v, w = 4, o = {}) => {
    const s = k.solid('hidden', [(x0 + x1) / 2, y, z], k.rect(x1 - x0, w), 0.7, { vx: v, move: true, belt: true });
    return k.thing({
      view: 'belt',
      at: { x: (x0 + x1) / 2, y, z },
      solid: s,
      x0,
      x1,
      w,
      v,
      rollers: [],
      bumps: [],
      ...o,
    });
  };
  // The nip: only the side where the sponge goes in. Leaning on it for a moment is allowed, then he is spat out the way he came. `dir`: which way the sponge runs.
  // soft: a roller in a coat of sponge, the first one: it only pushes him back, with a boing. turned: the sponge runs along z.
  const nip = (t, dt, x, y, z, wide, dir) => {
    const h = h_();
    const u = (t.turned ? z - h.z : x - h.x) * dir;
    const close = abs(t.turned ? h.x - x : h.z - z) < wide / 2 + 0.2 && h.y > y - 1 && h.y < y + 0.7;
    t.near = close && u > 0 && u < 4 ? 1 - u / 4 : 0;
    if (close && u > 0.05 && u < 1.12) {
      if ((t.lean += dt) > 0.13) {
        t.lean = 0;
        t.ouch = 0.5;
        if (t.soft) {
          L.bounce(0.9, 1.01);
          h.vx = -8 * dir;
          L.emit('boing', { x: h.x, y: y + 1, z: h.z, power: 0.5 });
        } else k.hurt(t.turned ? { x: h.x, z: z + 0.5 * dir } : { x: x + 0.5 * dir, z: h.z }, { push: 8 });
      }
    } else t.lean = 0;
    t.ouch = max(0, t.ouch - dt);
  };
  const roller = (b, x, o = {}) => {
    const { y, z } = b.at;
    const dir = Math.sign(b.v);
    const wide = b.w + 0.7;
    const s = k.solid('hidden', [x, y + 1.45, z], k.rect(1.1, wide), 1.45, { vx: b.v, slick: true, role: 'roller' });
    b.rollers.push(x);
    return k.thing({
      view: 'wringer',
      at: { x, y, z },
      solid: s,
      wide,
      dir,
      speed: abs(b.v),
      lean: 0,
      near: 0,
      ouch: 0,
      squirt: 0,
      ...o,
      tick(_, dt) {
        nip(this, dt, x, y, z, wide, dir);
        if (this.squirt > 0) {
          this.squirt -= dt;
          const h = h_();
          if (abs(h.x - x) < 1.15 && abs(h.z - z) < wide / 2 && h.y < y + 3.4 && h.y > y - 0.5 && this.squirt < 0.55)
            k.hurt({ x: x + 0.6 * dir, z: h.z }, { push: 7 });
        }
      },
      danger: (h) => abs(h.x - x) < 4 && abs(h.z - z) < 4 && abs(h.y - y) < 3,
    });
  };

  // ---- 1. One slow roller, then another
  k.deck([14, 41.4, -83], 11.2, 6.6, { skin: 'pan', depth: 0.5 });
  const a = belt(8, 20.2, Y, -83, 2.6);
  roller(a, 14.2, { soft: true });
  roller(a, 19.6);
  k.gem(9.6, Y, -83);
  k.gem(11, Y, -83);
  k.gem(14.2, Y + 2, -83);
  k.gem(16, Y, -83);
  k.gem(17.4, Y, -83);
  k.gem(19.6, Y + 2, -83);
  // ---- 2. The log pile. Under it is only deck.
  k.deck([24.4, Y, -80.4], 7, 14.2, { depth: 5 });
  k.zone([24.4, Y + 1, -79], 4.4, { look: k.S + 0.75, pitch: 0.42, dist: 14, lift: 1 });
  const log = (i, y, z, v, wide = 5) => {
    const s = k.solid('hidden', [24.4, y, z], k.rect(wide, 1.15), 1.45, { vz: v, move: true, role: 'roller' });
    return k.thing({ view: 'log', at: { x: 24.4, y, z }, solid: s, wide, v, i });
  };
  log(0, Y + 1.45, -76.1, -1.5);
  log(1, Y + 2.9, -74.85, 1.5);
  log(2, Y + 4.35, -73.6, -1.5);
  k.gem(24.4, Y + 1.5, -76.1);
  k.gem(24.4, Y + 2.95, -74.85);
  k.gem(24.4, Y + 4.4, -73.6);
  // ---- 3. Against him, and through a wringer that breathes
  k.deck([25, UP, -71.4], 7.4, 3.5, { depth: 0.9, cut: 0.3 });
  // From the side: here one must see both nips and himself between them.
  k.zone([26, UP, -71.6], 3, { look: 0.8, pitch: 0.46, dist: 13 });
  k.zone([36, UP, -72.4], 8, { look: 0.16, pitch: 0.42, dist: 14, lift: 0.6 });
  const c = belt(29.2, 43.6, UP, -72.4, -3);
  roller(c, 30);
  const CYCLE = 4.2;
  const OPEN = 2.1;
  const LIFT = 3; // it goes up so high that one sees him under it from the side, down to his boots
  // seconds; it closes in the last 0.3 of OPEN and warns 0.65 before
  const gate = (x, late) => {
    const drum = k.solid('hidden', [x, UP + 1.45, -72.4], k.rect(1.1, 4.7), 1.45, {
      move: true,
      slick: true,
      role: 'roller',
    });
    const head = k.solid('hidden', [x, UP + 7.6, -72.4], k.rect(1.7, 5.4), 5.4, { slick: true, move: true }); // what the drum hangs in: comes down with it, nobody flies between c.rollers.push(x);
    return k.thing({
      view: 'gatewringer',
      at: { x, y: UP, z: -72.4 },
      solid: drum,
      wide: 4.7,
      dir: -1,
      speed: 3,
      open: 0,
      warn: 0,
      lean: 0,
      near: 0,
      ouch: 0,
      time: () => (L.time + late) % CYCLE,
      before(_, dt) {
        const t = this.time();
        const was = drum.top;
        const shut = this.open;
        this.open = t < OPEN ? k.ease(min(1, t / 0.35)) * (1 - k.ease(max(0, min(1, (t - OPEN + 0.3) / 0.3)))) : 0;
        this.warn = t > OPEN - 0.95 && t < OPEN ? 1 : 0;
        drum.top = UP + 1.45 + LIFT * this.open;
        head.depth = 7.6 - 1.45 - LIFT * this.open - 0.3;
        k.moved(drum, drum.x, was, drum.z, dt);
        if (shut > 0.02 && this.open <= 0.02) L.emit('clamp', { x, y: UP, z: -72.4 });
        const h = h_();
        if (this.open < 0.2) nip(this, dt, x, UP, -72.4, 4.7, -1);
        else this.ouch = max(0, this.ouch - dt);
        if (
          t > OPEN - 0.3 &&
          this.open < 0.5 &&
          this.open > 0 &&
          abs(h.x - x) < 0.95 &&
          abs(h.z + 72.4) < 2.6 &&
          h.y > UP - 0.5 &&
          h.y < UP + 1.5
        ) {
          this.ouch = 0.5;
          k.hurt({ x: x + (h.x > x ? -0.5 : 0.5), z: h.z }, { push: 8 });
        }
      },
      danger: (h) => abs(h.x - x) < 3 && abs(h.y - UP) < 3,
    });
  };
  const g1 = gate(34.4, 0);
  const g2 = gate(39.8, CYCLE / 2);
  k.trail([31.4, UP, -72.4], [33, UP, -72.4], 2);
  k.trail([36, UP, -72.4], [38.4, UP, -72.4], 3);
  k.trail([41.4, UP, -72.4], [43, UP, -72.4], 2);
  k.deck([47.6, UP, -72.4], 6.4, 4.8, { depth: 1.2 });
  k.zone([47.4, UP, -72.6], 3.4, { look: k.E + 0.35, pitch: 0.78, dist: 10.5, lift: 0.4 });
  // The scale again, the other way round: now HE is the weight. The pan carries him down into the press room, slowly enough to look round; the sponge on the other pan goes up. Off it, it comes back up.
  {
    const X = 51;
    const Z = -76.9;
    const LO = 43.42;
    const left = k.deck([X - 3.4, UP, Z], 4, 4, { skin: 'dish', move: true, depth: 0.5, cut: 1.1 });
    const right = k.deck([X + 3.4, LO, Z], 4, 4, { skin: 'dish', move: true, depth: 0.5, cut: 1.1 });
    const fat = k.sponge([X + 3.4, LO, Z], [1.2], { dry: 0.9, full: 1.9, w: 0.95, leak: 0, spring: 3 });
    fat.splash = true;
    k.round([X, 58, Z], 0.55, { skin: 'hidden', depth: 19, slick: true });
    k.thing({
      view: 'scale',
      at: { x: X, y: 41.2, z: Z },
      top: 16.4,
      left,
      right,
      u: 1,
      v: 0,
      sway: 0,
      sv: 0,
      idle: 9,
      LO,
      HI: UP,
      before(_, dt) {
        const h = h_();
        const on = h.floor === left;
        const py = left.top;
        const qy = right.top;
        this.idle = on ? 0 : this.idle + dt;
        const to = on ? 0 : this.idle > 1.6 ? 1 : this.u;
        if (on && this.u > 0.98 && this.v > -0.02) L.emit('pan', { x: left.x, y: left.top, z: Z });
        this.v += (max(-0.36, min(0.36, (to - this.u) * 2.4)) - this.v) * min(1, dt * 4);
        this.u = max(0, min(1, this.u + this.v * dt));
        if (this.u === 0 || this.u === 1) this.v = 0;
        this.sv += (-this.sway * 40 - this.sv * 2.4 + ((this.v - (this.last ?? 0)) / dt) * 0.5) * dt;
        this.sway += this.sv * dt;
        this.last = this.v;
        if (fat.squeezed > 3 && fat.w < 0.95) fat.w += dt * 0.2;
        left.top = LO + (UP - LO) * this.u;
        right.top = UP - (UP - LO) * this.u;
        fat.y = right.top;
        k.moved(left, left.x, py, left.z, dt);
        k.moved(right, right.x, qy, right.z, dt);
      },
      danger: (q) => abs(q.x - X) < 6 && abs(q.z - Z) < 2.4,
    });
  }
  // The brave way: from the edge of the deck five metres down onto the fat sponge on the other pan. All of it lands on whoever waits below, and while he shakes himself one is over on the wet belt. Beads show it.
  k.trail([50.6, 49.6, -73.6], [54.2, 46.4, -76.6], 4, 0.5);
  k.trail([54.6, 44, -78.6], [55.6, 43.3, -81.6], 3, 0.5);
  k.zone([47.6, UP - 0.6, -77], 2.2, { look: k.E - 0.35, pitch: 0.52, dist: 14.5 });
  k.zone([47.6, 45, -77.2], 2.4, { look: k.E - 0.3, pitch: 0.5, dist: 14.5 });
  // The way back below it. The low tunnel lets nobody jump upstream.
  const back = belt(28.2, 43.7, Y, -77.2, -8.6, 4.2, { cargo: true });
  k.solid('hidden', [35.6, Y + 5, -77.2], k.rect(2.4, 5), 3.35, { slick: true });
  k.thing({ view: 'tunnel', at: { x: 35.6, y: Y, z: -77.2 }, belt: back });
  // Secret: the shelf under the upper belt.
  k.deck([39.8, Y, -72.6], 4.4, 3.4, { depth: 0.8, cut: 0.4 });
  k.friend('wringer-shelf', [40.6, Y, -72], { yaw: Math.PI });
  k.ring([39.6, Y, -72.8], 1.2, 5);
  k.zone([41, Y, -76.6], 5, { look: k.S - 0.55, pitch: 0.45, dist: 11.5 });
  // Secret: a dry sponge, a perch, and a rail home over the wet belt.
  k.sponge([49.4, UP, -71.4], [0.95], { kind: 'bale', dry: 0.9, spring: 4.9 });
  k.deck([56.4, 53.2, -72.6], 3.6, 3.6, { depth: 0.8 });
  k.ring([56.4, 53.2, -72.6], 1.1, 6);
  k.zone([56.4, 53.2, -72.6], 2.6, { look: k.N + 0.39, pitch: 0.3, dist: 11, lift: 0.6 });
  k.friend('perch', [57.4, 53.2, -71.6], { yaw: Math.PI - 0.6 });
  k.trail([50.2, 52.6, -71.6], [54.6, 54.2, -72.4], 4, 0.6);
  k.cable([
    [55, 55.7, -71.2],
    [57.2, 55.6, -72.7],
    [59.5, 54.9, -74.4],
    [64, 51, -78],
    [69, 46.4, -79.2],
  ]);
  k.trail([58.2, 52.9, -73.4], [67, 46.2, -78.8], 8, 0.35);
  // ---- 4. The press room. The hero comes from the south, his host waits at the far north end: the fist flies across the picture
  k.deck([48.6, Y, -83.95], 9.4, 9.7, { depth: 5 });
  k.check('The press room', [46.6, UP, -72], k.N, 3); // up on the deck: nobody waits for him there, and the ride down shows him the room again
  k.zone([48.6, Y, -83.4], 5, { look: k.E, pitch: 0.44, dist: 14, lift: 0.8 });
  k.trail([44.9, Y, -81], [44.9, Y, -86.4], 4);
  const foe = k.add(punchy(k, [49, Y, -86.4], { yaw: 0, sight: 5, id: 'punchy3' }));
  L.sponges.find((s) => s.splash && s.partId === 'p3').aim = foe;
  // His roller. Whoever is thrown at it, or reaches into it with his glove, goes through and comes out as a poster of himself. He is fine.
  const P = { x: 51.5, z: -81.1, wide: 2.7 };
  k.solid('hidden', [P.x, Y + 1.45, P.z], k.rect(P.wide, 1.1), 1.45, { slick: true, role: 'roller' });
  const OUT = { x: 49.3, z: -80 };
  const show = k.zone([49.4, Y, -80.6], -999, { look: k.E - 0.12, pitch: 0.3, dist: 9.6, lift: 0.6, lean: 0.62 });
  const press = k.thing({
    view: 'flatpress',
    turned: true,
    at: { x: P.x, y: Y, z: P.z },
    range: 60,
    wide: P.wide,
    dir: 1,
    speed: 2.4,
    lean: 0,
    near: 0,
    ouch: 0,
    foe: null,
    through: 0,
    t: 0,
    sway: 0,
    sv: 0,
    busy: 0,
    tick(_, dt) {
      if (!this.foe) {
        nip(this, dt, P.x, Y, P.z, P.wide - 0.3, 1);
        for (const f of L.foes) {
          if (f.dead || f.boss || f.pressed || abs(f.y - Y) > 1.6) continue;
          const arm = f.extra?.reach > 0.5 && !f.over && f.far ? f.far * f.extra.reach : 0;
          const tx = (f.ax ?? f.x) + sin(f.yaw) * arm;
          const tz = (f.az ?? f.z) + cos(f.yaw) * arm;
          const bite = arm && abs(tx - P.x) < P.wide / 2 && tz > P.z - 1.2 && f.z < P.z;
          if (!bite && abs(f.x - P.x) > P.wide / 2 + 0.35) continue;
          const u = P.z - f.z;
          const fast = f.doomed || f.phase === 'strike' || f.phase === 'thrown' || hypot(f.vx, f.vz) > 2.2;
          if (!bite && (u < -0.3 || u > 1.75 || !fast)) continue;
          this.from = { x: f.x, z: f.z };
          if (L.s.hurled.length) L.s.hurled = L.s.hurled.filter((b) => b.foe !== f);
          L.flags.survivors = {
            ...L.flags.survivors,
            [f.id]: {
              id: f.id,
              body: f.body,
              stand: f.stand,
              size: f.size,
              dents: 0.4,
              flat: true,
              x: P.x,
              y: Y,
              z: P.z,
            },
          };
          if (!f.beaten) {
            pay(L, f, f.pay ?? 4);
            L.emit('beaten', { foe: f, how: 'friend', x: f.x, y: f.y, z: f.z });
          }
          Object.assign(f, {
            pressed: true,
            tick() {},
            marks() {},
            falls: false,
            ox: 0,
            oz: 0,
            drag: 0,
            over: true,
            beaten: true,
            doomed: true,
            ghost: true,
            grab: null,
            hp: 9,
            vx: 0,
            vy: 0,
            vz: 0,
            y: Y,
            yaw: Math.PI,
            phase: 'stun',
            p: 0.3,
            mode: '',
            flash: 0,
          });
          this.foe = f;
          this.t = 0;
          L.emit('flatten', { x: P.x, y: Y + 1, z: P.z });
          L.s.freeze = max(L.s.freeze, 0.05);
          break;
        }
      } else {
        const f = this.foe;
        this.t += dt;
        f.y = Y;
        {
          const u = min(1, this.t / 0.4);
          const v = max(0, min(1, (this.t - 0.4) / 1));
          f.z = this.from.z + (P.z - 1.1 - this.from.z) * u * u + 2.15 * v;
          f.x = this.from.x + (P.x - this.from.x) * u;
          this.through = v;
        }
        if (this.t > 1.5) {
          const q = k.ease(min(1, (this.t - 1.5) / 0.9));
          f.x = P.x + (OUT.x - P.x) * q;
          f.z += (OUT.z - P.z - 1.05) * q;
        }
        this.target.x = f.x;
        this.target.z = f.z; // out into the open
        f.phase = this.t < 1.4 ? 'stun' : 'surrender';
        f.p = min(1, this.t / 2);
        f.move = 0;
        f.flash = 0;
        f.extra.calm = true;
        f.extra.reach = 0;
        f.extra.peek = this.t > 2.4 ? 1 : 0;
        if (this.t > 1.5)
          f.yaw =
            Math.PI +
            (Math.PI / 2 + 0.15) * k.ease(min(1, (this.t - 1.5) / 0.7)) +
            2 * Math.PI * k.ease(max(0, min(1, (this.t - 2.9) / 1.5))); // he turns to whoever looks, and then once round: so thin am I now?
        show.r =
          this.t > 0.5 && this.t < 5 && abs(h_().y - Y) < 2.5 && hypot(h_().x - 48.6, h_().z + 84) < 7.5 ? 999 : -999;
        this.busy = this.t < 1.4 ? 1 : 0;
        this.sv += (-this.sway * 60 - this.sv * 1.6) * dt;
        this.sway += this.sv * dt;
        if (this.t > 1.4 && !this.out) {
          this.out = true;
          this.sv = 5;
          L.emit('flat', { x: f.x, y: Y + 1, z: f.z });
          this.target.dead = false;
        }
      }
    },
    target: k.target({
      x: P.x,
      y: Y,
      z: P.z + 1.1,
      r: 0.8,
      h: 1.9,
      dead: true,
      kind: 'paper',
      hit() {
        press.sv += 9;
        L.emit('boing', { x: this.x, y: Y + 1, z: this.z, power: 0.4 });
      },
    }),
    danger: (h) => abs(h.x - P.x) < 3 && abs(h.z - P.z) < 3,
  });
  // ---- 5. The wet belt
  const e = belt(54.3, 66.4, Y, -83, 4);
  const r1 = roller(e, 58.8);
  const r2 = roller(e, 65.4);
  const LONG = 22;
  const wet = 62;
  e.wetAt = wet;
  for (const i of [0, 1]) e.bumps.push({ x: 0, w: 1, h: 1, i, flat: false });
  const tickBumps = (dt) => {
    for (const b of e.bumps) {
      const was = b.x;
      b.x = e.x0 - 1 + ((e.v * L.time + b.i * (LONG / 2)) % LONG);
      if (b.x < was) ((b.flat = false), (b.w = 1));
      if (was < wet && b.x >= wet) ((b.w = 1), (b.flat = false));
      for (const r of [r1, r2])
        if (was < r.at.x - 0.35 && b.x >= r.at.x - 0.35) {
          if (b.w > 0.5 && !b.flat) {
            r.squirt = 0.62;
            L.emit('squirt', {
              x: r.at.x,
              y: Y + 1.4,
              z: -83,
              from: { x: r.at.x, y: Y + 1.4, z: -83 },
              to: null,
              yaw: -Math.PI / 2,
              n: 1,
              time: 0.5,
            });
          }
          b.w = 0;
        }
      b.h += ((b.flat || b.w < 0.5 ? 0.15 : 1) - b.h) * min(1, dt * 14);
    }
  };
  const plain = e.tick;
  e.tick = (l, dt) => {
    plain?.call(e, l, dt);
    tickBumps(dt);
  };
  k.on('land', (ev) => {
    if (h_().floor !== e.solid) return;
    for (const b of e.bumps)
      if (abs(b.x - ev.x) < 1.05 && b.w > 0.5 && !b.flat) {
        b.flat = true;
        b.w = 0;
        L.emit('squirt', {
          x: b.x,
          y: Y + 0.3,
          z: -83,
          from: { x: b.x, y: Y + 0.3, z: -83 },
          to: null,
          yaw: 0,
          n: 0.6,
          time: 0.4,
        });
        L.emit('squish', { x: b.x, y: Y, z: ev.z, power: 1, n: 0.6 });
      }
  });
  k.gem(56.6, Y, -83);
  k.gem(58.8, Y + 2.1, -83);
  k.gem(62, Y, -83);
  k.gem(65.4, Y + 2.1, -83);
  k.solid('hidden', [62, Y + 4.4, -80.45], k.rect(9.4, 0.3), 5, { slick: true }); // a splash guard of glass (view/decor/p3.js): the belt is wet, and nobody flies in from the scale
  // Spared, the saw of the calm island works here: his blades are two little Ferris wheels now.
  k.add(helper(k, 'saw2', [-3.9, Y, -86.6], { body: 'saw', yaw: 0.25 }));
  // Two dials to slap. They do nothing at all.
  for (const [x, y, z, yaw] of [
    [3.4, Y, -87.9, 0],
    [27.2, Y, -86.8, -0.5],
  ]) {
    const d = k.thing({
      view: 'dial',
      at: { x, y, z },
      yaw,
      v: 0,
      a: 0,
      tick(_, dt) {
        this.v += (-this.a * 30 - this.v * 1.1) * dt;
        this.a += this.v * dt;
      },
      target: k.target({
        x,
        y,
        z,
        r: 0.45,
        h: 1.3,
        kind: 'dial',
        hit() {
          d.v += 14;
          L.emit('dial', { x, y: y + 0.9, z });
        },
      }),
    });
  }
  // Whoever finds a hidden place hears it, once.
  {
    const left = new Map([
      ['wringer shelf', [39.8, Y, -72.6]],
      ['wringer perch', [56.4, 53.2, -72.6]],
    ]);
    k.thing({
      at: { x: 48, z: -72 },
      range: 40,
      tick() {
        const h = h_();
        for (const [id, [x, y, z]] of left)
          if (hypot(h.x - x, h.z - z) < 2.4 && abs(h.y - y) < 1.2 && h.state !== 'air') {
            left.delete(id);
            L.emit('secret', { id, x, y, z });
          }
      },
    });
  }
  L.wring = { press, foe };

  const gap = (r, front) => () => {
    const hot = r.squirt > -0.05 && r.squirt > 0;
    return !hot && !e.bumps.some((b) => b.w > 0.5 && !b.flat && b.x < r.at.x && b.x > r.at.x - front);
  };
  const hop = (jump) => ({ jump, now: true, when: () => h_().age > 0.05 });
  const go = (g) => g.time() > 0.2 && g.time() < 0.8;
  k.route(
    { run: [6.2, -83] },
    { jump: [9.6, -83] },
    { run: [12, -83] },
    hop([16.4, -83]),
    { run: [17.3, -83] },
    hop([22.6, -83]),
    { run: [24.4, -78.6] },
    hop([24.4, -76.1]),
    hop([24.4, -74.85]),
    hop([24.4, -73.6]),
    hop([24.8, -71.4]),
    { run: [27.8, -72.2] },
    { jump: [31.9, -72.4] },
    { run: [33, -72.4], until: () => h_().x > 32.4 && go(g1) },
    { run: [37.4, -72.4], until: () => h_().x > 36.4 && go(g2) },
    { run: [42.9, -72.4] },
    { jump: [46.6, -72.4] },
    { run: [47.6, -73.6] },
    { run: [47.6, -76.9] },
    { wait: () => h_().y < 43.7 },
    { run: [47.6, -80.6] },
    { fight: 40, max: 40 },
    { run: [52.2, -83.6] },
    { jump: [56.3, -83] },
    { run: [56.2, -83], until: gap(r1, 2.4) },
    hop([61, -83]),
    { run: [62.6, -83], until: gap(r2, 2.4) },
    hop([68.6, -83.4]),
  );
}
