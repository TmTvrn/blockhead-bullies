// A finished bully for far away: 3,000 to 4,900 triangles, one draw for all of him and one for his face, about 1,300 triangles in the shadow. He moves with the
// near one because he hangs on the near one's own meshes: whatever pose(), tick(), weld.js or burst.js do with those, the far one does too.
//   const f = far(me)      once, after makeModel, dress (or rough) and makeActing        f.set(true)   far        f.set(false)   near again
//   f.at(d)                each picture instead of set(): d = metres to the camera. Far beyond 23, near again under 21 (options `dist` 22, `slack` 2)
//     options: { body: 3400, most: 4300, wild: 7000, shadow: 1300 } triangles. Up to `most` where 3,400 would move something by more than .04 units, up to `wild` where even
//     those would move it by more than .08; { small: .2, thin: .07 } parts under this size (units) are left out; { live: 260 } triangles of each soft mesh
//     { lists } what `node studies/crew/far/lists.mjs <name>` worked out before: about 5 times quicker at load. If it is not from this very model he works it out himself (f.stats.from says which)
//   f.on    f.mesh    f.stats { triangles, shadow, draws, ms, left out }    f.dispose()
// How: the painted meshes and his own hard ones are put into one list, screws and seams go, the rest is simplified (simplify.js), each corner keeps the color of its
// paint and reads its corner shadow from the baked sheet. A bone per near mesh. The near ones stay where they are, only in no layer, so that nobody draws them.
// What changes while he plays is read from the near one each picture: the color and light of his own materials (one texel per mesh) and the blows me.damage.hit() got (a short list).
// Soft things (springs, slime, glass: anything see-through, bending, half drawn or with a level) keep their material and corners and get a shorter list of triangles.
// Two bodies of one kind share the geometry.   The face is the near one's own: two triangles, every mood.   Left out: the fine paint. Rays do not hit him while he is far (layers).
import * as T from 'three';
import { simplify, weldCorners, partsOf } from './simplify.js';
import { unpack, unpackSoft } from './pack.js';
const { sqrt, min, max, log2, hypot, imul, round } = Math,
  NONE = 0,
  IDLE = () => ({
    time: 3,
    phase: 'idle',
    p: 0,
    move: 0,
    flash: 0,
    mode: '',
    yaw: 0,
    enraged: false,
    locked: false,
    reduce: false,
    extra: { calm: true },
  });
const count = (g) => (g.index?.count ?? g.attributes.position?.count ?? 0) / 3;
const chain = (o, root) => {
  for (; o; o = o.parent) {
    if (o === root) return true;
    if (!o.visible) return false;
  }
  return true;
};

// Formulas of crew/kit/stuff.js that come down to one color from afar, and how much darker it is there: blue rubber, sponge. Everything else with a formula stays soft.
const FORMULAS = [
    ['.80+.3*f;', 0.92],
    ['mix(1.05+.2*f-.1,.26,ho)', 0.72],
  ],
  tone = (m) =>
    Object.hasOwn(m, 'onBeforeCompile')
      ? FORMULAS.find(([k]) => String(m.customProgramCacheKey()).includes(k))?.[1]
      : 1,
  plain = (m) => tone(m) !== undefined;
const MADE = new Map(),
  DENTS = 32,
  HURT = new WeakMap(); // what was worked out per kind of bully; the blows each body took
