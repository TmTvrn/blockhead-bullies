// Spring, hips, legs and boots of the opening picture.
import * as T from 'three';
import { KIND, P, V, dough, screw, spline, stand, tube, turned, cos, sin, max, PI } from './hero-kit.js';

const shell = (at, r, full) => (x, y) => {
  const u = Math.abs((x - at[0]) / 100 / r[0]) ** full + Math.abs((at[1] - y) / 100 / r[1]) ** full;
  return at[2] + r[2] * max(0, 1 - u) ** (1 / full);
};
export function addBody(h) {
  // ---- spring: thick steel, three turns
  {
    // Heights read off the picture, every half turn: left, right, left ... The front climbs, the back runs level.
    const HALF = [820.5, 819, 811, 803, 797, 788.5, 783.5, 781], N = 190, pts = [],
      up = (t) => { const i = Math.min(6, Math.floor(t)), f = t - i, [a, b, c, d] = [-1, 0, 1, 2].map((k) => HALF[max(0, Math.min(7, i + k))]); return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3); };
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * 7, a = PI * (1 + t);
      pts.push(P(231.2 + Math.sign(cos(a)) * Math.abs(cos(a)) ** 0.75 * 26.6, up(t), -sin(a) * 0.45));
    }
    h.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 240, 0.044, 9, false), KIND.spring, { shade: (p) => (p.z > -0.02 ? 1 : 0), live: (p) => max(0, Math.min(1, (8.22 + p.y) / 0.41)) * 0.6 + 0.4, out: false });
  }
  // ---- hips
  {
    const live = 0.4, m = stand(P(228.5, 839.6, 0), [0.031, 1, 0.012]), bowl = [];
    for (let i = 0; i <= 22; i++) { const a = (i / 22) * (PI / 2); bowl.push([0.51 * cos(a) ** 0.93, -0.408 * sin(a) ** 1.0]); }
    h.add(turned(bowl.reverse(), 72).applyMatrix4(m), KIND.pink, { live });
    h.add(turned([[0.5, -0.004], [0.514, 0.004], [0.516, 0.02], [0.515, 0.085], [0.508, 0.097], [0.49, 0.1]].reverse(), 72).applyMatrix4(m), KIND.sole, { live });
    h.add(turned([[0.49, 0.094], [0.507, 0.106], [0.508, 0.15], [0.499, 0.166], [0.47, 0.17], [0.4, 0.165], [0, 0.165]].reverse(), 72).applyMatrix4(m), KIND.black, { live });
    const on = shell([228.5, 839.6, 0], [0.51, 0.408, 0.51], 2);
    for (const l of [[[187, 851], [189.5, 854.5]], [[189, 857], [193, 859]], [[248, 848], [247, 852]], [[268, 852], [270, 849.5]]]) h.add(tube(spline(l.map(([x, y]) => [x, y, on(x, y) + 0.001]), 4), 0.0032, 6, 4), KIND.ink, { live, out: false });
  }
  const live = (p) => max(0, Math.min(0.4, (9 + p.y) * 1.4 + 0.1));
  // ---- legs: a short thick rod and a ring around it, tapered to the hips
  const leg = (at, up, rod, ring) => {
    const m = stand(P(...at), up);
    h.add(turned([[rod, 0], [rod, 0.3], [rod * 0.96, 0.32], [0, 0.33]].reverse(), 40).applyMatrix4(m), KIND.black, { live, shade: 0.9 });
    h.add(turned([[ring, -0.12], [ring, 0.135], [ring * 0.985, 0.155], [ring * 0.94, 0.168], [ring * 0.6, 0.17], [0, 0.17]].reverse(), 56).applyMatrix4(m), KIND.black, { live, shade: 0.9 });
    h.add(turned([[rod * 1.05, 0.168], [rod * 1.05, 0.176], [rod * 0.9, 0.178]].reverse(), 40).applyMatrix4(m), KIND.ink, { live, out: false });
  };
  leg([178.5, 886, -0.05], [0.42, 0.9, -0.1], 0.135, 0.222);
  leg([272.5, 893, 0.27], [-0.37, 0.92, -0.35], 0.17, 0.262);
  // ---- boots
  const floor = [0, 1, 0.105], thick = 0.165;
  const sole = (x, y, z, rx, rz, tilt) => {
    const m = stand(P(x, y, z), [tilt, floor[1], floor[2]], V(1, 1, rz / rx));
    h.add(turned([[0, 0], [rx * 0.9, 0.0], [rx * 0.95, 0.012], [rx * 0.985, 0.04], [rx, 0.075], [rx * 0.998, 0.118], [rx * 0.985, 0.145], [rx * 0.955, thick - 0.003], [rx * 0.9, thick], [0, thick]].reverse(), 80).applyMatrix4(m), KIND.sole);
  };
  sole(167, 935.4, -0.05, 0.45, 0.42, 0);
  h.add(dough([[126, 926], [127, 912], [130, 901], [136, 891], [145, 883.4], [156, 879], [167, 877.8], [178, 880.6], [190, 887.6], [200, 897], [206, 907], [208.6, 918], [208, 928], [190, 938], [167, 941], [142, 938]], [167, 918], 0.4, -0.05, 72).solid, KIND.black);
  sole(289, 945.2, 0.42, 0.531, 0.48, -0.022);
  {
    const { solid, over: on } = dough([[238.6, 934], [239.4, 920], [243, 908], [250, 898.6], [262, 891], [280, 887.2], [300, 886.8], [312, 888.4], [322, 893], [330, 901], [335, 912], [337.6, 925], [337.6, 936], [318, 949], [288, 952], [258, 949]], [289, 925], 0.46, 0.42, 80);
    h.add(solid, KIND.black);
    // The round joint around the screw.
    const c = [308.5, 910.5], ring = Array.from({ length: 40 }, (_, i) => { const a = PI * (0.60 + (i / 39) * 0.62), x = c[0] + cos(a) * 15.5, y = c[1] - sin(a) * 23; return [x, y]; });
    h.add(tube(ring.map(([x, y]) => P(x, y, on(x, y) - 0.002)), 0.0065, 40, 5), KIND.ink, { out: false });
    const m = stand(P(306.8, 912.2, on(306.8, 912.2) - 0.01), [0.3, 0.05, 0.9]);
    h.add(turned([[0.125, -0.03], [0.122, 0.006], [0.112, 0.01], [0.1, 0.0], [0, 0.0]].reverse(), 32).applyMatrix4(m), KIND.ink);
    screw(h, P(306.8, 912.2, on(306.8, 912.2) - 0.005), [0.18, 0.06, 0.95], 0.092, { spin: 0.45 });
  }
}
