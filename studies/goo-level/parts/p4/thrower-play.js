// The throwing ground: somebody throws sponges at him, and they are just the steps he needs.

import { caughtBlow, clapping } from '../../../../game/src/game/hero/blows.js';
import { pickUp } from '../../../../game/src/game/hero/carry.js';
import { slinger } from '../../foes/slinger.js';
import { HI, X } from './places.js';

const { min, max, abs, hypot } = Math;

const FROM = [X, HI + 3.6, -123.4];

// Sponges that float where the blocks land, for some seconds each. The one at the side is for a block that bounced.
export function rafts(k, pool) {
  const spot = (x, z, life, o = {}) => {
    const s = k.sponge([x, HI - 2, z], [1.7, 1.7], { kind: 'float', pool, dry: 1.3, drink: 3.2, on: false });
    s.solid.on = false;
    s.life = 0;
    return { x, z, life, sponge: s, target: s.target, ...o };
  };
  const spots = [
    spot(X - 0.6, -97.6, 11),
    spot(X + 1.6, -101.9, 11),
    spot(X + 2.2, -112.2, 7),
    spot(X - 1.4, -116.9, 7),
  ];
  const side = spot(83.4, -108, 13, { side: true });
  spots.push(side);
  return { spots, side };
}

// It lands in the slime and floats there. For good once he is beaten.
function floatOn(me, k, o, pool, h) {
  const { L } = k;
  const s = o.spot.sponge;
  Object.assign(s, {
    on: true,
    hold: false,
    w: 0,
    life: me.over ? Infinity : o.spot.life,
    drink: me.over ? 7 : 3.2,
    bob: 0.4,
  });
  s.solid.on = true;
  s.solid.top = s.topNow();
  L.emit('plop', { x: s.x, y: pool.y, z: s.z });
  if (hypot(h.x - s.x, h.z - s.z) < 1.2 && h.y < pool.y + 1.2) k.hurt({ x: s.x, z: s.z - 1 }, { push: 6 });
}

function landOnGround(me, k, { h, x, z, y, side, pool }) {
  const { L } = k;
  const on = hypot(h.x - x, h.z - z) < 1.45 && h.y < y + 2 && h.y > y - 1.5;
  const b = { kind: 'cube', x, y: y + 1.6, z, sponge: true };
  if (on && clapping(h) && !h.carry) {
    caughtBlow(L.s, b, true);
    pickUp(L.s, { kind: 'cube', wide: 0.46, sponge: true }, b);
    return;
  }
  L.emit('squish', { x, y, z, power: 1.4, n: 0 });
  if (on) {
    k.hurt({ x, z: z - 0.6 }, { push: 7 });
    return;
  }
  // It bounces on. From the island it lands in the slime to the right and floats.
  if (abs(x - X) < 3.4 && abs(z + 107.7) < 2.2)
    me.shots.push({
      t: 0,
      time: 0.9,
      from: [x, y + 0.6, z],
      to: [side.x, pool.y, side.z],
      spot: side,
      hop: true,
    });
}

// A raft whose time is up drinks itself full and goes down.
function timeOfRafts(spots, dt) {
  for (const p of spots) {
    const s = p.sponge;
    if (s.on && s.life !== Infinity && (s.life -= dt) < 0) {
      s.hold = true;
      s.w = min(1, s.w + dt);
      if (s.w >= 1) s.on = s.solid.on = false;
    }
  }
}

// Beaten: he throws everything he has left in a huff, and those stay for good.
function emptyBasket(me, k, foe, spots, pool) {
  const { L } = k;
  if (!(!me.over && (foe.dead || foe.beaten || foe.over))) return;
  me.over = true;
  me.shots = me.shots.filter((o) => !o.mean);
  spots.forEach((p, i) =>
    L.later(0.25 + i * 0.3, () => {
      const s = p.sponge;
      if (!s.on) {
        Object.assign(s, { on: true, w: 1, under: true, bob: 0.4 });
        s.solid.on = true;
        L.emit('plop', { x: s.x, y: pool.y, z: s.z });
      }
      s.life = Infinity;
      s.hold = false;
      s.drink = 7;
    }),
  );
  L.emit('basket', { x: FROM[0], y: FROM[1], z: FROM[2] });
}

// From the island on every third one is meant for the hero.
function throwNext(me, h, spots, pool) {
  const two = h.z < -104.5;
  const want = spots
    .filter(
      (p) => !p.side && (!p.sponge.on || p.sponge.life < 2.4) && !me.shots.some((o) => o.spot === p) && p.z < h.z - 0.8,
    )
    .sort((a, b) => b.z - a.z)[0];
  me.n++;
  const mean = two ? me.n % 3 !== 1 || !want : h.z < -94 && !want && me.n % 2 === 0;
  me.next = me.wait = two ? 1.05 : 1.2;
  if (!mean && !want) return;
  if (mean) {
    if (h.state === 'air' && h.groundY < h.y - 5) return;
    const y = max(h.groundY ?? h.y, pool.y);
    me.throwAt({ mean: true, time: 1.35, to: [h.x, y, h.z] });
  } else me.throwAt({ spot: want, time: 1.05, to: [want.x, pool.y, want.z] });
}

