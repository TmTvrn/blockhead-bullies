// The press room: a deck to fight on, and somebody's own roller, which also takes the somebody.

import { pay } from '../../foes/kit.js';
import { punchy } from '../../foes/punchy.js';
import { nip } from './belts-play.js';
import { UP, Y } from './places.js';

const { abs, min, max, hypot, sin, cos } = Math;

// His roller. Whoever is thrown at it, or reaches into it with his glove, goes through and comes out as a poster of himself. He is fine.
const PRESS = { x: 51.5, z: -81.1, wide: 2.7 };

const OUT = { x: 49.3, z: -80 };

// Thrown at the roller, or reaching into it with his glove.
function goesIn(f) {
  if (f.dead || f.boss || f.pressed || abs(f.y - Y) > 1.6) return false;
  const arm = f.extra?.reach > 0.5 && !f.over && f.far ? f.far * f.extra.reach : 0;
  const tx = (f.ax ?? f.x) + sin(f.yaw) * arm;
  const tz = (f.az ?? f.z) + cos(f.yaw) * arm;
  if (arm && abs(tx - PRESS.x) < PRESS.wide / 2 && tz > PRESS.z - 1.2 && f.z < PRESS.z) return true;
  if (abs(f.x - PRESS.x) > PRESS.wide / 2 + 0.35) return false;
  const u = PRESS.z - f.z;
  const fast = f.doomed || f.phase === 'strike' || f.phase === 'thrown' || hypot(f.vx, f.vz) > 2.2;
  return u >= -0.3 && u <= 1.75 && fast;
}

// In he goes. From now on the press moves him, not his own head.
function takeIn(me, k, f) {
  const { L } = k;
  me.from = { x: f.x, z: f.z };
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
      x: PRESS.x,
      y: Y,
      z: PRESS.z,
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
  me.foe = f;
  me.t = 0;
  L.emit('flatten', { x: PRESS.x, y: Y + 1, z: PRESS.z });
  L.s.freeze = max(L.s.freeze, 0.05);
}

// Under the roller, out into the open, and up again as a poster of himself.
function rollThrough(me, k, dt, show) {
  const { L } = k;
  const hero = () => L.s.hero;
  const f = me.foe;
  me.t += dt;
  f.y = Y;
  const u = min(1, me.t / 0.4);
  const v = max(0, min(1, (me.t - 0.4) / 1));
  f.z = me.from.z + (PRESS.z - 1.1 - me.from.z) * u * u + 2.15 * v;
  f.x = me.from.x + (PRESS.x - me.from.x) * u;
  me.through = v;
  if (me.t > 1.5) {
    const q = k.ease(min(1, (me.t - 1.5) / 0.9));
    f.x = PRESS.x + (OUT.x - PRESS.x) * q;
    f.z += (OUT.z - PRESS.z - 1.05) * q;
  }
  me.target.x = f.x;
  me.target.z = f.z; // out into the open
  f.phase = me.t < 1.4 ? 'stun' : 'surrender';
  f.p = min(1, me.t / 2);
  f.move = 0;
  f.flash = 0;
  f.extra.calm = true;
  f.extra.reach = 0;
  f.extra.peek = me.t > 2.4 ? 1 : 0;
  if (me.t > 1.5)
    f.yaw =
      Math.PI +
      (Math.PI / 2 + 0.15) * k.ease(min(1, (me.t - 1.5) / 0.7)) +
      2 * Math.PI * k.ease(max(0, min(1, (me.t - 2.9) / 1.5))); // he turns to whoever looks, and then once round: so thin am I now?
  show.r =
    me.t > 0.5 && me.t < 5 && abs(hero().y - Y) < 2.5 && hypot(hero().x - 48.6, hero().z + 84) < 7.5 ? 999 : -999;
  me.busy = me.t < 1.4 ? 1 : 0;
  me.sv += (-me.sway * 60 - me.sv * 1.6) * dt;
  me.sway += me.sv * dt;
  if (me.t > 1.4 && !me.out) {
    me.out = true;
    me.sv = 5;
    L.emit('flat', { x: f.x, y: Y + 1, z: f.z });
    me.target.dead = false;
  }
}

// 4. The press room. The hero comes from the south, his host waits at the far north end: the fist flies across the picture
export function pressRoom(k) {
  const { L } = k;
  k.deck([48.6, Y, -83.95], 9.4, 9.7, { depth: 5 });
  k.check('The press room', [46.6, UP, -72], k.N, 3); // up on the deck: nobody waits for him there, and the ride down shows him the room again
  k.zone([48.6, Y, -83.4], 5, { look: k.E, pitch: 0.44, dist: 14, lift: 0.8 });
  k.trail([44.9, Y, -81], [44.9, Y, -86.4], 4);
  const foe = k.add(punchy(k, [49, Y, -86.4], { yaw: 0, sight: 5, id: 'punchy3' }));
  L.sponges.find((s) => s.splash && s.partId === 'p3').aim = foe;
  k.solid('hidden', [PRESS.x, Y + 1.45, PRESS.z], k.rect(PRESS.wide, 1.1), 1.45, { slick: true, role: 'roller' });
  const show = k.zone([49.4, Y, -80.6], -999, { look: k.E - 0.12, pitch: 0.3, dist: 9.6, lift: 0.6, lean: 0.62 });
  const press = k.thing({
    view: 'flatpress',
    turned: true,
    at: { x: PRESS.x, y: Y, z: PRESS.z },
    range: 60,
    wide: PRESS.wide,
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
        nip(k, this, dt, PRESS.x, Y, PRESS.z, PRESS.wide - 0.3, 1);
        for (const f of L.foes) {
          if (!goesIn(f)) continue;
          takeIn(this, k, f);
          break;
        }
      } else {
        rollThrough(this, k, dt, show);
      }
    },
    target: k.target({
      x: PRESS.x,
      y: Y,
      z: PRESS.z + 1.1,
      r: 0.8,
      h: 1.9,
      dead: true,
      kind: 'paper',
      hit() {
        press.sv += 9;
        L.emit('boing', { x: this.x, y: Y + 1, z: this.z, power: 0.4 });
      },
    }),
    danger: (h) => abs(h.x - PRESS.x) < 3 && abs(h.z - PRESS.z) < 3,
  });
  return { press, foe };
}
