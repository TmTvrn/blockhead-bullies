// Small hard things that fly, bounce and lie still for a moment: flakes of paint with a bare metal back, nuts, oil drops, and the cast stars of a dizzy head.
import * as T from 'three';
import { Board } from '../kit/solid.js';
import { Seat, TAU, abs, cos, exp, floor, max, min, paint, random, rnd, sin, smooth, square } from './pool.js';
const q = new T.Quaternion(),
  t = new T.Quaternion(),
  p = new T.Vector3(),
  s3 = new T.Vector3(),
  m = new T.Matrix4(),
  ax = new T.Vector3(),
  u = new T.Vector3(),
  v = new T.Vector3();
function flake() {
  // A broken shell of lacquer, bent, thin: painted front, steel back.
  const n = 7,
    r = [1, 0.72, 0.95, 0.6, 0.9, 1.05, 0.68],
    pos = [],
    col = [],
    ring = (z, k) =>
      r.map((R, i) => {
        const a = (i / n) * TAU,
          x = cos(a) * R * k,
          y = sin(a) * R * k * 0.72;
        return [x, y, z + 0.28 * x * x];
      }),
    F = ring(0.07, 0.86),
    M = ring(0, 1),
    B = ring(-0.07, 0.93);
  const tri = (a, b, c, k) => {
    pos.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) col.push(k);
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri([0, 0, 0.09], F[i], F[j], 0);
    tri(F[i], M[i], M[j], 1);
    tri(F[i], M[j], F[j], 1);
    tri(M[i], B[i], B[j], 2);
    tri(M[i], B[j], M[j], 2);
    tri([0, 0, -0.05], B[j], B[i], 2);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('part', new T.Float32BufferAttribute(col, 1));
  g.computeVertexNormals();
  return g;
}
const lift = (draw) => {
  const b = new Board();
  draw(b);
  return b.take('x', 'steel').geometry;
};
const nut = () =>
  lift((b) => {
    const c = (r, n, f = 0) =>
      Array.from({ length: n }, (_, i) => [r * cos(f + (i / n) * TAU), r * sin(f + (i / n) * TAU)]);
    b.plate(c(1, 6), -0.36, 0.36, { bevel: 0.12 }, [c(0.5, 12)]);
  });
const star = () =>
  lift((b) => {
    const l = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU + TAU / 4,
        r = i % 2 ? 0.47 : 1;
      return [r * cos(a), r * sin(a)];
    });
    b.plate(l, -0.17, 0.17, { bevel: 0.085 });
  });
