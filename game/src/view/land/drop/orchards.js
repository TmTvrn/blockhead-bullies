// Rows of round trees, like stitches.
import { valley } from '../../../core/palette.js';
import { blend, disc, paint, shade } from '../shape.js';

const { hypot, sin, cos, PI } = Math;

export function plantOrchards({ box: [bx, ex, bz, ez], books, lie, look, inkAt, his, shore, inPit, hills, roll }) {
  for (let i = 0, n = 0; i < 400 && n < 20; i++) {
    const x = bx + 60 + roll() * (ex - bx - 120);
    const z = bz + 60 + roll() * (ez - bz - 120);
    const a = roll() * PI;
    const ink = inkAt(x, z);
    if (ink.cloud || his(x, z, 15) || look(x, z).d > 170 || shore(x, z) < 22 || inPit(x, z, 22)) continue;
    if (hills.some((h) => hypot(h.x - x, h.z - z) < h.r + 15)) continue;
    const sheet = books.at(x, z);
    const k = ink.tree[n++ % 3 ? 0 : 1];
    for (let u = -2; u <= 2; u++) for (let w = -1; w <= 1; w++) {
      const px = x + (u * cos(a) - w * sin(a)) * 6;
      const pz = z + (w * cos(a) + u * sin(a)) * 6;
      const y = lie(px, pz);
      const [foot, belly] = [[1.3, 0.6], [2.2, 2.4]].map(([r, up]) => disc(r, 6, px, pz).map((q) => [q[0], y + up, q[1]]));
      for (let j = 0; j < 6; j++) {
        const m = (j + 1) % 6;
        sheet.quad(belly[j], foot[j], foot[m], belly[m], shade(k, 0.6));
        sheet.tri([px, y + 4.4, pz], belly[m], belly[j], [blend(k, valley.cream, 0.35), paint(k), paint(k)]);
      }
    }
  }
}
