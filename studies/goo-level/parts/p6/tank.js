// The tank of part 6: a glass wall in three rings and the slime that rises in it.
import * as T from 'three';
import { bolts, face, lathe, many, rnd, smooth, spray } from '../../view/shapes/melted.js';

const { PI, sin, cos, max, hypot, min } = Math;

// The glass: a wall one can see the thickness of, in three rings.
function glassWall(ctx, m) {
  const id = 'p6';
  const { shape: K } = ctx;
  const R = 10;
  ctx.still(
    id,
    [
      lathe(
        K,
        'clear',
        [
          [R, 44],
          [R, 85.7],
        ],
        112,
      ),
      ...[56.2, 71.8].map((y) =>
        lathe(
          K,
          'clear',
          [
            [R, y - 0.12, 0.3],
            [R + 0.09, y - 0.08, 1],
            [R + 0.09, y + 0.08, 1],
            [R, y + 0.12, 0.3],
          ],
          112,
        ),
      ),
    ],
    m,
  );
}

// Foot, bands and posts.
function bandsAndPosts(ctx, m, bands) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const R = 10;
  const id = 'p6';
  b.turned(
    [
      [0, 20],
      [R + 0.8, 20],
      [R + 0.8, 41],
      [R + 1.4, 41.3, 1],
      [R + 1.5, 41.6, 1],
      [R + 1.5, 42.6, 1],
      [R + 1.35, 42.9, 1],
      [R + 0.5, 43.2],
      [R + 0.5, 44.4, 1],
      [R + 0.1, 44.6],
      [R - 0.5, 44.6],
      [0, 44.2],
    ],
    96,
    {},
  );
  const list = [];
  for (const y of bands) {
    b.turned(
      [
        [R - 0.02, y - 0.5],
        [R + 0.22, y - 0.46, 0.8],
        [R + 0.26, y - 0.34, 1],
        [R + 0.18, y - 0.26],
        [R + 0.18, y + 0.26],
        [R + 0.26, y + 0.34, 1],
        [R + 0.22, y + 0.46, 0.8],
        [R - 0.02, y + 0.5],
      ],
      96,
      {},
    );
    for (let i = 0; i < 32; i++) {
      const a = ((i + 0.5) / 32) * 2 * PI;
      list.push(K.at((R + 0.17) * sin(a), y, (R + 0.17) * cos(a), 0, a, 0).multiply(K.at(0, 0, 0, PI / 2, 0, 0)));
    }
  }
  ctx.still(id, [b.take('violet'), ...bolts(K, list, 0.13)], m);
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * 2 * PI;
    b.box(0, 64.4, R + 0.12, 0.34, 41, 0.26, { bevel: 0.08, at: K.at(0, 0, 0, 0, a, 0) });
  }
  ctx.still(id, [b.take('lilac')], m);
}

// The slime inside is one long column that is pushed up out of the foot as it rises.
function slimeColumn(ctx, t) {
  const R = 10;
  const { shape: K } = ctx;
  const id = 'p6';
  const X = t.at.x;
  const Z = t.at.z;
  const r = R + 0.03;
  const H = 48;
  const top = (x, z) => 0.16 * (K.noise(x * 0.5, 2, z * 0.5) - 0.5) + 0.22 * smooth((hypot(x, z) - r + 0.7) / 0.7);
  const col = face(
    K.skin(
      'slime',
      'column',
      (u, v) => {
        const a = u * 2 * PI;
        if (v < 0.72) {
          const y = -H * (1 - v / 0.72);
          return [r * sin(a), y + (v > 0.71 ? 0 : 0), r * cos(a)];
        }
        const q = r * (1 - (v - 0.72) / 0.28);
        const x = q * sin(a);
        const z = q * cos(a);
        return [x, top(x, z), z];
      },
      96,
      50,
      true,
    ),
    10 * 97 + 24,
    [1, 0, 0],
  );
  const slime = ctx.moving(id, [col]);
  slime.position.set(X, t.top, Z);
  return { slime, r };
}

