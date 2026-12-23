// A beaten bully comes apart into the blocks he was built from. For one beat he
// hangs there, blown up and white. The head is the joke: it goes highest, lands
// last, hops once, sits, and only then is gone.
import * as T from 'three';
import { clamp01, ease } from '../../core/math.js';
import { ivory } from '../../core/palette.js';

const { sin, cos, abs, min, max, hypot, atan2, round, exp, PI } = Math;
const VERTS = 26000,
  MOST = 14,
  HANG = 0.055;
const spin = new T.Matrix4(),
  press = new T.Matrix4(),
  turn = new T.Euler(),
  point = new T.Vector3(),
  normal = new T.Vector3(),
  turned = new T.Matrix3(),
  tone = new T.Color(),
  pale = new T.Color(ivory);

function shown(o, root) {
  for (let p = o; p; p = p.parent) {
    if (!p.visible) return false;
    if (p === root) return true;
  }
  return true;
}

// Rigs weld all the blocks on one joint into one mesh. Corners that meet belong
// to the same block, so the blocks can be found again.
const taken = new WeakMap();
function blocks(geo) {
  let list = taken.get(geo);
  if (list) return list;
  const at = geo.attributes.position,
    n = at.count,
    up = new Int32Array(n),
    seen = new Map();
  const root = (i) => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  for (let i = 0; i < n; i++) up[i] = i;
  for (let i = 0; i < n; i++) {
    if (i % 3) up[root(i)] = root(i - 1);
    const key = round(at.getX(i) * 2e3) + ',' + round(at.getY(i) * 2e3) + ',' + round(at.getZ(i) * 2e3),
      j = seen.get(key);
    if (j === undefined) seen.set(key, i);
    else up[root(i)] = root(j);
  }
  const by = new Map();
  for (let i = 0; i < n; i++) {
    const r = root(i);
    let l = by.get(r);
    if (!l) by.set(r, (l = []));
    l.push(i);
  }
  taken.set(geo, (list = [...by.values()]));
  return list;
}

// A block as it stood when he was hit: corners, normals and paint in the world.
function lift(list, mesh, into = null) {
  const { position: p, normal: n, color: c } = mesh.geometry.attributes,
    o = into || { pos: [], nor: [], col: [], face: false, head: false };
  turned.getNormalMatrix(mesh.matrixWorld);
  tone.copy(mesh.material.color);
  const flip = mesh.matrixWorld.determinant() < 0,
    count = list ? list.length : p.count;
  for (let k = 0; k < count; k++) {
    // Mirrored limbs would come out inside out.
    const j = flip ? k - (k % 3) + [0, 2, 1][k % 3] : k,
      i = list ? list[j] : j;
    point.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
    o.pos.push(point.x, point.y, point.z);
    if (n) normal.fromBufferAttribute(n, i).applyMatrix3(turned).normalize();
    else normal.set(0, 1, 0);
    o.nor.push(normal.x, normal.y, normal.z);
    o.col.push(tone.r * (c ? c.getX(i) : 1), tone.g * (c ? c.getY(i) : 1), tone.b * (c ? c.getZ(i) : 1));
  }
  return o;
}
function measure(o) {
  let x0 = Infinity,
    y0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity,
    z1 = -Infinity;
  for (let i = 0; i < o.pos.length; i += 3) {
    x0 = min(x0, o.pos[i]);
    x1 = max(x1, o.pos[i]);
    y0 = min(y0, o.pos[i + 1]);
    y1 = max(y1, o.pos[i + 1]);
    z0 = min(z0, o.pos[i + 2]);
    z1 = max(z1, o.pos[i + 2]);
  }
  o.cx = (x0 + x1) / 2;
  o.cy = (y0 + y1) / 2;
  o.cz = (z0 + z1) / 2;
  o.hx = (x1 - x0) / 2;
  o.hy = (y1 - y0) / 2;
  o.hz = (z1 - z0) / 2;
  o.size = hypot(o.hx, o.hy, o.hz);
  return o;
}
function gather(root) {
  root.updateWorldMatrix(true, true);
  const found = [],
    faces = [],
    byMesh = new Map();
  root.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.geometry.index || !shown(m, root) || m.matrixWorld.determinant() === 0) return;
    if (m.name === 'face') faces.push(m);
    else found.push(m);
  });
  // The face stays on the block it is painted on, and that block stays whole.
  const owner = (f) => {
    for (let p = f.parent; p; p = p.parent) if (found.includes(p)) return p;
    point.setFromMatrixPosition(f.matrixWorld);
    let best = null,
      near = Infinity;
    for (const m of found) {
      const d = normal.setFromMatrixPosition(m.matrixWorld).distanceToSquared(point);
      if (d < near) {
        near = d;
        best = m;
      }
    }
    return best;
  };
  for (const f of faces) {
    const m = owner(f);
    if (!m) continue;
    let o = byMesh.get(m);
    if (!o) byMesh.set(m, (o = lift(null, m)));
    const from = o.nor.length;
    lift(null, f, o);
    o.head = o.face = true;
    let nx = 0,
      nz = 0;
    for (let i = from; i < o.nor.length; i += 3) {
      nx += o.nor[i];
      nz += o.nor[i + 2];
    }
    // The lens is always south of him, and nobody laughs at the back of a head.
    o.look = -atan2(nx, nz);
  }
  const parts = [...byMesh.values()].map(measure),
    loose = [];
  for (const m of found) if (!byMesh.has(m)) for (const list of blocks(m.geometry)) loose.push(measure(lift(list, m)));
  // Only the big ones fly alone. Buttons and bolts stay on the nearest of them.
  loose.sort((a, b) => b.size - a.size);
  const big = loose.splice(0, max(1, MOST - parts.length));
  for (const o of loose) {
    let best = null,
      near = Infinity;
    for (const a of big) {
      const d = hypot(a.cx - o.cx, a.cy - o.cy, a.cz - o.cz);
      if (d < near) {
        near = d;
        best = a;
      }
    }
    if (best) {
      best.pos.push(...o.pos);
      best.nor.push(...o.nor);
      best.col.push(...o.col);
    }
  }
  for (const a of big) parts.push(measure(a));
  // Somebody without a face still has a top block.
  if (parts.length && !parts.some((a) => a.head)) parts.reduce((a, b) => (b.cy > a.cy ? b : a)).head = true;
  return parts;
}

