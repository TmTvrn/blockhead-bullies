// What touches what. The fist against the shell that is seen, and his weapon against the hero: both ask the real meshes, so a blow lands where it is seen to land.
//   const skin = makeSkin(me)             me = model + rig (dress or rough of bullies-v2/rig.js), welded or not
//   skin.cast(ox, oy, oz, dx, dy, dz, far, out)   the first shell on a ray -> { t, x, y, z, mesh, lx, ly, lz } (l.. = in the mesh's own space, for dents) or null
//   skin.sweep(h, tall, wide, least, out)  what of him has gone through the hero since the last call, faster than `least` m/s -> { x, y, z, v, name } or null. h = { x, y, z } between his soles
//   skin.forget()                          he was put somewhere else: nothing flew there
// Triangles are thinned to one corner per 9 cm: at 60 pictures a second nobody sees that, but the ray is six times as fast.
import * as T from 'three';
const { round, hypot, max, min, sqrt, abs } = Math,
  FINE = 0.2,
  COARSE = 0.42;
const thin = (g) => {
  // { tri: corners of the coarse triangles, dots: points spread over them, x y z r: the ball round it }
  const p = g.attributes.position,
    I = g.index?.array,
    n = I?.length ?? p.count,
    box = new Map(),
    to = new Int32Array(p.count).fill(-1),
    tri = [],
    dots = [],
    seen = new Set();
  const small = n < 900,
    corner = (i) => {
      if (to[i] >= 0) return to[i];
      if (small) return (to[i] = i);
      const k = `${round(p.getX(i) / FINE)},${round(p.getY(i) / FINE)},${round(p.getZ(i) / FINE)}`;
      let b = box.get(k);
      if (b === undefined) box.set(k, (b = i));
      return (to[i] = b);
    };
  const put = (i) => {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    tri.push(x, y, z);
    const k = `${round(x / COARSE)},${round(y / COARSE)},${round(z / COARSE)}`;
    if (!seen.has(k)) {
      seen.add(k);
      dots.push(x, y, z);
    }
  };
  for (let i = 0; i < n; i += 3) {
    const a = corner(I ? I[i] : i),
      b = corner(I ? I[i + 1] : i + 1),
      c = corner(I ? I[i + 2] : i + 2);
    if (a !== b && b !== c && a !== c) {
      put(a);
      put(b);
      put(c);
    }
  }
  const b = new T.Box3(),
    v = new T.Vector3(),
    s = new T.Sphere();
  for (let i = 0; i < tri.length; i += 3) b.expandByPoint(v.fromArray(tri, i));
  b.getBoundingSphere(s);
  return {
    tri: new Float32Array(tri),
    dots: new Float32Array(dots),
    rim: outer(tri),
    x: s.center.x,
    y: s.center.y,
    z: s.center.z,
    r: tri.length ? s.radius : 0,
  };
};
// Of each part the point farthest out in each of 18 directions: his outline from wherever one looks.
const WAYS = [];
for (let x = -1; x < 2; x++)
  for (let y = -1; y < 2; y++)
    for (let z = -1; z < 2; z++)
      if (abs(x) + abs(y) + abs(z) === 1 || abs(x) + abs(y) + abs(z) === 2) WAYS.push([x, y, z]);
const outer = (D) => {
  const at = new Set();
  for (const [x, y, z] of WAYS) {
    let b = -Infinity,
      w = -1;
    for (let i = 0; i < D.length; i += 3) {
      const v = D[i] * x + D[i + 1] * y + D[i + 2] * z;
      if (v > b) {
        b = v;
        w = i;
      }
    }
    if (w >= 0) at.add(w);
  }
  return new Float32Array([...at].flatMap((i) => [D[i], D[i + 1], D[i + 2]]));
};
const DECOR = /crack|broken floor|grass|shadow|hum|dust|ghost|glow|halo|string/i,
  air = (m) => !m || m.blending === T.AdditiveBlending || m.colorWrite === false || (m.transparent && m.opacity < 0.05);
