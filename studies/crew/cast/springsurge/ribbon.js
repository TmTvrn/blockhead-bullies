// The spring: ONE band of heavy blued steel, 21 units long, from the arbor in his middle to the tip on the floor. Nothing is ever added or taken away:
// what lies outside is missing inside. band.js works out its middle line from how far he is wound and how much of it is out; here the steel (steel.js) is hung on it.
import * as T from 'three';
import { LONG, RINGS, makeBand } from './band.js';
import { FLAT, RIM, ROUND, paint } from './steel.js';
const M = ROUND.length,
  along = new T.Vector3(); // only for the length of one call

function geometry() {
  const body = RINGS * M,
    n = body + 2 * RIM.length,
    U = new Float32Array(n * 2),
    I = [];
  for (let i = 0; i < RINGS; i++) {
    const s = (i / (RINGS - 1)) * LONG;
    ROUND.forEach((q, j) => {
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
  // Both ends are closed.
  for (const a of [body, body + RIM.length])
    for (let j = 0; j < RIM.length; j++) {
      U[(a + j) * 2] = 0.975;
      if (j > 1) I.push(a, a + j - 1, a + j);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('uv', new T.BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

// Hangs the steel on the middle line.
function draw({ mid, side, fat }, g) {
  const P = g.attributes.position.array,
    N = g.attributes.normal.array;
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
      along
        .set(tx, ty, tz)
        .normalize()
        .multiplyScalar(i ? 1 : -1);
      let q = (RINGS * M + (i ? RIM.length : 0)) * 3;
      for (const [x, y] of RIM) {
        P[q] = cx + wx * x * b + ux * y * f;
        P[q + 1] = cy + wy * x * b + uy * y * f;
        P[q + 2] = cz + wz * x * b + uz * y * f;
        N[q] = along.x;
        N[q + 1] = along.y;
        N[q + 2] = along.z;
        q += 3;
      }
    }
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
}

export function makeRibbon() {
  const g = geometry(),
    band = makeBand(),
    mesh = new T.Mesh(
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
  // Where it breaks when he bursts: where its roll begins outside and where its coil begins inside; a heap of loops breaks every 3.5 units.
  const breaks = {
    ring: M,
    rings: RINGS,
    cuts: () => {
      const { heap, out, q, flat } = band.info,
        at = heap > 0.3 ? [3.5, 7, 10.5, 14, 17.5] : [out - q, out + flat].filter((s) => s > 0.6 && s < LONG - 0.6);
      return at.map((s) => Math.round((s / LONG) * (RINGS - 1)));
    },
  };
  return { mesh, band, draw: () => draw(band, g), breaks };
}