// Bubbles climb between slime and glass.
function bubbles(ctx) {
  const id = 'p6';
  ctx.mats.bubble ??= new T.ShaderMaterial({
    name: 'bubble',
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 n,e;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 n,e;void main(){float f=1.-max(0.,dot(normalize(n),normalize(e))),r=smoothstep(.35,.95,f),s=smoothstep(.93,.97,dot(normalize(n),normalize(vec3(-.35,.62,.7)))),b=smoothstep(.80,.95,dot(normalize(n),normalize(vec3(.4,-.6,.6))));gl_FragColor=vec4(mix(vec3(.62,.95,.05),vec3(.97,1.,.62),max(r,s)),.12+.62*r+s+.35*b);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const N = 64;
  const bub = many(ctx, id, [{ kind: 'bubble', geometry: new T.SphereGeometry(1, 10, 7) }], N);
  const B = Array.from({ length: N }, (_, i) => ({
    a: rnd(i) * 2 * PI,
    u: rnd(i + 50),
    s: 0.14 + 0.6 * rnd(i + 99) ** 2,
    v: 0.9 + 1.3 * rnd(i + 7),
  }));
  return { bub, B };
}

// One lamp per band and side: lit when the slime has passed it.
function levelLamps(ctx) {
  const id = 'p6';
  const { shape: K } = ctx;
  const lamps = many(
    ctx,
    id,
    [
      lathe(
        K,
        'amber',
        [
          [0, 0.05],
          [0.27, 0.05],
          [0.25, 0.2],
          [0.12, 0.28],
          [0, 0.29],
        ],
        16,
      ),
    ],
    30,
  );
  return lamps;
}

function lampSockets(ctx, t, bands, lamps) {
  const { shape: K } = ctx;
  const X = t.at.x;
  const R = 10;
  const Z = t.at.z;
  const id = 'p6';
  bands.forEach((y, i) => {
    if (i < 1) return;
    for (let j = 0; j < 6; j++) {
      const a = ((j + 0.75) / 6) * 2 * PI;
      const at = K.at(X + (R + 0.2) * sin(a), y + 0.02, Z + (R + 0.2) * cos(a), 0, a, 0).multiply(
        K.at(0, 0, 0, PI / 2, 0, 0),
      );
      ctx.still(
        id,
        [
          lathe(
            K,
            'violet',
            [
              [0.2, 0],
              [0.42, 0, 0.6],
              [0.42, 0.16, 1],
              [0.3, 0.24, 1],
              [0.26, 0.1],
            ],
            20,
          ),
        ],
        at,
      );
      lamps.put((i - 1) * 6 + j, at);
    }
  });
}

// ---- the big tank. y in the world, middle at 0, -130.
export const bigtank = (ctx, t) => {
  const { L, shape: K } = ctx;
  const id = 'p6';
  const X = t.at.x;
  const Z = t.at.z;
  const m = K.at(X, 0, Z);
  const S = spray(ctx);
  const bands = [46.6, 54.4, 60.2, 69.6, 75, 80];
  glassWall(ctx, m);
  bandsAndPosts(ctx, m, bands);
  const { slime, r } = slimeColumn(ctx, t);
  const { bub, B } = bubbles(ctx);
  const lamps = levelLamps(ctx);
  let lit = -1;
  lampSockets(ctx, t, bands, lamps);
  for (const a of [0.3, 2.4, 4.5])
    ctx.light(id, '#c6ff2a', 30, [X + 13.5 * sin(a), 66, Z + 13.5 * cos(a)], 22).climb = 1;
  const glow = ctx.lamps.filter((l) => l.climb && l.id === id);
  ctx.on('valve', (e) => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI;
      S(X + 10.7 * sin(a), 86.6, Z + 10.7 * cos(a), 7, {
        vx: 3 * sin(a),
        vz: 3 * cos(a),
        vy: 6 + 2 * e.n,
        spread: 1.4,
        size: 0.2,
        life: 1.3,
      });
    }
  });
  return {
    tick(dt, time) {
      const k = L.tank;
      const shake = k.shock * k.shock * 0.35 * sin(time * 31) * (ctx.calm ? 0.2 : 1);
      slime.position.y = k.y + shake;
      slime.rotation.y += dt * (0.02 + 1.6 * k.out * (1 - k.out));
      let n = 0;
      const low = 45;
      const boil = 1 + 3 * k.shock;
      for (const o of B) {
        o.u += (dt * o.v * boil) / 14;
        if (o.u > 1) o.u -= 1;
        const y = k.y - 14 * (1 - o.u) - 0.25;
        if (y < low) continue;
        const w = o.a + 0.05 * sin(time * 1.7 + o.a * 9);
        const g = min(1, o.u * 6, (1 - o.u) * 25) * o.s;
        bub.set(n++, X + (r + 0.02) * sin(w), y + shake, Z + (r + 0.02) * cos(w), g, g * 1.06, g * 0.45, w);
      }
      bub.show(n);
      bub.done();
      let c = 0;
      for (let i = 1; i < bands.length; i++) if (k.y > bands[i] + 0.3) c = i * 6;
      if (c !== lit) lamps.show((lit = c));
      glow.forEach((l) => {
        l.at.y = min(k.y - 1, max(48, L.me.y + 1));
        l.on = k.y > 50 ? 1 : 0;
      });
    },
  };
};