export function makeSkin(me) {
  const root = me.root,
    painted = new Set(me.meshes),
    known = new Map(),
    parts = me.meshes
      .map((m) => {
        const s = known.get(m.geometry) ?? thin(m.geometry);
        known.set(m.geometry, s);
        return { m, s, was: null, now: null, fresh: false };
      })
      .filter((p) => p.s.r),
    soft = [];
  // His own meshes: tubes, slime, balls, tires. They change their shape, so they are read as they are now.
  for (const o of me.own ?? [])
    o.traverse((m) => {
      if (
        m.isMesh &&
        m.geometry?.attributes.position &&
        !painted.has(m) &&
        !m.isSkinnedMesh &&
        !DECOR.test(m.name) &&
        !air([m.material].flat()[0])
      )
        soft.push({ m, was: null, now: null, fresh: false, n: 0 });
    });
  const M = new T.Matrix4(),
    v = new T.Vector3(),
    a = new T.Vector3(),
    d = new T.Vector3(),
    I = new T.Matrix4();
  // Seen: the joints above it are shown and have a size, and it still hangs on him. (Welded meshes hide the single ones, that says nothing.)
  const alive = (m, own) => {
    if (own && !m.visible) return false;
    let o = m.parent;
    for (; o && o !== root; o = o.parent) if (!o.visible || o.userData.off) return false;
    return !!o && m.matrixWorld.getMaxScaleOnAxis() > 0.01;
  };
  function cast(ox, oy, oz, dx, dy, dz, far, out) {
    let best = far,
      who = null;
    for (const p of parts) {
      const e = p.m.matrixWorld.elements,
        { s } = p,
        cx = e[0] * s.x + e[4] * s.y + e[8] * s.z + e[12] - ox,
        cy = e[1] * s.x + e[5] * s.y + e[9] * s.z + e[13] - oy,
        cz = e[2] * s.x + e[6] * s.y + e[10] * s.z + e[14] - oz,
        R = s.r * p.m.matrixWorld.getMaxScaleOnAxis(),
        k = max(0, min(best, cx * dx + cy * dy + cz * dz));
      if (hypot(cx - dx * k, cy - dy * k, cz - dz * k) > R || !alive(p.m)) continue;
      M.copy(p.m.matrixWorld).invert();
      a.set(ox, oy, oz).applyMatrix4(M);
      d.set(ox + dx, oy + dy, oz + dz)
        .applyMatrix4(M)
        .sub(a);
      const t = s.tri;
      for (let i = 0; i < t.length; i += 9) {
        // Moeller and Trumbore, both sides
        const x = t[i],
          y = t[i + 1],
          z = t[i + 2],
          ux = t[i + 3] - x,
          uy = t[i + 4] - y,
          uz = t[i + 5] - z,
          wx = t[i + 6] - x,
          wy = t[i + 7] - y,
          wz = t[i + 8] - z,
          px = d.y * wz - d.z * wy,
          py = d.z * wx - d.x * wz,
          pz = d.x * wy - d.y * wx,
          det = ux * px + uy * py + uz * pz;
        if (abs(det) < 1e-12) continue;
        const f = 1 / det,
          sx = a.x - x,
          sy = a.y - y,
          sz = a.z - z,
          u = (sx * px + sy * py + sz * pz) * f;
        if (u < 0 || u > 1) continue;
        const qx = sy * uz - sz * uy,
          qy = sz * ux - sx * uz,
          qz = sx * uy - sy * ux,
          w = (d.x * qx + d.y * qy + d.z * qz) * f;
        if (w < 0 || u + w > 1) continue;
        const l = (wx * qx + wy * qy + wz * qz) * f;
        if (l >= 0 && l < best) {
          best = l;
          who = p;
        }
      }
    }
    if (!who) return null;
    M.copy(who.m.matrixWorld).invert();
    out.t = best;
    out.x = ox + dx * best;
    out.y = oy + dy * best;
    out.z = oz + dz * best;
    v.set(out.x, out.y, out.z).applyMatrix4(M);
    out.lx = v.x;
    out.ly = v.y;
    out.lz = v.z;
    out.mesh = who.m;
    return out;
  }
  let gap = 1 / 60;
  const best = {};
  // One set of points: move them on, and see whether one of them went through him on the way.
  function pass(p, n, read, h, tall, wide, least, out) {
    if (!p.now || p.now.length < n * 3) {
      p.now = new Float32Array(n * 3);
      p.was = new Float32Array(n * 3);
      p.fresh = false;
    }
    const t = p.now;
    p.now = p.was;
    p.was = t;
    const { now, was } = p;
    for (let i = 0; i < n; i++) {
      read(i, v);
      now[i * 3] = v.x;
      now[i * 3 + 1] = v.y;
      now[i * 3 + 2] = v.z;
    }
    if (p.fresh && p.n === n)
      for (let i = 0; i < n * 3; i += 3) {
        const x = was[i],
          y = was[i + 1],
          z = was[i + 2],
          ux = now[i] - x,
          uy = now[i + 1] - y,
          uz = now[i + 2] - z,
          l = hypot(ux, uy, uz),
          speed = l / gap;
        if (speed < least || speed > 60) continue; // faster than that it was put there, it did not fly
        const flat = ux * ux + uz * uz,
          k = flat > 1e-9 ? max(0, min(1, ((h.x - x) * ux + (h.z - z) * uz) / flat)) : 0.5,
          near = hypot(x + ux * k - h.x, z + uz * k - h.z);
        if (near > wide) continue;
        const lo = min(y, now[i + 1]),
          hi = max(y, now[i + 1]);
        if (hi < h.y + 0.12 || lo > h.y + tall) continue;
        if (speed > best.v) {
          best.v = speed;
          out.x = x + ux * k;
          out.y = max(h.y + 0.12, min(h.y + tall, y + uy * k));
          out.z = z + uz * k;
          out.v = speed;
          out.name = p.m.name;
        }
      }
    p.fresh = true;
    p.n = n;
  }
  // His outer points in the world, written into `out` from place n on. Returns the next free place.
  function outline(out, n) {
    for (const p of parts) {
      if (!alive(p.m)) continue;
      const e = p.m.matrixWorld.elements,
        r = p.s.rim;
      for (let i = 0; i < r.length && n < out.length - 2; i += 3) {
        const x = r[i],
          y = r[i + 1],
          z = r[i + 2];
        out[n++] = e[0] * x + e[4] * y + e[8] * z + e[12];
        out[n++] = e[1] * x + e[5] * y + e[9] * z + e[13];
        out[n++] = e[2] * x + e[6] * y + e[10] * z + e[14];
      }
    }
    return n;
  }
  return {
    cast,
    parts,
    soft,
    outline,
    forget() {
      for (const p of parts) p.fresh = false;
      for (const p of soft) p.fresh = false;
    },
    sweep(h, tall, wide, least, dt, out) {
      best.v = 0;
      gap = max(1e-3, dt);
      for (const p of parts) {
        const { s, m } = p,
          W = m.matrixWorld,
          e = W.elements,
          R = s.r * W.getMaxScaleOnAxis() + 1.8,
          x = e[0] * s.x + e[4] * s.y + e[8] * s.z + e[12] - h.x,
          y = e[1] * s.x + e[5] * s.y + e[9] * s.z + e[13] - h.y - 0.7,
          z = e[2] * s.x + e[6] * s.y + e[10] * s.z + e[14] - h.z;
        if (x * x + y * y + z * z > R * R || !alive(m)) {
          p.fresh = false;
          continue;
        }
        const D = s.dots;
        pass(p, D.length / 3, (i, o) => o.fromArray(D, i * 3).applyMatrix4(W), h, tall, wide, least, out);
      }
      for (const p of soft) {
        const m = p.m;
        if (!alive(m, true)) {
          p.fresh = false;
          continue;
        }
        const P = m.geometry.attributes.position,
          W = m.matrixWorld;
        if (m.isInstancedMesh) {
          pass(
            p,
            min(m.count, 60),
            (i, o) => {
              m.getMatrixAt(i, I);
              o.setFromMatrixPosition(I);
              if (I.getMaxScaleOnAxis() < 0.01) o.set(1e4 + i, 0, 0);
              else o.applyMatrix4(W);
            },
            h,
            tall,
            wide,
            least,
            out,
          );
          continue;
        }
        const all = m.geometry.drawRange.count === 0 ? 0 : P.count,
          n = min(all, 40),
          by = all / max(1, n);
        pass(p, n, (i, o) => o.fromBufferAttribute(P, (i * by) | 0).applyMatrix4(W), h, tall, wide, least, out);
      }
      return best.v > 0 ? out : null;
    },
  };
}
void sqrt;
