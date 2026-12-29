// Normals of a skin that is a plain grid, the very same ones computeVertexNormals() finds, some 20 times faster and without a single new object.
// Corner (a, b) has number a * sa + b * sb; every square is cut into (0,0)(1,0)(0,1) and (1,0)(1,1)(0,1). `ring`: the grid closes in the direction of a.
// The six triangles round a corner add up to the area of the hexagon of its neighbours: two cross products. On an open edge the triangles that are there are added one by one.
export function gridNormals(P, N, na, sa, nb, sb, ring) {
  sa *= 3;
  sb *= 3;
  for (let a = 0; a < na; a++) {
    const up = a + 1 < na ? sa : ring ? sa * (1 - na) : 0,
      dn = a > 0 ? -sa : ring ? sa * (na - 1) : 0;
    for (let b = 0; b < nb; b++) {
      const v = a * sa + b * sb;
      let x, y, z;
      if (up && dn && b > 0 && b + 1 < nb) {
        const n0 = v + up,
          n1 = v + sb,
          n2 = v + dn + sb,
          n3 = v + dn,
          n4 = v - sb,
          n5 = v + up - sb,
          ox = P[n0],
          oy = P[n0 + 1],
          oz = P[n0 + 2],
          px = P[n3],
          py = P[n3 + 1],
          pz = P[n3 + 2];
        const ax = P[n2] - ox,
          ay = P[n2 + 1] - oy,
          az = P[n2 + 2] - oz,
          bx = px - P[n1],
          by = py - P[n1 + 1],
          bz = pz - P[n1 + 2],
          cx = P[n4] - ox,
          cy = P[n4 + 1] - oy,
          cz = P[n4 + 2] - oz,
          dx = P[n5] - px,
          dy = P[n5 + 1] - py,
          dz = P[n5 + 2] - pz;
        x = ay * bz - az * by + cy * dz - cz * dy;
        y = az * bx - ax * bz + cz * dx - cx * dz;
        z = ax * by - ay * bx + cx * dy - cy * dx;
      } else {
        x = y = z = 0;
        for (let k = 0; k < 6; k++) {
          if (!(k === 0 || k > 3 ? up : dn) || !(k < 3 ? b + 1 < nb : b > 0)) continue;
          const p = v + (k === 0 ? up : k === 1 ? sb : k === 2 ? dn + sb : k === 3 ? dn : k === 4 ? -sb : up - sb),
            q = v + (k === 0 ? sb : k === 1 ? dn + sb : k === 2 ? dn : k === 3 ? -sb : k === 4 ? up - sb : up);
          const ax = P[p] - P[v],
            ay = P[p + 1] - P[v + 1],
            az = P[p + 2] - P[v + 2],
            bx = P[q] - P[v],
            by = P[q + 1] - P[v + 1],
            bz = P[q + 2] - P[v + 2];
          x += ay * bz - az * by;
          y += az * bx - ax * bz;
          z += ax * by - ay * bx;
        }
      }
      const l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
      N[v] = x * l;
      N[v + 1] = y * l;
      N[v + 2] = z * l;
    }
  }
}
