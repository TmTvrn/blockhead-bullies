// Marks put somewhere on purpose, in the space of the node they are on. Owner: paint.
//   mark('chip', nodes, 'body', [x,y,z], [x,y,z]|null, width, power, middle?)      power 0..1
// Drawn by scars() in hero-v2/skin/fields.js:
//   cut      a deep line from a to b, `width` = half its width (.015 to .03; thinner ones bead up on the sheet)
//   scrape   a raked patch dragged from a to b (.05 to .15)
//   dent     a soft hollow at a (.1 to .4)
//   chip     paint gone along a..b (.02 to .1)
//   print    a fingerprint, a..b its long way (.12 to .2)
//   scuff    a dull smear from a to b
// Drawn by placed() in enamel.js, on painted parts:
//   knock    a corner that is always hit first: around a, and b and m if given, the paint is eaten away in radius `width`
//   bleed    rust running from a (a screw, a deep chip) down to b, `width` = half its width at the top
//   crush    paint and sheet torn open by a hard blow: crumpled bare metal in radius `width`, cracks running out (one per bully!)
//   drip     a run of paint that dried on its way from a to b, thick at the end (width .02 to .04)
//   rubber   turns the black paint inside the box from a to b into rubber (soles, tires, bumpers)
// `wearOf(nodes, parts, { room })` finds the convex corners, screws and soles by itself and gives marks for them:
//   marks: [...yours, ...wearOf(nodes, parts, { room: 96 - yours.length })]        96 marks is all the sheet takes.
import * as T from 'three';
const KIND = {
  cut: 0,
  scrape: 1,
  dent: 2,
  chip: 3,
  print: 4,
  scuff: 5,
  knock: 6,
  bleed: 7,
  crush: 8,
  drip: 9,
  rubber: 10,
};
export const OURS = 100; // added to the node of our own kinds, so that the hero's scars() passes them by
let n = 0;
const make = (kind, node, a, b, m, w, power) => ({
  kind: KIND[kind],
  node: node + (KIND[kind] > 5 ? OURS : 0),
  a,
  b,
  m,
  w,
  power,
  seed: ((n++ * 7.31) % 50) + 1,
});
export function mark(kind, nodes, node, a, b, w, power = 1, m) {
  if (!(kind in KIND)) throw new Error(`no such mark: ${kind}`);
  const i = nodes.findIndex((x) => x.name === node);
  if (i < 0) throw new Error(`no node ${node} for the mark ${kind}`);
  if (kind === 'knock') {
    b ??= a;
    m ??= a;
  } else if (kind === 'drip' || kind === 'bleed') b ??= [a[0], a[1] - w * 10, a[2]];
  b ??= [a[0] + 0.0001, a[1] + 0.02, a[2]];
  m ??= a.map((v, i) => (v + b[i]) / 2);
  return make(kind, i, a, b, m, w, power);
}
const rnd = (x, y, z, s = 0) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 53.3) * 43758.5453;
  return v - Math.floor(v);
};
// The screws of a part: its corners in boxes, each box what lies closer than .08 to it.
function clumps(at) {
  const list = [],
    n = at.count;
  let B = new Float64Array(384); // six numbers per box
  for (let i = 0; i < n; i++) {
    const x = at.getX(i),
      y = at.getY(i),
      z = at.getZ(i);
    let k = 0;
    const end = list.length * 6;
    for (; k < end; k += 6) {
      const a = x - (x < B[k] ? B[k] : x > B[k + 3] ? B[k + 3] : x),
        b = y - (y < B[k + 1] ? B[k + 1] : y > B[k + 4] ? B[k + 4] : y),
        c = z - (z < B[k + 2] ? B[k + 2] : z > B[k + 5] ? B[k + 5] : z);
      if (Math.sqrt(a * a + b * b + c * c) < 0.08) break;
    }
    if (k === end) {
      if (end === B.length) {
        const more = new Float64Array(end * 2);
        more.set(B);
        B = more;
      }
      list.push(k);
      B[k] = B[k + 3] = x;
      B[k + 1] = B[k + 4] = y;
      B[k + 2] = B[k + 5] = z;
      continue;
    }
    if (x < B[k]) B[k] = x;
    if (x > B[k + 3]) B[k + 3] = x;
    if (y < B[k + 1]) B[k + 1] = y;
    if (y > B[k + 4]) B[k + 4] = y;
    if (z < B[k + 2]) B[k + 2] = z;
    if (z > B[k + 5]) B[k + 5] = z;
  }
  return list.map(
    (k) => new T.Box3(new T.Vector3(B[k], B[k + 1], B[k + 2]), new T.Vector3(B[k + 3], B[k + 4], B[k + 5])),
  );
}
// The corners: worn vertices of three faces that look different ways, close together, bulging outwards. They are looked up in cells of .12; `found` gets the middle of each.
const STEP = 0.12,
  HALF = 4096,
  WIDE = 8192,
  TIE = 0.999;
