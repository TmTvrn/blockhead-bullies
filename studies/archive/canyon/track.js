// The toy race track: road, rails, clips, boosters, and the loop and hump far away.
// The circuit runs through the picture towards us, around behind the camera and up the right side.
import * as T from 'three';
import { mist as ctxMist } from './mist.js';
import { SHOT, ray } from './place.js';
import { drum, farTrack, pillar, plastic, RAIL, rounded, Sheet, steel, stone } from './track-parts.js';
import { FAN, fanned, inner, nearest, outer, pairs, rise, smooth, top } from './track-path.js';
import { grainPicture, roadCoat } from './track-road.js';

const { abs, atan2, hypot, max, min } = Math;
const V = (x, y, z) => new T.Vector3(x, y, z);
const ACROSS = [0, 0.015, 0.05, 0.11, 0.19, 0.29, 0.4, 0.51, 0.62, 0.73, 0.83, 0.91, 0.96, 0.988, 1];

function roadMesh() {
  const g = new T.BufferGeometry(),
    pos = [],
    nor = [],
    flow = [],
    way = [],
    index = [],
    C = ACROSS.length,
    N = pairs.length;
  let run = 0,
    last = null;
  for (let i = 0; i <= N; i++) {
    const [a, b] = pairs[i % N],
      [a2, b2] = pairs[(i + 1) % N],
      m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (last) run += hypot(m[0] - last[0], m[1] - last[1]);
    last = m;
    const wide = hypot(b[0] - a[0], b[1] - a[1]);
    ACROSS.forEach((u) => {
      const x = a[0] + (b[0] - a[0]) * u,
        z = a[1] + (b[1] - a[1]) * u,
        e = 0.05;
      pos.push(x, top(x, z), z);
      const n = V((top(x - e, z) - top(x + e, z)) / (2 * e), 1, (top(x, z - e) - top(x, z + e)) / (2 * e)).normalize();
      nor.push(n.x, n.y, n.z);
      const inView = fanned(x, z),
        t = [a2[0] - a[0] + b2[0] - b[0], a2[1] - a[1] + b2[1] - b[1]],
        dx = (x - FAN[0]) * inView + t[0] * (1 - inView),
        dz = (z - FAN[1]) * inView + t[1] * (1 - inView);
      const l = (hypot(dx, dz) || 1) * (dz < 0 ? -1 : 1);
      flow.push(run, u * wide);
      way.push(inView, min(nearest(outer, 1, x, z).s, abs(nearest(inner, -1, x, z).s)), run, dx / l);
    });
    if (i)
      for (let k = 1; k < C; k++) {
        const p = (i - 1) * C + k - 1,
          q = i * C + k - 1;
        index.push(p, p + 1, q + 1, p, q + 1, q);
      }
  }
  for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['flow', flow, 2], ['way', way, 4]]) g.setAttribute(k, new T.Float32BufferAttribute(v, n));
  const A = V(...pos.slice(0, 3)), B = V(...pos.slice(3, 6)), D = V(...pos.slice(C * 3 + 3, C * 3 + 6));
  if (B.sub(A).cross(D.sub(A)).y < 0) for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];
  g.setIndex(index);
  return g;
}

