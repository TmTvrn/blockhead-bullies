// Pictures of the two hidden rooms: grate, bubble and loose sponges of the drain; door, shields, locks, press, spray, cage and hatch of the pump
// room; Cobra's puddles, Guzzler's burps and his suction. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
//   acidSign(ctx, partId, matrix, size)     THE sign for acid, the same on machine, channel and tank: a fat drop over a wave, on a round amber plate, looking to +z
//   inner(ctx, id)                          a room nobody sees from outside: { show(on) } hides everything of that part, however near he is
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PIT, HOLE } from '../../parts/drain.js';
import { ROOM as PUMP } from '../../parts/pump.js';
const { sin, cos, PI, min, max, abs, hypot, atan2, exp } = Math,
  TAU = PI * 2,
  M = new T.Matrix4(),
  P = new T.Vector3(),
  Q = new T.Quaternion(),
  S = new T.Vector3(),
  E = new T.Euler(),
  UP = new T.Vector3(0, 1, 0),
  D = new T.Vector3();
const pose = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));
export const inner = (ctx, id) => {
  let box = null;
  return {
    show(on) {
      const g = ctx.groups[id];
      if (!g?.parent) return;
      if (!box) {
        box = new T.Group();
        box.name = id + '-inside';
        ctx.scene.add(box);
        box.add(g);
      }
      box.visible = on;
    },
  };
};
export function many(ctx, id, parts, n) {
  const by = {};
  for (const p of parts) {
    const g = new T.BufferGeometry(),
      c = p.geometry.attributes.position.count;
    for (const a of ['position', 'normal']) g.setAttribute(a, p.geometry.attributes[a]);
    g.setAttribute('edge', p.geometry.attributes.edge ?? new T.Float32BufferAttribute(new Float32Array(c), 1));
    g.setIndex(p.geometry.index ?? [...Array(c).keys()]);
    (by[p.kind] ??= []).push(g);
  }
  const all = Object.entries(by).map(([kind, l]) => {
    const m = new T.InstancedMesh(l.length > 1 ? mergeGeometries(l) : l[0], ctx.mats[kind], n);
    m.name = kind;
    m.count = 0;
    m.castShadow = !['clear', 'lamp', 'slime'].includes(kind);
    m.receiveShadow = kind !== 'slime';
    if (kind === 'clear') m.renderOrder = 2;
    m.frustumCulled = false;
    ctx.group(id).add(m);
    return m;
  });
  return {
    all,
    put(i, m) {
      for (const a of all) a.setMatrixAt(i, m);
    },
    show(c) {
      for (const a of all) {
        a.count = c;
        a.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
const lathe = (K, kind, line, n = 40, at) => {
  const b = new K.Board();
  b.turned(line, n, at ? { at } : {});
  return b.take(kind);
};
const disc = (r, n = 40) => Array.from({ length: n }, (_, i) => [sin((-i * TAU) / n) * r, cos((-i * TAU) / n) * r]);
// ---- the sign
const signParts = (K) => {
  const b = new K.Board(),
    out = [],
    drop = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU,
      s = sin(a),
      c = cos(a),
      r = 0.27;
    const k = c > 0 ? 1 + 0.75 * c ** 6 : 1;
    drop.push([-s * r * (c > 0.3 ? 1 - 0.75 * ((c - 0.3) / 0.7) ** 1.3 : 1), c * r * k + 0.1]);
  }
  b.plate(disc(1), 0, 0.09, { bevel: 0.03 });
  out.push(b.take('black'));
  b.plate(disc(0.88), 0.09, 0.115, { bevel: 0.012 });
  out.push(b.take('amber'));
  b.plate(drop, 0.112, 0.15, { bevel: 0.015 });
  for (const y of [-0.38, -0.6]) {
    const top = [],
      low = [];
    for (let i = 0; i <= 18; i++) {
      const x = -0.56 + (i / 18) * 1.12,
        k = y < -0.5 ? 0.74 : 1;
      top.push([x * k, y + 0.05 * sin((i / 18) * TAU * 2) + 0.045]);
      low.push([x * k, y + 0.05 * sin((i / 18) * TAU * 2) - 0.045]);
    }
    b.plate([...low, ...top.reverse()], 0.112, 0.15, { bevel: 0.01 });
  }
  out.push(b.take('black'));
  return out;
};
export const acidSign = (ctx, id, m, size = 0.8) =>
  ctx.still(
    id,
    (ctx.signParts ??= signParts(ctx.shape)),
    m.clone().multiply(new T.Matrix4().makeScale(size, size, size)),
  );

// ---------------------------------------------------------------- the drain
// Two half lids of bars on hinges. Every wring bends them a bit more, the third one lets them hang.
export const grate = (ctx, t) => {
  const K = ctx.shape,
    halves = [-1, 1].map((s) => {
      const b = new K.Board(),
        r = HOLE.r + 0.05,
        out = [];
      for (let i = 0; i < 5; i++) {
        const x = 0.22 + i * 0.42,
          l = Math.sqrt(max(0, r * r - x * x));
        b.box(s * (x - r), -0.09, 0, 0.17, 0.18, l * 2, { bevel: 0.035 });
      }
      out.push(b.take('steel'));
      const rim = Array.from({ length: 13 }, (_, i) => {
        const a = (i / 12) * PI;
        return [s * (sin(a) * (r - 0.1) - r), -0.1, cos(a) * (r - 0.1)];
      });
      b.hose(rim, 0.13, 10, {});
      out.push(b.take('black'));
      const g = ctx.moving(t.partId, out);
      g.position.set(t.at.x + s * r, t.at.y, t.at.z);
      return [s, g];
    });
  return {
    tick(_, time) {
      const bend = t.n * 0.05 + t.shake * 0.05 * sin(time * 46),
        u = t.open,
        a = u ? 1.62 * (u < 1 ? 1 - cos(u * PI * 0.5) : 1) + (u < 1 ? 0 : 0) : bend;
      for (const [s, g] of halves) g.rotation.z = s * a;
    },
  };
};
export const bubble = (ctx, t) => {
  const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.FrontSide,
      uniforms: { t: { value: 0 }, k: { value: 1 } },
      vertexShader:
        'varying vec3 n,v,p;uniform float t;void main(){p=position;vec3 q=position*(1.+.03*sin(position.y*4.+t*3.)+.025*sin(position.x*5.-t*2.3));vec4 m=modelViewMatrix*vec4(q,1.);v=-m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',
      fragmentShader: `varying vec3 n,v,p;uniform float t,k;void main(){vec3 N=normalize(n),V=normalize(v);float s=1.-max(dot(N,V),0.),f=pow(s,2.4);vec3 film=.5+.5*cos(6.283*(vec3(.0,.33,.67)+s*1.3+.25*sin(p.y*2.+t*.7)+.15*sin(p.x*3.-t)));vec3 c=mix(vec3(.72,1.,.25),film,.45)*f*1.25;float g=smoothstep(.93,.985,dot(N,normalize(vec3(-.45,.65,.6))))+.45*smoothstep(.965,.99,dot(N,normalize(vec3(.5,-.55,.65))));gl_FragColor=vec4((c+g)*k,(f*.75+g+.06)*k);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
    m = new T.Mesh(new T.SphereGeometry(1.5, 40, 28), mat);
  m.renderOrder = 4;
  ctx.group('bubble').add(m);
  ctx.groups.bubble.userData.always = true;
  // The ring it grows from: a nozzle in the floor that breathes little bubbles, so that one sees from far that here something goes up.
  const K = ctx.shape,
    at = t.at;
  ctx.still(
    t.partId,
    [
      lathe(
        K,
        'violet',
        [
          [1.75, 0],
          [1.75, 0.1, 1],
          [1.62, 0.17, 1],
          [1.4, 0.17, 0.8],
          [1.3, 0.03, 0.4],
          [0.3, 0.02],
        ],
        48,
      ),
      lathe(
        K,
        'amber',
        [
          [1.52, 0.172],
          [1.52, 0.19],
          [1.46, 0.19],
          [1.46, 0.172],
        ].map(([r, y]) => [r, y]),
        48,
      ),
    ],
    K.at(at.x, at.y, at.z),
  );
  const small = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), mat, 12);
  small.frustumCulled = false;
  small.renderOrder = 4;
  ctx.group(t.partId).add(small);
  return {
    tick(_, time) {
      mat.uniforms.t.value = time;
      const s = t.solid,
        k = t.size,
        on = s.on ? 1 : 0;
      m.visible = k > 0.03;
      const sit = t.wait > 0 ? 0.07 : 0;
      m.position.set(s.x, s.top + 1.02 - sit, s.z);
      m.scale.set(k * (1 + sit), k * (0.97 - sit), k * (1 + sit));
      void on;
      for (let i = 0; i < 12; i++) {
        const u = (time * 0.16 + i / 12) % 1,
          a = i * 2.4,
          r = 0.4 + (i % 4) * 0.4;
        small.setMatrixAt(
          i,
          pose(
            at.x + sin(a + time * 0.5) * r,
            at.y + 0.2 + u * 7.5,
            at.z + cos(a + time * 0.4) * r,
            0,
            0,
            0,
            0.05 + 0.07 * (i % 3) * (1 - u) + 0.03,
          ),
        );
      }
      small.instanceMatrix.needsUpdate = true;
    },
  };
};
export const blocks = (ctx, t) => {
  const K = ctx.shape,
    parts = [
      K.soft(
        'foam',
        'block',
        (x, y, z) =>
          K.brick(x, y, z, 0, 0.48, 0, 1.0, 0.94, 1.0, 0.2) +
          0.09 * (K.noise(x * 2.3 + 4, y * 2.3, z * 2.3) - 0.5) +
          0.035 * K.noise(x * 7, y * 7, z * 7),
        [
          [-0.62, -0.1, -0.62],
          [0.62, 1.08, 0.62],
        ],
        0.07,
      ),
    ],
    coat = [
      K.soft(
        'slime',
        'coat',
        (x, y, z) => {
          const a =
            K.brick(x, y, z, 0, 0.48, 0, 1.06, 1.0, 1.06, 0.24) + 0.09 * (K.noise(x * 2.3 + 4, y * 2.3, z * 2.3) - 0.5);
          return max(a, -(y - 0.52 - 0.3 * (K.noise(x * 3.1 + 9, z * 3.1, 2) - 0.35)));
        },
        [
          [-0.66, 0, -0.66],
          [0.66, 1.14, 0.66],
        ],
        0.07,
      ),
    ];
  const dry = many(ctx, t.partId, parts, 8),
    wet = many(ctx, t.partId, coat, 8);
  return {
    tick(_, time) {
      let n = 0,
        w = 0;
      for (const b of t.list) {
        if (b.mode === 'eaten') continue;
        const jaw = b.mode === 'throat',
          q = b.squash,
          f = 1 + 0.16 * b.w + (b.pulled ? 0.05 * sin(time * 40 + b.i) : 0),
          sy = f * (1 - 0.45 * q),
          sx = f * (1 + 0.22 * q);
        const m = pose(
          b.x,
          b.y - (b.mode === 'held' ? 0.05 : 0) + (jaw ? 0.4 : 0),
          b.z,
          b.mode === 'air' || b.mode === 'flown' ? b.yaw : 0,
          b.yaw,
          0,
          sx,
          sy,
          sx,
        );
        dry.put(n++, m);
        if (b.w > 0.12) {
          const k = min(1, b.w * 1.3);
          wet.put(
            w++,
            pose(
              b.x,
              b.y + (1 - k) * 0.5 * sy,
              b.z,
              b.mode === 'flown' ? b.yaw : 0,
              b.yaw,
              0,
              sx * (0.94 + 0.06 * k),
              sy * (0.55 + 0.45 * k),
              sx * (0.94 + 0.06 * k),
            ),
          );
        }
      }
      dry.show(n);
      wet.show(w);
    },
  };
};
// The slinger's sponge when it lies about: a cube one can lift and stuff back into his spoon. A small ring breathes round it, so that hands find it.
export const spare = (ctx, t) => {
  const K = ctx.shape,
    c = t.cube,
    g = ctx.moving(t.partId, [
      K.soft(
        'foam',
        'cube',
        (x, y, z) =>
          K.brick(x, y, z, 0, 0.44, 0, 0.86, 0.86, 0.86, 0.17) +
          0.08 * (K.noise(x * 2.7 + 3, y * 2.7, z * 2.7) - 0.5) +
          0.035 * K.noise(x * 7, y * 7, z * 7),
        [
          [-0.54, -0.08, -0.54],
          [0.54, 0.96, 0.54],
        ],
        0.075,
      ),
    ]);
  g.position.set(c.x, c.y, c.z);
  return {
    tick(_, time) {
      g.visible = c.on;
      if (!c.on) return;
      const q = c.squash,
        b = c.age > 0.6 ? 0.03 * sin(time * 4) : 0;
      g.position.set(c.x, c.y, c.z);
      g.rotation.y = c.yaw;
      g.scale.set(1 + 0.25 * q - b, 1 - 0.45 * q + b, 1 + 0.25 * q - b);
    },
  };
};
export const duck = (ctx, t) => {
  const K = ctx.shape,
    { ball, melt } = K,
    g = ctx.moving(t.partId, [
      K.soft(
        'foam',
        'duck',
        (x, y, z) => {
          let d = melt(hypot(x, (y - 0.8) * 1.25, z * 0.8) - 1.05, ball(x, y, z, 0.05, 2.0, 0.75, 0.66), 0.35);
          d = melt(d, hypot(x * 1.2, y - 1.25, z + 1.4) - 0.36, 0.4);
          return (
            max(d, -y) * 0.8 + 0.07 * (K.noise(x * 2.7, y * 2.7, z * 2.7) - 0.5) + 0.04 * K.noise(x * 6, y * 6, z * 6)
          );
        },
        [
          [-1.3, -0.05, -1.9],
          [1.3, 2.8, 1.6],
        ],
        0.09,
      ),
      K.soft(
        'amber',
        'bill',
        (x, y, z) => hypot(x * 0.7, (y - 1.9) * 2.4, z - 1.55) - 0.36,
        [
          [-0.6, 1.6, 1.1],
          [0.6, 2.2, 2.0],
        ],
        0.06,
      ),
      K.own(
        'black',
        'eyes',
        mergeGeometries([-1, 1].map((s) => new T.SphereGeometry(0.1, 14, 10).translate(s * 0.4 + 0.05, 2.2, 1.24))),
      ),
    ]);
  g.position.set(t.at.x, t.at.y - 0.05, t.at.z);
  return {
    tick(_, time) {
      const q = t.wob * t.wob * sin((1 - t.wob) * 26 + 1.57) * 0.3;
      g.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5);
      g.rotation.set(0.04, 1.9, 0.12 + q * 0.3 + 0.01 * sin(time * 0.7));
    },
  };
};
// A hand wheel on a bent post. It turns when it is punched, and a little lamp says whether his tap runs.
export const pitvalve = (ctx, t) => {
  const K = ctx.shape,
    { x, y, z } = t.at,
    f = y - 1.3,
    b = new K.Board(),
    m = K.at(x, f, z, 0, t.yaw ?? 0, 0);
  b.hose(
    [
      [0, 0, -0.2],
      [0, 0.9, -0.2],
      [0, 1.22, -0.12],
      [0, 1.3, 0.12],
    ],
    0.16,
    16,
    {},
  );
  b.turned(
    [
      [0.5, 0],
      [0.48, 0.12, 1],
      [0.24, 0.18, 0.7],
      [0.17, 0.3],
    ],
    32,
    { at: K.at(0, 0, -0.2) },
  );
  ctx.still(t.partId, [b.take('violet')], m);
  const v = ctx.bring(t.partId, 'valve');
  v.root.position.set(x + sin(t.yaw ?? 0) * 0.1, y, z + cos(t.yaw ?? 0) * 0.1);
  v.root.rotation.y = t.yaw ?? 0;
  v.root.scale.setScalar(0.82);
  let a = 0,
    w = 0;
  return {
    tick(dt) {
      if (t.spun !== undefined) {
        if (t.spun < 0.05) w = 14;
        t.spun += dt;
      }
      w *= exp(-2.4 * dt);
      a += w * dt;
      if (v.nodes.wheel) v.nodes.wheel.rotation.z = a;
    },
  };
};
// ---------------------------------------------------------------- the pump room
export const rounddoor = (ctx, t) => {
  const K = ctx.shape,
    id = 'pumpout',
    { x, y, z } = t.at,
    side = K.at(x - 0.25, y + 1.75, z, 0, -PI / 2, 0),
    b = new K.Board();
  // frame: a thick violet ring with bolts, a black rubber lip, lamps left and right of it
  const ring = (r0, r1, w, kind) =>
    lathe(
      K,
      kind,
      [
        [r0, 0],
        [r1, 0, 0.3],
        [r1, w * 0.7, 1],
        [r1 - 0.08, w, 1],
        [r0 + 0.08, w, 1],
        [r0, w * 0.7, 0.6],
      ],
      64,
      K.at(0, 0, 0, PI / 2, 0, 0),
    );
  ctx.still(id, [ring(1.86, 2.5, 0.5, 'violet'), ring(1.74, 1.9, 0.62, 'black')], side);
  const nuts = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    K.screw(nuts, sin(a) * 2.2, cos(a) * 2.2, 0.5, 0.12, PI / 2, 0, 0);
  }
  ctx.still(id, nuts, side);
  // the door itself: a round lid with six arms and a wheel, hung on the north side
  const lid = [];
  b.plate(disc(1.82, 56), -0.16, 0.12, { bevel: 0.05 });
  lid.push(b.take('violet'));
  b.plate(disc(1.2, 40), 0.1, 0.2, { bevel: 0.05 });
  lid.push(b.take('lilac'));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    b.box(0, 1.35, 0.2, 0.2, 0.75, 0.12, { bevel: 0.04, at: K.at(0, 0, 0, 0, 0, a) });
  }
  lid.push(b.take('steel'));
  lid.push(
    lathe(
      K,
      'amber',
      [
        [0.42, 0],
        [0.56, 0.06, 1],
        [0.6, 0.12, 1],
        [0.56, 0.18, 1],
        [0.42, 0.2, 0.6],
        [0.36, 0.12],
      ],
      40,
      K.at(0, 0, 0.3, PI / 2, 0, 0),
    ),
  );
  b.box(0, 0, 0.34, 0.9, 0.1, 0.08, { bevel: 0.03 });
  b.box(0, 0, 0.34, 0.1, 0.9, 0.08, { bevel: 0.03 });
  lid.push(b.take('steel'));
  for (const p of lid) p.geometry.translate(1.95, 0, 0);
  const door = ctx.moving(id, lid),
    hinge = K.at(0, 0, 0);
  void hinge;
  door.position.set(x - 0.35, y + 1.75, z - 1.95);
  door.rotation.y = -PI / 2;
  const lamp = ctx.light(id, '#ffb24a', 0, [x - 1.6, y + 3.6, z], 9),
    eye = [-1, 1].map((s) => {
      const m = ctx.moving(id, [
        lathe(
          K,
          'lamp',
          [
            [0.2, 0],
            [0.19, 0.14, 0.4],
            [0.1, 0.24],
            [0, 0.26],
          ],
          24,
          K.at(0, 0, 0, 0, 0, PI / 2),
        ),
      ]);
      m.position.set(x - 0.6, y + 3.9, z + s * 2.2);
      return m;
    });
  return {
    tick(_, time) {
      const o = t.open;
      door.rotation.y = -PI / 2 - o * 1.95;
      const blink = t.want ? 1 : 0.25 + 0.75 * max(0, sin(time * 2.4));
      lamp.power = 10 + 26 * o;
      for (const m of eye) m.scale.setScalar(0.85 + 0.15 * blink);
    },
  };
};
export const hatch = (ctx, t) => {
  const K = ctx.shape,
    b = new K.Board(),
    id = 'pumpout',
    { x, y, z } = t.at,
    out = [];
  b.box(0, 1.6, 0, 0.3, 3.2, 3.6, { bevel: 0.07 });
  out.push(b.take('violet'));
  b.box(-0.16, 1.6, 0, 0.1, 2.4, 2.8, { bevel: 0.04 });
  out.push(b.take('lilac'));
  for (const s of [-1, 1]) b.box(-0.24, 0.8 + (s > 0 ? 1.6 : 0), 0, 0.1, 0.16, 3.2, { bevel: 0.03 });
  out.push(b.take('steel'));
  const g = ctx.moving(id, out);
  const c = new K.Board();
  for (const s of [-1, 1]) c.box(x - 0.15, y + 1.7, z + s * 2.05, 0.7, 3.9, 0.4, { bevel: 0.08 });
  c.box(x - 0.15, y + 3.65, z, 0.8, 0.5, 4.5, { bevel: 0.1 });
  ctx.still(id, [c.take('violet')]);
  return {
    tick() {
      const u = t.open * t.open * (3 - 2 * t.open);
      g.position.set(x - 0.15, y + 3.15 * u, z);
    },
  };
};
export const shield = (ctx, t) => {
  const K = ctx.shape,
    o = t.shield,
    id = t.partId,
    b = new K.Board();
  ctx.still(
    id,
    [
      lathe(
        K,
        'violet',
        [
          [0.62, 0],
          [0.62, 0.1, 1],
          [0.5, 0.2, 0.8],
          [0.24, 0.26, 0.5],
          [0.2, 0.42],
          [0, 0.42],
        ],
        32,
      ),
      lathe(
        K,
        'black',
        [
          [0.8, 0],
          [0.78, 0.03, 1],
          [0.6, 0.035],
        ],
        40,
      ),
    ],
    K.at(o.x, o.y, o.z),
  );
  const tick8 = new K.Board();
  for (let i = 0; i < 8; i++)
    tick8.box(0, 0.045, 0.71, 0.05, 0.02, 0.12, { bevel: 0.005, at: K.at(o.x, o.y, o.z, 0, (i * PI) / 4, 0) });
  ctx.still(id, [tick8.take('amber')]);
  // a round shield: a stout amber rim with steel spokes, and between them frosted glass, so that nobody is ever lost behind it. In a violet fork. Its edge points at a notch in the foot.
  const parts = [],
    glass = [
      lathe(
        K,
        'clear',
        [
          [0, 0.03],
          [0.8, 0.03],
          [0.8, -0.03],
          [0, -0.03],
        ].reverse(),
        48,
        K.at(0, 1.25, 0, PI / 2, 0, 0),
      ),
    ];
  for (const s of [-1, 1]) {
    b.hose(
      [
        [0, 0.36, 0],
        [s * 0.5, 0.42, 0],
        [s * 1.02, 0.7, 0],
        [s * 1.06, 1.25, 0],
      ],
      0.075,
      12,
      {},
    );
    b.box(s * 1.05, 1.25, 0, 0.16, 0.3, 0.3, { bevel: 0.05 });
  }
  parts.push(b.take('violet'));
  b.box(0, 1.25, 0.1, 0.34, 0.34, 0.06, { bevel: 0.03 });
  b.box(0, 1.25, -0.1, 0.34, 0.34, 0.06, { bevel: 0.03 });
  for (const s of [-1, 1])
    parts.push(
      lathe(
        K,
        'steel',
        [
          [0, 0.1],
          [0.2, 0.09, 0.4],
          [0.36, 0.04, 1],
          [0.36, 0],
        ].reverse(),
        32,
        K.at(0, 1.25, 0, (s * PI) / 2, 0, 0),
      ),
    );
  const hub = b.take('amber'),
    rim = lathe(
      K,
      'amber',
      [
        [0.78, -0.09],
        [0.93, -0.1, 0.8],
        [0.99, -0.05, 1],
        [0.99, 0.05, 1],
        [0.93, 0.1, 0.8],
        [0.78, 0.09],
        [0.76, 0, 0.6],
        [0.78, -0.09],
      ],
      48,
      K.at(0, 1.25, 0, PI / 2, 0, 0),
    );
  parts.push({
    kind: 'amber',
    geometry: mergeGeometries(
      [hub, rim].map((p) => {
        const q = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone();
        for (const a of Object.keys(q.attributes))
          if (!['position', 'normal', 'edge'].includes(a)) q.deleteAttribute(a);
        if (!q.attributes.edge)
          q.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(q.attributes.position.count), 1));
        return q;
      }),
    ),
  });
  for (let i = 0; i < 6; i++)
    b.box(0, 0.48, 0, 0.09, 0.66, 0.1, { bevel: 0.03, at: K.at(0, 1.25, 0, 0, 0, (i / 6) * TAU) });
  parts.push(b.take('steel'), ...glass);
  const g = ctx.moving(id, parts);
  g.position.set(o.x, o.y, o.z);
  return {
    tick(_, time) {
      g.rotation.y = o.turn;
      g.rotation.z = o.wob * 0.1 * sin(time * 38);
    },
  };
};
export const lock = (ctx, t) => {
  const K = ctx.shape,
    l = t.lock,
    id = t.partId,
    m = K.at(l.x, l.y, l.z, 0, l.yaw, 0); // looks to +z, towards the room
  const foot = lathe(
      K,
      'violet',
      [
        [1.0, 0],
        [1.0, 0.16, 1],
        [0.84, 0.3, 1],
        [0.74, 0.3, 0.6],
        [0.7, 0.12],
      ],
      48,
      K.at(0, 0, -0.4, PI / 2, 0, 0),
    ),
    cup = lathe(
      K,
      'dark',
      [
        [0.72, 0],
        [0.3, 0.05],
        [0, 0.06],
      ],
      32,
      K.at(0, 0, -0.32, PI / 2, 0, 0),
    );
  ctx.still(id, [foot, cup], m);
  const nuts = [];
  for (let i = 0; i < 6; i++)
    K.screw(nuts, sin((i * TAU) / 6 + 0.5) * 0.92, cos((i * TAU) / 6 + 0.5) * 0.92, -0.16, 0.09, PI / 2, 0, 0);
  ctx.still(id, nuts, m);
  {
    const n = new K.Board();
    for (let i = 0; i <= l.i; i++) n.box((i - l.i / 2) * 0.42, 1.42, -0.3, 0.24, 0.5, 0.14, { bevel: 0.05 });
    ctx.still(id, [n.take('amber')], m);
  } // one, two, three
  const b = new K.Board(),
    star = Array.from({ length: 16 }, (_, i) => {
      const a = -(i / 16) * TAU,
        r = i % 2 ? 0.34 : 0.52;
      return [sin(a) * r, cos(a) * r];
    });
  b.plate(star, -0.1, 0.12, { bevel: 0.04 });
  const wheel = ctx.moving(id, [b.take('amber')]),
    hot = ctx.moving(id, [
      lathe(
        K,
        'lamp',
        [
          [0.24, 0.1],
          [0.24, 0.17],
          [0.12, 0.22],
          [0, 0.23],
        ],
        28,
        K.at(0, 0, 0, PI / 2, 0, 0),
      ),
    ]),
    ok = ctx.moving(id, [
      lathe(
        K,
        'slime',
        [
          [0.24, 0.1],
          [0.24, 0.17],
          [0.12, 0.22],
          [0, 0.23],
        ],
        28,
        K.at(0, 0, 0, PI / 2, 0, 0),
      ),
    ]);
  for (const g of [wheel, hot, ok]) {
    g.position.set(l.x, l.y, l.z);
    g.rotation.y = l.yaw;
  }
  let open = 0;
  const next = () => t.boss.awake && !t.boss.over && t.boss.stage === l.i;
  return {
    tick(dt, time) {
      open += ((l.done ? 1 : 0) - open) * min(1, dt * 7);
      wheel.rotation.z = open * 2.4 + l.heat * time * 9 + l.knock * 0.2 * sin(time * 50);
      wheel.position.y = l.y - open * 0.1;
      const s = next() ? 1 + 0.18 * sin(time * 7) + l.heat * 0.7 : 0.7;
      hot.visible = !l.done;
      hot.scale.setScalar(s);
      ok.visible = l.done;
    },
  };
};
export const cage = (ctx, t) => {
  const K = ctx.shape,
    id = t.partId,
    { x, y, z } = t.at,
    b = new K.Board(),
    m = K.at(x, y, z);
  b.box(0, 0.06, 0, 1.7, 0.12, 1.6, { bevel: 0.04 });
  b.box(0, 1.9, 0, 1.7, 0.14, 1.6, { bevel: 0.05 });
  ctx.still(id, [b.take('violet')], m);
  for (const [a, c, n, dx, dz] of [
    [-0.78, -0.72, 6, 0.31, 0],
    [-0.78, -0.72, 5, 0, 0.36],
    [-0.78, 0.72, 6, 0.31, 0],
  ])
    for (let i = 0; i < n; i++)
      b.turned(
        [
          [0.045, 0.1],
          [0.045, 1.86],
        ],
        10,
        { at: K.at(a + i * dx, 0, c + i * dz) },
      );
  ctx.still(id, [b.take('steel')], m);
  // no lock: the door leans open a hand's breadth all the time
  for (let i = 0; i < 5; i++)
    b.turned(
      [
        [0.045, -0.86],
        [0.045, 0.86],
      ],
      10,
      { at: K.at(0, 0, 0.1 + i * 0.32) },
    );
  for (const s of [-1, 1]) b.box(0, s * 0.84, 0.74, 0.09, 0.09, 1.46, { bevel: 0.02 });
  const door = ctx.moving(id, [b.take('steel')]);
  door.position.set(x + 0.8, y + 0.98, z - 0.72);
  return {
    tick(_, time) {
      door.rotation.y = 0.16 + 0.02 * sin(time * 1.3) + t.open * 1.5;
    },
  };
};
// The press: behind glass three little ones stand in the way of a plate that never quite comes. A machine: no face on it.
export const press = (ctx, t) => {
  const K = ctx.shape,
    id = t.partId,
    { x, y, z } = t.at,
    m = K.at(x, y, z),
    b = new K.Board();
  const plate = [];
  b.box(0, 0, 0, 5.2, 0.5, 2.6, { bevel: 0.09 });
  plate.push(b.take('steel'));
  b.box(0, -0.3, 0, 4.8, 0.16, 2.3, { bevel: 0.06 });
  plate.push(b.take('black'));
  for (const s of [-1, 1])
    b.turned(
      [
        [0.34, 0.2],
        [0.34, 6],
      ],
      24,
      { at: K.at(s * 1.6, 0, 0) },
    );
  plate.push(b.take('steel'));
  b.box(0, 0.5, 1.1, 5.2, 0.4, 0.2, { bevel: 0.05 });
  plate.push(b.take('amber'));
  const top = ctx.moving(id, plate);
  const gate = ctx.moving(
    id,
    (() => {
      b.box(0, 1.45, 0, 5.6, 2.9, 0.08, { bevel: 0.03 });
      const g = b.take('clear');
      for (const s of [-1, 1]) b.box(0, 1.45 + s * 1.45, 0, 5.8, 0.18, 0.2, { bevel: 0.05 });
      return [g, b.take('steel')];
    })(),
  );
  const flow = ctx.slime.stream(id, {
      from: [x + 4.4, y + 8, z + 2.2],
      to: [x + 4.4, y + 2.2, z + 2.2],
      r: 0.2,
      on: true,
      ring: false,
    }),
    flow2 = ctx.slime.stream(id, {
      from: [x - 4.4, y + 8, z + 2.2],
      to: [x - 4.4, y + 2.2, z + 2.2],
      r: 0.2,
      on: true,
      ring: false,
    });
  void m;
  let rise = 0;
  return {
    tick(dt, time) {
      const off = ctx.L.flags.press === 'off';
      flow.on = flow2.on = !off;
      rise += ((off ? 1 : 0) - rise) * min(1, dt * 2);
      top.position.set(
        x,
        y + 4.0 - 0.75 * t.push * (1 - rise) + 1.4 * rise + (t.push > 0.97 && !off ? 0.03 * sin(time * 60) : 0),
        z + 0.2,
      );
      gate.position.set(x, y + 0.15 + 3.4 * rise, z + 1.7);
      gate.visible = rise < 0.97;
    },
  };
};
// His spray: where it will go (chevrons that run along the floor), and the stuff itself with drops at every bend.
export const spray = (ctx, t) => {
  const f = t.boss,
    R = f.extra.ray,
    K = ctx.shape,
    id = t.partId,
    y = PUMP.y,
    b = new K.Board();
  b.plate(
    [
      [-0.42, -0.2],
      [0, 0.12],
      [0.42, -0.2],
      [0.42, 0.02],
      [0, 0.36],
      [-0.42, 0.02],
    ],
    0,
    0.03,
    { bevel: 0.008, at: K.at(0, 0, 0, PI / 2, 0, 0) },
  );
  const arrows = many(ctx, id, [b.take('lamp')], 90);
  const tube = many(
      ctx,
      id,
      [
        K.skin(
          'slime',
          'jet',
          (u, v) => {
            const a = u * TAU,
              r = 0.3 + 0.05 * sin(v * TAU * 3) + 0.03 * sin(a * 3 + v * 20);
            return [sin(a) * r, cos(a) * r, v];
          },
          20,
          24,
          true,
        ),
      ],
      10,
    ),
    knot = many(ctx, id, [{ kind: 'slime', geometry: new T.SphereGeometry(0.42, 18, 12) }], 40),
    beads = Array.from({ length: 26 }, (_, i) => i * 1.618);
  const light = ctx.light(id, '#c8ff3a', 0, [f.x, y + 1.5, f.z + 4], 12);
  const lip = new T.Vector3();
  return {
    tick(_, time) {
      const x = f.extra,
        aim = x.aim,
        beam = x.beam,
        way = x.way ?? 0;
      let n = 0,
        s = 0,
        k = 0;
      light.power = beam * 60;
      light.at.set(f.x, y + 1.5, f.z + 4);
      // The way is always there, small and calm, as soon as he is awake. When he takes aim it fills up from his mouth on, big and quick.
      if (way > 0.02 && beam < 0.05) {
        let far = 0;
        const reach = aim * 60,
          step = 0.95,
          run = aim > 0.01 ? time * 5 : time * 1.2;
        for (let i = 0; i < R.n - 1 && n < 90; i++) {
          const a = R.p[i],
            c = R.p[i + 1],
            l = hypot(c.x - a.x, c.z - a.z),
            yaw = atan2(c.x - a.x, c.z - a.z),
            shift = (((run - far) % step) + step) % step;
          for (let d = shift; d < l && n < 90; d += step) {
            const hot = aim > 0.01 && far + d < reach;
            arrows.put(
              n++,
              pose(
                a.x + ((c.x - a.x) * d) / l,
                y + 0.03,
                a.z + ((c.z - a.z) * d) / l,
                0,
                yaw,
                0,
                hot ? 1.25 * (0.8 + 0.2 * sin(time * 20)) : 0.62 * way,
              ),
            );
          }
          far += l;
        }
      }
      if (beam > 0.02) {
        for (let i = 0; i < R.n - 1; i++) {
          const a = R.p[i],
            c = R.p[i + 1],
            l = hypot(c.x - a.x, c.z - a.z),
            yaw = atan2(c.x - a.x, c.z - a.z),
            w = beam * (0.95 + 0.12 * sin(time * 50 + i));
          if (l < 0.05) continue;
          const me = i ? null : ctx.crew?.bodyFor?.(f);
          if (me?.bubble) {
            me.bubble.getWorldPosition(lip);
            const lx = c.x - lip.x,
              ly = y + 1.15 - lip.y,
              lz = c.z - lip.z;
            tube.put(
              s++,
              pose(lip.x, lip.y, lip.z, atan2(-ly, lz), atan2(lx, hypot(ly, lz)), 0, w, w, hypot(lx, ly, lz)),
            );
          } else tube.put(s++, pose(a.x, y + 1.15, a.z, 0, yaw, time * 7, w, w, l));
          knot.put(k++, pose(c.x, y + 1.15, c.z, time * 5, i, 0, beam * (0.9 + 0.25 * sin(time * 37 + i * 2))));
          if (i === R.n - 2 || i > 0) {
            const q = i === R.n - 2 ? c : a;
            for (let j = 0; j < 9 && k < 40; j++) {
              const u = (time * 2.6 + beads[j + i]) % 1,
                an = beads[j * 2] * 5.1;
              knot.put(
                k++,
                pose(
                  q.x + sin(an) * u * 1.5,
                  y + 1.15 + u * (1.8 - (j % 3) * 0.5) - 3.2 * u * u,
                  q.z + cos(an) * u * 1.5,
                  0,
                  0,
                  0,
                  0.34 * (1 - u) * beam,
                ),
              );
            }
          }
        }
      }
      arrows.show(n);
      tube.show(s);
      knot.show(k);
    },
  };
};
// ---------------------------------------------------------------- foes' own stuff
// Cobra: the spit in the air and the two puddles.
export const spit = (ctx, t) => {
  const f = t.boss ?? t.foe ?? t.at,
    K = ctx.shape,
    id = t.partId,
    pud = many(
      ctx,
      id,
      [
        K.soft(
          'slime',
          'puddle',
          (x, y, z) => {
            const a = atan2(x, z),
              r = 0.92 + 0.1 * sin(a * 3 + 1) + 0.06 * sin(a * 5);
            return hypot(max(0, hypot(x, z) - r + 0.1), y * 1.0) - 0.09;
          },
          [
            [-1.2, -0.12, -1.2],
            [1.2, 0.14, 1.2],
          ],
          0.07,
        ),
      ],
      2,
    ),
    drops = many(ctx, id, [{ kind: 'slime', geometry: new T.SphereGeometry(1, 14, 10) }], 16);
  return {
    tick(_, time) {
      let n = 0,
        k = 0;
      for (const p of f.extra.puddles ?? []) {
        if (!(p.t < 2.8)) continue;
        const u = min(1, p.t / 0.18),
          v = p.t < 2.2 ? 1 : max(0, 1 - (p.t - 2.2) / 0.6),
          r = p.r * u * v;
        if (r > 0.03) pud.put(n++, pose(p.x, p.y + 0.02, p.z, 0, p.x, 0, r, 0.6 + 0.4 * v, r));
      }
      if (f.phase === 'strike' && f.age < 0.34) {
        const a = f.extra.aim,
          hx = f.x + sin(f.yaw) * 1.0,
          hz = f.z + cos(f.yaw) * 1.0;
        for (const s of [-1, 1])
          for (let i = 0; i < 7; i++) {
            const u = f.age / 0.3 - i * 0.07;
            if (u < 0 || u > 1) continue;
            const ox = cos(f.yaw) * s * 0.35 * (1 - u),
              oz = -sin(f.yaw) * s * 0.35 * (1 - u);
            drops.put(
              k++,
              pose(
                hx + (a.x - hx) * u + ox,
                f.y + 2.3 * (1 - u) + 2.4 * u * (1 - u),
                hz + (a.z - hz) * u + oz,
                0,
                f.yaw,
                0,
                0.17 - i * 0.015,
                0.17 - i * 0.015,
                0.3,
              ),
            );
          }
      }
      void time;
      pud.show(n);
      drops.show(k);
    },
  };
};
void exp;
void abs;
void UP;
void D;
void PIT;
export const skins = {}; // { <skin>: (shape, solid, ctx) => parts }, beats view/skins.js
