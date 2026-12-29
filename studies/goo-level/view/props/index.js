// Props: ctx.props.<name>(partId, { at: [x, y, z], yaw, size, lean: [x, z] })   They stand still for ever and cost one draw per part, all together.
//   at = the floor under them, yaw 0 = the front looks to +z. Heights at size 1 in metres:
//   pack .8 {color 0..2}   back (a pack turned round, the scuffed list in front)   can .55 {down: true lies}   cans (a little pyramid)   wrapper (crumpled)   packs (a stack)
//   vending 3.1   crate 1.1 {w, h, d}   crates (a pile)   bucket .75 {ink}   mop 2.1 (leans)   cleaning (bucket, mop, wet sign)
//   sign 1.7 (acid, on a post)   wet 1.1 (folding sign)   mark (flat acid sign: stick it on a wall or tank; at = its middle, size = its width)
//   bins 1.5 (three for recycling)   poster 2.4 x 3.4 (flat, at = its middle, against a wall)   board (the poster on a stand, 4.4 high)   station (poster, bins, wrappers)
//   apple .45   sandwich .3   lunch (crate, apple, sandwich, somebody's cup)   stool .6   cone .8   barrier 1.1 (striped)
// Own thing with labels: ctx.props.custom(partId, matrix, (m, label) => { m.ink('#fff').box(...); label('acid', x, y, z, w, h); })
import { Mass } from '../../parts/hall/kit.js';
import { RECT, sheet } from './print.js';
export default function (ctx) {
  const { T, shape: K } = ctx,
    by = {},
    { sin, cos, PI } = Math,
    TEAL = '#0d8fa3',
    PINK = '#f0357e',
    YEL = '#ffc021',
    CREAM = '#efe2c6',
    WOOD = '#a97a48',
    STEEL = '#a7a6b4',
    INK = '#1d1620',
    RED = '#c22018',
    VIOLET = '#5d2a78';
  let map = null;
  const mat = new T.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.62,
    clearcoat: 0.18,
    clearcoatRoughness: 0.45,
  });
  mat.name = 'props';
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute float glow;varying float vGlow;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=glow;');
    s.fragmentShader =
      'varying float vGlow;\n' +
      s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vGlow;');
  };
  // kind of a Mass: 0 plain color, otherwise 1 + number of the label
  const names = Object.keys(RECT),
    kindOf = (n) => 1 + names.indexOf(n);
  function begin(id, { at = [0, 0, 0], yaw = 0, size = 1, lean = [0, 0] } = {}) {
    const m = (by[id] ??= new Mass()),
      base = new T.Matrix4().compose(
        new T.Vector3(...at),
        new T.Quaternion().setFromEuler(new T.Euler(lean[0], yaw, lean[1], 'YXZ')),
        new T.Vector3(size, size, size),
      ),
      go = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => m.at(base.clone().multiply(K.at(x, y, z, rx, ry, rz)));
    go();
    return {
      m,
      go,
      base,
      label(name, x, y, z, w, h, tint = '#ffffff', glow = 0) {
        m.ink(tint, kindOf(name), glow).sheet((u, v) => [x + (u - 0.5) * w, y + (v - 0.5) * h, z, u, v]);
      },
    };
  }
  const P = {
    pack(id, o = {}) {
      const { m, label } = begin(id, o),
        c = ['#ffffff', '#ff9ac0', '#ffe28a'][o.color ?? 0];
      m.ink(TEAL).box(0, 0.4, 0, 0.56, 0.78, 0.26, 0.03);
      label('pack', 0, 0.4, 0.132, 0.52, 0.74, c);
      m.at(m.m.clone().multiply(K.at(0, 0, 0, 0, PI, 0)));
      label('back', 0, 0.4, 0.132, 0.52, 0.74);
    },
    back(id, o = {}) {
      P.pack(id, { ...o, yaw: (o.yaw ?? 0) + PI });
    },
    can(id, o = {}) {
      const { m, go } = begin(id, o);
      if (o.down) go(0, 0.17, -0.27, 0, PI / 2);
      const r = 0.17;
      m.ink(STEEL)
        .drum(
          [
            [0, 0.01],
            [r * 0.82, 0.0],
            [r, 0.05],
          ],
          20,
        )
        .drum(
          [
            [r, 0.5],
            [r * 0.84, 0.55],
            [r * 0.8, 0.55],
            [r * 0.78, 0.525],
            [0, 0.525],
          ],
          20,
        )
        .box(0.03, 0.54, 0, 0.1, 0.012, 0.05);
      m.ink('#ffffff', kindOf('can')).sheet(
        (u, v) => {
          const a = u * 2 * PI;
          return [sin(a) * r, 0.05 + 0.45 * v, cos(a) * r, u, v];
        },
        20,
        1,
      );
    },
    cans(id, o = {}) {
      const { base } = begin(id, o),
        s = o.size ?? 1;
      const put = (x, y, z, yaw) => {
        const v = new T.Vector3(x, y, z).applyMatrix4(base);
        P.can(id, { at: v.toArray(), yaw: (o.yaw ?? 0) + yaw, size: s });
      };
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < 3 - r; i++) put((i - (2 - r) / 2) * 0.37, r * 0.555, 0, ((i * 7 + r * 3) % 5) * 0.2 - 0.4);
    },
    packs(id, o = {}) {
      const { base } = begin(id, o),
        put = (x, y, z, yaw, color) =>
          P.pack(id, {
            at: new T.Vector3(x, y, z).applyMatrix4(base).toArray(),
            yaw: (o.yaw ?? 0) + yaw,
            size: o.size ?? 1,
            color,
          });
      put(-0.62, 0, 0, 0.1, 0);
      put(0, 0, 0.03, -0.06, 1);
      put(0.62, 0, -0.02, 0.05, 2);
      put(-0.3, 0.8, 0, -0.1, 2);
      put(0.32, 0.8, 0.02, 0.16, 0);
    },
    wrapper(id, o = {}) {
      const { m } = begin(id, o),
        q = (o.at?.[0] ?? 0) * 7 + (o.at?.[2] ?? 0) * 3;
      const f = (u, v) => {
        const x = (u - 0.5) * 0.56,
          z = (v - 0.5) * 0.44,
          y = 0.035 + 0.05 * (1 + sin(u * 17 + q) * cos(v * 13 + q * 2)) + 0.05 * (u - 0.5) ** 2 * 4;
        return [x + 0.02 * sin(v * 20), y, -z, u, v];
      };
      m.ink('#ffffff', kindOf('wrap')).sheet(f, 7, 6);
      m.ink('#c9c4d0').sheet(
        (u, v) => {
          const p = f(1 - u, v);
          return [p[0], p[1] - 0.012, p[2]];
        },
        7,
        6,
      );
    },
    vending(id, o = {}) {
      const { m, go, label } = begin(id, o);
      m.ink(TEAL).box(0, 1.6, 0, 1.78, 2.96, 1.0, 0.09);
      m.ink(INK).box(0, 0.09, 0, 1.6, 0.18, 0.86, 0.02);
      m.ink(PINK).box(0, 3.1, 0.02, 1.86, 0.2, 1.06, 0.06);
      label('vend', 0, 1.6, 0.507, 1.6, 2.72, '#ffffff', 0.55);
      m.ink(CREAM);
      for (const x of [-0.86, 0.86]) m.box(x, 1.6, 0.46, 0.09, 2.9, 0.16, 0.03);
      m.ink(YEL, 0, 0.9);
      for (let i = 0; i < 9; i++) m.box(-0.72 + i * 0.18, 3.1, 0.56, 0.07, 0.07, 0.03, 0.01);
      go(-0.92, 1.9, 0, -PI / 2);
      label('pack', 0, 0, 0.002, 0.7, 1.0);
      m.ink(INK).tube(
        [
          [0.8, -1.7, -0.1],
          [1.0, -1.85, -0.1],
          [1.3, -1.86, -0.6],
        ],
        0.04,
        6,
      );
    },
    crate(id, o = {}) {
      const { m, go, label } = begin(id, o),
        w = o.w ?? 1.2,
        h = o.h ?? 1.1,
        d = o.d ?? 1.2;
      for (const [a, l, q] of [
        [0, w, d],
        [PI, w, d],
        [PI / 2, d, w],
        [-PI / 2, d, w],
      ]) {
        go(0, 0, 0, a);
        label('crate', 0, h / 2, q / 2 - 0.05, l - 0.1, h - 0.1);
        m.ink(WOOD);
        for (const s of [-1, 1]) {
          m.box(s * (l / 2 - 0.09), h / 2, q / 2 - 0.02, 0.18, h, 0.08, 0.02);
          m.box(0, h / 2 + s * (h / 2 - 0.09), q / 2 - 0.03, l - 0.3, 0.18, 0.07, 0.02);
        }
      }
      go(0, h - 0.04, 0, 0, -PI / 2);
      if (!o.open) label('crate', 0, 0, 0, w - 0.06, d - 0.06);
      go();
      m.ink(STEEL);
      for (const x of [-1, 1])
        for (const z of [-1, 1]) m.box(x * (w / 2 - 0.08), h - 0.08, z * (d / 2 - 0.08), 0.19, 0.19, 0.19, 0.03);
    },
    crates(id, o = {}) {
      const { base } = begin(id, o),
        put = (x, y, z, yaw, more) =>
          P.crate(id, {
            at: new T.Vector3(x, y, z).applyMatrix4(base).toArray(),
            yaw: (o.yaw ?? 0) + yaw,
            size: o.size ?? 1,
            ...more,
          });
      put(0, 0, 0, 0.1, {});
      put(1.35, 0, 0.1, -0.2, { h: 0.85 });
      put(0.4, 1.1, 0, 0.5, { w: 1, d: 1, h: 0.9 });
    },
    bucket(id, o = {}) {
      const { m } = begin(id, o),
        c = o.ink ?? RED;
      m.ink(c).drum(
        [
          [0, 0.02],
          [0.27, 0],
          [0.38, 0.62],
          [0.43, 0.63],
          [0.43, 0.7],
          [0.37, 0.7],
          [0.35, 0.55],
          [0, 0.5],
        ],
        24,
      );
      m.ink('#7fa6c9').at(m.m).disc(0.35, 0.56, 20);
      m.ink(STEEL).tube(
        [
          [-0.4, 0.62, 0],
          [-0.36, 0.95, 0.22],
          [0.36, 0.95, 0.22],
          [0.4, 0.62, 0],
        ],
        0.025,
        6,
        0.3,
      );
    },
    mop(id, o = {}) {
      const { m, go } = begin(id, o);
      go(0, 0, 0, 0, -0.22);
      m.ink(YEL)
        .tube(
          [
            [0, 0.3, 0],
            [0, 2.1, 0],
          ],
          0.045,
          8,
        )
        .ink(RED)
        .drum(
          [
            [0, 0.24],
            [0.16, 0.26],
            [0.13, 0.42],
            [0, 0.44],
          ],
          12,
        );
      m.ink(CREAM);
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * 2 * PI;
        m.tube(
          [
            [sin(a) * 0.08, 0.3, cos(a) * 0.08],
            [sin(a) * 0.2, 0.14, cos(a) * 0.2],
            [sin(a) * (0.27 + 0.05 * (i % 3)), 0.03, cos(a) * 0.3],
          ],
          0.05,
          6,
          0.1,
        );
      }
    },
    cleaning(id, o = {}) {
      const { base } = begin(id, o),
        w = (x, z) => new T.Vector3(x, 0, z).applyMatrix4(base).toArray(),
        y = o.yaw ?? 0,
        s = o.size ?? 1;
      P.bucket(id, { at: w(0, 0), yaw: y, size: s });
      P.mop(id, { at: w(0.05, -0.05), yaw: y + 0.4, size: s });
      P.wet(id, { at: w(1.2, 0.3), yaw: y - 0.3, size: s });
    },
    sign(id, o = {}) {
      const { m, label } = begin(id, o);
      m.ink(STEEL)
        .tube(
          [
            [0, 0, 0],
            [0, 1.7, 0],
          ],
          0.05,
          8,
        )
        .ink(INK)
        .drum(
          [
            [0, 0],
            [0.32, 0],
            [0.28, 0.1],
            [0.08, 0.16],
          ],
          16,
        )
        .box(0, 1.35, 0.055, 0.92, 0.92, 0.06, 0.02);
      label('acid', 0, 1.35, 0.088, 0.86, 0.86);
    },
    wet(id, o = {}) {
      const { m, go, label } = begin(id, o);
      for (const a of [0, PI]) {
        go(0, 0, 0, a, -0.2);
        m.ink(YEL).box(0, 0.55, 0.2, 0.66, 1.1, 0.04, 0.015);
        label('wet', 0, 0.62, 0.222, 0.6, 0.6);
      }
      go();
      m.ink(INK).box(0, 1.1, 0, 0.5, 0.06, 0.1, 0.02);
    },
    mark(id, o = {}) {
      begin(id, o).label('acid', 0, 0, 0.01, 1, 1);
    },
    bins(id, o = {}) {
      const { m, go } = begin(id, o);
      ['#1f8f6a', '#2d62c9', '#d3502a'].forEach((c, i) => {
        go((i - 1) * 1.12);
        m.ink(c).box(0, 0.62, 0, 0.98, 1.16, 0.86, 0.07);
        m.ink(CREAM).box(0, 1.24, 0, 1.04, 0.14, 0.92, 0.04);
        m.ink(c).box(0, 1.4, -0.04, 0.96, 0.22, 0.8, 0.09);
        m.ink(INK).box(0, 1.39, 0.37, 0.62, 0.13, 0.03);
        m.ink('#ffffff', kindOf('bins')).sheet((u, v) => [(u - 0.5) * 0.8, 0.28 + 0.62 * v, 0.434, (i + u) / 3, v]);
        m.ink(INK);
        for (const x of [-0.36, 0.36]) m.box(x, 0.03, 0.25, 0.14, 0.08, 0.14);
      });
    },
    poster(id, o = {}) {
      const { m, label } = begin(id, o);
      m.ink('#6d4424').box(0, 0, 0.03, 2.54, 3.56, 0.07, 0.02);
      label('poster', 0, 0, 0.068, 2.4, 3.4);
      m.ink(STEEL);
      for (const x of [-1.2, 1.2]) for (const y of [-1.7, 1.7]) m.box(x, y, 0.07, 0.09, 0.09, 0.05, 0.02);
    },
    board(id, o = {}) {
      const { m, base } = begin(id, o);
      m.ink(VIOLET);
      for (const x of [-1.15, 1.15])
        m.box(x, 2.1 + (o.high ?? 0) / 2, -0.1, 0.16, 4.2 + (o.high ?? 0), 0.16, 0.03).box(
          x,
          0.08,
          0,
          0.34,
          0.16,
          1.3,
          0.04,
        );
      P.poster(id, {
        at: new T.Vector3(0, 2.55 + (o.high ?? 0), 0).applyMatrix4(base).toArray(),
        yaw: o.yaw,
        size: o.size,
      });
    },
    station(id, o = {}) {
      const { base } = begin(id, o),
        y = o.yaw ?? 0,
        s = o.size ?? 1,
        w = (a, b, c) => new T.Vector3(a, b, c).applyMatrix4(base).toArray();
      P.board(id, { ...o, high: 0.7 });
      P.bins(id, { at: w(0, 0, 0.95), yaw: y, size: s * 0.74 });
      P.wrapper(id, { at: w(1.7, 0, 1.3), yaw: y + 1, size: s });
      P.can(id, { at: w(-1.75, 0, 1.2), yaw: y + 2, size: s, down: true });
    },
    apple(id, o = {}) {
      const { m } = begin(id, o);
      m.ink('#ffffff', kindOf('apple'));
      const f = (u, v) => {
        const a = u * 2 * PI,
          b = v * PI,
          r = 0.235 * (0.55 + 0.45 * sin(b) ** 0.6) * (1 + 0.03 * sin(a * 5)) * sin(b) ** 0.75,
          y = 0.2 - 0.2 * cos(b) * (1 - 0.35 * Math.max(0, cos(b)) ** 4 - 0.45 * Math.max(0, -cos(b)) ** 3);
        return [sin(a) * r, y + 0.005, cos(a) * r, u, v];
      };
      m.sheet(f, 20, 14);
      m.ink('#5a3a1c')
        .tube(
          [
            [0, 0.3, 0],
            [0.02, 0.4, 0],
            [0.07, 0.47, 0.01],
          ],
          0.017,
          6,
        )
        .ink('#3f9c35')
        .box(0.12, 0.44, 0.02, 0.16, 0.015, 0.07, 0.006);
    },
    sandwich(id, o = {}) {
      const { m } = begin(id, o),
        tri = (y, h, k, c, lab) => {
          const p = [
            [-0.36 * k, 0.2 * k],
            [0.36 * k, 0.2 * k],
            [0, -0.32 * k],
          ];
          m.ink(c);
          for (let i = 0; i < 3; i++) {
            const a = p[i],
              b = p[(i + 1) % 3];
            m.sheet((u, v) => [a[0] + (b[0] - a[0]) * u, y + h * v, a[1] + (b[1] - a[1]) * u]);
          }
          m.ink('#ffffff', lab ? kindOf('bread') : 0);
          if (!lab) m.ink(c);
          for (const [top, d] of [
            [y + h, 1],
            [y, -1],
          ]) {
            const q = p.map(([x, z]) => m.v(x, top, z, 0, d, 0, 0.5 + x, 0.5 + z));
            d > 0 ? m.I.push(q[0], q[1], q[2]) : m.I.push(q[0], q[2], q[1]);
          }
        };
      tri(0, 0.09, 1, '#e8c88c', true);
      tri(0.09, 0.04, 1.08, '#5fae35');
      tri(0.13, 0.05, 1.0, '#d8432e');
      tri(0.18, 0.035, 1.05, '#ffd44a');
      tri(0.215, 0.09, 1, '#e8c88c', true);
    },
    lunch(id, o = {}) {
      const { base } = begin(id, o),
        s = o.size ?? 1,
        y = o.yaw ?? 0,
        w = (a, b, c) => new T.Vector3(a, b, c).applyMatrix4(base).toArray();
      P.crate(id, { at: w(0, 0, 0), yaw: y, size: s, h: 0.62, w: 1.4, d: 1 });
      P.sandwich(id, { at: w(-0.25, 0.62, 0.1), yaw: y + 0.4, size: s });
      P.apple(id, { at: w(0.36, 0.62, 0.05), yaw: y, size: s });
      P.stool(id, { at: w(0.1, 0, 1.15), yaw: y, size: s });
    },
    stool(id, o = {}) {
      const { m } = begin(id, o);
      m.ink('#e08a3a')
        .drum(
          [
            [0, 0.5],
            [0.32, 0.5],
            [0.35, 0.56],
            [0.32, 0.64],
            [0, 0.66],
          ],
          20,
        )
        .ink(STEEL);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * 2 * PI + 0.4;
        m.tube(
          [
            [sin(a) * 0.22, 0.52, cos(a) * 0.22],
            [sin(a) * 0.32, 0, cos(a) * 0.32],
          ],
          0.035,
          6,
        );
      }
    },
    cone(id, o = {}) {
      const { m } = begin(id, o);
      m.ink('#e8571c')
        .box(0, 0.05, 0, 0.62, 0.1, 0.62, 0.03)
        .drum(
          [
            [0.24, 0.1],
            [0.165, 0.32],
          ],
          20,
        )
        .ink(CREAM)
        .drum(
          [
            [0.165, 0.32],
            [0.115, 0.5],
          ],
          20,
        )
        .ink('#e8571c')
        .drum(
          [
            [0.115, 0.5],
            [0.05, 0.76],
            [0, 0.78],
          ],
          20,
        );
    },
    barrier(id, o = {}) {
      const { m, label } = begin(id, o);
      m.ink(INK);
      for (const x of [-0.8, 0.8]) m.box(x, 0.5, 0, 0.1, 1, 0.1, 0.02).box(x, 0.05, 0, 0.14, 0.1, 0.7, 0.03);
      m.ink(YEL).box(0, 0.86, 0, 2.1, 0.3, 0.09, 0.02);
      label('stripes', 0, 0.86, 0.047, 2.04, 0.26);
    },
    custom(id, matrix, draw) {
      const b = begin(id);
      b.base.copy(matrix);
      b.go();
      draw(b.m, b.label, b.go);
    },
    material: mat,
    RECT,
  };
  // Everything is joined just before the level is.
  const bake = ctx.bake;
  ctx.bake = () => {
    if (Object.keys(by).length && !map) {
      map = new T.CanvasTexture(sheet());
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 8;
      mat.map = map;
      mat.needsUpdate = true;
    }
    for (const [id, m] of Object.entries(by)) {
      const n = m.P.length / 3,
        uv = new Float32Array(n * 2),
        glow = new Float32Array(n),
        g = new T.BufferGeometry();
      for (let i = 0; i < n; i++) {
        const k = m.K[i * 4],
          r = k ? RECT[names[k - 1]] : RECT.white;
        uv[i * 2] = r[0] + (r[2] - r[0]) * m.K[i * 4 + 2];
        uv[i * 2 + 1] = r[1] + (r[3] - r[1]) * m.K[i * 4 + 3];
        glow[i] = m.K[i * 4 + 1];
      }
      g.setAttribute('position', new T.Float32BufferAttribute(m.P, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(m.N, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(m.C, 3));
      g.setAttribute('uv', new T.BufferAttribute(uv, 2));
      g.setAttribute('glow', new T.BufferAttribute(glow, 1));
      g.setIndex(m.I);
      const o = new T.Mesh(g, mat);
      o.name = 'props';
      o.castShadow = o.receiveShadow = true;
      ctx.group(id).add(o);
      delete by[id];
    }
    bake.call(ctx);
  };
  return P;
}
