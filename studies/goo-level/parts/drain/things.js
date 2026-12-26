// Pictures of the two hidden rooms: grate, bubble and loose sponges of the drain; door, shields, locks, press, spray, cage and hatch of the pump
// room; Cobra's puddles, Guzzler's burps and his suction. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
//   acidSign(ctx, partId, matrix, size)     THE sign for acid, the same on machine, channel and tank: a fat drop over a wave, on a round amber plate, looking to +z
//   inner(ctx, id)                          a room nobody sees from outside: { show(on) } hides everything of that part, however near he is

import { HOLE } from './play.js';
import * as T from 'three';
import { lathe, many, pose } from '../../view/shapes/rooms.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { max, PI, sin, cos, min, hypot, exp } = Math;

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
