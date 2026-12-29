// His skin is a real sheet: a square grid under a round one that waves run over. Beaters, a falling stick and the little one push it down, the rest it does alone.
import { RS } from './model.js';
const { abs, ceil, exp, floor, hypot, max, min, round, sqrt } = Math;
const N = 33,
  DX = (2 * RS) / (N - 1),
  C2 = (15 / DX) ** 2,
  STEP = 1 / 240,
  DEEP = 0.75, // it never goes further up or down
  RELIEF = 1.7; // drawn a little higher than it swings
// The rows of points that swing, [first, behind the last]: only what lies inside the hoop does.
const ROWS = [];
const inside = (k) => hypot((k % N) * DX - RS, floor(k / N) * DX - RS) < RS - DX * 0.6;
for (let j = 1; j < N - 1; j++) {
  let a = j * N,
    b = a + N;
  while (a < b && !inside(a)) a++;
  while (b > a && !inside(b - 1)) b--;
  if (a < b) ROWS.push([a, b]);
}

export function makeSkin(sheet) {
  const H = new Float32Array(N * N), // how high each point is, over the hoop
    W = new Float32Array(N * N), // how fast it goes up
    press = [], // balls that lie on it or come down: [x, y over the hoop, z, radius]
    lay = makeDrape(sheet, H);
  let flat = true; // nothing has touched it yet: then there is nothing to work out and nothing to draw anew
  lay();
  // One small step of the wave: first the speeds, then the heights.
  function step(push) {
    for (const [a, b] of ROWS)
      for (let k = a; k < b; k++) {
        const bend = H[k - 1] + H[k + 1] + H[k - N] + H[k + N] - 4 * H[k],
          w = W[k] + (C2 * bend + push - 3.4 * W[k]) * STEP;
        W[k] = w;
        if (w !== w) W[k] = 0; // a bad number would eat the whole sheet
      }
    for (const [a, b] of ROWS)
      for (let k = a; k < b; k++) {
        const bend = W[k - 1] + W[k + 1] + W[k - N] + W[k + N] - 4 * W[k],
          h = H[k] + (W[k] + bend * 0.045) * STEP;
        H[k] = max(-DEEP, min(DEEP, h)) || 0;
      }
    for (const ball of press) sink(ball);
  }
  function sink([x, y, z, r]) {
    const i0 = max(1, floor((x - r + RS) / DX)),
      i1 = min(N - 2, ceil((x + r + RS) / DX)),
      j0 = max(1, floor((z - r + RS) / DX)),
      j1 = min(N - 2, ceil((z + r + RS) / DX));
    for (let j = j0; j <= j1; j++) {
      const [a, b] = ROWS[j - 1]; // every row but the outermost two has one
      for (let k = max(a, j * N + i0), e = min(b, j * N + i1 + 1); k < e; k++) {
        const d = ((k - j * N) * DX - RS - x) ** 2 + (j * DX - RS - z) ** 2;
        if (d > r * r) continue;
        const low = y - sqrt(r * r - d);
        if (H[k] > low) {
          H[k] = max(-DEEP, low);
          W[k] = min(W[k], 0);
        }
      }
    }
  }
  // Time passes. dome = how much he blows it up from below.
  function wave(dt, dome) {
    if (flat && !dome && !press.length) return;
    flat = false;
    for (let n = min(15, max(1, round(dt / STEP))); n > 0; n--) step(dome * 128);
  }
  // A blow: the sheet is driven down round the spot and the ring runs out from there.
  function hit(x, z, power, r = 0.5) {
    flat = false;
    for (const [a, b] of ROWS)
      for (let k = a; k < b; k++) {
        const d = ((k % N) * DX - RS - x) ** 2 + (floor(k / N) * DX - RS - z) ** 2;
        W[k] -= power * exp(-d / (r * r));
      }
  }
  // All of it gets a shove.
  function shake(speed) {
    flat = false;
    for (const [a, b] of ROWS) for (let k = a; k < b; k++) W[k] += speed;
  }
  const see = (A, x, z) => {
    const a = max(0, min(N - 1.001, (x + RS) / DX)),
      b = max(0, min(N - 1.001, (z + RS) / DX)),
      i = floor(a),
      j = floor(b),
      u = a - i,
      v = b - j,
      k = j * N + i;
    return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + N] * (1 - u) + A[k + N + 1] * u) * v;
  };
  return {
    press,
    wave,
    hit,
    shake,
    height: (x, z) => see(H, x, z),
    speed: (x, z) => see(W, x, z),
    drape: () => {
      if (!flat) lay();
    },
  };
}