// `cut` draws the little star the head goes out with.
export function makeBursts(scene, { reduce = false, cut = null } = {}) {
  const live = [],
    geo = new T.BufferGeometry(),
    attr = (key) => {
      const a = new T.BufferAttribute(new Float32Array(VERTS * 3), 3).setUsage(T.DynamicDrawUsage);
      geo.setAttribute(key, a);
      return a;
    };
  const pos = attr('position'),
    nor = attr('normal'),
    col = attr('color');
  // Drawn after the paper star behind him, so he comes flying out of it.
  const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, transparent: true, side: T.DoubleSide, forceSinglePass: true }));
  mesh.name = 'Loose blocks';
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.renderOrder = 10;
  mesh.visible = false;
  scene.add(mesh);

  function burst(root, { x = root.position.x, y = root.position.y, z = root.position.z, groundY = y, yaw = 0, power = 1, boss = false } = {}) {
    const parts = gather(root),
      life = boss ? 1.8 : 1.05,
      scale = boss ? 1.5 : 1;
    parts.forEach((a, i) => {
      const dx = a.cx - x,
        dz = a.cz - z,
        out = hypot(dx, dz) > 0.2 ? atan2(dx, dz) + ((i % 3) - 1) * 0.3 : i * 2.4 + 0.8;
      const speed = (a.head ? 0.3 : 3.2 + ((i * 37) % 5) * 0.6) * scale * (reduce ? 0.5 : 1),
        shove = (a.head ? 1.2 : 1.9) * power * (reduce ? 0.4 : 1);
      a.vx = sin(out) * speed + sin(yaw) * shove;
      a.vz = cos(out) * speed + cos(yaw) * shove;
      // A block in the lens hides the next bully.
      if (a.vz > 0) a.vz *= 0.6;
      a.land = a.head ? life * 0.56 : life * (0.3 + 0.045 * ((i * 7) % 5));
      a.x = a.cx;
      a.y = a.cy;
      a.z = a.cz;
      a.mx = x;
      a.my = y;
      a.mz = z;
      a.g = a.head && !boss ? 56 : boss ? 22 : 40;
      const drop = a.cy - groundY - (a.head ? a.hy : a.size * 0.6),
        t = a.land - HANG;
      // Thrown so that it touches down exactly on its beat.
      a.vy = min(16, max(1.5, (0.5 * a.g * t * t - max(0, drop)) / t));
      a.rx = a.head ? -0.5 : (4 + ((i * 29) % 5)) * (i % 2 ? 1 : -1);
      a.rz = (a.head ? 1 : 5 + ((i * 17) % 5)) * (dx < 0 ? 1 : -1);
      if (reduce) {
        a.rx *= 0.25;
        a.rz *= 0.25;
      }
      a.ax = a.ay = a.az = 0;
      a.hits = 0;
      a.squash = 0;
      a.reach = a.hy;
      a.done = false;
    });
    const b = { parts, life, groundY, boss, age: 0 };
    live.push(b);
    return b;
  }

  function write(b, n) {
    // All of him goes white and swells before anything moves.
    const flash = 1 - ease((b.age - HANG) / 0.07),
      puff = 1 + (reduce ? 0.04 : 0.16) * clamp01(b.age / HANG);
    for (const a of b.parts) {
      const gone = a.head ? clamp01((b.age - b.life * 0.9) / (b.life * 0.1)) : ease((b.age - a.land - b.life * 0.14) / (b.life * 0.2));
      const s = puff * (1 - gone),
        k = a.squash,
        count = a.pos.length / 3;
      if (s <= 0.01 || n + count > VERTS) continue;
      spin.makeRotationFromEuler(turn.set(a.ax, a.ay, a.az, 'YXZ'));
      press.makeScale(s * (1 + 0.3 * k), s * (1 - 0.38 * k), s * (1 + 0.3 * k)).multiply(spin);
      const e = press.elements,
        m = spin.elements,
        X = pos.array,
        N = nor.array,
        C = col.array;
      const w = b.age < HANG ? puff : 0,
        ox = w ? a.mx + (a.x - a.mx) * w : a.x,
        oy = w ? b.groundY + (a.y - b.groundY) * w : a.y,
        oz = w ? a.mz + (a.z - a.mz) * w : a.z;
      for (let i = 0, j = n * 3; i < a.pos.length; i += 3, j += 3) {
        const px = a.pos[i] - a.cx,
          py = a.pos[i + 1] - a.cy,
          pz = a.pos[i + 2] - a.cz,
          nx = a.nor[i],
          ny = a.nor[i + 1],
          nz = a.nor[i + 2];
        X[j] = ox + e[0] * px + e[4] * py + e[8] * pz;
        X[j + 1] = oy + e[1] * px + e[5] * py + e[9] * pz;
        X[j + 2] = oz + e[2] * px + e[6] * py + e[10] * pz;
        N[j] = m[0] * nx + m[4] * ny + m[8] * nz;
        N[j + 1] = m[1] * nx + m[5] * ny + m[9] * nz;
        N[j + 2] = m[2] * nx + m[6] * ny + m[10] * nz;
        C[j] = a.col[i] + (pale.r * 1.7 - a.col[i]) * flash;
        C[j + 1] = a.col[i + 1] + (pale.g * 1.7 - a.col[i + 1]) * flash;
        C[j + 2] = a.col[i + 2] + (pale.b * 1.7 - a.col[i + 2]) * flash;
      }
      a.reach = abs(e[1]) * a.hx + abs(e[5]) * a.hy + abs(e[9]) * a.hz;
      n += count;
    }
    return n;
  }
  function step(dt) {
    let n = 0;
    for (let i = live.length - 1; i >= 0; i--) {
      const b = live[i];
      b.age += dt;
      if (b.age >= b.life) {
        live.splice(i, 1);
        continue;
      }
      const h = min(dt, 0.05, max(0, b.age - HANG));
      if (h > 0)
        for (const a of b.parts) {
          a.vy -= a.g * h;
          a.x += a.vx * h;
          a.y += a.vy * h;
          a.z += a.vz * h;
          a.ax += a.rx * h;
          a.az += a.rz * h;
          a.squash *= exp(-13 * h);
          if (a.face) a.ay = a.look * (abs(a.look) > PI * 0.95 ? 0.9 : 1) * ease(b.age / a.land);
          if (a.head && !a.done && b.age > b.life * 0.88) {
            a.done = true;
            if (cut) {
              const o = cut('star', a.x, a.y, a.z, b.boss ? 1.6 : 0.75, 0.24, 0xffffff, 0xff2f9a);
              o.n = 8;
              o.hold = 0.4;
            }
          }
          const floor = b.groundY + a.reach;
          if (a.y < floor && a.vy < 0 && a.y > floor - 1.2) {
            a.y = floor;
            a.hits++;
            if (a.head) {
              // One neat hop, then sit.
              a.vy = a.hits === 1 ? a.g * b.life * (b.boss ? 0.1 : 0.06) : 0;
              if (a.hits === 1) a.squash = reduce ? 0 : 1;
              a.vx *= 0.35;
              a.vz *= 0.35;
              a.rx = 0;
              a.rz *= a.hits === 1 ? -0.35 : 0;
            } else {
              a.vy = a.hits < 3 ? min(5, -a.vy * 0.42) : 0;
              a.squash = 0.3;
              a.vx *= 0.6;
              a.vz *= 0.6;
              a.rx *= 0.6;
              a.rz *= 0.6;
            }
          }
        }
      n = write(b, n);
    }
    mesh.visible = n > 0;
    geo.setDrawRange(0, n);
    if (n)
      for (const a of [pos, nor, col]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * 3);
        a.needsUpdate = true;
      }
  }
  function clear() {
    live.length = 0;
    mesh.visible = false;
    geo.setDrawRange(0, 0);
  }
  return {
    burst,
    step,
    clear,
    get active() {
      return live.length;
    },
  };
}
