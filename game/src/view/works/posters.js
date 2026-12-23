// The bullies' own posters on the bullies' own walls: crooked, overlapping, and
// one corner has let go. One sheet, one mesh, one draw.
import * as T from 'three';
import { printPosters } from '../../print/posterSheet.js';
import { outline } from './decks.js';
import { rng } from './forge.js';

const { hypot, min, max, floor } = Math;
const KINDS = 4;
let sheet = null;

export function makePosters(solids, renderer) {
  const walls = wallsOf(solids);
  if (!walls.length) return null;
  const mesh = posterMesh(walls);
  hang(mesh, renderer);
  return mesh;
}

// Walls of theirs that look at the camera, as { x, y, z, nx, nz, w, h }: the
// middle of the top edge, which way it looks, how much room there is.
function wallsOf(solids) {
  const out = [];
  for (const s of solids) {
    if (!['red', 'blue', 'gold'].includes(s.skin) || s.part || s.path || s.swap !== undefined || (s.depth || 0) < 3) continue;
    const p = outline(s.poly);
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length];
      const w = hypot(b[0] - a[0], b[1] - a[1]);
      let nx = (b[1] - a[1]) / w;
      let nz = -(b[0] - a[0]) / w;
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (nx * m[0] + nz * m[1] < 0) [nx, nz] = [-nx, -nz];
      if (w > 2.4 && nz > 0.75) out.push({ x: s.x + m[0], y: s.top, z: s.z + m[1], nx, nz, w, h: s.depth });
    });
  }
  return out;
}

function posterMesh(walls, seed = 3) {
  const R = rng(seed);
  const xyz = [];
  const uv = [];
  let kind = floor(R() * KINDS);
  const one = (o, along, down, w, lean, lift) => {
    const h = w * 1.5;
    const c = Math.cos(lean);
    const s = Math.sin(lean);
    // u and v on the paper, `out` metres off the wall.
    const point = (u, v, out = 0) => {
      const a = (u - 0.5) * w;
      const b = (v - 0.5) * h;
      const x = along + a * c - b * s;
      const y = -down + a * s + b * c;
      const d = lift + out;
      xyz.push(o.x + o.nz * x + o.nx * d, o.y + y, o.z - o.nx * x + o.nz * d);
      uv.push((kind + 0.004 + u * 0.992) / KINDS, v);
    };
    const tri = (...q) => q.forEach((p) => point(...p));
    // The upper right corner is the loose one.
    const e = [1, 0.8];
    const g = [0.7, 1];
    tri([0, 0], [1, 0], e);
    tri([0, 0], e, g);
    tri([0, 0], g, [0, 1]);
    tri(e, [0.9, 0.9, 0.16 * w], g);
    kind = (kind + 1 + floor(R() * 2)) % KINDS;
  };
  for (const o of walls) {
    const w = o.size || min(1.7, o.h * 0.42, o.w * 0.4);
    const n = max(1, min(3, floor(o.w / (w * 1.9))));
    for (let i = 0; i < n; i++) {
      if (n > 1 && R() < 0.25) continue;
      const along = ((i + 0.5) / n - 0.5) * o.w * 0.86 + (R() - 0.5) * 0.3;
      const down = (o.drop ?? 0.5) + w * 0.78;
      const lean = (R() - 0.5) * 0.22;
      one(o, along, down, w, lean, 0.17);
      if (R() < 0.4 && w * 2.6 < o.h) one(o, along + w * 0.55, down + w * 0.42, w * 0.9, -lean - 0.08, 0.2);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ side: T.DoubleSide }));
  mesh.receiveShadow = true;
  mesh.visible = false;
  mesh.name = 'posters';
  return mesh;
}

// They are printed once, whenever the fonts are there. Until then the walls are
// bare.
async function hang(mesh, renderer) {
  sheet ??= printPosters(renderer);
  const map = new T.CanvasTexture(await sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  mesh.material.map = map;
  mesh.material.needsUpdate = true;
  mesh.visible = true;
}
