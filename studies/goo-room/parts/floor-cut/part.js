// The whole floor of the goo room as one part: a grid of 2.4 m polished purple plates
// turned by 0.28 rad, covering x in [-9, 9] and z in [-23, -3] with walked-on top at y = 0,
// cut cleanly 5 cm outside HOLE. No undersides, no outer sides except at the hole cut,
// screws on every third plate, and recessed lilac seal strips in the seams.
import { HOLE } from '../../layout.js';

export const info = { id: 'floor-cut', size: [18, 0.4, 20], triangles: 24000 };

export function make({ T, Board, at, own }) {
  const parts = [];

  // Room coverage bounds (18 x 20 m)
  const XMIN = -9, XMAX = 9, ZMIN = -23, ZMAX = -3;
  const PITCH = 2.4;
  const HALF = PITCH / 2; // 1.2
  const RIM = 1.164;      // top flat edge before rounding down into seam
  const BODY = 1.186;     // outer edge of purple plate (leaves 14 mm per side for seam)
  const THICK = 0.12;     // thickness of cut side wall at the hole

  // Plate grid rotation (0.28 rad) anchored to floor-plates position (-2.7, -9)
  const TURN = 0.28;
  const CT = Math.cos(TURN), ST = Math.sin(TURN);
  const OX = -2.7, OZ = -9.0;
  // Local grid (u, v) -> World (x, z) matching Three.js rotation.y = +0.28
  const toWorld = (u, v) => [OX + u * CT + v * ST, OZ - u * ST + v * CT];
  const toLocal = (x, z) => {
    const dx = x - OX, dz = z - OZ;
    return [dx * CT - dz * ST, dx * ST + dz * CT];
  };

  // --- 1. Offset HOLE outward by 5 cm (0.05 m) ---
  // HOLE has positive signed area in (x, z), so outward edge normal is (dz, -dx) normalized.
  const OFFSET = 0.05;
  const HN = HOLE.length;
  const HOLE_OUT = HOLE.map((p, i) => {
    const prev = HOLE[(i + HN - 1) % HN];
    const next = HOLE[(i + 1) % HN];
    const e0x = p[0] - prev[0], e0z = p[1] - prev[1], l0 = Math.hypot(e0x, e0z) || 1;
    const e1x = next[0] - p[0], e1z = next[1] - p[1], l1 = Math.hypot(e1x, e1z) || 1;
    const n0x = e0z / l0, n0z = -e0x / l0;
    const n1x = e1z / l1, n1z = -e1x / l1;
    let bx = n0x + n1x, bz = n0z + n1z;
    const bl = Math.hypot(bx, bz) || 1;
    bx /= bl; bz /= bl;
    const cosHalf = Math.max(0.45, bx * n0x + bz * n0z);
    const scale = OFFSET / cosHalf;
    return [p[0] + bx * scale, p[1] + bz * scale];
  });

  let hMinX = Infinity, hMaxX = -Infinity, hMinZ = Infinity, hMaxZ = -Infinity;
  for (const [x, z] of HOLE_OUT) {
    if (x < hMinX) hMinX = x; if (x > hMaxX) hMaxX = x;
    if (z < hMinZ) hMinZ = z; if (z > hMaxZ) hMaxZ = z;
  }

  // --- 2. 2D geometry helpers in (x, z) ---
  const ptInPoly = (x, z, poly) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  };

  const distToPoly = (x, z, poly) => {
    let best = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
      const d = Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
      if (d < best) best = d;
    }
    return best;
  };

  const segHit = (ax, az, bx, bz, cx, cz, dx, dz) => {
    const rX = bx - ax, rZ = bz - az, sX = dx - cx, sZ = dz - cz;
    const den = rX * sZ - rZ * sX;
    if (Math.abs(den) < 1e-10) return null;
    const qpx = cx - ax, qpz = cz - az;
    const t = (qpx * sZ - qpz * sX) / den;
    const u = (qpx * rZ - qpz * rX) / den;
    if (t >= -1e-7 && t <= 1 + 1e-7 && u >= -1e-7 && u <= 1 + 1e-7) {
      const tc = Math.max(0, Math.min(1, t));
      return { t: tc, u: Math.max(0, Math.min(1, u)), x: ax + rX * tc, z: az + rZ * tc };
    }
    return null;
  };

  const clipRect = (poly) => {
    const planes = [
      (p) => p[0] - XMIN,
      (p) => XMAX - p[0],
      (p) => p[1] - ZMIN,
      (p) => ZMAX - p[1],
    ];
    let out = poly;
    for (const f of planes) {
      if (!out.length) return [];
      const next = [];
      for (let i = 0; i < out.length; i++) {
        const a = out[i], b = out[(i + 1) % out.length];
        const da = f(a), db = f(b);
        if (da >= -1e-8) next.push(a);
        if ((da > 1e-8 && db < -1e-8) || (da < -1e-8 && db > 1e-8)) {
          const t = da / (da - db);
          next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      }
      out = next;
    }
    return out.length >= 3 ? out : [];
  };

  // Subtract HOLE_OUT from a convex polygon P (oriented CCW from +y, negative area in (x,z)).
  const subtractHole = (P) => {
    let pMinX = Infinity, pMaxX = -Infinity, pMinZ = Infinity, pMaxZ = -Infinity;
    for (const [x, z] of P) {
      if (x < pMinX) pMinX = x; if (x > pMaxX) pMaxX = x;
      if (z < pMinZ) pMinZ = z; if (z > pMaxZ) pMaxZ = z;
    }
    if (pMaxX < hMinX || pMinX > hMaxX || pMaxZ < hMinZ || pMinZ > hMaxZ) {
      return { loops: [P], holeEdges: [] };
    }

    const pSplits = P.map(() => [0, 1]);
    const hSplits = HOLE_OUT.map(() => [0, 1]);
    let anyHit = false;
    for (let i = 0; i < P.length; i++) {
      const pa = P[i], pb = P[(i + 1) % P.length];
      for (let j = 0; j < HN; j++) {
        const ha = HOLE_OUT[j], hb = HOLE_OUT[(j + 1) % HN];
        const hit = segHit(pa[0], pa[1], pb[0], pb[1], ha[0], ha[1], hb[0], hb[1]);
        if (hit) {
          anyHit = true;
          pSplits[i].push(hit.t);
          hSplits[j].push(hit.u);
        }
      }
    }

    if (!anyHit) {
      if (ptInPoly(P[0][0], P[0][1], HOLE_OUT)) return { loops: [], holeEdges: [] };
      return { loops: [P], holeEdges: [] };
    }

    const segs = [];
    const holeEdges = [];
    for (let i = 0; i < P.length; i++) {
      const pa = P[i], pb = P[(i + 1) % P.length];
      const ts = pSplits[i].sort((a, b) => a - b);
      for (let k = 0; k < ts.length - 1; k++) {
        if (ts[k + 1] - ts[k] < 1e-6) continue;
        const t0 = ts[k], t1 = ts[k + 1], tm = 0.5 * (t0 + t1);
        const mx = pa[0] + (pb[0] - pa[0]) * tm, mz = pa[1] + (pb[1] - pa[1]) * tm;
        if (!ptInPoly(mx, mz, HOLE_OUT)) {
          segs.push([
            [pa[0] + (pb[0] - pa[0]) * t0, pa[1] + (pb[1] - pa[1]) * t0],
            [pa[0] + (pb[0] - pa[0]) * t1, pa[1] + (pb[1] - pa[1]) * t1],
          ]);
        }
      }
    }

    for (let j = 0; j < HN; j++) {
      const ha = HOLE_OUT[j], hb = HOLE_OUT[(j + 1) % HN];
      const us = hSplits[j].sort((a, b) => a - b);
      for (let k = 0; k < us.length - 1; k++) {
        if (us[k + 1] - us[k] < 1e-6) continue;
        const u0 = us[k], u1 = us[k + 1], um = 0.5 * (u0 + u1);
        const mx = ha[0] + (hb[0] - ha[0]) * um, mz = ha[1] + (hb[1] - ha[1]) * um;
        if (ptInPoly(mx, mz, P)) {
          const a = [ha[0] + (hb[0] - ha[0]) * u0, ha[1] + (hb[1] - ha[1]) * u0];
          const b = [ha[0] + (hb[0] - ha[0]) * u1, ha[1] + (hb[1] - ha[1]) * u1];
          segs.push([a, b]);
          holeEdges.push([a, b]);
        }
      }
    }

    const used = new Uint8Array(segs.length);
    const loops = [];
    for (let s = 0; s < segs.length; s++) {
      if (used[s]) continue;
      used[s] = 1;
      const loop = [segs[s][0]];
      let cur = segs[s][1];
      for (let step = 0; step < segs.length; step++) {
        if (Math.hypot(cur[0] - loop[0][0], cur[1] - loop[0][1]) < 1e-4) break;
        let best = -1, bestD = 1e-3;
        for (let k = 0; k < segs.length; k++) {
          if (used[k]) continue;
          const d = Math.hypot(segs[k][0][0] - cur[0], segs[k][0][1] - cur[1]);
          if (d < bestD) { bestD = d; best = k; }
        }
        if (best < 0) break;
        used[best] = 1;
        loop.push(segs[best][0]);
        cur = segs[best][1];
      }
      if (loop.length >= 3) loops.push(loop);
    }
    return { loops, holeEdges };
  };

  // --- 3. Plate surface height & edge wear functions (in canonical plate-local coords) ---
  const GX = 0.34, GZ = -0.38;
  const GW = 0.0055, GB = 0.014, GD = 0.009;

  const dish = (u, v) => {
    const ux = Math.min(1, Math.abs(u) / 1.07);
    const uz = Math.min(1, Math.abs(v) / 1.07);
    return -0.003 * 0.25 * (1 + Math.cos(Math.PI * ux)) * (1 + Math.cos(Math.PI * uz));
  };
  const grooveD = (d) => {
    const a = Math.abs(d);
    if (a >= GB) return 0;
    if (a <= GW) return GD;
    const t = (a - GW) / (GB - GW);
    return GD * (1 - t * t * (3 - 2 * t));
  };
  const rimDrop = (u, v) => {
    const m = Math.max(Math.abs(u), Math.abs(v));
    if (m <= RIM) return 0;
    const t = Math.min(1, (m - RIM) / (BODY - RIM));
    return 0.014 * t * t;
  };
  const plateY = (u, v) => dish(u, v) - Math.max(grooveD(u - GX), grooveD(v - GZ)) - rimDrop(u, v);
  const plateEdge = (u, v) => {
    let e = 0;
    const m = Math.max(Math.abs(u), Math.abs(v));
    if (m > RIM + 0.004) e = Math.max(e, 0.68);
    const dx = Math.abs(u - GX), dz = Math.abs(v - GZ);
    if (dx > GW - 0.002 && dx < GW + 0.0035) e = Math.max(e, 0.78);
    if (dz > GW - 0.002 && dz < GW + 0.0035) e = Math.max(e, 0.78);
    return e;
  };

  // Canonical plate grid lines
  const US = [-BODY, -RIM, -0.55, GX - GB, GX - GW, GX + GW, GX + GB, 0.76, RIM, BODY];
  const VS = [-BODY, -RIM, -0.78, GZ - GB, GZ - GW, GZ + GW, GZ + GB, 0.42, RIM, BODY];

  // Deterministic D4 symmetry transform for plate (iu, iv) so grooves do not repeat
  const plateSym = (iu, iv) => {
    const h = (((iu * 73 + iv * 151) ^ (iu * 19 - iv * 37)) & 7);
    const rot = h & 3;
    const mir = (h >> 2) & 1;
    const fwd = (cu, cv) => {
      let x = mir ? -cu : cu, z = cv;
      if (rot === 1) return [z, -x];
      if (rot === 2) return [-x, -z];
      if (rot === 3) return [-z, x];
      return [x, z];
    };
    const inv = (pu, pv) => {
      let x = pu, z = pv;
      if (rot === 1) { x = -pv; z = pu; }
      else if (rot === 2) { x = -pu; z = -pv; }
      else if (rot === 3) { x = pv; z = -pu; }
      return [mir ? -x : x, z];
    };
    return { fwd, inv };
  };

  // --- 4. Build floor plates mesh with shared per-plate vertices (smooth dish normals!) + continuous hole wall ---
  const fPos = [], fEdge = [], fIdx = [];
  const addFV = (x, y, z, e = 0) => {
    const id = fPos.length / 3;
    fPos.push(x, y, z);
    fEdge.push(e);
    return id;
  };
  const pushTopTri = (a, b, c) => {
    const ax = fPos[a * 3], az = fPos[a * 3 + 2];
    const bx = fPos[b * 3], bz = fPos[b * 3 + 2];
    const cx = fPos[c * 3], cz = fPos[c * 3 + 2];
    const crossY = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    if (crossY >= 0) fIdx.push(a, b, c);
    else fIdx.push(a, c, b);
  };

  const corners = [[XMIN, ZMIN], [XMAX, ZMIN], [XMAX, ZMAX], [XMIN, ZMAX]].map(([x, z]) => toLocal(x, z));
  const uMin = Math.floor(Math.min(...corners.map((c) => c[0])) / PITCH) - 1;
  const uMax = Math.ceil(Math.max(...corners.map((c) => c[0])) / PITCH) + 1;
  const vMin = Math.floor(Math.min(...corners.map((c) => c[1])) / PITCH) - 1;
  const vMax = Math.ceil(Math.max(...corners.map((c) => c[1])) / PITCH) + 1;

  const screwSpots = [];

  for (let iv = vMin; iv <= vMax; iv++) {
    for (let iu = uMin; iu <= uMax; iu++) {
      const cu0 = iu * PITCH, cv0 = iv * PITCH;
      const pCorners = [
        toWorld(cu0 - HALF, cv0 - HALF),
        toWorld(cu0 + HALF, cv0 - HALF),
        toWorld(cu0 + HALF, cv0 + HALF),
        toWorld(cu0 - HALF, cv0 + HALF),
      ];
      const pMinX = Math.min(...pCorners.map((p) => p[0]));
      const pMaxX = Math.max(...pCorners.map((p) => p[0]));
      const pMinZ = Math.min(...pCorners.map((p) => p[1]));
      const pMaxZ = Math.max(...pCorners.map((p) => p[1]));
      if (pMaxX < XMIN || pMinX > XMAX || pMaxZ < ZMIN || pMinZ > ZMAX) continue;

      const { fwd, inv } = plateSym(iu, iv);

      // Share vertices within this plate by quantized (x, z) key so dish & bevel normals are silky smooth
      const vCache = new Map();
      const getPlateV = (wx, wz) => {
        const key = `${Math.round(wx * 2000)},${Math.round(wz * 2000)}`;
        let id = vCache.get(key);
        if (id === undefined) {
          const [lu, lv] = toLocal(wx, wz);
          const [cu, cv] = inv(lu - cu0, lv - cv0);
          id = addFV(wx, plateY(cu, cv), wz, plateEdge(cu, cv));
          vCache.set(key, id);
        }
        return id;
      };

      for (let iz = 0; iz < VS.length - 1; iz++) {
        for (let ix = 0; ix < US.length - 1; ix++) {
          const u0 = US[ix], u1 = US[ix + 1], v0 = VS[iz], v1 = VS[iz + 1];
          const pts = [[u0, v0], [u0, v1], [u1, v1], [u1, v0]].map(([cu, cv]) => {
            const [pu, pv] = fwd(cu, cv);
            return toWorld(cu0 + pu, cv0 + pv);
          });
          let area = 0;
          for (let k = 0; k < 4; k++) {
            const a = pts[k], b = pts[(k + 1) % 4];
            area += a[0] * b[1] - b[0] * a[1];
          }
          if (area > 0) pts.reverse();

          const clipped = clipRect(pts);
          if (!clipped.length) continue;

          const { loops, holeEdges } = subtractHole(clipped);
          for (const loop of loops) {
            const vids = loop.map(([wx, wz]) => getPlateV(wx, wz));
            if (vids.length === 3) {
              pushTopTri(vids[0], vids[1], vids[2]);
            } else if (vids.length === 4 && holeEdges.length === 0) {
              pushTopTri(vids[0], vids[1], vids[2]);
              pushTopTri(vids[0], vids[2], vids[3]);
            } else {
              const shape2D = loop.map(([wx, wz]) => new T.Vector2(wx, -wz));
              const tris = T.ShapeUtils.triangulateShape(shape2D, []);
              for (const [a, b, c] of tris) pushTopTri(vids[a], vids[b], vids[c]);
            }
          }

          // Extrude crisp vertical side wall at the hole cut edges (split vertices for sharp 90° shading)
          for (const [a, b] of holeEdges) {
            const [lua, lva] = toLocal(a[0], a[1]);
            const [cua, cva] = inv(lua - cu0, lva - cv0);
            const [lub, lvb] = toLocal(b[0], b[1]);
            const [cub, cvb] = inv(lub - cu0, lvb - cv0);
            const ya = plateY(cua, cva), yb = plateY(cub, cvb);
            const atV = addFV(a[0], ya, a[1], 0.30);
            const btV = addFV(b[0], yb, b[1], 0.30);
            const abV = addFV(a[0], -THICK, a[1], 0.10);
            const bbV = addFV(b[0], -THICK, b[1], 0.10);
            fIdx.push(atV, abV, bbV, atV, bbV, btV);
          }
        }
      }

      // Screws only on every third plate (two diagonal corners, only when safely on solid floor)
      if (((iu + iv * 2) % 3 + 3) % 3 === 0) {
        for (const [scu, scv] of [[-0.94, 0.94], [0.94, -0.94]]) {
          const [pu, pv] = fwd(scu, scv);
          const [wx, wz] = toWorld(cu0 + pu, cv0 + pv);
          if (wx < XMIN + 0.16 || wx > XMAX - 0.16 || wz < ZMIN + 0.16 || wz > ZMAX - 0.16) continue;
          if (ptInPoly(wx, wz, HOLE_OUT) || distToPoly(wx, wz, HOLE_OUT) < 0.16) continue;
          screwSpots.push([wx, wz, plateY(scu, scv)]);
        }
      }
    }
  }

  // --- 5. Recessed lilac seal strips in the seams (1 cm lower than walked-on top) ---
  // Also close the hole cut wall beneath any seam crossing HOLE_OUT so there are zero vertical gaps!
  const lPos = [], lEdge = [], lIdx = [];
  const addLV = (x, y, z, e = 0) => {
    const id = lPos.length / 3;
    lPos.push(x, y, z);
    lEdge.push(e);
    return id;
  };
  const pushLilacTri = (a, b, c) => {
    const ax = lPos[a * 3], az = lPos[a * 3 + 2];
    const bx = lPos[b * 3], bz = lPos[b * 3 + 2];
    const cx = lPos[c * 3], cz = lPos[c * 3 + 2];
    const crossY = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    if (crossY >= 0) lIdx.push(a, b, c);
    else lIdx.push(a, c, b);
  };
  const SEAL_W = 0.019; // half-width of lilac seam strip (38 mm total)
  const SEAL_Y = -0.010;

  const emitSealStrip = (p0, p1, p2, p3) => {
    const pts = [p0, p1, p2, p3];
    let area = 0;
    for (let k = 0; k < 4; k++) {
      const a = pts[k], b = pts[(k + 1) % 4];
      area += a[0] * b[1] - b[0] * a[1];
    }
    if (area > 0) pts.reverse();
    const clipped = clipRect(pts);
    if (!clipped.length) return;
    const { loops, holeEdges } = subtractHole(clipped);
    for (const loop of loops) {
      // Low edge wear (0.15) keeps the lilac seal smoky-purple instead of chalky white
      const vids = loop.map(([wx, wz]) => addLV(wx, SEAL_Y, wz, 0.15));
      if (vids.length === 3) pushLilacTri(vids[0], vids[1], vids[2]);
      else if (vids.length === 4 && holeEdges.length === 0) {
        pushLilacTri(vids[0], vids[1], vids[2]);
        pushLilacTri(vids[0], vids[2], vids[3]);
      } else {
        const shape2D = loop.map(([wx, wz]) => new T.Vector2(wx, -wz));
        const tris = T.ShapeUtils.triangulateShape(shape2D, []);
        for (const [a, b, c] of tris) pushLilacTri(vids[a], vids[b], vids[c]);
      }
    }
    // Close the vertical hole cut wall right under the lilac seam strip so the hole rim is watertight
    for (const [a, b] of holeEdges) {
      const atV = addFV(a[0], SEAL_Y, a[1], 0.25);
      const btV = addFV(b[0], SEAL_Y, b[1], 0.25);
      const abV = addFV(a[0], -THICK, a[1], 0.10);
      const bbV = addFV(b[0], -THICK, b[1], 0.10);
      fIdx.push(atV, abV, bbV, atV, bbV, btV);
    }
  };

  for (let iu = uMin; iu <= uMax; iu++) {
    const uLine = (iu + 0.5) * PITCH;
    for (let iv = vMin; iv <= vMax; iv++) {
      const v0 = (iv - 0.5) * PITCH, v1 = (iv + 0.5) * PITCH;
      emitSealStrip(
        toWorld(uLine - SEAL_W, v0),
        toWorld(uLine - SEAL_W, v1),
        toWorld(uLine + SEAL_W, v1),
        toWorld(uLine + SEAL_W, v0),
      );
    }
  }
  for (let iv = vMin; iv <= vMax; iv++) {
    const vLine = (iv + 0.5) * PITCH;
    for (let iu = uMin; iu <= uMax; iu++) {
      // Stop cleanly at U-seam edges so there is zero coplanar overlap at 4-way intersections
      const u0 = (iu - 0.5) * PITCH + SEAL_W;
      const u1 = (iu + 0.5) * PITCH - SEAL_W;
      emitSealStrip(
        toWorld(u0, vLine - SEAL_W),
        toWorld(u1, vLine - SEAL_W),
        toWorld(u1, vLine + SEAL_W),
        toWorld(u0, vLine + SEAL_W),
      );
    }
  }

  const fg = new T.BufferGeometry();
  fg.setAttribute('position', new T.Float32BufferAttribute(fPos, 3));
  fg.setAttribute('edge', new T.Float32BufferAttribute(fEdge, 1));
  fg.setIndex(fIdx);
  fg.computeVertexNormals();
  parts.push(own('floor', 'plates', fg));

  const lg = new T.BufferGeometry();
  lg.setAttribute('position', new T.Float32BufferAttribute(lPos, 3));
  lg.setAttribute('edge', new T.Float32BufferAttribute(lEdge, 1));
  lg.setIndex(lIdx);
  lg.computeVertexNormals();
  parts.push(own('violet', 'seals', lg));

  // --- 6. Compact cross screws + pocket clearance rings on every third plate ---
  const st = new Board(), dk = new Board();
  for (let si = 0; si < screwSpots.length; si++) {
    const [wx, wz, wy] = screwSpots[si];
    const r = 0.084;
    const h = r * 0.30;
    const twist = TURN + ((si * 1.13) % Math.PI);
    const m = at(wx, wy - 0.011, wz, 0, twist, 0);
    // Dark recessed pocket clearance ring around screw head
    dk.turned([[0, 0], [r * 1.15, 0], [r * 1.15, 0.0035], [0, 0.0035]], 14, { at: at(wx, wy + 0.001, wz) });
    // Compact turned steel dome head (16 sides)
    st.turned([[0, 0], [r, 0], [r, h * 0.45, 1], [r * 0.72, h * 0.9, 0.6], [0, h]], 16, { at: m });
    // Cross slot on top of screw head
    for (const a of [0, Math.PI / 2]) {
      dk.box(0, h + 0.0015, 0, r * 0.84, 0.003, r * 0.20, {
        bevel: 0.0006,
        at: m.clone().multiply(new T.Matrix4().makeRotationY(a)),
      });
    }
  }
  parts.push(st.take('steel', 'screws'));
  parts.push(dk.take('dark', 'screw-slots'));

  return { parts };
}