function corners(at, nor, edge, I, found) {
  if (!edge) return;
  const n = at.count,
    worn = new Uint8Array(n),
    X = new Float64Array(n),
    Y = new Float64Array(n),
    Z = new Float64Array(n),
    cells = new Map();
  let any = false;
  for (let i = 0; i < n; i++)
    if (edge.getX(i) > 0.9) {
      any = true;
      worn[i] = 1;
      const k =
          ((Math.round((X[i] = at.getX(i)) / STEP) + HALF) * WIDE + Math.round((Y[i] = at.getY(i)) / STEP) + HALF) *
            WIDE +
          Math.round((Z[i] = at.getZ(i)) / STEP) +
          HALF,
        l = cells.get(k);
      if (l) l.push(i);
      else cells.set(k, [i]);
    }
  if (!any) return;
  // How each worn vertex's own flat face goes on, to tell corners from notches.
  const mid = new Float64Array(n * 3),
    many = new Uint32Array(n),
    N = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) ((N[i * 3] = nor.getX(i)), (N[i * 3 + 1] = nor.getY(i)), (N[i * 3 + 2] = nor.getZ(i)));
  for (let t = 0; t < I.length; t += 3)
    for (let a = 0; a < 3; a++) {
      const i = I[t + a];
      if (!worn[i]) continue;
      for (let e = 1; e < 3; e++) {
        const j = I[t + ((a + e) % 3)];
        if (N[i * 3] * N[j * 3] + N[i * 3 + 1] * N[j * 3 + 1] + N[i * 3 + 2] * N[j * 3 + 2] > TIE) {
          mid[i * 3] += at.getX(j);
          mid[i * 3 + 1] += at.getY(j);
          mid[i * 3 + 2] += at.getZ(j);
          many[i]++;
        }
      }
    }
  const done = new Set(),
    near = [];
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) near.push((a * WIDE + b) * WIDE + c);
  for (const [k, l0] of cells) {
    if (done.has(k)) continue;
    const x = X[l0[0]],
      y = Y[l0[0]],
      z = Z[l0[0]],
      faces = [];
    for (let q = 0; q < 27; q++) {
      const o = cells.get(k + near[q]);
      if (o)
        for (let h = 0; h < o.length; h++) {
          const i = o[h],
            a = X[i] - x,
            b = Y[i] - y,
            c = Z[i] - z;
          if (!(Math.sqrt(a * a + b * b + c * c) < 0.14)) continue;
          const nx = N[i * 3],
            ny = N[i * 3 + 1],
            nz = N[i * 3 + 2];
          let f = 0;
          for (; f < faces.length; f++) {
            const j = faces[f] * 3;
            if (N[j] * nx + N[j + 1] * ny + N[j + 2] * nz > 0.86) break;
          }
          if (f === faces.length) faces.push(i);
        }
    }
    if (faces.length < 3) continue;
    const [u, v, w] = faces.map((i) => i * 3),
      cx = N[u + 1] * N[v + 2] - N[u + 2] * N[v + 1],
      cy = N[u + 2] * N[v] - N[u] * N[v + 2],
      cz = N[u] * N[v + 1] - N[u + 1] * N[v];
    if (Math.abs(cx * N[w] + cy * N[w + 1] + cz * N[w + 2]) < 0.12) continue;
    if (
      faces.some((f) =>
        faces.some((g) => {
          if (!many[g]) return false;
          const s = 1 / many[g];
          return (
            (mid[g * 3] * s - X[f]) * N[f * 3] +
              (mid[g * 3 + 1] * s - Y[f]) * N[f * 3 + 1] +
              (mid[g * 3 + 2] * s - Z[f]) * N[f * 3 + 2] >
            0.004
          );
        }),
      )
    )
      continue;
    for (let q = 0; q < 27; q++) done.add(k + near[q]);
    const c = new T.Vector3();
    for (const i of faces) ((c.x += X[i]), (c.y += Y[i]), (c.z += Z[i]));
    found(c.divideScalar(faces.length));
  }
}
export function wearOf(nodes, parts, { room = 96, amount = 1, bleeds = true } = {}) {
  const out = [],
    knocks = [],
    P = new T.Vector3(),
    turn = {};
  for (const x of nodes) {
    const q = new T.Quaternion().setFromEuler(new T.Euler(...(x.turn ?? [0, 0, 0])));
    turn[x.name] = x.parent ? turn[x.parent].clone().multiply(q) : q;
  }
  for (const p of parts) {
    if (p.mesh || !['red', 'blue', 'yellow', 'black', 'chrome'].includes(p.kind)) continue;
    const node = nodes.findIndex((x) => x.name === p.node),
      at = p.geometry.attributes.position,
      nor = p.geometry.attributes.normal,
      edge = p.geometry.attributes.edge,
      down = new T.Vector3(0, -1, 0).applyQuaternion(turn[p.node].clone().invert());
    p.geometry.computeBoundingBox();
    const box = p.geometry.boundingBox,
      size = box.getSize(new T.Vector3());
    if (p.kind === 'chrome') {
      // each screw of the part: its pieces that hang together
      if (!bleeds) continue;
      const seen = clumps(at);
      for (const s of seen) {
        const c = s.getCenter(new T.Vector3()),
          z = s.getSize(new T.Vector3()),
          r = Math.max(z.x, z.y, z.z) / 2;
        if (r > 0.3 || r < 0.02 || rnd(c.x, c.y, c.z) > 0.6) continue;
        c.addScaledVector(down, r * 0.7);
        const e = c.clone().addScaledVector(down, r * (4 + 6 * rnd(c.z, c.x, c.y)));
        out.push(
          make(
            'bleed',
            node,
            c.toArray(),
            e.toArray(),
            c.clone().lerp(e, 0.5).toArray(),
            r * 0.85,
            0.6 + 0.4 * rnd(c.y, c.z, c.x),
          ),
        );
      }
      continue;
    }
    if (p.kind === 'black' && /sole|tire|tyre|rubber|pad|bumper/i.test(p.name)) {
      out.push(make('rubber', node, box.min.toArray(), box.max.toArray(), box.getCenter(P).toArray(), 0.02, 1));
      continue;
    }
    corners(at, nor, edge, p.geometry.index.array, (c) => {
      const r = rnd(c.x, c.y, c.z, node),
        big = Math.max(size.x, size.y, size.z);
      knocks.push({
        node,
        c: c.toArray(),
        r,
        w: Math.min(0.34, 0.09 + 0.1 * Math.sqrt(big)) * (0.55 + 0.75 * r) * amount,
        score: r * big,
      });
    });
  }
  // Three corners of like size share one mark. The rest of the corners stay whole.
  knocks.sort((a, b) => b.score - a.score);
  const left = Math.max(0, room - out.length);
  knocks.length = Math.min(knocks.length, Math.ceil(knocks.length * 0.72), left * 3);
  for (let i = 0; i < nodes.length; i++) {
    const l = knocks.filter((k) => k.node === i).sort((a, b) => a.w - b.w);
    for (let j = 0; j < l.length; j += 3) {
      const [a, b = a, c = b] = l.slice(j, j + 3);
      out.push(make('knock', i, a.c, b.c, c.c, (a.w + b.w + c.w) / 3, 0.55 + 0.45 * b.r));
    }
  }
  return out.slice(0, room);
}