// Pools of sunlight in the road, as the picture has them: column, half width, upper and lower row, strength.
const POOLS = [[1352, 24, 768, 850, 1], [1408, 30, 800, 885, 1.05], [1330, 22, 882, 945, 0.62], [1396, 36, 905, 985, 0.55], [1163, 27, 645, 722, 1], [1150, 26, 722, 800, 0.72], [1188, 30, 600, 632, 0.8], [1034, 28, 622, 690, 0.36], [292, 24, 955, 1030, 0.7], [598, 20, 965, 1030, 0.6], [470, 90, 890, 1010, -0.8], [1470, 80, 900, 1000, -0.8], [1290, 70, 860, 940, -0.7], [540, 90, 625, 690, -0.8], [1180, 60, 900, 985, -0.4], [670, 26, 955, 1030, 0.7]];
const mirrorAt = (x, w, a, b) => {
  const c = Math.cos(SHOT.pitch), s = Math.sin(SHOT.pitch),
    way = (px, py) => {
      const u = (px - SHOT.w / 2) / SHOT.f, v = (py - SHOT.h / 2) / SHOT.f, y = v * c + s, z = c - v * s;
      return [Math.atan2(u, z), y / hypot(u, z)];
    },
    m = (a + b) / 2;
  return new T.Vector4(way(x, m)[0], Math.abs(way(x + w, m)[0] - way(x, m)[0]), way(x, a)[1], way(x, b)[1]);
};
// The inner rail is a low one where the picture shows it.
const back = (x, z) => 1 - 0.5 * smooth(-17.5, -20, z) * smooth(-9, -4, x) * smooth(22, 16, x);
const low = (x, z) => 1 - 0.42 * smooth(-21, -18, z) * smooth(-6.5, -8.5, z) * smooth(20, 15, x);

