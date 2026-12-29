// What flies: drops, the puddles they leave, and the crown of a splash.
import * as T from 'three';
import { floorAt } from '../../../../game/src/game/course/solids.js';
import { hash } from './chance.js';
import { TAU, geometry, tube } from './goo.js';
import { pointed } from './drips.js';
import { CROWN_V, DROP_V, SPLAT_V } from './shaders.js';

const { sin, cos, PI, min, max, sqrt, ceil, hypot } = Math;
const CROWNS = 5;
const FAR = 20; // metres: a drop that starts so far away has a simpler shape for its short life

// ---- one of each
const evenly = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
// Every point (x, z on a circle, y 0 to 1) of a tube moved by f(x, y, z) -> [place, normal].
function bent(q, f) {
  for (let i = 0; i < q.P.length; i += 3) {
    const [p, normal] = f(q.P[i], q.P[i + 1], q.P[i + 2]);
    for (let k = 0; k < 3; k++) {
      q.P[i + k] = p[k];
      q.N[i + k] = normal[k];
    }
  }
  return q;
}
const ball = (rows, n) =>
  bent(pointed(evenly(rows), n), (x, y, z) => {
    const p = [x * sin(y * PI), cos(y * PI), z * sin(y * PI)];
    return [p, p];
  });
const puddle = () =>
  bent(tube([0, 0.45, 0.75, 0.93, 1], 30), (x, v, z) => [
    [x * v, sqrt(max(0, 1 - v ** 3)), z * v],
    [x * v * v, 1, z * v * v],
  ]);
// Up on the outside and down again on the inside.
function ringOfTeeth() {
  const heights = [0, 0.3, 0.6, 0.85, 1, 1, 0.85, 0.6, 0.3, 0],
    q = tube(heights, 70);
  q.N = q.N.map((v, i) => (i % 3 === 1 ? (i < q.N.length / 2 ? 1 : -1) : v));
  for (let i = 0; i < q.I.length; i += 6) {
    const [a, b, c, , , d] = q.I.slice(i, i + 6);
    q.I.splice(i, 6, a, c, b, a, d, c);
  }
  return geometry(q);
}

// A store of n of the same. Each takes the first free place, so that the living ones stand close together at the front and only that stretch is drawn; if there is none, the oldest goes.
function makeStore({ goo, add }, { P, N, I }, n, sizes, name, vertex) {
  const g = new T.InstancedBufferGeometry(),
    a = {};
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(P.length / 3), 1));
  g.setIndex(I);
  for (const k in sizes) {
    a[k] = new T.InstancedBufferAttribute(new Float32Array(n * sizes[k]).fill(-99), sizes[k]);
    a[k].setUsage(T.DynamicDrawUsage);
    g.setAttribute(k, a[k]);
  }
  g.instanceCount = 0;
  const m = add(new T.Mesh(g, goo(name, { vertex })));
  m.visible = false;
  m.name = name;
  const ends = new Float32Array(n), // when each has gone, 0: long ago
    free = (i, t) => t > ends[i] || t < ends[i] - 12; // or the clock was set back
  return {
    a,
    next(t) {
      let first = 0;
      for (let i = 0; i < n; i++) {
        if (free(i, t)) return i;
        if (ends[i] < ends[first]) first = i;
      }
      return first;
    },
    // number i has changed; it is gone at `end`
    show(i, end) {
      for (const k in a) {
        a[k].addUpdateRange(i * a[k].itemSize, a[k].itemSize);
        a[k].needsUpdate = true;
      }
      ends[i] = end;
      g.instanceCount = max(g.instanceCount, i + 1);
      m.visible = true;
    },
    tick(t) {
      while (g.instanceCount && free(g.instanceCount - 1, t)) g.instanceCount--;
      m.visible = g.instanceCount > 0;
    },
  };
}

