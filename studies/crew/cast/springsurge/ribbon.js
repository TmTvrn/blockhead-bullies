// The spring: ONE band of heavy blued steel, 21 units long, from the arbor in his middle to the tip on the floor. Nothing is ever added or taken away:
// what lies outside is missing inside. `lay()` works out its middle line from how far he is wound and how much of it is out; `draw()` hangs the steel on it.
// Measured along the band: s = 0 is the tip outside, s = LONG the end on the arbor. d = how far a spot is out of the slot (below 0: inside).
import * as T from 'three';
const { sin, cos, tan, PI, min, max, sqrt, atan2, acos, abs, hypot, floor } = Math,
  mix = (a, b, k) => a + (b - a) * k,
  soft = (u) => {
    u = min(1, max(0, u));
    return u * u * (3 - 2 * u);
  };
export const LONG = 21,
  WIDE = 1.1,
  THICK = 0.22,
  FLOOR = THICK / 2 + 0.012,
  R0 = 0.4,
  WALL = 1.36; // half width; arbor and wall of the drum
const RINGS = 340,
  STEP = 0.05,
  CORE = 0.17,
  LOOSE = 0.32,
  TIGHT = 0.265;
// How it lies when it has run out of him, from his end to the tip: [length, how much it bends, how far it falls over, when that begins, how long it takes].
// The first stay flat, the middle ones lean, the last one stands longest and sinks slowly.
const LOOPS = [
  [2.9, 0.32, 0, 0, 1],
  [2.7, 0.88, 1.12, 0.9, 0.5],
  [2.7, 0.94, 1.0, 1.1, 0.5],
  [3.6, 1, 0.85, 1.35, 0.6],
  [2.8, 0.98, 0.55, 1.5, 0.7],
  [3.7, 1, 0.72, 1.7, 0.8],
  [2.6, 0.98, 0.95, 2.3, 1.7],
];
const NEAR = 8.3,
  FIRST = 1.4,
  LAST = 7.05; // so much of it can stand up before his face; the pile begins and ends there (z)
// The cut through the band: [x, y, nx, ny, u]. Flat faces blued, narrow bevels ground bright. u: the column of the paint.
const w = WIDE,
  h = THICK / 2,
  e = 0.036,
  k2 = Math.SQRT1_2,
  CUT = [];
for (const s of [1, -1]) {
  CUT.push([
    [-w + e, h * s, 0, s, 0.03],
    [w - e, h * s, 0, s, 0.8],
  ]);
  CUT.push([
    [w * s, h - e, s, 0, 0.84],
    [w * s, -(h - e), s, 0, 0.93],
  ]);
  for (const q of [1, -1])
    CUT.push([
      [(w - e) * s, h * q, s * k2, q * k2, 0.975],
      [w * s, (h - e) * q, s * k2, q * k2, 0.975],
    ]);
}
const FLAT = Float64Array.from(CUT.flat().flatMap((q) => q.slice(0, 4))); // the same without lists, for draw()
const M = CUT.length * 2,
  RIM = [
    [-w + e, h],
    [w - e, h],
    [w, h - e],
    [w, -h + e],
    [w - e, -h],
    [-w + e, -h],
    [-w, -h + e],
    [-w, h - e],
  ];

// Turns of the spring when it leans against the wall and nobody winds it.
const run = (R) => {
  const far = hypot(2.0, 1.7);
  return sqrt(far * far - R * R);
};
export const loose = (out) => max(0, LONG - out - run(WALL)) / (PI * (WALL + R0));

