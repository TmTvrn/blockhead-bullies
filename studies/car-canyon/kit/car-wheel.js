// Fat toy wheels for the vehicles of the car canyon. The axle is x, the outside looks to +x (`left` turns it round), the middle is the origin.
//   wheel(parts, { r, w, rim, lugs, grooves, spokes, nuts, left })
//   rim: radius of the rim as a share of r · lugs: blocks along each shoulder, 0 = smooth racing tire · spokes: 0 = stepped dish with round holes
import * as T from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { at } from '../../goo-room/kit/shapes.js';
import { pillow, screw, turned, turnY } from './car-shapes.js';
const { PI, sin, cos } = Math;
export function wheel(parts, { r = 0.2, w = 0.18, rim = 0.6, lugs = 20, grooves = 3, spokes = 0, nuts = 5, left = false, n = 36, holes = 6 } = {}) {
  const m = at(0, 0, 0, 0, left ? PI : 0, 0).multiply(at(0, 0, 0, 0, 0, -PI / 2)), h = w / 2, R = r * rim, flat = lugs ? h * 0.56 : h * 0.72, g = r * 0.045, crown = (y) => r - r * 0.035 * (y / h) ** 2;
  // Tread: ribs with grooves between them.
  const tread = [], step = (2 * flat) / (grooves + 1), gap = Math.min(0.0055, step * 0.13), b = gap * 0.45; for (let i = 0; i <= grooves; i++) { const a = -flat + i * step + gap, c = -flat + (i + 1) * step - gap; if (i) tread.push([crown(a) - g, a - gap]); tread.push([crown(a) - b, a, 0.6], [crown(a), a + b, 0.6], [crown(c), c - b, 0.6], [crown(c) - b, c, 0.6]); }
  const side = [[R - 0.004, h * 0.66], [R + 0.002, h * 0.86], [R + r * 0.04, h * 0.955, 0.4], [R + r * 0.085, h * 0.92], [R + (r - R) * 0.42, h * 0.985], [R + (r - R) * 0.5, h, 0.7], [R + (r - R) * 0.58, h * 0.975], [r * 0.915, h * 0.9]], end = lugs ? [[r * 0.93, flat + gap]] : [[r * 0.955, h * 0.83], [crown(flat), flat + gap]], half = [...side, ...end];
  turned(parts, 'rubber', 'tire', [...[side[0], side[1], side[3], side[6], [r * 0.955, h * 0.86], [crown(flat), flat + gap]].map(([a, y, e]) => [a, -y, e]), ...tread, ...[...half].reverse()], n, m);
  // Blocks along both shoulders, one ring each: four columns to a block.
  if (lugs) for (const s of [1]) {
    const P = [], E = [], I = [], cols = lugs * 4, rows = [[r * 0.9, flat + gap * 1.2], [crown(flat), flat + gap * 1.8], [crown(h * 0.86), h * 0.84], [r * 0.915, h * 0.985], [r * 0.835, h * 0.965]], low = [0.9, 0.915, 0.905, 0.87, 0.825];
    for (let c = 0; c < cols; c++) { const q = c % 4, a = ((Math.floor(c / 4) + [0, 0.07, 0.6, 0.67][q]) / lugs) * 2 * PI + (s > 0 ? 0 : PI / lugs), up = q === 1 || q === 2; rows.forEach(([rr, y], j) => { const k = up ? rr : r * low[j], yy = up ? y : Math.min(y, h * 0.93); P.push(sin(a) * k, s * yy, cos(a) * k); E.push(up && j && j < 4 ? 0.7 : 0); }); }
    const J = rows.length; for (let c = 0; c < cols; c++) for (let j = 0; j < J - 1; j++) { const p = c * J + j, q = ((c + 1) % cols) * J + j; s > 0 ? I.push(p, q, q + 1, p, q + 1, p + 1) : I.push(p, q + 1, q, p, p + 1, q + 1); }
    let geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('edge', new T.Float32BufferAttribute(E, 1)); geo.setIndex(I); geo = toCreasedNormals(geo, 0.5); geo.applyMatrix4(m); parts.push({ kind: 'rubber', name: 'shoulder blocks', geometry: geo });
  }
  // Rim: rolled lip, barrel, stepped dish, hub.
  const d = h * 0.2;
  turned(parts, 'chrome', 'rim', [[R * 0.8, d + h * 0.02], [R * 0.83, d + h * 0.11, 0.7], [R * 0.88, d + h * 0.14, 0.4], [R * 0.915, h * 0.84], [R * 0.93, h * 0.97, 0.5], [R * 0.965, h * 1.03, 1], [R * 1.01, h * 1.02, 1], [R * 1.025, h * 0.95], [R * 1.0, h * 0.86]].reverse(), n, m);
  if (spokes) {
    turned(parts, 'dark', 'behind the spokes', [[R * 0.86, d - h * 0.1], [0, d - h * 0.1]], 24, m);
    for (let i = 0; i < spokes; i++) pillow(parts, 'chrome', 'spoke', [R * 0.17, h * 0.2, R * 0.66], h * 0.07, { n: 2, at: m.clone().multiply(new T.Matrix4().makeRotationY((i / spokes) * 2 * PI)).multiply(at(0, d + h * 0.1, R * 0.53, 0.14)), warp: (p) => [p[0] * (1.25 - 0.9 * (p[2] / R + 0.33) * 0.7), p[1], p[2]] });
  } else {
    turned(parts, 'steel', 'dish', [[R * 0.83, d + h * 0.05], [R * 0.73, d], [R * 0.5, d + h * 0.2], [R * 0.43, d + h * 0.235, 0.5], [R * 0.24, d + h * 0.235]], n * 0.8 | 0, m);
    const fine = n > 32 ? 14 : 10; for (let i = 0; i < holes; i++) { const a = ((i + 0.5) / holes) * 2 * PI, k = R * 0.6, M = turnY(m, sin(a) * k, d + h * 0.112, cos(a) * k, 0, a, 0).multiply(at(0, 0, 0, 0.42 * (h / R) * 1.7, 0, 0)); turned(parts, 'dark', 'hole', [[R * 0.097, 0.0006], [0, 0.0006]], fine, M); if (n > 32) turned(parts, 'steel', 'hole lip', [[R * 0.118, -0.001], [R * 0.106, 0.0028, 1], [R * 0.092, 0.0003]], fine, M); }
  }
  for (let i = 0; i < nuts; i++) { const a = (i / nuts) * 2 * PI; turned(parts, 'steel', 'nut', [[R * 0.056, 0], [R * 0.054, R * 0.04, 0.8], [R * 0.034, R * 0.05], [0, R * 0.05]], 6, turnY(m, sin(a) * R * 0.33, d + h * 0.235, cos(a) * R * 0.33)); }
  turned(parts, 'worn', 'hub', [[R * 0.245, d + h * 0.18], [R * 0.24, d + h * 0.3, 0.5], [R * 0.2, d + h * 0.36, 1], [R * 0.15, d + h * 0.37, 0.3], [R * 0.145, d + h * 0.5, 0.5], [R * 0.12, d + h * 0.56, 1]].concat([[0, d + h * 0.575]]), 16, m);
  screw(parts, turnY(m, 0, d + h * 0.57, 0), R * 0.085, { n: 14, washer: false });
  // The inner side: a drum and its back plate.
  turned(parts, 'iron', 'drum', [[0, -h * 0.72], [R * 0.54, -h * 0.72, 0.5], [R * 0.58, -h * 0.45], [R * 0.63, -h * 0.385], [R * 0.95, -h * 0.36], [R * 1.0, -h * 0.55], [R * 1.01, -h * 0.86]], 18, m);
}
