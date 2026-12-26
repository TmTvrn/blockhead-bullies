// Pictures of the things of part 6: the tank, its jets, the bursting seam, the exam on the lid with the great valve. Owner: D. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).

import { bolts, brass, lathe, many, rnd, spray, tube } from '../../view/shapes/melted.js';
import * as T from 'three';

const { PI, sin, cos, exp, min, max, abs } = Math;

// The diver's hatch: a round brass door on the glass of the tank, and he himself in a ball of glass that bobs on the slime behind the pane.
export const diverhatch = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    id = t.partId,
    S = spray(ctx),
    q = PI / 2,
    b = new K.Board(),
    at = K.at(t.at.x, t.at.y, t.at.z, 0, t.yaw, 0),
    out = [];
  b.turned(
    [
      [0.86, -0.42],
      [1.2, -0.42, 0.6],
      [1.22, -0.1, 1],
      [1.1, 0.04, 1],
      [0.9, 0.06, 0.8],
      [0.86, -0.3],
    ],
    40,
    { at: K.at(0, 0, 0, q, 0, 0) },
  );
  for (const y of [-0.4, 0.4]) b.box(-1.16, y, 0.06, 0.3, 0.24, 0.26, { bevel: 0.05 });
  ctx.still(
    id,
    [
      b.take('violet'),
      lathe(
        K,
        'dark',
        [
          [0, -0.25],
          [0.88, -0.25],
          [0.88, -0.2],
          [0, -0.2],
        ],
        28,
        K.at(0, 0, 0, q, 0, 0),
      ),
      ...bolts(
        K,
        Array.from({ length: 8 }, (_, i) => {
          const a = ((i + 0.5) / 8) * 2 * PI;
          return K.at(1.06 * sin(a), 1.06 * cos(a), 0.05, q, 0, 0);
        }),
        0.08,
      ),
    ],
    at,
  );
  b.turned(
    [
      [0, 0],
      [0.86, 0, 0.6],
      [0.92, 0.08, 1],
      [0.88, 0.17, 1],
      [0.6, 0.27, 0.5],
      [0, 0.32],
    ],
    40,
    { at: K.at(1.1, 0, 0, q, 0, 0) },
  );
  for (const y of [-0.4, 0.4]) b.box(0.22, y, 0.12, 0.6, 0.18, 0.14, { bevel: 0.04 });
  b.turned(
    [
      [0, 0.2],
      [0.14, 0.2],
      [0.14, 0.52, 1],
      [0, 0.55],
    ],
    18,
    { at: K.at(1.1, 0, 0, q, 0, 0) },
  );
  for (let i = 0; i < 3; i++)
    b.box(1.1, 0, 0.47, 0.98, 0.13, 0.12, {
      bevel: 0.05,
      at: K.at(1.1, 0, 0, 0, 0, (i * PI) / 3).multiply(K.at(-1.1, 0, 0)),
    });
  out.push(
    b.take('brass'),
    lathe(
      K,
      'amber',
      [
        [0.5, 0.17],
        [0.53, 0.3, 1],
        [0.6, 0.3, 1],
        [0.64, 0.17],
      ],
      36,
      K.at(1.1, 0, 0, q, 0, 0),
    ),
  );
  const hinge = ctx.moving(id, out);
  at.clone()
    .multiply(K.at(-1.1, 0, 0.02))
    .decompose(hinge.position, hinge.quaternion, hinge.scale);
  hinge.userData.y = t.yaw;
  b.turned(
    [
      [0.4, -0.9],
      [0.62, -0.84, 1],
      [0.62, -0.7, 1],
      [0.5, -0.62],
      [0.3, -0.72],
      [0, -0.74],
    ],
    26,
    {},
  );
  b.turned(
    [
      [0, 0.8],
      [0.26, 0.78, 1],
      [0.26, 0.92, 1],
      [0.1, 0.96],
      [0, 0.96],
    ],
    20,
    {},
  );
  b.hose(
    [
      [0.12, 0.92, 0],
      [0.1, 1.14, 0],
      [-0.1, 1.14, 0],
      [-0.12, 0.92, 0],
    ],
    0.045,
    8,
    { steps: 12 },
  );
  const bell = ctx.moving(id, [
      b.take('brass'),
      lathe(
        K,
        'clear',
        Array.from({ length: 17 }, (_, i) => {
          const a = -1.05 + (i / 16) * 2.35;
          return [0.86 * cos(a), 0.86 * sin(a) + 0.02];
        }),
        32,
      ),
    ]),
    l = ctx.light(id, '#ffc15a', 9, [t.at.x, t.at.y + 1.4, t.at.z], 7);
  let n = 0;
  return {
    tick(dt, time) {
      const o = t.open,
        wob = t.t > 0 ? 0.12 * exp(-t.t * 2.4) * sin(t.t * 17) : 0;
      hinge.rotation.set(0, hinge.userData.y - 1.95 * o - wob, 0);
      bell.visible = t.t < 0;
      bell.position.set(t.bell.x, t.bell.y, t.bell.z);
      bell.rotation.set(0.07 * sin(time * 1.4), t.bell.a, 0.09 * sin(time * 1.1));
      l.on = t.t < 0 ? 0.7 + 0.3 * sin(time * 2.4) : 1;
      const pull = o > 0.06 && t.t < 0,
        gush = t.t >= 0 && t.t < 1.1;
      if ((pull || gush) && (n -= dt) < 0) {
        n = pull ? 0.12 : 0.03;
        const sx = sin(t.yaw),
          sz = cos(t.yaw);
        S(
          t.at.x + sx * 0.3 + (pull ? 0.8 * sz : 0),
          t.at.y - 0.2,
          t.at.z + sz * 0.3 - (pull ? 0.8 * sx : 0),
          pull ? 2 : 5,
          {
            vx: sx * (pull ? 2 : 8),
            vz: sz * (pull ? 2 : 8),
            vy: 2,
            spread: pull ? 1 : 2.2,
            size: pull ? 0.1 : 0.22,
            life: 1,
          },
        );
      }
    },
  };
};