// Bright spring steel with only a breath of blue (the family's steel, not a colour of its own), scuffed along its way, worn where the edges begin. Last columns: plain side, ground edge.
function paint() {
  const W = 128,
    H = 1024,
    D = new Uint8Array(W * H * 4);
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    soft1 = Array.from({ length: 17 * 33 }, rnd);
  const cloud = (x, y) => {
      const X = (x / W) * 16,
        Y = (y / H) * 32,
        i = floor(X),
        j = floor(Y),
        a = soft(X - i),
        b = soft(Y - j),
        q = (m, n) => soft1[(n % 32) * 17 + m];
      return mix(mix(q(i, j), q(i + 1, j), a), mix(q(i, j + 1), q(i + 1, j + 1), a), b);
    },
    F = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) F[y * W + x] = 0.2 * (cloud(x, y) - 0.5);
  for (let i = 0; i < 90; i++) {
    let x = 3 + rnd() * 96;
    const y = floor(rnd() * H),
      long = 14 + rnd() * rnd() * 170,
      drift = (rnd() - 0.5) * 0.12,
      p = 0.28 + 0.6 * rnd() * rnd();
    for (let k = 0; k < long; k++) {
      x += drift;
      const f = p * sin((k / long) * PI),
        X = floor(x);
      if (X > 0 && X < 100) F[((y + k) % H) * W + X] += f;
    }
  }
  for (let y = 0; y < H; y++) {
    const a = 0.5 + 0.5 * sin(y * 0.09) * sin(y * 0.031 + 1);
    for (let x = 0; x < 100; x++) {
      const near = min(x - 3, 101 - x),
        edge = 1.4 + 5.5 * a * cloud(x, (y * 7) % H);
      F[y * W + x] += 0.85 * soft(1 - near / edge);
    }
  }
  const dark = [128, 140, 156],
    worn = [204, 207, 209],
    ground = [216, 217, 216];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4,
        f = F[y * W + x],
        g = x >= 122 ? 1 : 0;
      for (let c = 0; c < 3; c++)
        D[i + c] = g
          ? ground[c] * (0.93 + 0.5 * f)
          : x > 104
            ? dark[c] * (1.08 + 0.7 * f)
            : mix(dark[c] * (1 + min(0, f)), worn[c], min(0.9, max(0, f)));
      D[i + 3] = 255;
    }
  const t = new T.DataTexture(D, W, H);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

