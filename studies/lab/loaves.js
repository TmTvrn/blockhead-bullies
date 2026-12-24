// The loaves of foam in front, each from its outline in the picture. Between the outline and the floor it stands on lies
// a block: four corners on the floor (pixels) and a height. What the eye sees is the block, softened, and rounded where
// it turns away at the outline. The far side is closed the same way, so that one can walk around it and stand on it.
import * as T from 'three';
import { clamp, ease, noise } from './ground-solid.js';
import { ray, SHOT, spot } from './place.js';
import { relief, smooth, within } from './relief.js';

const { min, max, hypot, sqrt, abs } = Math;
// feet: near left, near right, far right, far left.
export const LOAVES = [
  { h: 0.7, soft: 0.26, feet: [[110, 1062], [455, 1052], [622, 945], [190, 1012]],
    line: [[140, 1070], [148, 1040], [154, 1022], [162, 1005], [179, 986], [208, 972], [233, 965], [275, 962], [317, 951], [367, 934], [417, 924], [442, 916], [467, 903], [482, 896], [496, 893], [515, 893], [533, 895], [567, 901], [590, 911], [603, 921], [611, 933], [617, 946], [614, 953], [594, 961], [540, 980], [500, 1002], [482, 1018], [470, 1040], [455, 1062], [300, 1076]] },
  { h: 0.98, soft: 0.28, feet: [[44, 1003], [440, 1022], [505, 925], [80, 958]],
    line: [[57, 986], [64, 955], [71, 930], [79, 905], [88, 891], [100, 880], [137, 861], [187, 851], [233, 842], [267, 831], [300, 827], [329, 825], [367, 826], [417, 832], [440, 839], [458, 847], [479, 863], [488, 880], [493, 896], [494, 930], [480, 980], [430, 1020], [250, 1026], [157, 1011], [100, 998]] },
  { h: 1.56, soft: 0.3, feet: [[-160, 1006], [232, 944], [268, 896], [-160, 930]],
    line: [[-150, 980], [-155, 800], [-120, 772], [0, 757], [60, 750], [125, 745], [150, 745], [175, 748], [200, 753], [220, 760], [235, 772], [243, 790], [250, 815], [256, 835], [262, 880], [262, 930], [235, 982], [150, 990], [60, 986], [0, 983]] },
  { h: 1.42, soft: 0.26, feet: [[-160, 865], [110, 865], [134, 820], [-160, 838]],
    line: [[-150, 860], [-155, 725], [-120, 710], [0, 702], [40, 701], [70, 704], [90, 710], [105, 722], [118, 735], [126, 748], [130, 800], [112, 862], [0, 866]] },
  { h: 0.45, soft: 0.14, feet: [[215, 858], [352, 858], [372, 838], [215, 840]],
    line: [[214, 856], [214, 800], [235, 789], [270, 787], [300, 786], [330, 788], [345, 793], [355, 804], [362, 818], [367, 834], [362, 850], [345, 860], [260, 860]] },
];
const EYE = new T.Vector3(0, SHOT.eye, 0), cp = Math.cos(SHOT.pitch), sp = Math.sin(SHOT.pitch);
const see = (x, y, z) => {
  const Y = y - SHOT.eye, d = -z * cp - Y * sp;
  return [SHOT.w / 2 + (x * SHOT.f) / d, SHOT.h / 2 - ((Y * cp - z * sp) * SHOT.f) / d];
};
for (const l of LOAVES) {
  l.f = l.feet.map(([x, y]) => { const p = spot(x, y); return [p.x, p.z]; });
  // The four walls: outward direction and how far out.
  l.walls = l.f.map((a, i) => {
    const b = l.f[(i + 1) % 4], k = hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / k, nz = (b[0] - a[0]) / k;
    return { nx, nz, d: a[0] * nx + a[1] * nz };
  });
  l.x = l.f.reduce((s, p) => s + p[0], 0) / 4;
  l.z = l.f.reduce((s, p) => s + p[1], 0) / 4;
}
// How far outside a loaf's foot a place is, and how high one stands on top of it.
export const beside = (i, x, z) => max(...LOAVES[i].walls.map((w) => x * w.nx + z * w.nz - w.d));
export function above(i, x, z) {
  const l = LOAVES[i];
  if (beside(i, x, z) > 0.12) return null;
  const [px, py] = see(x, l.h, z);
  return within(l.line, px, py) || beside(i, x, z) < -0.15 ? l.h - 0.02 : null;
}
const smax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * 0.25; };

export function bake(step = 10) {
  const pos = [], loaf = [], shade = [], index = [];
  LOAVES.forEach((l, n) => {
    const place = (x, y, d, back) => {
      const a = ray(x, y, 1).sub(EYE), top = a.y < 0 ? (l.h - SHOT.eye) / a.y : 1e3, foot = a.y < 0 ? -SHOT.eye / a.y : 1e3;
      let into = 0, out = 1e3;
      for (const w of l.walls) {
        const s = a.x * w.nx + a.z * w.nz, t = w.d / s;
        if (s < 0) into = into ? smax(into, t, l.soft * 3.2) : t;
        else out = min(out, t);
      }
      const front = min(smax(into, top, l.soft * 5.2), foot * 1.02), px = front / SHOT.f, u = clamp((d * px) / l.soft),
        round = l.soft * 0.75 * (1 - sqrt(1 - (1 - u) ** 2));
      const behind = max(front + 0.02, min(out, foot));
      const f = back ? front + l.soft * 0.75 + (behind - front - l.soft * 0.75) * ease(0, 0.5, u) : min(front + round, foot * 0.9985),
        p = a.multiplyScalar(f).add(EYE), lump = (noise(p.x * 2.1 + n * 9, p.y * 2.1, p.z * 2.1) - 0.5) * 0.16 * u;
      p.addScaledVector(p.clone().sub(EYE).normalize(), back ? 0 : lump * ease(0, 0.3, p.y));
      p.y = max(p.y, 0.002);
      return p;
    };
    const r = relief(smooth(l.line), { step, place }), base = pos.length / 3;
    for (let i = 0; i < r.far.length; i++) {
      const [x, y, z] = r.pos.slice(i * 3, i * 3 + 3);
      let near = y * 1.3;
      if (!r.far[i]) LOAVES.forEach((o, q) => { if (q !== n && y < o.h) near = min(near, max(0, beside(q, x, z)) + max(0, y - o.h * 0.6)); });
      pos.push(x, y, z);
      loaf.push(n);
      shade.push(0.9 * (1 - ease(-0.02, 0.34, near)));
    }
    for (const i of r.index) index.push(i + base);
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('shade', new T.Float32BufferAttribute(shade, 1));
  g.setAttribute('loaf', new T.Float32BufferAttribute(loaf, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
