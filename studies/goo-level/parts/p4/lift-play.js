// The slime lift: valve, sponge, pulley, and the grate that holds it half way.

import { HALF, HI, LO, X } from './places.js';

const { min, max, exp } = Math;

// the room half way, its door, and the little sponge that holds it
export const LEVER_Y = 48.1;

// Slap it, and it runs for nine seconds.
export function addValve(k, tap) {
  const valve = k.thing({
    view: 'valve',
    at: { x: X - 0.5, y: LO + 1.35, z: -86.75 },
    yaw: -1.1,
    v: 0,
    a: 0,
    tap,
    target: k.target({
      x: X - 0.4,
      y: LO + 0.5,
      z: -86.8,
      r: 0.8,
      h: 1.6,
      kind: 'valve',
      hit() {
        tap.open(9);
        valve.v = 16;
      },
    }),
    tick(_, dt) {
      this.v *= exp(-dt * 1.4);
      this.a += this.v * dt;
    },
  });
  return valve;
}

// The room half way and its door.
export function lodgerRoom(k, machine) {
  const { L } = k;
  const shut = k.solid('hidden', [X + 0.6, HALF + 3.1, -80.35], k.rect(4.4, 0.4), 3.1, { move: true, slick: true });
  k.thing({
    view: 'liftdoor',
    at: { x: X + 0.6, y: HALF, z: -78.4 },
    solid: shut,
    u: 0,
    before(_, dt) {
      const was = shut.top;
      if (machine.grate.open && !this.said) {
        this.said = true;
        L.emit('door', { x: X + 0.6, y: HALF + 1.5, z: -80.3 });
      }
      this.u = min(1, this.u + (machine.grate.open ? dt / 0.7 : 0));
      shut.top = HALF + 3.1 + 3 * k.ease(this.u);
      k.moved(shut, shut.x, was, shut.z, dt);
    },
  });
  k.deck([X + 0.6, HALF, -78.3], 4.8, 3.6, { depth: 0.7, cut: 0.1 });
  k.solid('hidden', [X + 0.6, HALF + 3.7, -78.3], k.rect(5, 4), 0.5);
  k.solid('hidden', [X + 3.1, HALF + 3.3, -78.3], k.rect(0.3, 3.6), 3.3, { slick: true });
  k.solid('hidden', [X + 0.6, HALF + 3.3, -76.4], k.rect(5, 0.3), 3.3, { slick: true });
  k.friend('lift-lodger', [X + 1.6, HALF, -77.6], { yaw: Math.PI * 1.25 });
  k.ring([X - 0.2, HALF, -78.4], 0.9, 5);
}

// The sponge pulls the lift up as far as it is full, and the lift pulls the sponge down.
export function pulley(k, lift, C, tap, machine) {
  const { L } = k;
  const hero = () => L.s.hero;
  k.thing({
    view: 'pulley',
    at: { x: X + 2.7, y: 60, z: -83.5 },
    always: true,
    lift,
    weight: C,
    tap,
    before(_, dt) {
      const on = hero().floor === lift;
      const was = lift.top;
      const full = LO + (HI - LO) * (C.w > 0.06 ? min(1, C.w * 1.15) : 0);
      const to = machine.jam > 0 ? was : machine.grate.open ? full : min(HALF, full);
      const v = max(-5, min(3.4, (to - was) * 2.2));
      C.leak = on || tap.on || hero().y > HI - 1 ? 0 : 0.12;
      machine.jam -= dt;
      lift.top += v * dt;
      // It pulls at the grate: a knock every two seconds, until somebody understands. The valve shuts as soon as the sponge is full.
      machine.grate.stuck = !machine.grate.open && full > HALF + 1 && lift.top > HALF - 0.25;
      if (machine.grate.stuck) {
        if (C.w > 0.97) tap.on = false;
        if ((machine.grate.next -= dt) < 0) {
          machine.grate.next = 2;
          machine.grate.knock = 1;
          L.emit('sag', { x: X + 0.6, y: HALF + 4, z: -83.5 });
        }
      } else machine.grate.next = 0.05;
      C.y = 52 - 6 * ((lift.top - LO) / (HI - LO));
      k.moved(lift, lift.x, was, lift.z, dt);
    },
  });
  // Wrung out it always goes down, also under a running tap.
  C.onWring = (n) => {
    if (machine.grate.open) return;
    tap.on = false;
    if (machine.grate.stuck && n > 0.35) machine.jam = 1.75;
  };
}

// It gives way slowly, then claps open.
export function grateAcross(k, machine, D, C) {
  const { L } = k;
  machine.grate = k.thing({
    view: 'liftgrate',
    at: { x: X + 0.6, y: HALF + 4.05, z: -83.5 },
    always: true,
    D,
    C,
    open: false,
    t: 0,
    u: 0,
    stuck: false,
    knock: 0,
    next: 0,
    before(_, dt) {
      this.knock *= exp(-dt * 5);
      if (!this.open && D.w > 0.3) {
        this.open = true;
        L.emit('grate', { x: X + 0.6, y: HALF + 4, z: -83.5 });
      }
      if (this.open && this.t < 1) {
        this.t = min(1, this.t + dt / 0.85);
        this.u = this.t < 0.45 ? (0.12 * this.t) / 0.45 : 0.12 + 0.88 * ((this.t - 0.45) / 0.55) ** 2;
        if (this.t >= 1) {
          this.knock = 1;
          L.emit('clamp', { x: X + 0.6, y: HALF + 4, z: -83.5 });
        }
      }
      D.y = LEVER_Y - 0.85 * this.u;
    },
  });
}

export function shaftWays(k) {
  k.zone([X + 0.6, HALF, -83.5], 8, { look: k.E - 0.1, pitch: 0.12, dist: 14.2, lift: 1.25 });
  k.solid('hidden', [X + 0.6, LO + 3, -87.6], k.rect(6, 0.6), 8, { slick: true });
  for (let i = 0; i < 4; i++) k.gem(X + 0.6, LO + 2.5 + i * 2.6, -83.5);
}