export function makeRibbon() {
  const body = RINGS * M,
    n = body + 2 * RIM.length,
    P = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    U = new Float32Array(n * 2),
    I = [];
  for (let i = 0; i < RINGS; i++) {
    const s = (i / (RINGS - 1)) * LONG;
    CUT.flat().forEach((q, j) => {
      U[(i * M + j) * 2] = s < 0.16 ? 0.975 : q[4];
      U[(i * M + j) * 2 + 1] = s / 10.5;
    });
    if (i)
      for (let j = 0; j < M; j += 2) {
        const a = (i - 1) * M + j,
          b = i * M + j;
        I.push(a, a + 1, b, a + 1, b + 1, b);
      }
  }
  for (const c of [0, 1])
    for (let j = 0; j < RIM.length; j++) {
      U[(body + c * RIM.length + j) * 2] = 0.975;
      if (j > 1) {
        const a = body + c * RIM.length;
        I.push(a, a + j - 1, a + j);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  g.setAttribute('normal', new T.BufferAttribute(N, 3));
  g.setAttribute('uv', new T.BufferAttribute(U, 2));
  g.setIndex(I);
  const mesh = new T.Mesh(
    g,
    new T.MeshPhysicalMaterial({
      map: paint(),
      metalness: 0.78,
      roughness: 0.46,
      envMapIntensity: 0.95,
      side: T.DoubleSide,
    }),
  );
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = true;

  const mid = Array.from({ length: RINGS }, () => new T.Vector3()),
    side = Array.from({ length: RINGS }, () => new T.Vector3()),
    fat = new Float32Array(RINGS).fill(1);
  const ALL = Math.round(LONG / STEP),
    O = new Float32Array(2 * (ALL + 8)),
    B = new Float32Array(2 * 400),
    H = O.slice(),
    TH = new Float32Array(ALL + 8),
    SN = TH.slice(),
    LE = TH.slice(),
    AM = TH.slice(),
    p0 = new T.Vector3(),
    X = new T.Vector3(),
    v = new T.Vector3(),
    t = new T.Vector3(),
    u = new T.Vector3(),
    a0 = new T.Vector3(),
    a1v = new T.Vector3(),
    flip = new T.Vector3(),
    pt = new Float64Array(2),
    ph2 = new Float64Array(2),
    info = { R: WALL, turns: 0, tip: new T.Vector3(), roll: new T.Vector3(), r: 0 };
  const at = (A, d, q) => {
    d = max(0, d) / STEP;
    const i = min(floor(d), ALL),
      k = d - i;
    q[0] = mix(A[i * 2], A[i * 2 + 2], k);
    q[1] = mix(A[i * 2 + 1], A[i * 2 + 3], k);
    return q;
  };
  // Rolls up what is left of the band, from step i on, tight around itself.
  function curl(A, i, end, r0, pitch, heading) {
    let z = A[i * 2],
      y = A[i * 2 + 1],
      a = heading;
    const all = (end - i) * STEP,
      R = sqrt(r0 * r0 + (all * pitch) / PI);
    info.r = R;
    info.roll.set(0, y + cos(a) * R, z - sin(a) * R);
    for (let k = i + 1; k <= end; k++) {
      const left = (end - k) * STEP,
        r = sqrt(r0 * r0 + (left * pitch) / PI);
      a += (STEP / r) * 0.5;
      z += cos(a) * STEP;
      y += sin(a) * STEP;
      a += (STEP / r) * 0.5;
      A[k * 2] = z;
      A[k * 2 + 1] = max(FLOOR, y);
    }
  }
  // Lays the band in loops from step i on, between its place there and z = to. `fall`: seconds since it began to topple, `ring`: the last loop swings.
  function heap(A, i, end, to, fall, ring) {
    let z0 = A[i * 2],
      y0 = A[i * 2 + 1],
      c = 0,
      from = 0;
    const off = LONG - end * STEP,
      feet = [];
    for (let j = i + 1; j <= end; j++) {
      const d = (j - 0.5) * STEP + off;
      while (c < LOOPS.length - 1 && d >= from + LOOPS[c][0]) {
        from += LOOPS[c][0];
        c++;
        feet.push(j - 1);
      }
      const [len, bend, lean, when, long] = LOOPS[c],
        x = (2 * PI * (d - from)) / len,
        s = sin(x);
      SN[j] = s * bend;
      LE[j] = (lean * soft((fall - when) / long) + (c === LOOPS.length - 1 ? ring : 0)) * abs(s) ** 0.6;
      AM[j] = c;
    }
    feet.push(end);
    let lo = 0,
      hi = 2.35;
    for (let k = 0; k < 11; k++) {
      const a = (lo + hi) / 2;
      let z = z0;
      for (let j = i + 1; j <= end; j++) z += cos(a * SN[j] - LE[j]) * STEP;
      if (z > to) lo = a;
      else hi = a;
    }
    const a = lo ? hi : 0;
    let z = z0,
      y = y0;
    for (let j = i + 1; j <= end; j++) {
      const q = (TH[j] = a * SN[j] - LE[j]);
      z += cos(q) * STEP;
      y += sin(q) * STEP;
      A[j * 2] = z;
      A[j * 2 + 1] = y;
    }
    // Every loop has its foot on the floor.
    let b = i,
      drop = 0;
    for (const f of feet) {
      if (f <= b) continue;
      const want = A[f * 2 + 1] - FLOOR,
        start = drop;
      for (let j = b + 1; j <= f; j++) A[j * 2 + 1] = max(FLOOR, A[j * 2 + 1] - mix(start, want, (j - b) / (f - b)));
      drop = want;
      b = f;
    }
  }

  // o: out (length outside), q (of it lies unrolled), wind (turns more than loose), zf (where it meets the floor), air 0..1 (straight ahead instead), up (slope in the air),
  //    wave [height, phase], hump [height, where]: one bump under the band, pile 0..1 (falls in loops), fall (seconds it has had to topple), ring, free 0..1 (its end has left him), tight 0..1 (the roll),
  //    raise 0..1 (his end stands up before his face), drop (that much lower), melt 0..1 (from there it falls into its loops), tip (so far out of level), shiver, wild 0..1 (the whole spring jumps loose), at: [x, y, z, r] of it then.
  //    left [x, z, yaw]: the heap stays where it fell while he walks on.
  //    `body`: his matrix, `slot`: the slot in his space.
  function lay(o, body, slot, yaw) {
    p0.copy(slot).applyMatrix4(body);
    X.set(1, 0, 0).transformDirection(body);
    const out = min(LONG, o.out),
      end = Math.round(out / STEP),
      q = min(o.q, out),
      Y = max(p0.y, FLOOR),
      zf = o.zf,
      [amp, ph] = o.wave,
      [bump, bz] = o.hump,
      pile = o.pile;
    // The way it would lie if it never curled: over the lip, down, and along the floor.
    let len = 0,
      k = 1;
    B[0] = 0;
    B[1] = Y;
    const need = q + STEP * 2;
    let lz = 0,
      ly = Y;
    for (let i = 1; len < need && i < 4000; i++) {
      const g = i * 0.02;
      let z, y;
      if (g <= 1) {
        const a = 1 - g;
        z = 3 * a * a * g * min(0.42, zf * 0.4) + 3 * a * g * g * zf * 0.52 + g * g * g * zf;
        y = a * a * a * Y + 3 * a * a * g * Y + 3 * a * g * g * FLOOR + g * g * g * FLOOR;
      } else {
        z = zf + (g - 1) * 2.4;
        y = FLOOR;
      }
      if (amp > 0) {
        const en = soft((z - 0.7) / 1.4);
        y += amp * en * (0.5 - 0.5 * cos(z * 2.3 - ph));
      }
      if (bump > 0) y += bump * soft((z - 0.7) / 1.4) * Math.exp(-(((z - bz) / 0.85) ** 2));
      if (o.air > 0) {
        const s = i * 0.045;
        z = mix(z, s, o.air);
        y = mix(y, Y + o.up * s - 0.012 * s * s, o.air);
      }
      y = max(y, FLOOR);
      const dl = hypot(z - lz, y - ly);
      while (len + dl >= k * STEP && k * STEP <= need + STEP) {
        const f = (k * STEP - len) / dl;
        O[k * 2] = mix(lz, z, f);
        O[k * 2 + 1] = mix(ly, y, f);
        k++;
      }
      len += dl;
      lz = z;
      ly = y;
    }
    O[0] = 0;
    O[1] = Y;
    const i0 = min(end, max(1, Math.round(q / STEP)));
    if (pile <= 0)
      curl(
        O,
        i0,
        end,
        CORE,
        mix(LOOSE, TIGHT, o.tight),
        atan2(O[i0 * 2 + 1] - O[i0 * 2 - 1], O[i0 * 2] - O[i0 * 2 - 2]),
      );
    else {
      // The roll springs open into loops: from the bends of the one to the bends of the other.
      heap(O, i0, end, LAST - p0.z, o.fall, o.ring);
      info.r = 0;
      if (pile < 1) {
        const all = (end - i0) * STEP,
          g = pile;
        let z = O[i0 * 2],
          y = O[i0 * 2 + 1],
          a = atan2(y - O[i0 * 2 - 1], z - O[i0 * 2 - 2]);
        for (let j = i0 + 1; j <= end; j++) {
          const dA = STEP / sqrt(CORE * CORE + ((all - (j - i0 - 0.5) * STEP) * mix(LOOSE, TIGHT, o.tight)) / PI);
          a += dA;
          const q = mix(a - dA / 2, TH[j], g);
          z += cos(q) * STEP;
          y += sin(q) * STEP;
          const f = soft((g - 0.6) / 0.4);
          O[j * 2] = mix(z, O[j * 2], f);
          O[j * 2 + 1] = max(FLOOR, mix(y, O[j * 2 + 1], f));
        }
      }
    }
    O[end * 2 + 2] = 2 * O[end * 2] - O[end * 2 - 2];
    O[end * 2 + 3] = max(FLOOR, 2 * O[end * 2 + 1] - O[end * 2 - 1]);
    // Out for good: it lies there, or the end nearest to him stands up like a blanket, close before his face plate.
    if (o.free > 0) {
      H[0] = FIRST;
      H[1] = FLOOR;
      heap(H, 0, ALL, LAST, o.fall, o.ring);
      H[ALL * 2 + 2] = H[ALL * 2];
      H[ALL * 2 + 3] = H[ALL * 2 + 1];
      if (o.raise > 0.001) {
        const g0 = Math.round(NEAR / STEP),
          gz = H[g0 * 2],
          gy = H[g0 * 2 + 1],
          r1 = 0.62,
          front = slot.z + 0.19 + 0.03 + THICK / 2;
        a0.set(0, -0.9, front).applyMatrix4(body);
        a1v.set(0, 1.93 - o.drop, front).applyMatrix4(body);
        u.set(0, 1.93, front).applyMatrix4(body);
        const lean = atan2(u.z - a0.z, u.y - a0.y),
          th = PI / 2 + lean,
          F0 = max(0.1, gz - r1 * sin(th) - (a0.z + (r1 * (1 - cos(th)) + FLOOR - a0.y) * tan(lean))),
          e1 = F0 + r1 * th,
          UP = max(0.5, (a1v.y - FLOOR - r1 * (1 - cos(th))) / cos(lean)),
          e2 = e1 + UP,
          rest = NEAR - e2,
          k = o.raise,
          sure = soft(k * 6) * (1 - o.melt);
        let z = gz,
          y = gy,
          turn = 0;
        for (let j = g0 - 1; j >= 0; j--) {
          const d = (g0 - j - 0.5) * STEP;
          if (d <= e2) turn = min(th, max(0, d - F0) / r1);
          else if (d > e2) turn += STEP / sqrt(0.05 + (max(0, rest - (d - e2)) * 0.34) / PI);
          const a = mix(PI + TH[j + 1], PI - turn, k);
          z += cos(a) * STEP;
          y += sin(a) * STEP;
          const f = soft((y - 0.5) / 0.8),
            wall = a0.z + (y - a0.y) * tan(lean);
          H[j * 2] = mix(H[j * 2], mix(z, max(z, wall), f), sure);
          H[j * 2 + 1] = max(FLOOR, mix(H[j * 2 + 1], y, sure));
        }
      }
    }
    // Inside: from the slot straight to the coil, then round and round to the arbor.
    const inside = LONG - out,
      sz = slot.z,
      sy = slot.y,
      far = hypot(sz, sy);
    let R = WALL,
      r = R0,
      L = 0,
      T0 = 0,
      turns = 0;
    for (let i = 0; i < 4; i++) {
      T0 = sqrt(max(0.01, far * far - R * R));
      L = max(0, inside - T0);
      turns = max(0.02, L / (PI * (WALL + R0)) + o.wind);
      R = L / (PI * turns) - R0;
      if (R > WALL) {
        R = WALL;
        r = min(WALL - 0.1, max(R0, L / (PI * turns) - WALL));
      }
      R = max(R, R0 + 0.3);
    }
    turns = L / (PI * (R + r));
    const a1 = atan2(sy, sz) - acos(min(1, R / far)),
      thin = min(1, (0.82 * (R - r)) / max(0.5, turns) / THICK);
    info.R = R;
    info.turns = turns;
    info.out = out;
    info.q = q;
    info.flat = T0;
    info.heap = max(pile, o.free, o.wild);
    const yw = yaw,
      fz = cos(yw),
      fx = sin(yw),
      sx = cos(yw),
      sz2 = -sin(yw);
    for (let i = 0; i < RINGS; i++) {
      const s = (i / (RINGS - 1)) * LONG,
        d = out - s,
        c = mid[i],
        wv = side[i];
      fat[i] = 1;
      if (d >= 0) {
        at(O, d, pt);
        c.set(p0.x + fx * pt[0], pt[1], p0.z + fz * pt[0]);
        const k = soft(d / 0.9);
        wv.set(mix(X.x, sx, k), mix(X.y, 0, k), mix(X.z, sz2, k));
        if (o.free > 0) {
          at(H, d, ph2);
          u.set(0, ph2[1], ph2[0]);
          v.set(1, 0, 0);
          if (o.raise > 0) {
            const g = o.raise * (1 - o.melt) * soft((ph2[1] - 0.4) / 1.6) * soft((NEAR - d) / 1.5),
              f = (ph2[1] - a0.y) / max(0.5, a1v.y - a0.y);
            u.x += g * (mix(a0.x, a1v.x, f) + o.shiver);
            v.lerp(t.copy(X).applyAxisAngle(flip.copy(a1v).sub(a0).normalize().cross(X), -o.tip), g).normalize();
          }
          if (o.left) {
            const [lx, lz, a] = o.left;
            if (lx || lz || a) {
              const co = cos(a),
                si = sin(a);
              u.set(u.x * co + u.z * si + lx, u.y, u.z * co - u.x * si + lz);
              v.set(v.x * co + v.z * si, v.y, v.z * co - v.x * si);
            }
          }
          c.lerp(u, o.free);
          wv.lerp(v, o.free);
        }
      } else {
        const m = -d;
        if (m < T0) {
          const k = m / T0;
          c.set(0, mix(sy, sin(a1) * R, k), mix(sz, cos(a1) * R, k));
        } else {
          const l = min(L, m - T0),
            rr = sqrt(max(r * r, R * R - ((R * R - r * r) * l) / max(1e-3, L))),
            a = a1 - ((R - rr) * 2 * PI * turns) / max(1e-3, R - r);
          c.set(0, sin(a) * rr, cos(a) * rr);
        }
        c.applyMatrix4(body);
        wv.copy(X);
        fat[i] = mix(1, thin, soft((m - 0.6) / 1.2));
      }
      if (o.wild > 0) {
        const [x, y, z, big, spin, flat] = o.at,
          k = i / (RINGS - 1),
          n = 3.4,
          rr = mix(big, 0.35, 1 - (1 - k) ** 1.15),
          a = spin + k * n * 2 * PI;
        u.set(x + 0.55 * (k - 0.5), max(FLOOR, y + sin(-a) * rr * flat), z + cos(-a) * rr);
        c.lerp(u, o.wild);
        wv.lerp(v.set(1, 0.12, 0), o.wild);
        fat[i] = mix(fat[i], 1, o.wild);
      }
      wv.normalize();
    }
    info.tip.copy(mid[0]);
    if (info.r > 0) info.roll.set(p0.x + fx * info.roll.z, info.roll.y, p0.z + fz * info.roll.z);
    return info;
  }
  function draw() {
    let o = 0;
    for (let i = 0; i < RINGS; i++) {
      const c = mid[i],
        W = side[i],
        a = mid[i < RINGS - 1 ? i + 1 : i],
        z = mid[i > 0 ? i - 1 : 0],
        tx = a.x - z.x,
        ty = a.y - z.y,
        tz = a.z - z.z,
        wx = W.x,
        wy = W.y,
        wz = W.z;
      let ux = ty * wz - tz * wy,
        uy = tz * wx - tx * wz,
        uz = tx * wy - ty * wx,
        l = ux * ux + uy * uy + uz * uz;
      if (l < 1e-10) {
        ux = 0;
        uy = 1;
        uz = 0;
        l = 1;
      }
      l = 1 / Math.sqrt(l);
      ux *= l;
      uy *= l;
      uz *= l;
      const cx = c.x,
        cy = c.y,
        cz = c.z,
        f = fat[i] * (i < 2 ? 1 - 0.45 * (1 - i / 2) : 1),
        b = i < 2 ? 1 - 0.07 * (1 - i / 2) : 1;
      for (let j = 0; j < FLAT.length; j += 4, o += 3) {
        const x = FLAT[j] * b,
          y = FLAT[j + 1] * f,
          nx = FLAT[j + 2],
          ny = FLAT[j + 3];
        P[o] = cx + wx * x + ux * y;
        P[o + 1] = cy + wy * x + uy * y;
        P[o + 2] = cz + wz * x + uz * y;
        N[o] = wx * nx + ux * ny;
        N[o + 1] = wy * nx + uy * ny;
        N[o + 2] = wz * nx + uz * ny;
      }
      if (i === 0 || i === RINGS - 1) {
        t.set(tx, ty, tz)
          .normalize()
          .multiplyScalar(i ? 1 : -1);
        let q = (body + (i ? RIM.length : 0)) * 3;
        for (const [x, y] of RIM) {
          P[q] = cx + wx * x * b + ux * y * f;
          P[q + 1] = cy + wy * x * b + uy * y * f;
          P[q + 2] = cz + wz * x * b + uz * y * f;
          N[q] = t.x;
          N[q + 1] = t.y;
          N[q + 2] = t.z;
          q += 3;
        }
      }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  }
  // Where it breaks when he bursts: where its roll begins outside and where its coil begins inside; a heap of loops breaks every 3.5 units.
  const breaks = {
    ring: M,
    rings: RINGS,
    cuts: () => {
      const at =
        info.heap > 0.3
          ? [1, 2, 3, 4, 5].map((k) => k * 3.5)
          : [info.out - info.q, info.out + info.flat].filter((s) => s > 0.6 && s < LONG - 0.6);
      return at.map((s) => Math.round((s / LONG) * (RINGS - 1)));
    },
  };
  return { mesh, lay, draw, info, breaks };
}
