// Effects that happen once: a slash, sparks, chips, a puff, a slam on the floor, a blast, a thrown rocket ... Names and fields: README.md.
//   const { DO, tick } = makeOnce(fx, flares)      DO[name](fields)
import * as T from 'three';
import { TAU, cos, max, paint, random, rnd, sin, square } from './pool.js';
import { slashes } from './swish.js';
import { Rocket } from './rocket.js';
const UP = [0, 1, 0],
  P = new T.Vector3(),
  D = new T.Vector3(),
  X = new T.Vector3(),
  A = new T.Vector3(),
  B = new T.Vector3(),
  Q = new T.Quaternion(),
  V0 = new T.Vector3(),
  V1 = new T.Vector3(),
  aim = new T.Vector3(),
  Zed = new T.Vector3(0, 0, 1),
  gold = paint('#ffb21c'),
  white = paint('#fff4cf');

export function makeOnce(fx, { flash, ring, ray }) {
  const shots = [],
    emitted = { at: [0, 0, 0], r: 0.9 };
  let ns = 0;
  // The rocket that the bench throws.
  for (let i = 0; i < 4; i++) {
    const o = new T.Object3D();
    fx.root.add(o);
    shots.push({ o, h: new Rocket(fx, o, { r: 0.23, spin: 4 }), v: new T.Vector3(), age: 9, life: 1, blast: true });
  }
  const some = (n) => (fx.reduce ? Math.ceil(n * 0.5) : n);
  // Where and which way, from the caller's words. Leaves P, D, X.
  const read = (o) => {
    if (o.at) P.fromArray(o.at);
    else P.set(o.x ?? 0, o.y ?? 0, o.z ?? 0);
    D.fromArray(o.dir ?? UP);
    X.fromArray(o.axis ?? UP);
    if (o.on) {
      o.on.updateWorldMatrix(true, false);
      o.on.matrixWorld.decompose(V0, Q, V1);
      P.applyMatrix4(o.on.matrixWorld);
      D.applyQuaternion(Q);
      X.applyQuaternion(Q);
    }
    if (D.lengthSq() < 1e-9) D.set(0, 1, 0);
    D.normalize();
    X.normalize();
  };
  const slash = slashes(fx);
  const chips = (n, speed, dir, colors, size, spread = 1) => {
    for (let i = 0; i < n; i++) {
      V0.set(rnd(spread), rnd(spread), rnd(spread));
      if (dir) V0.addScaledVector(dir, 0.9);
      const v = speed * (0.45 + 0.8 * random());
      fx.solids.fly(
        'flake',
        P.x + V0.x * 0.1,
        P.y + V0.y * 0.1,
        P.z + V0.z * 0.1,
        V0.x * v,
        V0.y * v + speed * 0.35,
        V0.z * v,
        size * (0.55 + 0.9 * random()),
        colors[i % colors.length],
        1.7,
      );
    }
  };
  const DO = {
    slash(o) {
      read(o);
      if (!o.dir) D.set(0, 0, 1).applyQuaternion(o.on ? Q : Q.identity());
      slash.add(P, X, D, o);
    },
    sparks(o) {
      read(o);
      fx.sparks.add(P.x, P.y, P.z, D, o.n ?? 14, o.speed ?? 5, o.spread ?? 0.5, o.life ?? 0.6);
    },
    chips(o) {
      read(o);
      chips(some(o.n ?? 8), o.speed ?? 4, o.dir ? D : null, o.colors ?? ['red'], o.size ?? 0.07);
    },
    puff(o) {
      read(o);
      const n = some(o.n ?? 4),
        r = o.r ?? 0.28,
        v = o.speed ?? 1.2,
        kind = o.kind ?? 'dust',
        turn = random() * TAU;
      for (let i = 0; i < n; i++) {
        const a = turn + (i / n) * TAU + rnd(0.4),
          k = v * (0.6 + 0.7 * random()),
          s = o.dir
            ? fx.puffs.add(
                P.x + rnd(r * 0.3),
                P.y + rnd(r * 0.3),
                P.z + rnd(r * 0.3),
                D.x * k * 2 + rnd(v * 0.4),
                D.y * k * 2 + rnd(v * 0.4),
                D.z * k * 2 + rnd(v * 0.4),
                r * (0.6 + 0.7 * random()),
                0.55 + 0.35 * random(),
                kind,
              )
            : fx.puffs.add(
                P.x + cos(a) * r * 0.4,
                P.y + r * 0.3,
                P.z + sin(a) * r * 0.4,
                cos(a) * k * 2,
                0.35 * v,
                sin(a) * k * 2,
                r * (0.6 + 0.7 * random()),
                0.5 + 0.35 * random(),
                kind,
              );
        s.grow = 0.9;
      }
    },
    clink(o) {
      read(o);
      const r = o.r ?? 0.5;
      flash(P.x, P.y, P.z, r * 0.85, 0.2, 6, 0.3, 0.35, white, gold);
      square(D, A, B);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + rnd(0.35);
        aim.copy(D).multiplyScalar(0.55).addScaledVector(A, cos(a)).addScaledVector(B, sin(a)).normalize();
        ray(P, aim, r * 0.55, r * (0.6 + 0.5 * random()), r * 0.05, 0.22);
      }
      ring(P, D, r * 1.25, r * 0.04, 0.24, 3);
      fx.sparks.add(P.x, P.y, P.z, D, 12, 5, 0.8, 0.4, 0.011);
    },
    oil(o) {
      read(o);
      const n = o.n ?? 1,
        s = o.size ?? 0.05;
      for (let i = 0; i < n; i++)
        fx.solids.fly(
          'drop',
          P.x + rnd(s),
          P.y,
          P.z + rnd(s),
          o.dir ? D.x * 1.5 + rnd(0.5) : 0,
          o.dir ? D.y * 1.5 + rnd(0.5) : 0,
          o.dir ? D.z * 1.5 + rnd(0.5) : 0,
          s * (0.7 + 0.6 * random()),
          '#0b090b',
          3,
        );
    },
    slam(o) {
      read(o);
      const r = o.r ?? 1.6,
        y = fx.ground(P.x, P.z),
        n = some(9);
      P.y = y;
      if (o.cracks !== false) fx.floor.add('cracks', P.x, P.z, r * 1.05, 1.3, y);
      fx.floor.add('dust', P.x, P.z, r * 1.45, 0.6, y);
      if (o.star !== false) {
        fx.floor.add('star', P.x, P.z, r * 0.95, 0.24, y);
        P.y = y + r * 0.06;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + rnd(0.25);
          D.set(cos(a), 0.55 + 0.5 * random(), sin(a)).normalize();
          ray(P, D, r * 0.42, r * (0.3 + 0.35 * random()), r * 0.019, 0.24);
        }
      }
      P.y = y + 0.05;
      ring(P, D.set(0, 1, 0), r * 1.15, r * 0.032, 0.36, 5);
      const t = random() * TAU;
      for (let i = 0; i < n; i++) {
        const a = t + (i / n) * TAU + rnd(0.2),
          c = cos(a),
          d = sin(a),
          k = r * (2.4 + 1.2 * random());
        fx.puffs.add(
          P.x + c * r * 0.35,
          y + r * 0.08,
          P.z + d * r * 0.35,
          c * k,
          0.5 + 0.5 * random(),
          d * k,
          r * (0.15 + 0.09 * random()),
          0.55 + 0.3 * random(),
          'dust',
        );
      }
      for (let i = 0; i < 7; i++) {
        const a = random() * TAU,
          k = 1.5 + 2 * random();
        fx.solids.fly(
          'flake',
          P.x + cos(a) * r * 0.3,
          y + 0.05,
          P.z + sin(a) * r * 0.3,
          cos(a) * k,
          2 + 2.2 * random(),
          sin(a) * k,
          0.028 + 0.03 * random(),
          i % 2 ? '#8b8580' : '#5a5552',
          1.1,
        );
      }
    },
    blast(o) {
      read(o);
      const r = o.r ?? 2,
        colors = o.colors ?? ['red', 'red', 'yellow', 'black'],
        y = fx.ground(P.x, P.z),
        low = P.y - y < r * 0.6;
      flash(P.x, P.y, P.z, r * 0.82, 0.17, 13, 0.55, P.distanceTo(fx.eye) * 0.5);
      ring(P, X.set(0.12, 1, 0.08).normalize(), r * 1.35, r * 0.03, 0.42, 5);
      if (low) {
        fx.floor.add('soot', P.x, P.z, r * 0.9, 2.6, y);
        fx.floor.add('dust', P.x, P.z, r * 1.5, 0.75, y);
      }
      const n = some(20);
      for (let i = 0; i < n; i++) {
        const h = 1 - ((i + 0.5) / n) * (low ? 1.15 : 2),
          k = Math.sqrt(max(0, 1 - h * h)),
          a = i * 2.4,
          v = r * (2.0 + 1.9 * random()),
          s = fx.puffs.add(
            P.x + cos(a) * k * r * 0.18,
            P.y + h * r * 0.18,
            P.z + sin(a) * k * r * 0.18,
            cos(a) * k * v,
            h * v,
            sin(a) * k * v,
            r * (0.21 + 0.13 * random()),
            0.8 + 0.55 * random(),
            i % 4 === 0 ? 'black' : i % 4 === 2 ? 'smoke' : 'soot',
            1.15,
          );
        s.drag = 4.4;
        s.lift = 0.9;
        s.grow = 0.55;
      }
      if (!fx.reduce)
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU + rnd(0.2);
          D.set(cos(a), 0.25 + 0.75 * random(), sin(a)).normalize();
          ray(P, D, r * 0.6, r * (0.6 + 0.6 * random()), r * 0.022, 0.26);
        }
      D.set(0, 1, 0);
      chips(some(22), r * 2.4, D, colors, 0.055 * Math.sqrt(r));
      for (let i = 0; i < some(9); i++) {
        const a = random() * TAU,
          v = r * (1.2 + 1.4 * random());
        fx.solids.fly(
          'nut',
          P.x,
          P.y,
          P.z,
          cos(a) * v,
          r * (1.4 + 1.6 * random()),
          sin(a) * v,
          0.022 + 0.022 * random(),
          i % 3 ? '#b9b4ae' : '#c79a4c',
          2,
        );
      }
      fx.sparks.add(P.x, P.y, P.z, D.set(0, 0.6, 0), 46, r * 4, 1.5, 0.75, 0.013);
    },
    rocket(o) {
      read(o);
      const s = shots[ns++ % shots.length];
      if (!o.dir) D.set(0, 0, 1);
      s.o.position.copy(P);
      s.o.quaternion.setFromUnitVectors(Zed, D);
      s.v.copy(D).multiplyScalar(o.speed ?? 8.6);
      s.h.r = o.r ?? 0.23;
      s.h.set = false;
      s.h.power = 1;
      s.age = 0;
      s.life = o.life ?? 2;
      s.blast = o.blast ?? true;
    },
  };
  function tick(dt) {
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      if (s.age >= s.life) continue;
      s.age += dt;
      s.o.position.addScaledVector(s.v, dt);
      s.h.tick(dt);
      if (s.age >= s.life && s.blast) {
        emitted.at[0] = s.o.position.x;
        emitted.at[1] = s.o.position.y;
        emitted.at[2] = s.o.position.z;
        DO.blast(emitted);
      }
    }
    slash.tick(dt);
  }
  return { DO, tick };
}
