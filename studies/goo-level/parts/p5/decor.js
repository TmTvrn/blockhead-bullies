// Set dressing of p5: the breathing room. A round cage of ribs under a hoop, a paneled wall with round windows to the north and west, baskets for the sponge pockets,
// the slime behind the glass dam (it moves with the west lung), the tide board, and who lives in the nook and the niche.
import { melted, goo, lathe, tube, bolts, drips, brass, face, rnd, smooth } from '../../view/shapes/melted.js';
export default function (ctx) {
  const { L, shape: K } = ctx,
    { sin, cos, PI, max, min, floor } = Math,
    id = 'p5',
    X = 54,
    Z = -140,
    A = (d) => (d * PI) / 180,
    b = new K.Board(),
    W = L.pools.find((p) => p.name === 'west lung'),
    E = L.pools.find((p) => p.name === 'east lung');
  const on = (deg, r, y, more = 0) => K.at(X + r * sin(A(deg)), y, Z + r * cos(A(deg)), 0, A(deg) + more, 0);
  // ---- ribs: out of the rim, up, and in to the hoop round the lamp. Only where nobody looks from.
  for (let deg = 176; deg <= 372; deg += 28) {
    if (deg === 232) continue; // the way home comes in there
    const rib = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16,
        r = 23.2 - 18.7 * smooth((u - 0.45) / 0.55),
        y = 53 + 23.8 * (1 - (1 - u) ** 2.6);
      rib.push([r * sin(A(deg)), y, r * cos(A(deg))]);
    }
    b.hose(rib, 0.34, 10, { steps: 40, at: K.at(X, 0, Z) });
    b.turned(
      [
        [0, 0],
        [0.75, 0, 0.7],
        [0.75, 0.3, 1],
        [0.5, 0.42, 0.7],
        [0, 0.42],
      ],
      20,
      { at: on(deg, 23.3, 62.4).multiply(K.at(0, 0, 0, -PI / 2, 0, 0)) },
    );
  }
  b.turned(
    [
      [4.2, 76.2, 0.5],
      [4.8, 76, 1],
      [5, 76.3, 1],
      [5, 76.9, 1],
      [4.7, 77.1, 1],
      [4.2, 76.9, 0.6],
      [4.2, 76.2],
    ],
    64,
    { at: K.at(X, 0, Z) },
  );
  ctx.still(id, [
    b.take('violet'),
    ...bolts(
      K,
      Array.from({ length: 16 }, (_, i) => on(i * 22.5, 5, 76.6).multiply(K.at(0, 0, 0, PI / 2, 0, 0))),
      0.14,
    ),
  ]);
  // ---- the wall between them: tall flat panels with a raised field, two brass belts, a rolled head. Some are a big round window into the next tank: warm
  // light behind, slime standing in it. None behind Cobra as one sees him from the dam (deg 297 to 357): his yellow face has plain violet there.
  const PANE = ctx.slime.wet(W, 'violet'),
    BR = (brass(ctx), 'brass'),
    disc_ = (r, top) => {
      const p = [];
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * 2 * PI,
          x = r * cos(a);
        p.push([x, min(r * sin(a), top + 0.09 * sin(x * 3.1))]);
      }
      return p;
    };
  const wall = (from, to, n, eyes) => {
    const R = 23.2,
      y0 = 60.7,
      y1 = 66.6,
      h = y1 - y0,
      step = (to - from) / n,
      w = 2 * R * Math.tan(A(step / 2));
    for (let i = 0; i < n; i++) {
      const m = on(from + (i + 0.5) * step, R, y0, PI),
        eye = eyes.includes(i);
      b.box(0, h / 2, 0, w - 0.07, h, 0.3, { bevel: 0.09 });
      if (!eye) b.box(0, h / 2 - 0.05, 0.12, w - 1.3, h - 2.5, 0.3, { bevel: 0.13 });
      b.box(w / 2, h / 2, 0.08, 0.42, h + 0.1, 0.5, { bevel: 0.1 });
      const g = [b.take(PANE)];
      b.box(0, h + 0.08, 0.02, w + 0.12, 0.3, 0.62, { bevel: 0.13 });
      g.push(b.take('lilac'));
      for (const y of [0.75, h - 0.62]) b.box(0, y, 0.2, w + 0.02, 0.2, 0.16, { bevel: 0.05 });
      g.push(
        b.take(BR),
        ...bolts(
          K,
          [-0.34, 0.34].flatMap((x) => [0.75, h - 0.62].map((y) => K.at(x * w, y, 0.27, PI / 2, 0, 0))),
          0.1,
        ),
      );
      if (eye) {
        const q = K.at(0, h / 2, 0.14, PI / 2, 0, 0),
          up = K.at(0, h / 2, 0);
        g.push(
          ...[
            lathe(
              K,
              BR,
              [
                [1.5, 0],
                [1.98, 0, 0.6],
                [1.98, 0.2, 1],
                [1.78, 0.34, 1],
                [1.56, 0.26, 0.8],
                [1.5, 0.02],
              ],
              40,
              q,
            ),
            lathe(
              K,
              'amber',
              [
                [1.55, 0.03],
                [0, 0.03],
              ],
              32,
              q,
            ),
          ],
        );
        b.plate(disc_(1.55, 0.1 + 0.3 * rnd(from + i)), 0.18, 0.24, { bevel: 0.02, at: up });
        g.push(b.take('slime'));
        ctx.light(id, '#ffb256', 15, on(from + (i + 0.5) * step, 20.6, 63.6).elements.slice(12, 15), 11);
      }
      ctx.still(id, g, m);
    }
  };
  wall(282, 372, 6, [0, 5]);
  wall(176, 258, 6, [1, 4]);
  // One warm pool of light on every landing, and green light up the walls while the west lung stands high.
  for (const [x, y, z, c, p] of [
    [67.5, 58.4, -127, '#ffc37a', 26],
    [50.8, 64.8, -152, '#ffc37a', 26],
    [52.5, 65.5, -139, '#ffeedd', 14],
    [32.8, 65.4, -139.6, '#ffc37a', 26],
  ])
    ctx.light(id, c, p, [x, y, z], 11); // nearly white on the tower, so that his plate stays yellow
  const high = ctx.light(id, '#a6ff2e', 0, [37.5, 61, -134], 17),
    up = ctx.slime.up(W);
  // ---- baskets
  for (const d of L.decor)
    if (d.partId === id && d.name === 'basket') {
      const r = (d.r ?? 1.5) + 0.12,
        m = K.at(d.x, d.y, d.z, 0, d.yaw, 0),
        hoop = (y, q) => {
          const p = [];
          for (let i = 0; i <= 24; i++) p.push([q * sin((i / 12) * PI), y, q * cos((i / 12) * PI)]);
          return p;
        };
      b.hose(hoop(0.42, r + 0.06), 0.075, 9, { steps: 44 });
      b.hose(hoop(-0.5, r * 0.8), 0.06, 9, { steps: 40 });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 2 * PI;
        b.hose(
          [
            [(r + 0.06) * sin(a), 0.42, (r + 0.06) * cos(a)],
            [r * sin(a), 0, r * cos(a)],
            [r * 0.8 * sin(a), -0.5, r * 0.8 * cos(a)],
            [r * 0.25 * sin(a), -0.72, r * 0.25 * cos(a)],
          ],
          0.045,
          6,
          { steps: 8 },
        );
      }
      const steel = b.take('steel');
      for (const s of [-1, 1])
        b.hose(
          [
            [s * 0.5, -0.66, 0.2],
            [s * 0.7, -0.7, 1.6],
            [s * 0.8, -1.5, 2.7],
          ],
          0.12,
          10,
          { steps: 14 },
        );
      b.box(0, -1.1, 2.75, 2.2, 1.5, 0.2, { bevel: 0.07 });
      ctx.still(
        id,
        [
          steel,
          b.take('violet'),
          ...bolts(
            K,
            [-0.85, 0.85].flatMap((x) => [-1.6, -0.6].map((y) => K.at(x, y, 2.65, -PI / 2, 0, 0))),
            0.09,
          ),
          drips(K, [
            [0.5, -0.7, -0.3, 0.7, 0.07],
            [-0.3, -0.7, 0.1, 0.4, 0.05],
          ]),
        ],
        m,
      );
    }
  // ---- the straw of the first sponge: a dish, and a glass pipe with slime in it that goes down into the pool
  for (const d of L.decor)
    if (d.partId === id && d.name === 'straw') {
      const m = K.at(d.x, d.y, d.z);
      b.turned(
        [
          [0, 0],
          [1.25, 0, 0.7],
          [1.32, 0.06, 1],
          [1.3, 0.16, 1],
          [1.12, 0.1],
          [0, 0.06],
        ],
        40,
        {},
      );
      b.turned(
        [
          [0.2, -0.1],
          [0.34, -0.1, 1],
          [0.34, 0.2, 1],
          [0.2, 0.24],
        ],
        20,
        { at: K.at(0, 0.1, -1.36, PI / 2, 0, 0) },
      );
      const q = [
        [0, 0.16, -1.1],
        [0, 0.18, -1.7],
        [0, -0.3, -2.1],
        [0, -2, -2.2],
        [0, -6.4, -2.2],
      ];
      ctx.still(id, [b.take('violet'), tube(K, 'clear', q, 0.24, 14), tube(K, 'slime', q, 0.15, 10)], m);
      ctx.light(id, '#ffb256', 16, [d.x, d.y + 3, d.z + 1], 8);
    }
  // ---- what is left of the slime at low tide runs round and round before the old door: streaks and foam on the surface, and a warm strip out of the door
  const whirls = L.decor
    .filter((d) => d.partId === id && d.name === 'whirl')
    .map((d) => {
      const T = ctx.T,
        u = { uT: { value: 0 }, uA: { value: 1 } },
        mat = new T.ShaderMaterial({
          name: 'whirl',
          uniforms: u,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -8,
          vertexShader:
            'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader: `varying vec2 q;uniform float uT,uA;void main(){float r=length(q),a=atan(q.y,q.x),s=a*3.+7.*log(r+.12)+uT*2.6,f=smoothstep(.45,.95,sin(s)*.75+.35*sin(s*2.3+r*9.-uT*1.7)),g=smoothstep(.55,.9,sin(a*5.+11.*log(r+.12)+uT*3.4));float e=smoothstep(1.,.72,r)*smoothstep(.05,.2,r);vec3 c=mix(vec3(.10,.26,.01),vec3(1.,1.,.88),f);float k=smoothstep(.3,.08,r);gl_FragColor=vec4(mix(c,vec3(.03,.08,.0),k),max(max(f*.95,(1.-g)*.42)*e,k*.92)*uA);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
        }),
        g = new T.PlaneGeometry(2, 2, 14, 14).rotateX(-PI / 2),
        P = g.attributes.position;
      for (let i = 0; i < P.count; i++) P.setY(i, -0.34 * Math.exp(-7 * (P.getX(i) ** 2 + P.getZ(i) ** 2)));
      const o = new T.Mesh(g, mat);
      o.scale.setScalar(d.r);
      o.scale.y = 1;
      o.position.set(d.x, d.y, d.z);
      o.renderOrder = 1;
      ctx.group(id).add(o);
      return (time) => {
        const v = d.pool,
          k =
            v.phase === 'low'
              ? 1
              : v.phase === 'fall'
                ? smooth((v.p - 0.45) / 0.4)
                : v.phase === 'rise'
                  ? 1 - smooth(v.p * 5)
                  : 0;
        o.visible = k > 0.01 && !L.flags.drained;
        u.uA.value = k;
        u.uT.value = ctx.calm ? time * 0.2 : time;
        o.position.y = v.y + 0.09;
      };
    });
  const spill = ctx.light(id, '#ffae4a', 40, [74.4, 52.4, -140], 12);
  // ---- behind the dam: the west lung, seen through the glass. A slab as high as the dam that slides down behind it.
  const slabs = [
      [-21.2, -5.2],
      [5.2, 21.2],
    ].map(([z0, z1]) => {
      const w = z1 - z0,
        g = ctx.moving(id, [
          face(
            K.skin('slime', 'behind', (u, v) => [0.03 * K.noise(u * 9, v * 9, 1), -v * 11, (0.5 - u) * w], 24, 20),
            10 * 25 + 12,
            [1, 0, 0],
          ),
        ]);
      g.position.set(X - 2.225, 60, Z + (z0 + z1) / 2);
      return g;
    }),
    bed = lathe(
      K,
      'violet',
      [
        [0, 0],
        [0.01, 0],
      ],
      3,
    );
  void bed;
  // ---- the tide board on the tower's side of the dam: a glass tube each, east and west
  const tube_ = (x, z, pool, lo, hi) => {
    ctx.still(
      id,
      [
        lathe(
          K,
          'clear',
          [
            [0.26, 0],
            [0.26, hi - lo],
          ],
          24,
        ),
        lathe(
          K,
          'violet',
          [
            [0, -0.3],
            [0.36, -0.3, 1],
            [0.36, 0.06, 1],
            [0, 0.06],
          ],
          24,
        ),
        lathe(
          K,
          'violet',
          [
            [0, hi - lo - 0.06],
            [0.36, hi - lo - 0.06, 1],
            [0.36, hi - lo + 0.3, 1],
            [0.1, hi - lo + 0.5],
            [0, hi - lo + 0.5],
          ],
          24,
        ),
      ],
      K.at(x, lo, z),
    );
    const g = ctx.moving(id, [
      lathe(
        K,
        'slime',
        [
          [0, 0],
          [0.21, 0],
          [0.21, 1],
          [0, 1],
        ],
        20,
      ),
    ]);
    g.position.set(x, lo, z);
    return () => g.scale.set(1, max(0.02, (pool.y - pool.min) / (pool.max - pool.min || 1)) * (hi - lo), 1);
  };
  const lo = { e: 50, w: 54.4 },
    board = [
      tube_(
        X - 1.2,
        Z - 5.6,
        {
          get y() {
            return E.y;
          },
          min: lo.e - 0.4,
          max: 54.4,
        },
        61.5,
        64.2,
      ),
      tube_(
        X - 1.2,
        Z + 5.6,
        {
          get y() {
            return W.y;
          },
          min: lo.w - 0.4,
          max: 60.8,
        },
        61.5,
        64.2,
      ),
    ];
  // ---- secrets have their own light
  for (const d of L.decor)
    if (d.partId === id && (d.name === 'nook' || d.name === 'niche')) {
      const m = K.at(d.x, d.y, d.z, 0, d.yaw + (d.name === 'niche' ? PI : 0), 0),
        l = on(0, 0, 0);
      void l;
      const back = d.name === 'nook' ? -0.4 : -1.4;
      b.box(0, 1.9, back - 0.3, 5, 4, 0.3, { bevel: 0.1 });
      for (const x of [-1, 1]) b.box(x * 2.45, 1.9, back + 0.35, 0.3, 4, 1.4, { bevel: 0.1 });
      b.box(0, 3.95, back + 0.4, 5.4, 0.3, 1.9, { bevel: 0.1 });
      const eave = (u) => [(u - 0.5) * 5.4, 4.1, back + 1.34, 0, 1];
      ctx.still(
        id,
        [
          b.take(PANE),
          melted(K, 'lilac', eave, 5.4, { size: 1.3 }),
          goo(K, eave, 5.4, { at: [0.17, 0.3, 0.86], seed: d.x, size: 1.2 }),
          lathe(
            K,
            'amber',
            [
              [0, -0.3],
              [0.2, -0.25],
              [0.26, 0],
              [0.18, 0.2],
              [0, 0.22],
            ],
            18,
            K.at(0, 3.3, back + 0.5),
          ),
          tube(
            K,
            'steel',
            [
              [0, 3.5, back + 0.5],
              [0, 3.9, back + 0.5],
            ],
            0.03,
          ),
        ],
        m,
      );
      ctx.light(id, '#ffb256', 12, [d.x, d.y + 2.6, d.z], 8);
      const at = (x, z) => {
        const v = new ctx.T.Vector3(x, 0, z).applyMatrix4(m);
        return [v.x, v.y, v.z];
      };
      if (ctx.props) {
        if (d.name === 'nook') {
          ctx.props.stool?.(id, { at: at(-1.4, back + 0.7), yaw: 0.3 });
          ctx.props.lunch?.(id, { at: at(1.4, back + 0.6), yaw: d.yaw - 0.2 });
        } else ctx.props.cleaning?.(id, { at: at(1.4, back + 0.6), yaw: d.yaw + PI });
      }
    }
  if (ctx.props) {
    ctx.props.sign?.(id, { at: [71.2, 55, -129], yaw: 0.35, size: 0.9 });
    ctx.props.cone?.(id, { at: [34.6, 62, -138.4] });
  }
  void floor;
  return {
    tick(dt, time) {
      high.power = 70 * up.value;
      high.at.y = W.y + 1.5;
      for (const f of whirls) f(time);
      spill.on = E.phase === 'low' && !L.flags.drained ? 0.85 + 0.15 * sin(time * 2.3) : 0;
      for (const g of slabs) g.position.y = min(60.9, W.y);
      for (const f of board) f();
    },
  };
}
