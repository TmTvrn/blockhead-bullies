// Normals of a skin that is a plain grid, the very same ones computeVertexNormals() finds, some 20 times faster and without a single new object.
// Corner (a, b) has number a * sa + b * sb; every square is cut into (0,0)(1,0)(0,1) and (1,0)(1,1)(0,1). `ring`: the grid closes in the direction of a.
export function gridNormals(P, N, na, sa, nb, sb, ring) {
  sa *= 3;
  sb *= 3;
  for (let a = 0; a < na; a++) {
    const v = a * sa,
      up = a + 1 < na ? sa : ring ? sa * (1 - na) : 0,
      down = a > 0 ? -sa : ring ? sa * (na - 1) : 0;
    if (up && down) {
      atEdge(P, N, v, up, down, sb, 0);
      inside(P, N, v, up, down, sb, nb);
      atEdge(P, N, v + (nb - 1) * sb, up, down, 0, -sb);
    } else for (let b = 0; b < nb; b++) atEdge(P, N, v + b * sb, up, down, b + 1 < nb ? sb : 0, b > 0 ? -sb : 0);
  }
}
// One row without its two ends. The six triangles round a corner add up to the area of the hexagon of its neighbours: two cross products.
// Going along the row, three neighbours are new each time: up (o), next (n) and down of next (d); the others are those of the corner before.
function inside(P, N, v, up, down, sb, nb) {
  let hx = P[v], // the corner before
    hy = P[v + 1],
    hz = P[v + 2],
    qx = P[v + up], // up of the corner before
    qy = P[v + up + 1],
    qz = P[v + up + 2];
  v += sb;
  let cx = P[v], // the corner itself
    cy = P[v + 1],
    cz = P[v + 2],
    px = P[v + down], // down of it
    py = P[v + down + 1],
    pz = P[v + down + 2];
  for (let b = 2; b < nb; b++) {
    const o = v + up,
      n = v + sb,
      d = n + down,
      ox = P[o],
      oy = P[o + 1],
      oz = P[o + 2],
      nx = P[n],
      ny = P[n + 1],
      nz = P[n + 2],
      dx = P[d],
      dy = P[d + 1],
      dz = P[d + 2],
      ax = dx - ox,
      ay = dy - oy,
      az = dz - oz,
      bx = px - nx,
      by = py - ny,
      bz = pz - nz,
      ex = hx - ox,
      ey = hy - oy,
      ez = hz - oz,
      fx = qx - px,
      fy = qy - py,
      fz = qz - pz,
      x = ay * bz - az * by + ey * fz - ez * fy,
      y = az * bx - ax * bz + ez * fx - ex * fz,
      z = ax * by - ay * bx + ex * fy - ey * fx,
      l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    N[v] = x * l;
    N[v + 1] = y * l;
    N[v + 2] = z * l;
    hx = cx;
    hy = cy;
    hz = cz;
    cx = nx;
    cy = ny;
    cz = nz;
    qx = ox;
    qy = oy;
    qz = oz;
    px = dx;
    py = dy;
    pz = dz;
    v = n;
  }
}
// On an open edge the triangles that are there are added one by one. 0 = nobody there in this direction.
const round = new Int32Array(6);
function atEdge(P, N, v, up, down, next, back) {
  round[0] = up;
  round[1] = next;
  round[2] = down + next;
  round[3] = down;
  round[4] = back;
  round[5] = up + back;
  let x = 0,
    y = 0,
    z = 0;
  for (let k = 0; k < 6; k++) {
    if (!(k === 0 || k > 3 ? up : down) || !(k < 3 ? next : back)) continue;
    const p = v + round[k],
      q = v + round[(k + 1) % 6],
      ax = P[p] - P[v],
      ay = P[p + 1] - P[v + 1],
      az = P[p + 2] - P[v + 2],
      bx = P[q] - P[v],
      by = P[q + 1] - P[v + 1],
      bz = P[q + 2] - P[v + 2];
    x += ay * bz - az * by;
    y += az * bx - ax * bz;
    z += ax * by - ay * bx;
  }
  const l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
  N[v] = x * l;
  N[v + 1] = y * l;
  N[v + 2] = z * l;
}