export function makeDrops({ L, calm, camera }, kit, ripple) {
  const { now, goo, add, low } = kit,
    [near, far] = [ball(6, 9), ball(4, 6)].map((shape) =>
      makeStore(kit, shape, low ? 140 : 280, { aFrom: 4, aGo: 4, aEnd: 2 }, 'drop', DROP_V),
    ),
    splats = makeStore(kit, puddle(), 70, { aFrom: 4, aGo: 4 }, 'splat', SPLAT_V),
    teeth = ringOfTeeth(),
    under = {};
  const crowns = Array.from({ length: CROWNS }, (_, i) => {
    const u = { uCrown: { value: new T.Vector4(-9, 1, 0.3, i * 2.1) } },
      m = add(new T.Mesh(teeth, goo('crown', { vertex: CROWN_V, uniforms: u })));
    m.visible = false;
    m.name = 'crown';
    return { m, u, until: -1 };
  });
  let nextCrown = 0,
    dice = 0;
  const rnd = () => hash((dice += 0.731));

  // A puddle that is there in `time` seconds.
  function splat(x, y, z, size, time) {
    const t = now.value,
      i = splats.next(t);
    splats.a.aFrom.setXYZW(i, x, y + 0.004 + 0.004 * rnd(), z, t + time);
    splats.a.aGo.setXYZW(i, size, 2.6 + 2 * rnd(), rnd() * 9, 1);
    splats.show(i, t + time + 5);
  }
  // Where a drop of size s ends that starts at x, y, z. On the floor it leaves a puddle.
  function endOf(x, y, z, vx, vy, vz, s, marks) {
    const p = L.poolAt(x, y, z),
      f = floorAt(L.solids, x + vx * 0.45, z + vz * 0.45, y + 0.3, 0, 0.3, under),
      end = p ? p.y - 0.05 : y - 9;
    if (!f || f.y <= end || f.solid.sponge) return end;
    const { solid } = f,
      floor = f.y,
      time = (vy + sqrt(vy * vy + 44 * max(0, y - floor))) / 22,
      ex = x + vx * time,
      ez = z + vz * time;
    if (marks && s > 0.03 && solid.probe(ex, ez) < -s * 2 && !solid.move && !solid.gx && !solid.gz)
      splat(ex, floor, ez, s * 2.6, time);
    return floor;
  }
  // n drops from a place. dir: [x, z] it mainly flies to, with the speed push, out: speed sideways, up: speed upwards, size: radius,
  // r: how far from the middle they start, marks: whether they leave puddles
  function spray(x, y, z, n, { up = 4, out = 2.5, size = 0.07, dir = null, push = 4, marks = true, r = 0.1 } = {}) {
    const t = now.value,
      eye = camera.position,
      drops = hypot(x - eye.x, y - eye.y, z - eye.z) < FAR ? near : far;
    if (calm) n = ceil(n / 3);
    for (let k = 0; k < n; k++) {
      const i = drops.next(t),
        a = rnd() * TAU,
        o = out * (0.35 + 0.85 * rnd()),
        vx = cos(a) * o + (dir ? dir[0] * push * (0.6 + 0.7 * rnd()) : 0),
        vz = sin(a) * o + (dir ? dir[1] * push * (0.6 + 0.7 * rnd()) : 0),
        vy = up * (0.45 + 0.75 * rnd()),
        s = size * (0.45 + 1.1 * rnd() ** 2),
        x0 = x + cos(a) * r,
        z0 = z + sin(a) * r;
      drops.a.aFrom.setXYZW(i, x0, y, z0, t);
      drops.a.aGo.setXYZW(i, vx, vy, vz, s);
      drops.a.aEnd.setXY(i, endOf(x0, y, z0, vx, vy, vz, s, marks), 1.7);
      drops.show(i, t + 1.8);
    }
  }
  function crown(x, y, z, power, r) {
    const c = crowns[nextCrown++ % CROWNS];
    c.m.position.set(x, y, z);
    c.u.uCrown.value.set(now.value, power, r, nextCrown * 1.7);
    c.until = now.value + 1.1;
    c.m.visible = true;
  }
  return {
    rnd,
    splat,
    spray,
    // Drops and a crown, and a ripple if there is a pool.
    splash(x, y, z, power = 1, { r = 0.3, n = ceil(9 * power) } = {}) {
      const top = ripple(x, z, min(2.6, power), y)?.p.y ?? y;
      if (power > 0.35) crown(x, top, z, min(1.9, power) * (calm ? 0.4 : 1), r);
      spray(x, top + 0.1, z, n, { up: 3.2 + 1.9 * power, out: 1.4 + 1.1 * power, size: 0.05 + 0.03 * power, r });
    },
    tick(t) {
      for (const c of crowns) if (c.m.visible && (t > c.until || t < c.until - 2)) c.m.visible = false;
      near.tick(t);
      far.tick(t);
      splats.tick(t);
    },
  };
}