export function makeTrack({ mist }) {
  const root = new T.Group(),
    U = {
      uGrain: { value: grainPicture() },
      uTime: { value: 0 },
      uCast: { value: Array.from({ length: 6 }, () => new T.Vector4()) },
      uCast2: { value: Array.from({ length: 6 }, () => new T.Vector4()) },
      uPool: { value: POOLS.map(([x, w, a, b]) => mirrorAt(x, w, a, b)) },
      uPoolW: { value: POOLS.map((p) => (p[4] > 0 ? min(1.2, p[4] * 1.35) : p[4])) },
      uPink: { value: new T.Vector4() },
      uBoost: { value: Array.from({ length: 3 }, () => new T.Vector4()) },
      uLit: { value: V(0, 0, 0) },
    },
    add = (m, cast, receive = true) => {
      m.castShadow = cast;
      m.receiveShadow = receive;
      root.add(m);
      return m;
    };
  add(new T.Mesh(roadMesh(), roadCoat(mist, U)), false);

  // ---- rails
  const orange = plastic(mist),
    rails = new Sheet(),
    frame = (c, i, side) => {
      const [x, z] = c.points[i % c.n],
        [nx, nz] = c.normal[i % c.n];
      return { at: V(x, top(x, z), z), side: V(-nx * side, 0, -nz * side), up: V(0, side < 0 ? low(x, z) : back(x, z), 0), run: c.run[i] };
    };
  for (const [c, side] of [[outer.rail, 1], [inner.rail, -1]]) {
    const f = Array.from({ length: c.n + 1 }, (_, i) => frame(c, i, side));
    rails.pull(RAIL, f, { flip: side < 0 });
  }
  add(new T.Mesh(rails.geometry(), orange), true);

  // ---- clips: at the ones in the picture first, then all the way around
  const clips = [],
    clip = (c, side, x, z, long = 0.62) => {
      const o = nearest(c, side, x, z),
        k = side < 0 ? low(o.x, o.z) : back(o.x, o.z),
        p = V(o.x - o.nx * 0.275, top(o.x, o.z) + 0.41 * k, o.z - o.nz * 0.275);
      clips.push(new T.Matrix4().compose(p, new T.Quaternion().setFromEuler(new T.Euler(0, atan2(o.tx, o.tz), 0)), V(1, k * 0.93, long)));
      return o.run;
    },
    round = (c, side, taken) => {
      for (let run = c.long / 40; run < c.long; run += 7.5) {
        if (taken.some((t) => abs(t - run) < 5)) continue;
        const i = c.run.findIndex((r) => r > run) - 1;
        if (c.points[i][1] < -17 && abs(c.points[i][0]) < 16) continue; // the picture has none back there
        clip(c, side, ...c.points[i]);
      }
    };
  round(outer, 1, [clip(outer, 1, -2.98, -5.95, 0.66), clip(outer, 1, -8.55, -14.9, 0.8), clip(outer, 1, -13.6, -19.3)]);
  round(inner.rail, -1, [clip(inner.rail, -1, 6.95, -10.0, 0.75)]);
  const saddle = add(new T.InstancedMesh(rounded(0.71, 0.93, 1, 0.09, 2), orange, clips.length), false);
  clips.forEach((m, i) => saddle.setMatrixAt(i, m));

  // ---- far away
  const far = farTrack(ray),
    farSkin = plastic((s) => (s.uniforms, ctxMist(s, 0.55)), { far: true });
  add(new T.Mesh(far.sheet.geometry(), farSkin), false, false);

  // ---- what carries it
  const posts = far.posts.map((p) => [p.at, p.w, p.turn, 26]);
  for (let i = 0; i < pairs.length; i += 1) {
    const [a, b] = pairs[i],
      x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2;
    if ((z > -2 || x > 17) && !posts.some((p) => p[4] && hypot(p[0].x - x, p[0].z - z) < 13)) posts.push([V(x, top(x, z) - 0.75, z), 3.4, atan2(b[0] - a[0], b[1] - a[1]), 26, true]);
  }
  const legs = add(new T.InstancedMesh(pillar(), stone((s) => ctxMist(s, 0.22)), posts.length), false);
  posts.forEach(([p, w, turn, h], i) => legs.setMatrixAt(i, new T.Matrix4().compose(p, new T.Quaternion().setFromEuler(new T.Euler(0, turn, 0)), V(w, h, w))));

  // ---- boosters: drums beside the rail, turning fast
  const LONG = 1.75,
    g = drum(LONG),
    spins = [],
    aim = (from, to) => {
      const x = to.clone().sub(from).normalize(),
        y = V(0, 1, 0).addScaledVector(x, -x.y).normalize();
      return new T.Matrix4().makeBasis(x, y, V().crossVectors(x, y)).setPosition(from);
    };
  spins.push(aim(ray(56, 756, 7.9), ray(216, 730, 9.2)), aim(ray(-54, 640, 11.2), ray(98, 628, 12.5)));
  const boosts = [{ x: -0.5, z: -9.5, dx: 0.42, dz: 0.91 }];
  for (const [x, z] of [[4, 20], [35, 5]]) {
    const o = nearest(outer, 1, x, z),
      d = V(o.tx, 0, o.tz),
      out = V(-o.nx, 0, -o.nz);
    for (const k of [-2, 0, 2]) {
      const m = V(o.x, 0, o.z).addScaledVector(d, k).addScaledVector(out, 1.5);
      m.y = top(o.x, o.z) + 0.95;
      spins.push(aim(m.clone().addScaledVector(d, 0.87), m.clone().addScaledVector(d, -0.87)).scale(V(1, 1, 1)));
    }
    boosts.push({ x: o.x + o.nx * 5.4, z: o.z + o.nz * 5.4, dx: d.x, dz: d.z });
  }
  boosts.forEach((b, i) => U.uBoost.value[i].set(b.x, b.z, b.dx, b.dz));
  const rollers = add(new T.InstancedMesh(g, steel(mist, { uTime: U.uTime }, g), spins.length), true);
  spins.forEach((m, i) => rollers.setMatrixAt(i, m));

  // ---- the way he may go
  const P = {},
    Q = {},
    SIDE = 1.05,
    push = { t: 0, x: 0, z: 0, wait: 0 };
  let moved = false;
  function guard(me, dt, c, side, o) {
    nearest(c, side, me.x, me.z, o);
    if (o.s >= SIDE) return;
    const lip = top(o.x, o.z) + 0.8,
      over = me.air && me.y > lip + (me.vy > 0 ? 0 : 0.25);
    let v = me.vx * o.nx + me.vz * o.nz;
    // Whoever is lost out there for too long is set down on the road.
    o.lost = o.s < 0 ? (o.lost ?? 0) + dt : 0;
    if (o.lost > 0.75) {
      Object.assign(me, { x: o.x + o.nx * 1.6, z: o.z + o.nz * 1.6, y: lip + 0.6, vx: o.nx * 3, vz: o.nz * 3, vy: 0, air: true });
      o.lost = 0;
      return;
    }
    if (over) {
      if (o.s > 0.7) return;
      // Over the rail: a soft hand turns him around.
      if (o.s < -0.2 || v > 0) v += (6 + 14 * o.lost - v) * min(1, dt * 9);
      else v += 20 * dt;
      if (o.s < -2.4) {
        me.x += o.nx * (-2.4 - o.s);
        me.z += o.nz * (-2.4 - o.s);
        v = max(v, 4);
      }
    } else if (o.s < 0.45 && o.s < 0.45 - (me.air ? 0 : 0.4)) {
      // Came down on the rail or behind it: one hop back in.
      me.air = true;
      me.late = 1;
      me.y = max(me.y, lip + 0.26);
      me.vy = 7.5;
      v = max(v, 6.5);
    } else {
      const k = min(1, dt * 16) * (SIDE - o.s);
      me.x += o.nx * k;
      me.z += o.nz * k;
      if (v < 0) v = min(4.5, -v * 0.4);
    }
    const add_ = v - (me.vx * o.nx + me.vz * o.nz);
    me.vx += o.nx * add_;
    me.vz += o.nz * add_;
  }
  function hold(me, dt) {
    if (!(dt > 0)) return;
    const v = hypot(me.vx, me.vz);
    moved = v > 1 || (moved && v > 0.05);
    // Boosters: a kick, and a push that lasts.
    push.wait = max(0, push.wait - dt);
    boosts.forEach((b, i) => {
      const x = me.x - b.x,
        z = me.z - b.z,
        al = x * b.dx + z * b.dz,
        ac = -x * b.dz + z * b.dx,
        lit = moved && abs(al) < 26 && abs(ac) < 14 ? 1 : 0,
        k = ['x', 'y', 'z'][i];
      U.uLit.value[k] += (lit - U.uLit.value[k]) * min(1, dt * 3);
      if (push.wait > 0 || abs(al) > 2.6 || abs(ac) > 5.5 || v < 2.5) return;
      const s = me.vx * b.dx + me.vz * b.dz < 0 ? -1 : 1;
      Object.assign(push, { t: 0.9, x: b.dx * s, z: b.dz * s, wait: 1.6 });
      me.vx += push.x * 9;
      me.vz += push.z * 9;
      me.flare = 1;
    });
    if (push.t > 0) {
      push.t -= dt;
      const w = hypot(me.vx, me.vz) || 1;
      if (w < 29) {
        // Straight on at first, then wherever he steers.
        const k = push.t > 0.6 ? 0 : 0.7;
        me.vx += (push.x * (1 - k) + (me.vx / w) * k) * 62 * dt;
        me.vz += (push.z * (1 - k) + (me.vz / w) * k) * 62 * dt;
      }
    }
    guard(me, dt, outer, 1, P);
    guard(me, dt, inner, -1, Q);
  }

  return {
    root,
    // Oval shadows on the road, set anew every frame: { x, y, z, rx, rz, turn, dark }, at most six.
    // `tall` (optional) lets the thing mirror itself in the road that far towards the eye.
    cast(list = []) {
      for (let i = 0; i < 6; i++) {
        const o = list[i];
        if (!o) {
          U.uCast2.value[i].set(0, 0, 0, 0);
          continue;
        }
        U.uCast.value[i].set(o.x, o.z, max(0.05, o.rx), max(0.05, o.rz));
        U.uCast2.value[i].set(o.turn ?? 0, o.dark ?? 0.9, o.y ?? 0, o.tall ?? 0);
      }
    },
    glow: (x, y, z, k) => U.uPink.value.set(x, y, z, k),
    hold,
    boosts,
    steps: [(x, z) => (x > 16 || z > 8 ? (rise(x, z) > 0 ? top(x, z) : null) : null)],
    limit: { x: 9, z: -2, r: 39 },
    update(dt, time, calm) {
      U.uTime.value = calm ? time * 0.15 : time;
    },
    quality(level) {
      farSkin.envMapIntensity = level === 'light' ? 0.4 : 0.55;
    },
  };
}
