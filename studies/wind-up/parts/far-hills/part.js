// Distant rolling toy hills (HILLS.far) as smooth low bell-curved domes in kind `hill`,
// with nine chunky miniature turned cone trees clustered along their crests as in far-hills.jpg.
// Origin: the origin of the room. Size: 150 x 24 x 100 m, budget: 14,000 triangles.
import { HILLS, HEIGHT } from '../../layout.js';

export const info = { id: 'far-hills', size: [150, 24, 100], triangles: 14000 };

export function make({ T, Board, at, own }) {
  const parts = [];
  const y0 = HEIGHT.ground;

  // --- 1. Build 11 smooth low bell-curved domes for HILLS.far (open bottom, outward normals) ---
  // S-curve cosine bell flares gracefully at the foot so hills blend into rolling valleys
  // instead of tucking under like eggs, while hitting exact peak `h.at` against the sky.
  const pos = [];
  const idx = [];
  const addV = (x, y, z) => {
    const id = pos.length / 3;
    pos.push(x, y, z);
    return id;
  };

  const NA = 40; // smooth sky silhouette around each dome
  const NE = 11; // elevation rings from crest to sweeping foot
  const FLARE = 1.12; // gentle foot spread for smooth valley overlap

  // Broad, plump low-dome profile with smooth S-curve skirt (matches far-hills.jpg crests)
  const bellH = (r) => {
    if (r >= 1) return 0;
    const c = 0.5 * (1 + Math.cos(Math.PI * r));
    return Math.pow(c, 0.56);
  };

  const domeY = (h, x, z) => {
    const dx = (x - h.at[0]) / (h.wide * FLARE);
    const dz = (z - h.at[2]) / (h.deep * FLARE);
    const r = Math.hypot(dx, dz);
    return y0 + (h.at[1] - y0) * bellH(r);
  };

  for (const h of HILLS.far) {
    const [cx, topY, cz] = h.at;
    const H = topY - y0;
    if (H <= 0.05) continue;
    const rx = h.wide * FLARE;
    const rz = h.deep * FLARE;

    const peakV = addV(cx, topY, cz);
    const rings = [];
    for (let ie = 1; ie <= NE; ie++) {
      // Concentrate rings near the crest so the sky outline is silky smooth
      const t = ie / NE;
      const r = 0.30 * t * t + 0.70 * t;
      const y = y0 + H * bellH(r);
      const ring = [];
      for (let ia = 0; ia < NA; ia++) {
        const a = -(ia / NA) * Math.PI * 2;
        ring.push(addV(cx + rx * r * Math.cos(a), y, cz + rz * r * Math.sin(a)));
      }
      rings.push(ring);
    }

    for (let ia = 0; ia < NA; ia++) {
      const ib = (ia + 1) % NA;
      idx.push(peakV, rings[0][ia], rings[0][ib]);
    }
    for (let ie = 0; ie < NE - 1; ie++) {
      const r0 = rings[ie], r1 = rings[ie + 1];
      for (let ia = 0; ia < NA; ia++) {
        const ib = (ia + 1) % NA;
        idx.push(r0[ia], r1[ia], r1[ib], r0[ia], r1[ib], r0[ib]);
      }
    }
  }

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  parts.push(own('hill', 'domes', g));

  // --- 2. Nine chunky miniature turned cone trees perched right on the far hill crests ---
  // Grouped naturally as in far-hills.jpg: 4 on the prominent left-center crest,
  // 2 on the mid-right crest behind Walker, 2 on the far-right crest, 1 on the far-left crest.
  // [hillIndex, uFrac of wide, vFrac of deep, height in metres, leanZ]
  const CREST_TREES = [
    // Prominent left-center hill crest (HILLS.far[0]) — 4-tree ridge group matching far-hills.jpg
    [0, -0.26,  0.00, 3.30, -0.04],
    [0, -0.14,  0.02, 2.70, -0.02],
    [0,  0.06, -0.01, 3.55,  0.02],
    [0,  0.18,  0.01, 2.85,  0.03],
    // Mid-right distant dome (HILLS.far[2])
    [2, -0.14,  0.00, 3.10, -0.03],
    [2, -0.02,  0.01, 2.55,  0.02],
    // Far-right dome (HILLS.far[4])
    [4, -0.10,  0.00, 3.35, -0.02],
    [4,  0.06, -0.01, 2.75,  0.03],
    // Far-left dome (HILLS.far[6])
    [6,  0.08,  0.00, 3.45,  0.02],
  ];

  const trees = new Board();
  for (const [hi, uf, vf, tall, lean] of CREST_TREES) {
    const h = HILLS.far[hi];
    if (!h) continue;
    const tx = h.at[0] + uf * h.wide;
    const tz = h.at[2] + vf * h.deep;
    const ty = domeY(h, tx, tz) - 0.16; // planted solidly into the ridge without sinking too low
    const r = tall * 0.40;
    const m = at(tx, ty, tz, 0, 0, lean);

    // Chunky, soft-lipped 2-tier turned wooden fir silhouette (reads cleanly against the sky)
    trees.turned([
      [0, 0],
      [r * 0.38, 0],
      [r * 0.38, tall * 0.14],
      [r * 0.96, tall * 0.19, 0.7],
      [r * 1.00, tall * 0.24, 1.0],
      [r * 0.56, tall * 0.50],
      [r * 0.73, tall * 0.54, 0.7],
      [r * 0.74, tall * 0.59, 1.0],
      [r * 0.22, tall * 0.92, 0.5],
      [r * 0.09, tall * 0.98, 0.8],
      [0, tall],
    ], 16, { at: m });
  }
  parts.push(trees.take('hill', 'crest-trees'));

  return { parts };
}