// The thrower's sponges in the air, and who may stand on them.
export function addThrower(k, { spots, side, pool, isle, his }) {
  const { L } = k;
  const hero = () => L.s.hero;
  const foe = slinger(k, [X, HI, -124.4], { yaw: 0, id: 'slinger4', sight: 8, stays: true });
  const S = k.thing({
    view: 'slinger',
    at: { x: X, y: HI, z: -119 },
    range: 45,
    foe,
    spots,
    next: 1.4,
    wait: 1.4,
    shots: [],
    n: 0,
    over: false,
    last: 0,
    busy: false,
    throwAt(o) {
      this.shots.push({ t: 0, from: FROM, ...o });
      L.emit('sling', { x: FROM[0], y: FROM[1], z: FROM[2], mean: !!o.mean });
    },
    land(o) {
      const h = hero();
      const [x, y, z] = o.to;
      if (o.spot) {
        floatOn(this, k, o, pool, h);
        return;
      }
      landOnGround(this, k, { h, x, z, y, side, pool });
    },
    // hero-v2 writes the place of what he carries into carry.foe; a block of sponge has none.
    before() {
      const c = hero().carry;
      if (c && !c.foe) c.foe = {};
      for (const p of spots) p.sponge.target = c ? null : p.target;
    }, // and with a block in his hands he aims at the thrower, not at the rafts
    tick(_, dt) {
      const h = hero();
      timeOfRafts(spots, dt);
      for (const o of this.shots) {
        o.t += dt;
        if (o.t >= o.time) {
          o.gone = true;
          this.land(o);
        }
      }
      if (this.shots.some((o) => o.gone)) this.shots = this.shots.filter((o) => !o.gone);
      emptyBasket(this, k, foe, spots, pool);
      for (const d of [isle, his])
        if ((d.stood ||= this.over || (h.state === 'ground' && h.floor === d))) d.slick = false;
        else d.slick = true; // smooth until he has stood on it; after that he may catch its edge
      this.busy = !this.over && h.z < -87 && h.z > -120.6 && h.y > HI - 3 && h.x > 66 && abs(h.y - HI) < 12;
      if (!this.busy) {
        this.next = min(this.wait, max(this.next, 0.9));
        return;
      }
      if ((this.next -= dt) > 0) return;
      throwNext(this, h, spots, pool);
    },
    marks(m) {
      for (const o of this.shots)
        if (o.mean) m.disc(o.to[0], o.to[1], o.to[2], 1.45, { p: min(1, o.t / o.time), locked: o.t / o.time > 0.6 });
    },
  });
  foe.duty = () =>
    S.busy ? { p: 1 - max(0, min(1, S.next / S.wait)) } : hero().x < 72.3 && hero().z < -122 ? { p: 0.13 } : null;
  return { foe, S };
}

// The first time he stands on that deck there is a moment to look, and a fat roll of sponge swells up along its front edge: whoever is hit there sits down
// against it and does not lose the way he came. The blow itself is a soft one, too: it is only a sponge.
export function softEdge(k, his, foe) {
  const { L } = k;
  const hero = () => L.s.hero;
  k.solid('hidden', [80.4, HI + 1.9, -128.5], k.disc(1.55, 12), 1.9, { slick: true });
  const roll = k.solid('hidden', [X, HI + 0.55, -122.15], k.rect(8.4, 0.6), 0.55, { on: false });
  k.thing({
    view: 'edgeroll',
    at: { x: X, y: HI, z: -122.15 },
    u: 0,
    t: -1,
    solid: roll,
    w: 8.4,
    tick(_, dt) {
      const h = hero();
      if (this.t < 0) {
        if (h.state !== 'ground' || h.floor !== his) return;
        this.t = 0;
        foe.peace = max(foe.peace ?? 0, 2.5);
        return;
      }
      this.t += dt;
      if (!roll.on && this.t > 0.5 && (h.z < -122.9 || h.z > -121.2) && h.state !== 'hurt') {
        roll.on = true;
        L.emit('squish', { x: X, y: HI, z: -122.1, power: 1, n: 0 });
      }
      if (roll.on) this.u = min(1, this.u + dt / 0.45);
    },
  });
  k.on('hurt', () => {
    const h = hero();
    if (h.z < -121.8 && h.z > -130.2 && abs(h.x - X) < 5.2 && abs(h.y - HI) < 1.5) {
      h.vx *= 0.5;
      h.vz *= 0.5;
      h.vy = min(h.vy, 4.2);
    }
  });
}