export function far(
  me,
  {
    body = 3400,
    most = 4300,
    wild = 7000,
    shadow = 1300,
    small = 0.2,
    thin = 0.07,
    live = 260,
    dist = 22,
    slack = 2,
    lists,
  } = {},
) {
  const t0 = performance.now(),
    root = me.root,
    painted = new Set(
      me.meshes.filter((m) => !(me.own ?? []).includes(m) && !(me.parts ?? []).some((p) => p.mesh === m)),
    ),
    welded = [],
    own = [],
    faces = new Set(),
    stats = { out: 0 };
  // Things that take their shape only in his first pose.
  if (me.act?.pose) me.act.pose(IDLE());
  root.updateMatrixWorld(true);
  for (const f of [me.face, ...(Array.isArray(me.faces) ? me.faces : [])]) if (f?.mesh) faces.add(f.mesh);
  root.traverse((o) => {
    if (!o.isMesh || painted.has(o)) return;
    if (o.isSkinnedMesh) {
      if (o.name === 'welded') welded.push(o);
      return;
    }
    if (o.name.startsWith('face') && o.material.transparent && count(o.geometry) === 2) faces.add(o);
    if (!faces.has(o) && o.geometry.attributes.position) own.push(o);
  });

  // ---- who goes into the one mesh, and who stays soft
  const bones = [],
    soft = [],
    box = new T.Box3(),
    v = new T.Vector3();
  const flat = (o) => {
    box.setFromBufferAttribute(o.geometry.attributes.position);
    return !(hypot(...box.getSize(v)) > 1e-3);
  }; // no shape yet
  const hard = (o) => {
    const m = o.material;
    return (
      !Array.isArray(m) &&
      !m.isShaderMaterial &&
      !m.transparent &&
      !(m.transmission > 0) &&
      m.blending === T.NormalBlending &&
      !m.map &&
      plain(m) &&
      !o.power &&
      !o.isPoints &&
      !o.instanceColor &&
      !Object.hasOwn(o, 'onBeforeRender') &&
      whole(o.geometry) &&
      !o.geometry.attributes.position.isInterleavedBufferAttribute &&
      Object.keys(o.geometry.morphAttributes).length === 0 &&
      o.geometry.attributes.position.usage !== T.DynamicDrawUsage
    );
  };
  const whole = (g) => g.drawRange.start === 0 && g.drawRange.count >= count(g) * 3; // nothing of it is held back
  const src = []; // { g, bone(s), color, rough, metal, coat, glow, paint }
  for (const m of painted) src.push({ m, g: m.geometry, bones: [bones.push({ o: m, i: -1 }) - 1] });
  for (const m of own) {
    const many = m.isInstancedMesh ? m.instanceMatrix.count : 0;
    if (!hard(m) || flat(m) || !chain(m, root) || many > 64) {
      soft.push({ m, id: own.indexOf(m), g: m.geometry, low: null });
      continue;
    }
    const s = {
      m,
      g: m.geometry,
      id: own.indexOf(m),
      version: m.geometry.attributes.position.version,
      own: true,
      many,
      bones: [],
    };
    if (many) for (let i = 0; i < many; i++) s.bones.push(bones.push({ o: m, i, s }) - 1);
    else s.bones.push(bones.push({ o: m, i: -1, s }) - 1);
    src.push(s);
  }

  // ---- a second body of the same bully has the same corners: nothing is worked out twice, and both draw one geometry
  let nv = 0,
    ni = 0,
    sum = 0;
  const sheet = src.map((s) => (!s.own && me.maps && s.g.attributes.uv ? s.g.attributes.uv.array : null)),
    dip = (a, k) => {
      if (a) for (let i = 0; i < a.length; i += 11) sum = (imul(sum, 31) + round(a[i] * k)) | 0;
    };
  const looks = src.map((s, q) => skinOf(s, !!sheet[q])),
    casts = src.map((s) => s.m.castShadow || !s.own),
    colors = src.map((s) => (s.own && s.m.material.vertexColors ? s.g.attributes.color : null));
  src.forEach((s, q) => {
    s.from = nv;
    nv += s.g.attributes.position.count;
    ni += count(s.g) * 3;
    dip(s.g.attributes.position.array, 1e4);
    dip(sheet[q], 1e4);
    dip(colors[q]?.array, 255);
    dip(
      [looks[q].tone, looks[q].rough, looks[q].metal, looks[q].coat, casts[q] ? 1 : 0, s.many].flatMap((x) =>
        Array(11).fill(x),
      ),
      1e3,
    );
  });
  const sizes = [body, most, wild, shadow, small, thin, live].join(),
    id = [root.name, nv, ni, sum, own.length, sizes].join('|'),
    known = MADE.get(id) ?? { users: 0, soft: new Map() };
  if (!MADE.has(id)) {
    const m =
        lists || lists === null ? { nv, ni, own: own.length, bones: bones.length, sizes, mark: markOf(src) } : null,
      fits =
        lists && Object.keys(m).every((k) => (k === 'mark' ? Math.abs(m.mark - lists.mark) < 0.5 : m[k] === lists[k]));
    known.from = fits ? 'list' : 'worked out';
    known.mark = m;
    if (fits) {
      finish(unpack(lists.data));
      for (const [k, text] of Object.entries(lists.soft)) {
        const { index, from } = unpackSoft(text);
        known.soft.set(k, { index: new T.BufferAttribute(index, 1), from });
      }
    } else finish(build());
    MADE.set(id, known);
  }
  known.users++;
  const { g, lit, total, ball } = known;
  Object.assign(stats, { out: known.out, error: known.error, from: known.from });

  function build() {
    // ---- all corners in one list, one number per place, part and color
    const P = new Float32Array(nv * 3),
      N = new Float32Array(nv * 3),
      tag = new Int32Array(nv),
      who = new Uint16Array(nv),
      I = new Int32Array(ni),
      hue = colors.some(Boolean) ? new Float32Array(nv * 3).fill(1) : null;
    let k = 0;
    src.forEach((s, q) => {
      const p = s.g.attributes.position,
        kind = s.g.attributes.kind,
        ix = s.g.index?.array,
        c = count(s.g) * 3;
      let n = s.g.attributes.normal;
      if (!n) {
        const g = s.g.clone();
        g.computeVertexNormals();
        n = g.attributes.normal;
      }
      P.set(p.array.length === p.count * 3 ? p.array : p.array.subarray(0, p.count * 3), s.from * 3);
      N.set(n.array.length === p.count * 3 ? n.array : n.array.subarray(0, p.count * 3), s.from * 3);
      for (let i = 0; i < p.count; i++) {
        tag[s.from + i] = q * 64 + (kind ? kind.array[i] * 4 : 0);
        who[s.from + i] = q;
      }
      for (let i = 0; i < c; i++) I[k++] = s.from + (ix ? ix[i] : i);
      if (colors[q])
        for (let i = 0; i < p.count; i++)
          for (let a = 0; a < 3; a++) hue[(s.from + i) * 3 + a] = colors[q].getComponent(i, a);
    });
    // Two colors in one place are a border, and a border is an edge. Whether something is small is asked without them.
    const plainly = hue && weldCorners(P, tag);
    if (hue)
      for (let i = 0; i < nv; i++)
        tag[i] +=
          (round(min(hue[i * 3], 1) * 31) * 1024 +
            round(min(hue[i * 3 + 1], 1) * 31) * 32 +
            round(min(hue[i * 3 + 2], 1) * 31)) *
          65536;
    const w = weldCorners(P, tag),
      W = new Float32Array(w.n * 3),
      H = hue && new Float32Array(w.n * 3);
    for (let i = 0; i < w.n; i++) {
      const f = w.first[i] * 3;
      for (let a = 0; a < 3; a++) {
        W[i * 3 + a] = P[f + a];
        if (H) H[i * 3 + a] = hue[f + a];
      }
    }
    const J = new Int32Array(ni);
    for (let i = 0; i < ni; i++) J[i] = w.of[I[i]];

    // ---- what is too small to be seen goes
    let part = partsOf(J, w.n);
    if (hue) {
      const L = new Int32Array(ni);
      for (let i = 0; i < ni; i++) L[i] = plainly.of[I[i]];
      const p = partsOf(L, plainly.n);
      part = { n: p.n, of: Int32Array.from(w.first, (i) => p.of[plainly.of[i]]) };
    }
    const lo = new Float32Array(part.n * 3).fill(1e9),
      hi = new Float32Array(part.n * 3).fill(-1e9);
    for (let i = 0; i < w.n; i++)
      for (let a = 0; a < 3; a++) {
        const o = part.of[i] * 3 + a,
          x = W[i * 3 + a];
        if (x < lo[o]) lo[o] = x;
        if (x > hi[o]) hi[o] = x;
      }
    // A cast block is flat faces and narrow bevels: its big new faces stay flat, no bevel may shine across them. Round things keep their round normals.
    const plane = new Float32Array(part.n),
      area = new Float32Array(part.n);
    for (let i = 0; i < ni; i += 3) {
      const a = I[i] * 3,
        b = I[i + 1] * 3,
        c = I[i + 2] * 3,
        ux = P[b] - P[a],
        uy = P[b + 1] - P[a + 1],
        uz = P[b + 2] - P[a + 2],
        vx = P[c] - P[a],
        vy = P[c + 1] - P[a + 1],
        vz = P[c + 2] - P[a + 2],
        x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx,
        l = sqrt(x * x + y * y + z * z),
        p = part.of[J[i]];
      area[p] += l;
      if (
        min(
          N[a] * x + N[a + 1] * y + N[a + 2] * z,
          N[b] * x + N[b + 1] * y + N[b + 2] * z,
          N[c] * x + N[c + 1] * y + N[c + 2] * z,
        ) >
        0.995 * l
      )
        plane[p] += l;
    }
    for (let p = 0; p < part.n; p++) plane[p] /= area[p] || 1; // area: twice the real one
    const size = Array.from({ length: part.n }, (_, i) =>
        [0, 1, 2].map((a) => hi[i * 3 + a] - lo[i * 3 + a]).sort((p, q) => q - p),
      ),
      group = (i) => src[who[w.first[i]]].many;
    let out = 0;
    // Teeth and other working edges stay longer than a seam or a screw. An error weighs more on a small or narrow part: a peg is a shard sooner than a wall is. And more on a
    // wall with a liquid close behind it: flat pieces of it would cut through the liquid.
    const edge = (p) => ((tag[w.first[p]] & 63) >> 2 === 4 ? 0.65 : 1),
      weigh = new Float32Array(w.n);
    for (let i = 0; i < w.n; i++) {
      const p = part.of[i];
      weigh[i] = min(3, max(1, (6 * size[p][0]) / (area[p] + 1e-3)));
    }
    bands(W, part, lo, hi, weigh);
    dam(W, w, who, weigh);
    const keep = [],
      bits = new Map();
    for (let i = 0; i < ni; i += 3) {
      const p = J[i],
        s = size[part.of[p]],
        many = group(p);
      if (many) {
        const q = who[w.first[p]];
        (bits.get(q) ?? bits.set(q, []).get(q)).push(J[i], J[i + 1], J[i + 2]);
      } else if (s[0] < small * edge(p) || s[1] < thin * edge(p)) out++;
      else keep.push(J[i], J[i + 1], J[i + 2]);
    }
    // Links of belts and chains: each a plain block. The biggest piece of a link is enough.
    const links = [];
    let used = 0;
    for (const [q, l] of bits) {
      const big = max(...new Set(l.map((p) => size[part.of[p]][0] * size[part.of[p]][1]))),
        only = l.filter((p) => size[part.of[p]][0] * size[part.of[p]][1] >= big * 0.7),
        n = src[q].many,
        goal = min(only.length / 3, max(12, (640 / n) | 0)),
        r = simplify(W, only, { goals: [goal], free: 0.02 })[0];
      links.push({ q, tri: r.tri, n });
      used += (r.tri.length / 3) * n;
    }
    const [near, dark] = simplify(W, keep, {
      goals: [max(body - used, body * 0.5), max(shadow - used, shadow * 0.5)],
      free: 0.012,
      fine: 0.04,
      most: most - used,
      wild: wild - used,
      tone: H,
      weigh,
    });

    // ---- corners for the picture. Each takes normal, paint and corner shadow of that old corner in the same place which looks the way the new face does
    const nextOf = new Int32Array(nv).fill(-1),
      firstOf = new Int32Array(w.n).fill(-1);
    for (let i = nv - 1; i >= 0; i--) {
      nextOf[i] = firstOf[w.of[i]];
      firstOf[w.of[i]] = i;
    }
    // How open a place is gets read a little inside of the biggest old face at the corner, not on its very edge: towards the two mates.
    const wide = new Float32Array(nv),
      widest = new Float32Array(nv),
      face = new Int32Array(nv).fill(-1),
      taken = new Uint8Array(w.n);
    for (const l of [near.tri, dark.tri, ...links.map((l) => l.tri)]) for (const i of l) taken[i] = 1;
    for (let i = 0; i < ni; i += 3) {
      if (!taken[J[i]] && !taken[J[i + 1]] && !taken[J[i + 2]]) continue;
      const A = I[i] * 3,
        B = I[i + 1] * 3,
        C = I[i + 2] * 3,
        ux = P[B] - P[A],
        uy = P[B + 1] - P[A + 1],
        uz = P[B + 2] - P[A + 2],
        vx = P[C] - P[A],
        vy = P[C + 1] - P[A + 1],
        vz = P[C + 2] - P[A + 2],
        e = uy * vz - uz * vy,
        h = uz * vx - ux * vz,
        j = ux * vy - uy * vx,
        area = sqrt(e * e + h * h + j * j) + 1e-9;
      for (let a = 0; a < 3; a++) {
        const o = I[i + a];
        wide[o] += area;
        if (area > widest[o]) {
          widest[o] = area;
          face[o] = i;
        }
      }
    }
    const old = [],
      mates = [],
      limbs = [],
      bent = [],
      index = [],
      given = new Map();
    function corner(i, bone, turn) {
      // i: the old corner; turn: it cannot give the normal
      const o = given.get(i * 1024 + bone);
      if (o !== undefined && !turn) return o;
      const id = old.push(i) - 1,
        f = face[i];
      limbs.push(bone);
      bent.push(turn);
      for (let a = 0; a < 3; a++) if (f < 0 ? a < 2 : I[f + a] !== i) mates.push(f < 0 ? i : I[f + a]);
      while (mates.length < old.length * 2) mates.push(i);
      if (!turn) given.set(i * 1024 + bone, id);
      return id;
    }
    const pick = [0, 0, 0],
      fit = [0, 0, 0];
    function faces3(tri, own, dim) {
      // own: the bone, or -1 = the one of the mesh it came from
      for (let t = 0; t < tri.length; t += 3) {
        const a = tri[t] * 3,
          b = tri[t + 1] * 3,
          d = tri[t + 2] * 3,
          ux = W[b] - W[a],
          uy = W[b + 1] - W[a + 1],
          uz = W[b + 2] - W[a + 2],
          vx = W[d] - W[a],
          vy = W[d + 1] - W[a + 1],
          vz = W[d + 2] - W[a + 2];
        let x = uy * vz - uz * vy,
          y = uz * vx - ux * vz,
          z = ux * vy - uy * vx;
        const l = sqrt(x * x + y * y + z * z) || 1;
        x /= l;
        y /= l;
        z /= l;
        const q = who[w.first[tri[t]]],
          bone = own < 0 ? src[q].bones[0] : own;
        if (dim && !casts[q]) continue;
        for (let j = 0; j < 3; j++) {
          let best = -1,
            d = -9;
          for (let i = firstOf[tri[t + j]]; i >= 0; i = nextOf[i]) {
            if (dim && given.has(i * 1024 + bone)) {
              best = i;
              d = 1;
              break;
            }
            const e = N[i * 3] * x + N[i * 3 + 1] * y + N[i * 3 + 2] * z + min(wide[i], 1) * 0.02;
            if (e > d) {
              d = e;
              best = i;
            }
          }
          pick[j] = best;
          fit[j] = d;
        }
        const flat = l > 0.06 && plane[part.of[tri[t]]] > 0.6;
        for (let j = 0; j < 3; j++)
          index.push(corner(pick[j], bone, (fit[j] < 0.6 || (flat && fit[j] < 0.99)) && !dim ? [x, y, z] : null));
      }
    }
    faces3(near.tri, -1);
    for (const l of links) for (const b of src[l.q].bones) faces3(l.tri, b);
    const lit = index.length;
    // The shadow has its own, still shorter list over the same corners. Things that cast none are not in it.
    faces3(dark.tri, -1, true);
    for (const l of links) for (const b of src[l.q].bones) faces3(l.tri, b, true);

    return { old, mates, bone: limbs, bent, index, lit, out, error: near.error };
  }

  // ---- the geometry: which old corners it takes is all that has to be known
  function finish({ old, mates, bone, bent, index, lit, out, error }) {
    const nc = old.length,
      p = new Float32Array(nc * 3),
      n = new Float32Array(nc * 3),
      uv = new Float32Array(nc * 2),
      tint = new Float32Array(nc * 4),
      feel = new Float32Array(nc * 4),
      joint = new Uint16Array(nc * 4),
      ones = new Float32Array(nc * 4),
      from = src.map((s) => s.from),
      reach = bones.map(() => new T.Box3());
    for (let c = 0; c < nc; c++) {
      let q = 0,
        b = src.length;
      while (b - q > 1) {
        const m = (q + b) >> 1;
        if (from[m] <= old[c]) q = m;
        else b = m;
      }
      const s = src[q],
        j = old[c] - s.from,
        l = looks[q],
        a = s.g.attributes,
        turn = bent[c],
        hue = colors[q],
        u = sheet[q];
      if (!a.normal && !turn) {
        s.g = s.g.clone();
        s.g.computeVertexNormals();
      }
      v.fromBufferAttribute(a.position, j).toArray(p, c * 3);
      reach[bone[c]].expandByPoint(v);
      if (turn) for (let k = 0; k < 3; k++) n[c * 3 + k] = turn[k];
      else v.fromBufferAttribute(s.g.attributes.normal, j).toArray(n, c * 3);
      const x = s.own ? undefined : a.kind?.array[j],
        k = x === undefined ? l : x === 4.25 ? BRIGHT : KINDS[x | 0],
        i = c * 4;
      if (k === l) for (let e = 0; e < 3; e++) tint[i + e] = l.tone * (hue ? hue.getComponent(j, e) : 1);
      else k.color.toArray(tint, i);
      tint[i + 3] = k.coat;
      feel[i] = k.rough;
      feel[i + 1] = k.metal;
      feel[i + 2] = u ? 1 : 0;
      feel[i + 3] = q;
      joint[i] = bone[c];
      ones[i] = 1;
      if (u)
        for (let e = 0; e < 2; e++) {
          const o = u[j * 2 + e];
          uv[c * 2 + e] =
            o + ((o + u[(mates[c * 2] - s.from) * 2 + e] + u[(mates[c * 2 + 1] - s.from) * 2 + e]) / 3 - o) * 0.8;
        }
    }
    const g = new T.BufferGeometry(),
      at = (name, a, n) => g.setAttribute(name, new T.BufferAttribute(a, n));
    at('position', p, 3);
    at('normal', n, 3);
    at('paintuv', uv, 2);
    at('tint', tint, 4);
    at('feel', feel, 4);
    at('skinIndex', joint, 4);
    at('skinWeight', ones, 4);
    g.setIndex(new T.BufferAttribute(nc > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1));
    g.setDrawRange(0, lit);
    Object.assign(known, {
      g,
      lit,
      total: index.length,
      corners: nc,
      out,
      error,
      ball: reach.map((b) => (b.isEmpty() ? null : b.getBoundingSphere(new T.Sphere()))),
    });
    if (lists === null) known.plan = { old, mates, bone, bent, index, lit, out, error }; // lists.mjs asks for it
  }

  // A thin round band lies close on something round (a collar on a pipe). With few sides it would sink in there and show in shreds: its outside keeps them.
  function bands(W, part, lo, hi, weigh) {
    const n = part.of.length,
      wide = (p, a) => hi[p * 3 + a] - lo[p * 3 + a],
      axis = new Int8Array(part.n),
      inner = new Float32Array(part.n).fill(1),
      R = new Float32Array(n);
    for (let p = 0; p < part.n; p++) {
      const d = [0, 1, 2].map((a) => wide(p, a)),
        a = d.indexOf(min(...d)),
        x = d[(a + 1) % 3],
        y = d[(a + 2) % 3];
      axis[p] = min(x, y) > 0.95 * max(x, y) && d[a] < 0.6 * x && x > 0.6 ? a : -1;
    }
    for (let i = 0; i < n; i++) {
      const p = part.of[i],
        a = axis[p];
      if (a < 0) continue;
      let q = 0;
      for (let b = 0; b < 3; b++) if (b !== a) q += (2 * W[i * 3 + b] - lo[p * 3 + b] - hi[p * 3 + b]) ** 2;
      R[i] = sqrt(q) / wide(p, (a + 1) % 3);
      inner[p] = min(inner[p], R[i]);
    }
    const band = (p) => axis[p] >= 0 && inner[p] > 0.76 && inner[p] < 0.92;
    if (inner.filter((_, p) => band(p)).length < 16) return; // a few of them cost more elsewhere than they give
    for (let i = 0; i < n; i++) if (R[i] > 0.975 && band(part.of[i])) weigh[i] = max(weigh[i], 40);
  }

  function dam(W, w, who, weigh) {
    const m = new T.Matrix4(),
      cell = 0.12,
      name = (x, y, z) => imul(x, 73856093) ^ imul(y, 19349663) ^ imul(z, 83492791),
      wet = soft.filter((s) => s.m.material.userData?.mid);
    if (!wet.length) return;
    for (const s of wet) {
      const near = src.map(({ m: o, own }) => !own && m.copy(o.matrixWorld).invert().multiply(s.m.matrixWorld).clone()),
        p = s.m.geometry.attributes.position;
      near.forEach((m, q) => {
        if (!m) return;
        const at = new Set(),
          b = new T.Box3();
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(m);
          b.expandByPoint(v);
          const c = [v.x, v.y, v.z].map((x) => Math.floor(x / cell - 0.5));
          for (let k = 0; k < 8; k++) at.add(name(c[0] + (k & 1), c[1] + ((k >> 1) & 1), c[2] + (k >> 2)));
        }
        b.expandByScalar(cell);
        for (let i = 0; i < w.n; i++)
          if (
            who[w.first[i]] === q &&
            b.containsPoint(v.set(W[i * 3], W[i * 3 + 1], W[i * 3 + 2])) &&
            at.has(name(Math.floor(v.x / cell), Math.floor(v.y / cell), Math.floor(v.z / cell)))
          )
            weigh[i] = max(weigh[i], 40);
      });
    }
  }

  // ---- his own mesh over it. One texel per near mesh says what changes: color (and the number of its joint, for the dents) and light of its own
  const hurt = dentsOf(me, painted),
    now = new Float32Array(src.length * 8).fill(1),
    skin = new T.DataTexture(now, src.length, 2, T.RGBAFormat, T.FloatType),
    c = new T.Color(),
    was = [0, 0, 0, 0, 0, 0];
  const recolor = () => {
    src.forEach((s, q) => {
      if (!s.own || s.soft) return;
      const m = s.m.material,
        i = q * 4,
        j = (src.length + q) * 4;
      for (let a = 0; a < 3; a++) {
        was[a] = now[i + a];
        was[a + 3] = now[j + a];
      }
      if (m.isMeshBasicMaterial) {
        now[i] = now[i + 1] = now[i + 2] = 0;
        m.color.toArray(now, j);
      } else {
        (m.color ?? c.set(0xffffff)).toArray(now, i);
        (m.emissive ? c.copy(m.emissive).multiplyScalar(m.emissiveIntensity ?? 1) : c.set(0)).toArray(now, j);
      }
      for (let a = 0; a < 3; a++) if (was[a] !== now[i + a] || was[a + 3] !== now[j + a]) skin.needsUpdate = true;
    });
  };
  src.forEach((s, q) => {
    now[q * 4 + 3] = s.own ? -1 : (hurt?.limbs.get(s.m.userData.toy) ?? -1);
    now[(src.length + q) * 4 + 3] = s.own && s.m.material.isMeshBasicMaterial ? 1 : 0;
    if (!s.own) now.fill(0, (src.length + q) * 4, (src.length + q) * 4 + 3);
  });
  skin.needsUpdate = true;
  recolor();
  const mat = farPaint(me, skin, hurt),
    skeleton = new T.Skeleton(
      bones.map((b) => b.o),
      bones.map(() => new T.Matrix4()),
    ),
    mesh = new T.SkinnedMesh(g, mat);
  if (src.some((s) => s.own && s.m.material.side === T.DoubleSide)) mat.side = T.DoubleSide;
  mesh.name = 'far';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.visible = false;
  mesh.bind(skeleton, new T.Matrix4());
  mesh.boundingSphere = new T.Sphere();
  mesh.raycast = () => {};
  mesh.onBeforeShadow = () => g.setDrawRange(lit, total - lit);
  mesh.onAfterShadow = () => g.setDrawRange(0, lit);
  const long = total - lit;

  // ---- every picture: who is there, and where
  let on = false;
  const seen = new Uint8Array(bones.length),
    still = new Map(),
    all = new T.Box3(),
    s1 = new T.Sphere(),
    m4 = new T.Matrix4();
  const shown = (o) => {
    if (!o.visible && !(painted.has(o) && welded.some((x) => x.visible))) return false;
    let p = o.parent,
      top = o;
    for (; p; p = p.parent) {
      if (!p.visible) return false;
      top = p;
    }
    return top === still.top;
  };
  const place = (b) =>
    b.i < 0 ? b.o.matrixWorld : m4.fromArray(b.o.instanceMatrix.array, b.i * 16).premultiply(b.o.matrixWorld);
  const update = mesh.updateMatrixWorld;
  mesh.updateMatrixWorld = function (force) {
    update.call(this, force);
    if (!on) return;
    let top = this;
    while (top.parent) top = top.parent;
    still.top = top;
    let n = 0,
      last = null,
      here = false;
    all.makeEmpty();
    bones.forEach((b, i) => {
      if (b.o !== last) {
        last = b.o;
        here = shown(b.o) && !b.s?.soft && b.o.matrixWorld.getMaxScaleOnAxis() > 1e-4;
        if (
          b.s &&
          !b.s.soft &&
          (b.o.geometry !== b.s.g0 || b.o.geometry.attributes.position.version !== b.s.version || !whole(b.o.geometry))
        ) {
          bends(b.s);
          here = false;
        }
      }
      seen[i] = here && (b.i < 0 || b.i < b.o.count) ? 1 : 0;
      if (!seen[i] || !ball[i]) return;
      n++;
      s1.copy(ball[i]).applyMatrix4(place(b));
      all.expandByPoint(v.copy(s1.center).addScalar(s1.radius));
      all.expandByPoint(v.copy(s1.center).addScalar(-s1.radius));
    });
    recolor();
    for (const s of soft) {
      if (!s.was && !s.poor) thinOut(s, true);
      if (s.was) {
        share(s);
        opens(s);
      }
    }
    this.visible = n > 0;
    if (n) {
      all.getBoundingSphere(this.boundingSphere);
      this.boundingSphere.radius *= 1.1;
      this.boundingSphere.applyMatrix4(this.bindMatrixInverse);
    }
  };
  skeleton.update = function () {
    const M = this.boneMatrices;
    bones.forEach((b, i) => {
      if (seen[i]) place(b).toArray(M, i * 16);
      else M.fill(0, i * 16, i * 16 + 16);
    });
    if (this.boneTexture) this.boneTexture.needsUpdate = true;
  };
  for (const s of src) if (s.own) s.g0 = s.m.geometry;

  // A mesh whose corners are shared on purpose: two in one place differ in color, sheet or light, and stay two.
  const sides = (g, hue) => {
    const n = g.attributes.position.count,
      tag = new Int32Array(n);
    for (const k in g.attributes) {
      const a = g.attributes[k];
      if (hue ? k === 'color' : k !== 'position' && a.count === n)
        for (let i = 0; i < n; i++)
          for (let j = 0; j < a.itemSize; j++) tag[i] = Math.imul(tag[i], 31) + Math.round(a.getComponent(i, j) * 50);
    }
    return tag;
  };
  // Of the corners that share a place, the one whose normal fits the new face: the other side of a ribbon may have another color.
  const turned = (A, normal, u, r) => {
    if (!normal) return [...r].map((i) => u.first[i]);
    const chainOf = new Int32Array(u.of.length).fill(-1),
      start = new Int32Array(u.n).fill(-1);
    for (let i = u.of.length - 1; i >= 0; i--) {
      chainOf[i] = start[u.of[i]];
      start[u.of[i]] = i;
    }
    const out = [];
    let hit = false;
    for (let i = 0; i < min(9, normal.count) && !hit; i++) hit = normal.getX(i) || normal.getY(i) || normal.getZ(i);
    if (!hit) return [...r].map((i) => u.first[i]);
    for (let t = 0; t < r.length; t += 3) {
      const [a, b, d] = [0, 1, 2].map((j) => u.first[r[t + j]] * 3),
        ux = A[b] - A[a],
        uy = A[b + 1] - A[a + 1],
        uz = A[b + 2] - A[a + 2],
        vx = A[d] - A[a],
        vy = A[d + 1] - A[a + 1],
        vz = A[d + 2] - A[a + 2],
        x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx;
      for (let j = 0; j < 3; j++) {
        let best = u.first[r[t + j]],
          m = -Infinity;
        for (let i = start[r[t + j]]; i >= 0; i = chainOf[i]) {
          const e = normal.getX(i) * x + normal.getY(i) * y + normal.getZ(i) * z;
          if (e > m) {
            m = e;
            best = i;
          }
        }
        out.push(best);
      }
    }
    return out;
  };
  // ---- soft meshes: the same corners, fewer triangles. Made when they first have a shape
  const shorter = (s) => {
    const o = s.m,
      g0 = o.geometry,
      n = count(g0),
      many = o.isInstancedMesh ? o.instanceMatrix.count : 1;
    if (s.low && s.g === g0) return s.low;
    if (many < 3 && (n < 60 || (n <= 1000 && o.material.isMeshBasicMaterial))) {
      s.poor = true;
      return null;
    } // strokes of light: thin, often shut at first, never in the shadow
    if (!shown(o) || flat(o)) return null;
    const p = g0.attributes.position,
      key = `${s.id}|${n}|${p.count}|${(s.turn ??= 0)}`;
    let l = known.soft.get(key);
    if (!l) known.soft.set(key, (l = pickOut(o, g0, n, many, p)));
    const low = new T.BufferGeometry();
    for (const a in g0.attributes) low.setAttribute(a, g0.attributes[a]);
    low.setIndex(l.index);
    low.boundingSphere = g0.boundingSphere;
    s.g = g0;
    s.from = l.from;
    s.drawn = 0;
    s.wide = extent(p);
    s.version = p.version;
    loose(s);
    return (s.low = low);
  };
  const pickOut = (o, g0, n, many, p) => {
    const A = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      A[i * 3] = p.getX(i);
      A[i * 3 + 1] = p.getY(i);
      A[i * 3 + 2] = p.getZ(i);
    }
    const hue = o.material.vertexColors && g0.attributes.color,
      u = weldCorners(A, (g0.index || hue) && !o.isInstancedMesh ? sides(g0, !g0.index) : null),
      B = new Float32Array(u.n * 3);
    for (let i = 0; i < u.n; i++) for (let j = 0; j < 3; j++) B[i * 3 + j] = A[u.first[i] * 3 + j];
    const ix = g0.index?.array,
      L = Array.from({ length: n * 3 }, (_, i) => u.of[ix ? ix[i] : i]),
      of = (a) => {
        if (!a) return null;
        const Z = new Float32Array(u.n * 3);
        for (let i = 0; i < u.n; i++) for (let j = 0; j < 3; j++) Z[i * 3 + j] = a.getComponent(u.first[i], j);
        return Z;
      };
    const r = simplify(B, L, {
        shade: o.isInstancedMesh ? null : of(g0.attributes.normal),
        tone: of(hue),
        goals: [
          many > 1
            ? max(many > 60 ? 8 : many > 30 ? 12 : 40, ((live * 2) / many) | 0)
            : o.material.userData?.mid
              ? max(live, 700)
              : max(live, min(900, (n / 5) | 0)),
        ],
      })[0],
      T0 = turned(A, g0.attributes.normal, u, r.tri);
    return {
      index: new T.BufferAttribute(p.count > 65535 ? new Uint32Array(T0) : new Uint16Array(T0), 1),
      from: r.from,
    };
  };
  // Something that was flat or shut when its list was made (a drum skin, rings on the floor) and opens up now gets a new list, three times at most.
  const extent = (p) => {
    box.makeEmpty();
    const k = max(1, (p.count / 300) | 0);
    for (let i = 0; i < p.count; i += k) box.expandByPoint(v.fromBufferAttribute(p, i));
    return box.getSize(v).toArray();
  };
  const opens = (s) => {
    const p = s.g.attributes.position;
    if (s.turn > 2 || p.version === s.version || s.m.isInstancedMesh) return;
    s.version = p.version;
    if (!extent(p).some((x, a) => x > s.wide[a] * 1.6 + 0.08)) return;
    thinOut(s, false);
    s.turn++;
    loose(s);
    thinOut(s, true);
  };
  // His acting draws only a part of it (cracks that grow, a wire that winds off): the same share here. The triangles are still in their order.
  const before = (l, k) => {
    let a = 0,
      b = l.length;
    while (a < b) {
      const m = (a + b) >> 1;
      if (l[m] < k) a = m + 1;
      else b = m;
    }
    return a;
  };
  const share = (s) => {
    const r = s.was.drawRange;
    if (r.count === s.drawn && r.start === s.start) return;
    s.drawn = r.count;
    s.start = r.start;
    if (whole(s.was)) s.low.setDrawRange(0, Infinity);
    else {
      const a = before(s.from, r.start / 3);
      s.low.setDrawRange(a * 3, (before(s.from, (r.start + r.count) / 3) - a) * 3);
    }
  };
  // The corners belong to the near one: they must not go with the short list.
  const loose = (s) => {
    if (!s.low) return;
    for (const a in s.low.attributes) s.low.deleteAttribute(a);
    s.low.setIndex(null);
    s.low.dispose();
    s.low = null;
  };
  const thinOut = (s, yes) => {
    if (yes) {
      const l = shorter(s);
      if (l) {
        s.was = s.m.geometry;
        s.lit = s.was.attributes.normal?.version;
        s.m.geometry = l;
        share(s);
      }
    } else if (s.was) {
      if (s.m.geometry === s.low) {
        s.m.geometry = s.was;
        mend(s);
      }
      s.was = null;
    }
  };
  // Acting that calls computeVertexNormals() did so on the short list: corners that are not in it have none now, and would be black until his next pose (after a burst there is none).
  const mend = ({ was: g, lit }) => {
    const n = g.attributes.normal;
    if (!n || n.version === lit) return;
    for (let i = 0; i < n.count; i++) if (!n.getX(i) && !n.getY(i) && !n.getZ(i)) return g.computeVertexNormals();
  };
  // A hard mesh whose corners move after all: from now on it is a soft one.
  const bends = (s) => {
    s.soft = true;
    const o = { m: s.m, id: s.id, g: null, low: null };
    soft.push(o);
    if (masks.has(s.m)) {
      s.m.layers.mask = masks.get(s.m);
      masks.delete(s.m);
    }
    if (on) thinOut(o, true);
  };
  const masks = new Map(),
    plates = [...faces].map(({ material: m }) => ({
      m,
      o: [m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits],
    }));
  let gone = false;
  const f = {
    mesh,
    stats,
    known,
    get on() {
      return on;
    },
    set(yes) {
      yes = !!yes;
      if (yes && root.parent && mesh.parent !== root.parent) root.parent.add(mesh);
      if (yes === on) return f;
      on = yes;
      mesh.visible = false;
      for (const m of [...painted, ...welded, ...src.filter((s) => s.own && !s.soft).map((s) => s.m)])
        if (yes) {
          masks.set(m, m.layers.mask);
          m.layers.mask = NONE;
        } else if (masks.has(m)) {
          m.layers.mask = masks.get(m);
          masks.delete(m);
        }
      for (const s of soft) thinOut(s, yes);
      for (const { m, o } of plates)
        [m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits] = yes ? [true, -1, -4] : o; // the plate is .003 behind the face: too little for a far eye
      return f;
    },
    at: (d) => f.set(d > dist + (on ? -slack : slack) / 2),
    dispose() {
      if (gone) return;
      gone = true;
      f.set(false);
      mesh.removeFromParent();
      if (!--known.users) g.dispose();
      mat.dispose();
      skin.dispose();
      skeleton.dispose();
      soft.forEach(loose);
    }, // what was worked out stays for the next of his kind
  };
  still.top = root;
  while (still.top.parent) still.top = still.top.parent;
  for (const s of soft) shorter(s);
  const softly = soft.filter((s) => chain(s.m, root) && s.m.name !== ''),
    tris = (s) => count(s.low ?? s.m.geometry) * (s.m.isInstancedMesh ? s.m.count : 1);
  Object.assign(stats, {
    long: long / 3,
    body: lit / 3,
    shadow: long / 3 + soft.filter((s) => chain(s.m, root) && s.m.castShadow).reduce((n, s) => n + tris(s), 0),
    soft: softly.map((s) => `${s.m.name} ${tris(s)}`),
    triangles: lit / 3 + 2 * faces.size + soft.filter((s) => chain(s.m, root)).reduce((n, s) => n + tris(s), 0),
    draws: 1 + faces.size + soft.filter((s) => chain(s.m, root)).length,
    corners: known.corners,
    bones: bones.length,
    ms: Math.round(performance.now() - t0),
  });
  return f;
}
// What a material looks like from afar: one color, gloss, light of its own. For the baked parts one of each per kind (bullies-v2/skin/fields.js), the middle of the
// clean paint: read from the sheet, a big face would fade between the bare metal of its four worn corners.
const kind = (color, rough, metal, coat) => ({ color: new T.Color(color), rough, metal, coat });
const KINDS = [
  kind('#b8302a', 0.52, 0, 0.62),
  kind('#394f94', 0.52, 0, 0.62),
  kind('#ecab22', 0.5, 0, 0.62),
  kind('#262322', 0.74, 0, 0.1),
  kind('#9f9c9a', 0.44, 1, 0),
  kind('#c8c5c2', 0.27, 0.96, 0),
  kind('#ac8d5d', 0.44, 0.98, 0),
  kind('#19181a', 0.55, 0, 0.25),
  kind('#0d0b10', 0.75, 0, 0),
];
const BRIGHT = kind('#cbc8c4', 0.4, 0.74, 0); // steel with `bright: true`, kind 4.25
// A number that is another one as soon as a part has moved, but the same in every browser (their last digits differ).
function markOf(src) {
  let m = 0;
  for (const s of src) {
    const a = s.g.attributes.position.array;
    for (let i = 0; i < a.length; i += 7) m += a[i] * ((i % 97) + 1);
  }
  return m;
}
function skinOf({ m: { material: m } }, baked) {
  return baked
    ? { tone: 1, ...KINDS[0] }
    : { tone: tone(m) ?? 1, rough: m.roughness ?? 1, metal: m.metalness ?? 0, coat: m.clearcoat ?? 0 };
}
// Blows: me.damage.hit(toy, at, power) is listened to, and the last 32 are kept as a short list for the far paint: place and size, joint, how deep, how scraped.
// What he had before far() was called is read from his damage sheet, corner by corner.
function dentsOf(me, painted) {
  const d = me.damage;
  if (!d?.hit) return null;
  let h = HURT.get(d);
  if (h) return h;
  const a = new Float32Array(DENTS * 8),
    names = [],
    limbs = new Map(),
    { hit, clear } = d;
  let n = 0;
  for (const m of painted)
    if (m.userData.toy !== undefined && m.parent) {
      let i = names.indexOf(m.parent.name);
      if (i < 0) i = names.push(m.parent.name) - 1;
      limbs.set(m.userData.toy, i);
    }
  HURT.set(
    d,
    (h = {
      limbs,
      tex: new T.DataTexture(a, DENTS, 2, T.RGBAFormat, T.FloatType),
      num: { value: 0 },
      old: { value: me.paint?.shared.uHurt?.value > 0 ? 1 : 0 },
    }),
  );
  d.hit = (toy, at, o = {}) => {
    hit.call(d, toy, at, o);
    const l = limbs.get(toy);
    if (l === undefined) return;
    const { r = 0.2, dent = 1, scrape = 0.8, chip = 0.8, soot = 0 } = o,
      i = n++ % DENTS;
    a.set([at.x, at.y, at.z, l * 64 + min(r, 60)], i * 4);
    a.set([dent, scrape, chip, soot], (DENTS + i) * 4);
    h.num.value = min(n, DENTS);
    h.tex.needsUpdate = true;
  };
  d.clear = () => {
    clear.call(d);
    n = h.num.value = h.old.value = 0;
  };
  return h;
}
// One program for the whole crew. The corners read the baked sheet of openness, the pixels only what the corners hand them, and the few blows on their own joint.
function farPaint(me, skin, hurt) {
  const maps = me.maps,
    m = new T.MeshPhysicalMaterial({
      roughness: 1,
      metalness: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      specularIntensity: 0.45,
      shadowSide: T.BackSide,
    }),
    none = { value: null },
    zero = { value: 0 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      tOpen: maps ? { value: maps.sky } : none,
      uBlur: { value: maps ? max(0, log2((maps.sky.image?.width ?? 384) / 384)) : 0 },
      uFlash: me.paint?.shared.uFlash ?? zero,
      tSkin: { value: skin },
      tHurt: hurt ? { value: hurt.tex } : none,
      uDents: hurt?.num ?? zero,
      tOld: { value: me.damage?.texture ?? null },
      uOld: hurt?.old ?? zero,
    });
    s.vertexShader = (
      'uniform sampler2D tOpen,tSkin,tOld;uniform float uBlur,uOld;attribute vec2 paintuv;attribute vec4 tint,feel;varying vec4 vPaint,vFeel,vOld;varying vec3 vGlow,vAt;\n' +
      s.vertexShader
    ).replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      {int q=int(feel.w+.5);vec4 a=texelFetch(tSkin,ivec2(q,0),0),b=texelFetch(tSkin,ivec2(q,1),0);vPaint=vec4(tint.rgb*a.rgb,tint.a);vFeel=vec4(feel.xy,feel.z>.5?textureLod(tOpen,paintuv,uBlur).a:1.,a.a);vGlow=b.rgb*mix(vec3(1.),tint.rgb,b.a);vAt=position;vOld=uOld>.5&&feel.z>.5?textureLod(tOld,paintuv,2.):vec4(0.);}`,
    );
    s.fragmentShader = (
      'uniform float uFlash;uniform sampler2D tHurt;uniform int uDents;varying vec4 vPaint,vFeel,vOld;varying vec3 vGlow,vAt;vec4 gHurt;\n' +
      s.fragmentShader
    )
      .replace(
        '#include <map_fragment>',
        `diffuseColor.rgb*=vPaint.rgb;gHurt=vOld;
      if(uDents>0&&vFeel.w>-.5){float n=.5+.22*(sin(vAt.x*39.+vAt.z*17.)*sin(vAt.y*43.-vAt.x*13.)+sin(vAt.z*41.+vAt.y*19.)*sin(vAt.x*23.+5.));
        for(int i=0;i<uDents;i++){vec4 a=texelFetch(tHurt,ivec2(i,0),0);float j=floor(a.w/64.);if(abs(j-vFeel.w)>.5)continue;float r=a.w-j*64.;vec3 d=vAt-a.xyz;float q=dot(d,d)/(r*r);if(q>6.)continue;float l=sqrt(q);
          gHurt=max(gHurt,texelFetch(tHurt,ivec2(i,1),0)*vec4(exp(-q*2.2),(.12+.3*n)*smoothstep(1.7,.3,l),smoothstep(-.15,.4,1.-l/.55+(n-.5)*1.5)*.95,exp(-q*.8)*.75));}}
      {bool painted=vFeel.y<.5;vec3 raw=painted?vec3(.40,.385,.375):diffuseColor.rgb*.7;diffuseColor.rgb=mix(diffuseColor.rgb,mix(raw,vec3(.55,.49,.50),painted?.35:.2),gHurt.g*(painted?.52:.75));diffuseColor.rgb=mix(diffuseColor.rgb,raw,gHurt.b*(painted?1.:.55))*(1.-.75*gHurt.a);}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor=clamp(vFeel.x+gHurt.g*.2+gHurt.a*.3+gHurt.b*.06,.05,1.);',
      )
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(vFeel.y,1.,vFeel.y<.5?gHurt.b:0.);')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
      if(gHurt.r>.01){vec3 X=dFdx(vViewPosition),Y=dFdy(vViewPosition),a=cross(Y,normal),b=cross(normal,X);float k=dot(X,a),h=gHurt.r*.056;normal=normalize(abs(k)*normal-sign(k)*(dFdx(h)*a+dFdy(h)*b));}`,
      )
      .replace('#include <clearcoat_normal_fragment_maps>', 'clearcoatNormal=normal;')
      .replace(
        '#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\nmaterial.clearcoat=vPaint.a*(1.-vFeel.y)*(1.-max(gHurt.b,gHurt.g*.8));',
      )
      .replace(
        '#include <aomap_fragment>',
        `float open=clamp(vFeel.z*1.04,0.,1.);open=mix(pow(open,1.2),mix(open,1.,.35),vFeel.y);reflectedLight.indirectDiffuse*=mix(open,1.,.04);reflectedLight.indirectSpecular*=mix(open,1.,mix(.05,.55,vFeel.y));reflectedLight.directDiffuse*=mix(open,1.,.72);reflectedLight.directSpecular*=mix(open,1.,.6);clearcoatSpecularIndirect*=mix(open,1.,.05);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vGlow+uFlash*vec3(1.,.55,.7);',
      );
  };
  m.customProgramCacheKey = () => 'bully-far';
  return m;
}
