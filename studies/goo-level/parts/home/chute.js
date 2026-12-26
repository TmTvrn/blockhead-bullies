// The way home: a wet, polished violet half-pipe in pieces of about 20 m (only those near him are drawn), with rolled lilac lips, seams, and slime left at its sides.
// Its skin is one material of its own (glaze): water runs down over lacquer, arrow lamps sit in the bed and their light runs ahead of him; before a hole they stand close together.
// It is carried by posts where nothing passes below, near the tank by struts from the glass, else by nothing: no post ever stands in the lane below or in the camera's way.
// It rises out of nothing in a wave from the lid to the goal when L.flags.chute comes. Puddles, beams and crates lie on it (L.chute.props).
import { melted, box, bolts, brass, lathe, drips, many, spray, face, rnd, smooth } from '../../view/shapes/melted.js';
function glaze(T, calm) {
  const u = { uT: { value: 0 }, uFlow: { value: calm ? 0.35 : 1 } },
    m = new T.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.2,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 0.75,
      emissive: '#ffffff',
    });
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader =
      'attribute vec3 aRun;varying vec3 vRun;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRun=aRun;');
    let f =
      'varying vec3 vRun;uniform float uT,uFlow;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float wet(vec2 q){return vn(vec2(q.x*2.2,q.y*.45-uT*5.*uFlow))*.6+vn(vec2(q.x*5.+3.,q.y*.9-uT*8.*uFlow))*.4;}\n' +
      s.fragmentShader;
    f = f
      .replace(
        '#include <color_fragment>',
        `float o_=vRun.y,ao=abs(o_),bed=1.-smoothstep(2.05,2.65,ao),pxl=fwidth(vRun.x)+1e-4,w0=wet(vec2(o_,vRun.x)),thin=smoothstep(.12,.03,pxl);
vec3 c_=mix(vec3(.075,.02,.14),vec3(.215,.115,.33),bed);c_*=.86+.34*w0*mix(.6,1.,thin);c_=mix(c_,vec3(.50,.34,.64),(smoothstep(.05,.02,abs(ao-2.32)))*.7);
float step_=vRun.z<8.5?2.:6.,q=mod(vRun.x+(vRun.z<8.5?vRun.z:0.),step_)-step_*.5,aw=fwidth(q+ao)+.004;float d_=abs(q+ao*.62)-.17,ar=(1.-smoothstep(-aw,aw,d_))*(1.-smoothstep(.95-aw,.95+aw,ao))*step(1.2,vRun.z);float fr=(1.-smoothstep(-aw,aw,d_-.09))*(1.-smoothstep(1.06-aw,1.06+aw,ao))*step(1.2,vRun.z);
c_=mix(c_,vec3(.05,.02,.09),fr);c_=mix(c_,vec3(.55,.17,.01),ar);float run_=fract(uT*.9*uFlow-vRun.x/36.),pulse=exp(-(1.-run_)*6.)*1.3+.45;if(vRun.z<8.5)pulse=.5+1.2*step(.5,fract(uT*2.4*uFlow));
diffuseColor.rgb=c_;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(.16,.42,w0*thin);',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n{vec3 X=dFdx(vViewPosition),Y=dFdy(vViewPosition);float a_=dFdx(w0),b_=dFdy(w0);vec3 r1=cross(Y,normal),r2=cross(normal,X);float det=dot(X,r1);vec3 g_=sign(det)*(a_*r1+b_*r2);normal=normalize(abs(det)*normal+g_*.055*thin*(1.-ar));}',
      )
      .replace(
        '#include <clearcoat_normal_fragment_begin>',
        '#include <clearcoat_normal_fragment_begin>\nclearcoatNormal=normalize(mix(clearcoatNormal,normal,.7));',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance=vec3(1.,.25,.01)*ar*pulse*1.5+vec3(.30,.13,.02)*exp(-max(d_,0.)*3.)*bed*pulse*step(1.2,vRun.z)*.9;',
      )
      .replace(
        '#include <lights_fragment_end>',
        '#include <lights_fragment_end>\n{float k_=max(clearcoatSpecularIndirect.r,max(clearcoatSpecularIndirect.g,clearcoatSpecularIndirect.b));clearcoatSpecularIndirect/=1.+k_*1.1;}',
      );
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'chute-glaze';
  return m;
}
export default function (ctx) {
  const { L, T, shape: K } = ctx,
    { runs, props, wide } = L.chute,
    { sin, cos, PI, min, max, hypot, floor, abs, atan2, exp } = Math,
    w = wide / 2 + 0.2,
    id = 'slide',
    pieces = [],
    S = spray(ctx),
    H = 1.15,
    skin = (ctx.mats.glaze = glaze(T, ctx.calm)).userData.u,
    struts = new K.Board();
  // May something stand here, down to the slime? Not where the way goes on below, not through a floor, not in the first picture's way.
  const TX = 0,
    TZ = -130,
    clear = (x, y, z, s) => {
      for (const r of runs)
        for (let i = 0; i < r.line.length; i += 2) {
          const q = r.line[i];
          if (q[1] < y - 1.5 && hypot(q[0] - x, q[2] - z) < 4.6) return false;
        }
      for (const q of L.solids)
        if (
          q.skin !== 'chute' &&
          !(q.skin === 'hidden' && q.reach > 8) &&
          q.top < y + 1 &&
          q.reach < 60 &&
          hypot(q.x - x, q.z - z) < q.reach + 1 &&
          q.probe(x, z) < 0.9
        )
          return false;
      for (const f of L.friends) if (hypot(f.x - x, f.z - z) < 2) return false;
      void s;
      return true;
    };
  // Across the trough, o from -1 to 1: flat where he runs, then up in a round bend.
  const cross = (v) => {
    const o = (v * 2 - 1) * (w + 0.75),
      a = max(0, abs(o) - w + 0.45) / 1.2;
    return [Math.sign(o) * (abs(o) - 0.42 * a * a), H * a ** 2.1];
  };
  runs.forEach((r, n) => {
    const N = r.line.length - 1,
      count = max(1, Math.round(N / 20));
    let far = 0;
    for (let c = 0; c < count; c++) {
      const i0 = floor((c * N) / count),
        i1 = floor(((c + 1) * N) / count),
        P = (u) => {
          const f = i0 + u * (i1 - i0),
            i = min(N - 1, floor(f)),
            k = f - i,
            a = r.line[i],
            b = r.line[i + 1];
          return a.map((q, j) => q + (b[j] - q) * k);
        },
        len = (i1 - i0) * hypot(r.line[i0 + 1][0] - r.line[i0][0], r.line[i0 + 1][2] - r.line[i0][2]),
        m = i1 - i0,
        parts = [],
        b = new K.Board();
      const mid = P(0.5),
        O = [mid[0], mid[1], mid[2]],
        put = (u, o, y) => {
          const p = P(u);
          return [p[0] + p[3] * o - O[0], p[1] + y - O[1], p[2] + p[4] * o - O[2]];
        };
      const run0 = r.from + (i0 / N) * (r.to - r.from),
        run1 = r.from + (i1 / N) * (r.to - r.from),
        hole = n === 1 || r.upper ? 1e3 : r.to,
        bed = face(
          K.skin(
            'glaze',
            'bed',
            (u, v) => {
              const [o, y] = cross(v);
              return put(u, o, y);
            },
            m,
            26,
          ),
          13 * (m + 1) + (m >> 1),
          [0, 1, 0],
        ),
        at_ = bed.geometry.attributes.position,
        uv = new Float32Array(at_.count * 3);
      for (let j = 0; j < at_.count; j++) {
        const row = floor(j / (m + 1)),
          u = (j % (m + 1)) / m,
          s = run0 + (run1 - run0) * u;
        uv[j * 3] = s;
        uv[j * 3 + 1] = cross(row / 26)[0];
        uv[j * 3 + 2] = n === runs.length - 1 ? 99 : hole - s;
      }
      bed.geometry.setAttribute('aRun', new T.BufferAttribute(uv, 3));
      for (const s of [-1, 1]) {
        const q = P(0.5);
        const e = cross(0.5 + s * 0.5)[0];
        parts.push(
          face(
            K.skin(
              'violet',
              'back',
              (u, v) => put(u, e - s * 0.05 * v + s * 0.14 * sin(v * PI * 0.5) - s * v * v * 0.9, H - v * (H + 0.62)),
              m,
              8,
            ),
            3 * (m + 1) + (m >> 1),
            [q[3] * s, 0, q[4] * s],
          ),
        );
        parts.push(
          melted(
            K,
            'lilac',
            (u) => {
              const p = P(u),
                a = put(u, e - s * 0.02, H + 0.03);
              return [...a, p[3] * s, p[4] * s];
            },
            len,
            {},
          ),
        );
        // What the slime left, up at the side where nobody runs: here and there a fat sheet that creeps down from under the lip in round lobes, or one tongue alone.
        const luck = rnd(n * 9 + c * 3 + s),
          sheet = luck < 0.3,
          lone = luck > 0.72;
        if (sheet || lone) {
          const l = min(len - 1, sheet ? 5 + 5 * rnd(c + n * 4) : 1.1),
            x0 = 0.5 + (len - 1 - l) * rnd(c * 5 + s + n),
            M = Math.round(l * (sheet ? 5 : 11)),
            ph = rnd(c + 40) * 6,
            reach = (x) => {
              const e = min(x, l - x) / (sheet ? 0.7 : l / 2),
                end = Math.sqrt(max(0, 1 - (1 - min(1, e)) ** 2));
              return max(
                0.02,
                end *
                  (sheet
                    ? 0.42 +
                      0.3 * (0.5 + 0.5 * sin(x * 3.3 + ph)) ** 1.4 * (0.6 + 0.4 * sin(x * 0.9 + ph)) +
                      0.05 * sin(x * 1.3)
                    : 0.95),
              );
            };
          parts.push(
            face(
              K.skin(
                'slime',
                'left',
                (u, v) => {
                  const d = reach(u * l),
                    t = v * d,
                    r = min(d, 0.2),
                    h =
                      (0.06 + 0.13 * min(1, d / 0.6)) *
                      Math.sqrt(max(0, 1 - (1 - min(1, t / r)) ** 2)) *
                      (0.72 + 0.28 * exp(-((t / 0.3 - 0.6) ** 2) * 2)),
                    [o, y] = cross(0.5 + s * (0.489 - (d - t) / 6.9));
                  return put((x0 + u * l) / len, o - s * h * 0.55, y + h * 0.85 - (v === 0 ? 0.02 : 0));
                },
                M,
                10,
              ),
              4 * (M + 1) + (M >> 1),
              [-q[3] * s, 1, -q[4] * s],
            ),
          );
        }
      }
      parts.push(
        face(
          K.skin(
            'violet',
            'under',
            (u, v) => put(u, (v * 2 - 1) * (w - 0.5), -0.55 - 0.12 * cos((v - 0.5) * PI)),
            m,
            6,
          ),
          3 * (m + 1) + (m >> 1),
          [0, -1, 0],
        ),
      );
      // A seam with bolts at the beginning of every piece, a post under every second one.
      const p = P(0),
        yaw = atan2(p[3], p[4]) - PI / 2,
        at = K.at(p[0] - O[0], p[1] - O[1], p[2] - O[2], 0, yaw, 0),
        first = c === 0,
        last = c === count - 1;
      parts.push(
        box(K, 'violet', 0, -0.36, 0, wide + 1.6, 0.5, 0.34, { bevel: 0.08, at }),
        box(K, 'violet', 0, 0.002, 0.06, wide - 0.5, 0.008, 0.07, { bevel: 0.002, at }),
      );
      for (const s of [-1, 1])
        parts.push(box(K, 'violet', s * (wide / 2 + 0.92), 0.36, 0, 0.3, 1.7, 0.4, { bevel: 0.09, at }));
      {
        const q = P(first ? 0.12 : 0),
          l = hypot(q[0] - TX, q[2] - TZ),
          a = K.at(q[0] - O[0], q[1] - O[1], q[2] - O[2]);
        if (l > 24) {
          if ((c % 2 === 1 || first) && clear(q[0], q[1], q[2], run0)) {
            b.turned(
              [
                [0, -44],
                [0.46, -44],
                [0.38, -2.2],
                [0.7, -1.4, 0.7],
                [1.1, -0.8, 1],
                [1.1, -0.6],
                [0, -0.6],
              ],
              24,
              { at: a },
            );
            parts.push(b.take('violet'));
          }
        }
        // Beside the tank: an arm from the glass, like under the ledges.
        else if (
          l > 14 &&
          !L.solids.some(
            (g) =>
              g.partId === 'p6' &&
              g.on !== false &&
              g.skin !== 'hidden' &&
              g.reach < 4 &&
              abs(g.top - q[1] + 2) < 4 &&
              hypot(g.x - q[0] * 0.75, g.z - (TZ + (q[2] - TZ) * 0.75)) < g.reach + 1,
          )
        ) {
          const dx = (q[0] - TX) / l,
            dz = (q[2] - TZ) / l,
            w = (d, y) => [TX + dx * d - O[0], q[1] + y - O[1], TZ + dz * d - O[2]];
          b.hose([w(l + 1.2, -0.75), w(l - 1.6, -0.8), w(l - 4.4, -1.7), w(11.6, -3.6), w(10.1, -3.9)], 0.2, 12, {
            steps: 16,
          });
          b.turned(
            [
              [0, 0],
              [0.6, 0],
              [0.6, 0.16, 1],
              [0.3, 0.3],
              [0, 0.3],
            ],
            20,
            { at: K.at(...w(10.05, -3.9), 0, atan2(dx, dz), 0).multiply(K.at(0, 0, 0, PI / 2, 0, 0)) },
          );
          parts.push(b.take('violet'));
        }
      }
      // An open end: a striped steel lip, so that a jump is seen in time.
      const endcap = (u, back) => {
        const e = P(u),
          a = K.at(e[0] - O[0], e[1] - O[1], e[2] - O[2], 0, atan2(e[3], e[4]) - PI / 2 + (back ? PI : 0), 0);
        for (let i = 0; i < 7; i++)
          b.box((i - 3) * 0.72, 0.012, -0.42, 0.34, 0.02, 0.62, {
            bevel: 0.006,
            at: a.clone().multiply(K.at(0, 0, 0, 0, 0, 0)),
          });
        parts.push(b.take('amber'));
        b.box(0, -0.24, -0.05, wide + 0.4, 0.44, 0.24, { bevel: 0.09, at: a });
        parts.push(b.take('cream'));
      };
      if (last) endcap(1, false);
      if (first && n > 0) endcap(0, true);
      const g = ctx.moving(id, parts),
        floor_ = new T.Mesh(bed.geometry, ctx.mats.glaze);
      floor_.name = 'glaze';
      floor_.receiveShadow = floor_.castShadow = true;
      g.add(floor_);
      g.position.set(...O);
      g.visible = false;
      far = r.from + ((c + 0.5) / count) * (r.to - r.from);
      pieces.push({ g, y: O[1], x: O[0], z: O[2], s: far, u: 0 });
    }
  });
  // ---- what lies on it
  void struts;
  const live = props.filter((p) => p.kind !== 'crate'),
    crates = props.filter((p) => p.kind === 'crate');
  for (const p of live) {
    const parts = [];
    if (p.kind === 'puddle') {
      const s = p.s;
      parts.push(
        face(
          K.skin(
            'slime',
            'puddle',
            (u, v) => {
              const a = u * 2 * PI,
                f = 1 + 0.1 * sin(3 * a + s) + 0.07 * sin(5 * a - s) + 0.05 * sin(9 * a),
                q = 1 - v,
                h = 0.17 * (1 - q ** 5) + 0.05 * (1 - v) * sin(6 * a + s) * q;
              return [p.w * f * q * sin(a), 0.01 + h, (p.l / 2) * f * q * cos(a)];
            },
            44,
            9,
            true,
          ),
          5 * 45,
          [0, 1, 0],
        ),
      );
      for (let i = 0; i < 5; i++) {
        const x = (rnd(s + i) - 0.5) * p.w * 1.1,
          z = (rnd(s + i + 9) - 0.5) * p.l * 0.7,
          r = 0.12 + 0.2 * rnd(s + i + 3);
        parts.push(
          lathe(
            K,
            'clear',
            Array.from({ length: 8 }, (_, j) => [r * cos(((j / 7) * PI) / 2), r * sin(((j / 7) * PI) / 2)]),
            16,
            K.at(x, 0.12, z),
          ),
        );
      }
    } else {
      const b = new K.Board();
      b.turned(
        [
          [0, -3.05],
          [0.24, -3.05, 1],
          [0.24, 3.05, 1],
          [0, 3.05],
        ],
        24,
        { at: K.at(0, 0.52, 0, 0, 0, PI / 2) },
      );
      parts.push(b.take('cream'));
      for (let i = -3; i <= 3; i++)
        b.turned(
          [
            [0.2, -0.17],
            [0.262, -0.16, 1],
            [0.262, 0.16, 1],
            [0.2, 0.17],
          ],
          24,
          { at: K.at(i * 0.82, 0.52, 0, 0, 0, PI / 2) },
        );
      parts.push(b.take('amber'));
      for (const x of [-3, 3]) b.box(x, 0.6, 0, 0.5, 1.1, 0.7, { bevel: 0.12 });
      parts.push(b.take('violet'));
    }
    p.g = ctx.moving(id, parts);
    p.g.position.set(p.x, p.y, p.z);
    p.g.rotation.y = p.yaw;
    p.g.visible = false;
  }
  const b = new K.Board(),
    slats = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      slats.push([0, 0.17 + i * 0.35, s * 0.62, 1.24, 0.3, 0.09]);
      slats.push([s * 0.62, 0.17 + i * 0.35, 0, 0.09, 0.3, 1.15]);
    }
  }
  for (const [x, y, z, a, h, d] of slats) b.box(x, y, z, a, h, d, { bevel: 0.025 });
  for (let i = 0; i < 4; i++) b.box((i - 1.5) * 0.32, 1.4, 0, 0.29, 0.08, 1.3, { bevel: 0.025 });
  const cream = b.take('cream');
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * 0.6, 0.7, z * 0.6, 0.2, 1.46, 0.2, { bevel: 0.05 });
  const whole = many(
      ctx,
      id,
      [
        cream,
        b.take('violet'),
        ...bolts(
          K,
          [-1, 1].flatMap((x) => [-1, 1].map((z) => K.at(x * 0.6, 1.43, z * 0.6))),
          0.08,
        ),
      ],
      crates.length,
    ),
    golden = many(
      ctx,
      id,
      [
        ((o) => ({ ...o, kind: 'amber' }))(cream),
        (brass(ctx), box(K, 'brass', 0, 0.72, 0, 1.36, 0.16, 1.36, { bevel: 0.04 })),
      ],
      1,
    ),
    plank = new K.Board();
  plank.box(0, 0, 0, 1.1, 0.28, 0.09, { bevel: 0.03 });
  const shards = many(ctx, id, [plank.take('cream')], crates.length * 7);
  ctx.on('smash', (e) => {
    S(e.x, e.y, e.z, 5, { vy: 4, spread: 3, size: 0.1 });
  });
  let t0 = -1;
  const group = ctx.group(id);
  void group;
  void T;
  void drips;
  let drip = 0;
  return {
    tick(dt, time) {
      if (!L.flags.chute) {
        for (const p of pieces) p.g.visible = false;
        for (const p of live) p.g.visible = false;
        whole.show(0);
        shards.show(0);
        golden.show(0);
        return;
      }
      t0 = L.time - L.flags.drainedAt - L.chute.wait;
      skin.uT.value = time;
      const h = L.me;
      for (const p of pieces) {
        const k = smooth((t0 * 150 - p.s) / 60),
          near = hypot(p.x - h.x, p.z - h.z) + abs(p.y - h.y) < 66;
        p.g.visible = near && k > 0;
        p.g.position.y = p.y - 9 * (1 - k) + (k < 1 ? 0.12 * sin(time * 40) * (1 - k) : 0);
      }
      for (const p of live) p.g.visible = t0 > 2.4 && hypot(p.x - h.x, p.z - h.z) < 62;
      golden.show(0);
      let n = 0,
        m = 0;
      for (const c of crates) {
        if (hypot(c.x - h.x, c.z - h.z) > 60 || t0 < 2.4) continue;
        if (c.gold && c.gone >= 9) {
          golden.set(0, c.x, c.y + 0.06 * abs(sin(time * 5)), c.z, 1.02, 1.02, 1.02, c.yaw);
          golden.show(1);
          golden.done();
          continue;
        }
        if (c.gone >= 9) {
          whole.set(n++, c.x, c.y, c.z, 0.9, 0.9, 0.9, c.yaw);
          continue;
        }
        if (c.gone < 1.3)
          for (let i = 0; i < 7; i++) {
            const q = c.gone,
              r = (a) => rnd(c.s * 3 + c.o + i * 5 + a) - 0.5,
              f = 7;
            shards.set(
              m++,
              c.x + sin(c.yaw) * f * q + r(1) * 9 * q,
              c.y + 0.7 + (5 + 4 * r(2)) * q - 13 * q * q,
              c.z + cos(c.yaw) * f * q + r(3) * 9 * q,
              1 - 0.5 * q,
              1 - 0.5 * q,
              1 - 0.5 * q,
              r(4) * 14 * q,
              r(5) * 16 * q,
              r(6) * 16 * q,
            );
          }
      }
      whole.show(n);
      shards.show(m);
      whole.done();
      shards.done();
      // Spray from under his soles.
      if (L.chute.on && L.s.hero.state === 'ground' && (drip -= dt) < 0) {
        drip = 0.05;
        S(h.x, h.y + 0.1, h.z, 1, { vx: h.vx * 0.4, vz: h.vz * 0.4, vy: 2.2, spread: 1.6, size: 0.075, life: 0.5 });
      }
    },
  };
}