// Lays the round sheet over the grid: heights, normals, and as its color how much it stands out.
function makeDrape(sheet, H) {
  const { position, normal, color } = sheet.attributes,
    GX = new Float32Array(N * N),
    GZ = new Float32Array(N * N),
    CREST = new Float32Array(N * N);
  // Where every point of the sheet lies in the grid, once: its field, the four shares it takes of the corners there, how much it lifts, how much it shades (below 0: on the rim, never lifted).
  const FIELD = new Int32Array(position.count),
    SHARE = new Float64Array(position.count * 6);
  for (let n = 0; n < position.count; n++) {
    const x = position.getX(n),
      z = position.getZ(n),
      a = max(0, min(N - 1.001, (x + RS) / DX)),
      b = max(0, min(N - 1.001, (z + RS) / DX)),
      i = floor(a),
      j = floor(b),
      r = min(1, hypot(x, z) / RS);
    FIELD[n] = j * N + i;
    SHARE.set(
      [1 - (a - i), a - i, 1 - (b - j), b - j, 1 - r ** 10, r > 0.995 ? -(1 - r ** 6) - 1e-300 : 1 - r ** 6],
      n * 6,
    );
  }
  return () => {
    for (let j = 3; j < N - 3; j++)
      for (let k = j * N + 3, e = k + N - 6; k < e; k++) {
        GX[k] = (H[k + 1] - H[k - 1]) / (2 * DX);
        GZ[k] = (H[k + N] - H[k - N]) / (2 * DX);
        CREST[k] = H[k] - (H[k + 3] + H[k - 3] + H[k + 3 * N] + H[k - 3 * N]) / 4;
      }
    const p = position.array,
      m = normal.array,
      c = color.array;
    for (let i = 0, o = 0, q = 0; i < FIELD.length; i++, o += 6, q += 3) {
      const k = FIELD[i],
        a = SHARE[o],
        b = SHARE[o + 1],
        d = SHARE[o + 2],
        e = SHARE[o + 3],
        h = (H[k] * a + H[k + 1] * b) * d + (H[k + N] * a + H[k + N + 1] * b) * e,
        s = h * SHARE[o + 4] * RELIEF,
        gx = ((GX[k] * a + GX[k + 1] * b) * d + (GX[k + N] * a + GX[k + N + 1] * b) * e) * RELIEF * 1.5,
        gz = ((GZ[k] * a + GZ[k + 1] * b) * d + (GZ[k + N] * a + GZ[k + N + 1] * b) * e) * RELIEF * 1.5,
        l = sqrt(gx * gx + 1 + gz * gz),
        r = (CREST[k] * a + CREST[k + 1] * b) * d + (CREST[k + N] * a + CREST[k + N + 1] * b) * e;
      p[q + 1] = SHARE[o + 5] < 0 ? 0 : s;
      m[q] = -gx / l;
      m[q + 1] = 1 / l;
      m[q + 2] = -gz / l;
      c[q] = c[q + 1] = c[q + 2] = 0.5 + 0.5 * max(-1, min(1, (s * 0.5 + r * 26) * abs(SHARE[o + 5])));
    }
    position.needsUpdate = normal.needsUpdate = color.needsUpdate = true;
  };
}