// The window cleaner's basket on its brass rail along the tank. It hangs low on two ropes until the last round is on.
export const gondola = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    id = t.partId,
    b = new K.Board(),
    D = PI / 180,
    X = 0,
    Z = -130,
    line = [],
    y0 = t.at.y - 0.95;
  for (let i = 0; i <= 14; i++) {
    const a = (-300 - (t.from - 6 + ((t.to - t.from + 12) * i) / 14)) * D;
    line.push([X + 10.9 * sin(a), y0, Z + 10.9 * cos(a)]);
    if (i % 3 === 1) b.box(0, y0, 10.5, 0.24, 0.24, 0.95, { bevel: 0.06, at: K.at(X, 0, Z, 0, a, 0) });
  }
  ctx.still(id, [tube(K, 'brass', line, 0.13, 10), b.take('violet')]);
  const arc = (r, span, y) =>
    Array.from({ length: 17 }, (_, i) => {
      const a = PI + (i / 16 - 0.5) * span;
      return [r * sin(a), y, r * cos(a)];
    });
  // The carriage: two wheels on the rail, a fork round the basket, and from its two ends a rope each.
  b.box(0, 0.02, -1.62, 1.7, 0.2, 0.42, { bevel: 0.06 });
  for (const x of [-0.62, 0.62])
    b.turned(
      [
        [0, -0.1],
        [0.2, -0.1, 0.8],
        [0.28, -0.1, 1],
        [0.17, 0, 0.3],
        [0.28, 0.1, 1],
        [0, 0.1],
      ],
      22,
      { at: K.at(x, 0.16, -1.8) },
    );
  const fork = arc(2.55, 3.5, 0.02),
    ends = [fork[0], fork[16]];
  for (const [x, , z] of ends)
    b.turned(
      [
        [0, -0.16],
        [0.17, -0.12, 1],
        [0.17, 0.12, 1],
        [0, 0.18],
      ],
      16,
      { at: K.at(x, 0.02, z) },
    );
  const car = ctx.moving(id, [b.take('violet'), tube(K, 'brass', fork, 0.1, 9)]),
    ropes = ends.map(() =>
      ctx.moving(id, [
        lathe(
          K,
          'steel',
          [
            [0.035, 0],
            [0.035, 1],
          ],
          6,
        ),
      ]),
    );
  const bow = arc(2.14, 2.7, 1.02);
  const g = ctx.moving(id, [
    tube(
      K,
      'brass',
      [
        [bow[0][0], 0, bow[0][2]],
        [bow[0][0], 0.8, bow[0][2]],
        ...bow,
        [bow[16][0], 0.8, bow[16][2]],
        [bow[16][0], 0, bow[16][2]],
      ],
      0.075,
      9,
    ),
    lathe(
      K,
      'amber',
      [
        [0, -1.12],
        [0.2, -1.08],
        [0.3, -0.9],
        [0.26, -0.6],
        [0, -0.6],
      ],
      18,
    ),
  ]);
  return {
    tick(dt, time) {
      const { x, z, top } = t.solid;
      g.position.set(x, top + (t.go ? 0.015 * sin(time * 38) : 0), z);
      g.rotation.y = car.rotation.y = t.a;
      car.position.set(x, y0, z);
      ropes.forEach((o, i) => {
        const [ex, , ez] = ends[i],
          c = cos(t.a),
          s = sin(t.a),
          y = top - 0.3;
        o.position.set(x + ex * c + ez * s, min(y, y0), z + ez * c - ex * s);
        o.scale.y = max(0.05, abs(y - y0));
      });
    },
  };
};