export function makeSolids(fx) {
  const root = new T.Group(),
    kind = (g, mat, n) => {
      const o = new T.InstancedMesh(g, mat, n);
      o.instanceMatrix.setUsage(T.DynamicDrawUsage);
      o.setColorAt(0, paint('red'));
      o.instanceColor.setUsage(T.DynamicDrawUsage);
      o.frustumCulled = false;
      o.castShadow = true;
      o.count = 0;
      o.visible = false;
      root.add(o);
      return {
        o,
        list: Array.from({ length: n }, () => ({
          age: 9,
          life: 1,
          p: new T.Vector3(),
          v: new T.Vector3(),
          q: new T.Quaternion(),
          ax: new T.Vector3(1, 0, 0),
          w: 0,
          size: 0.05,
          c: paint('red'),
          rest: false,
        })),
        next: 0,
      };
    };
  const chip = new T.MeshPhysicalMaterial({
    roughness: 0.38,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
    side: T.DoubleSide,
  });
  // Behind the lacquer there is bare metal and along the break pale primer.
  chip.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float part;varying float vPart;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart=part;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPart;')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nif(vPart>1.5)diffuseColor.rgb=vec3(.42,.40,.38);else if(vPart>.5)diffuseColor.rgb=vec3(.72,.66,.58);',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor=step(1.5,vPart)*.9;',
      );
  };
  const K = {
      flake: kind(flake(), chip, 90),
      nut: kind(nut(), new T.MeshStandardMaterial({ metalness: 1, roughness: 0.32 }), 24),
      drop: kind(
        new T.SphereGeometry(1, 12, 9),
        new T.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }),
        12,
      ),
      star: kind(
        star(),
        new T.MeshPhysicalMaterial({ roughness: 0.35, metalness: 0.15, clearcoat: 0.7, clearcoatRoughness: 0.14 }),
        16,
      ),
    },
    kinds = Object.values(K);
  return {
    root,
    K,
    fly(what, x, y, z, vx, vy, vz, size, color, life = 1.6) {
      const k = K[what],
        s = k.list[k.next++ % k.list.length];
      s.age = 0;
      s.life = life * (0.75 + 0.5 * random());
      s.p.set(x, y, z);
      s.v.set(vx, vy, vz);
      s.q.set(rnd(), rnd(), rnd(), rnd()).normalize();
      s.ax.set(rnd(), rnd(), rnd()).normalize();
      s.w = 8 + 22 * random();
      s.size = size;
      s.c = paint(color);
      s.rest = false;
      s.what = what;
      return s;
    },
    start() {
      for (let i = 0; i < kinds.length; i++) kinds[i].o.count = 0;
    },
    show(k, x, y, z, turn, size, color) {
      const o = k.o;
      if (o.count >= k.list.length) return;
      const i = o.count++;
      m.compose(p.set(x, y, z), turn, typeof size === 'number' ? s3.setScalar(size) : size);
      o.setMatrixAt(i, m);
      o.setColorAt(i, color);
    },
    tick(dt) {
      for (let i = 0; i < kinds.length; i++) {
        const k = kinds[i],
          l = k.list;
        for (let j = 0; j < l.length; j++) {
          const s = l[j];
          s.age += dt;
          if (s.age >= s.life) continue;
          const drop = k === K.drop;
          if (!s.rest) {
            s.v.y -= 14 * dt;
            const a = exp(-dt * (k === K.flake ? 1.1 : 0.2));
            s.v.x *= a;
            s.v.z *= a;
            s.p.addScaledVector(s.v, dt);
            s.q.premultiply(t.setFromAxisAngle(s.ax, s.w * dt));
            const g = fx.ground(s.p.x, s.p.z) + s.size * (k === K.nut ? 0.36 : 0.16);
            if (s.p.y < g && s.v.y < 0) {
              if (drop) {
                fx.floor.add('oil', s.p.x, s.p.z, s.size * 3.2, 1.6);
                s.age = 9;
                continue;
              }
              s.p.y = g;
              s.v.y *= -0.36;
              s.v.x *= 0.6;
              s.v.z *= 0.6;
              s.w *= 0.5;
              if (s.v.y < 0.7) {
                s.rest = true;
                s.p.y = g;
              }
            }
          }
          // Whatever lies still lies flat.
          if (s.rest) {
            u.set(0, 0, 1).applyQuaternion(s.q);
            v.set(0, u.y < 0 ? -1 : 1, 0);
            s.q.premultiply(q.identity().slerp(t.setFromUnitVectors(u, v), min(1, dt * 16)));
          }
          const e = 1 - smooth(0.82, 1, s.age / s.life);
          if (drop) {
            const f = min(1.8, 1 + abs(s.v.y) * 0.12);
            ax.set(s.size / f ** 0.5, s.size * f, s.size / f ** 0.5);
            this.show(k, s.p.x, s.p.y, s.p.z, q.identity(), ax, s.c);
          } else this.show(k, s.p.x, s.p.y, s.p.z, s.q, s.size * e, s.c);
        }
      }
    },
    flush() {
      for (let i = 0; i < kinds.length; i++) {
        const o = kinds[i].o,
          n = o.count;
        o.visible = n > 0;
        if (n) {
          o.instanceMatrix.clearUpdateRanges();
          o.instanceMatrix.addUpdateRange(0, n * 16);
          o.instanceMatrix.needsUpdate = true;
          o.instanceColor.clearUpdateRanges();
          o.instanceColor.addUpdateRange(0, n * 3);
          o.instanceColor.needsUpdate = true;
        }
      }
    },
  };
}
// Cast yellow stars that circle over a dizzy head, each with a stroke behind it.
const e = new T.Euler();
export class Stars {
  constructor(fx, object, o) {
    Object.assign(this, { fx, power: 0, r: 0.8, size: 0.2, n: 4, ...o });
    this.seat = new Seat(object, { ...o, dir: [0, 1, 0] });
    this.a = random() * TAU;
    this.k = 0;
  }
  tick(dt) {
    const { fx, seat } = this;
    this.k += (this.power - this.k) * min(1, dt * 9);
    if (this.k < 0.01) return;
    seat.read();
    this.a += dt * (fx.reduce ? 1.4 : 4.4);
    const R = this.r * seat.k,
      k = this.k,
      wob = 0.16 * sin(this.a * 0.6);
    // The ring rocks like a hat that slips.
    ax.set(wob, 1, 0.13 * cos(this.a * 0.6)).normalize();
    square(ax, u, v);
    u.multiplyScalar(R);
    v.multiplyScalar(R);
    for (let i = 0; i < this.n; i++) {
      const a = -this.a - (i / this.n) * TAU,
        c = cos(a),
        d = sin(a),
        hop = 0.1 * R * sin(this.a * 2 + i * 1.9),
        size = this.size * seat.k * k * (i % 2 ? 0.8 : 1.05);
      p.copy(seat.p).addScaledVector(u, c).addScaledVector(v, d);
      const x = p.x,
        y = p.y + hop,
        z = p.z;
      q.setFromEuler(
        e.set(0.25 * sin(this.a * 1.7 + i), this.a * 1.1 + i * 1.7, 0.35 * sin(this.a * 1.3 + i * 2), 'YXZ'),
      );
      fx.solids.show(fx.solids.K.star, x, y, z, q, size, paint('gold'));
      if (!fx.reduce) {
        ax.copy(seat.p);
        ax.y += hop * 0.7;
        fx.strokes.arc(ax, u, v, a + 0.95, -0.72, size * 0.13, paint('cream'), 0.9 * k, 1, 0.5, i * 3.1 + 2, 0, 0, 0.7);
      }
    }
  }
}