// Count Cobra's shower: warm water and soap bubbles out of his sponges.
export const shower = (ctx, t) => {
  const N = 46,
    id = t.partId;
  ctx.mats.soap ??= new T.ShaderMaterial({
    name: 'soap',
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec3 n,e;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec3 n,e;void main(){float d=max(0.,dot(normalize(n),normalize(e))),r=pow(1.-d,1.8),s=smoothstep(.9,.96,dot(normalize(n),normalize(vec3(-.35,.62,.7))));gl_FragColor=vec4(mix(vec3(.62,.88,1.),vec3(1.,.8,.95),r)*(.75+.5*r)+s,.22+.6*r+s);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const m = many(ctx, id, [{ kind: 'soap', geometry: new T.SphereGeometry(1, 9, 7) }], N),
    P = Array.from({ length: N }, (_, i) => ({
      u: rnd(i),
      a: rnd(i + 60) * 6.28,
      r: 0.75 * Math.sqrt(rnd(i + 120)),
      s: rnd(i + 180),
      up: i % 5 === 0,
    }));
  let k = 0;
  return {
    tick(dt, time) {
      k += ((t.on ? 1 : 0) - k) * min(1, dt * 5);
      if (k < 0.02) return m.show(0);
      let n = 0;
      for (const o of P) {
        o.u += dt * (o.up ? 0.45 : 2.3);
        if (o.u > 1) {
          if (!t.on) {
            o.u = 1;
            continue;
          }
          o.u -= 1;
        }
        const x = t.at.x + o.r * sin(o.a),
          z = t.at.z + o.r * cos(o.a);
        if (o.up) {
          const s = (0.1 + 0.17 * o.s) * min(1, o.u * 6) * k;
          m.set(n++, x + 0.5 * sin(time * 1.3 + o.a), t.at.y + 0.5 + 3 * o.u, z, s);
        } else {
          const s = (0.035 + 0.03 * o.s) * k;
          m.set(n++, x, t.at.y + 3 * (1 - o.u * o.u), z, s, s * 3.2, s);
        }
      }
      m.show(n);
      m.done();
    },
  };
};
