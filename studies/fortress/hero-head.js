// The head of the opening picture: a ball of black vinyl with its seams, brow, eye and mouth on a skin drawn here,
// the horn of glowing resin, the pink collar it sits in, and the screws.
import * as T from 'three';
import { KIND, P, V, dough, loft, screw, spline, stand, turned, cos, sin, max, sqrt, PI } from './hero-kit.js';

export const SKIN = { x: 130, y: 634, w: 200, h: 160 }; // the part of the picture the skin covers
const HEAD = [[134, 715], [135, 700], [140, 684], [149, 668], [162, 655], [180, 645.5], [203, 640.5], [218, 638.6], [235, 638], [255, 640.6], [275, 647.4], [290, 656], [301, 665.4], [311, 678], [319, 692.5], [324.6, 709], [327, 725], [325.4, 740], [321, 754], [313.4, 766], [303, 775.4], [289, 784], [273.6, 789.4], [258, 791], [243, 791.2], [230, 791], [205, 789.6], [188, 787], [173.6, 781], [159.6, 772.8], [148.2, 761], [139.4, 746.6], [135, 731]];
const { solid: BALL, over } = dough(HEAD, [230, 714], 0.9);

function drawSkin() {
  const k = 6, c = document.createElement('canvas');
  Object.assign(c, { width: SKIN.w * k, height: SKIN.h * k });
  const g = c.getContext('2d');
  g.setTransform(k, 0, 0, k, -SKIN.x * k, -SKIN.y * k);
  g.lineCap = g.lineJoin = 'round';
  const path = (list, closed = false) => {
    const q = new Path2D();
    spline(list, closed ? 90 : 60, closed).forEach((p, i) => (i ? q.lineTo(p.x * 100, -p.y * 100) : q.moveTo(p.x * 100, -p.y * 100)));
    if (closed) q.closePath();
    return q;
  };
  const rgba = ([r, gr, b], a) => `rgba(${r},${gr},${b},${a})`;
  // A lamp or a tint with soft edges.
  const spot = (x, y, rx, ry, turn, color, a) => {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.scale(rx, ry);
    const f = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (let i = 0; i <= 8; i++) f.addColorStop(i / 8, rgba(color, a * (Math.exp((-i * i) / 14) - 0.0103) * 1.01 * (i === 8 ? 0 : 1)));
    g.fillStyle = f;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  const line = (q, w, color, a, soft = 1) => {
    g.lineWidth = w;
    if (soft === 1) (g.strokeStyle = rgba(color, a)), g.stroke(q);
    else for (let i = 1; i <= 6; i++) ((g.lineWidth = w * (1 + ((soft - 1) * i) / 6)), (g.strokeStyle = rgba(color, a / 5)), g.stroke(q));
  };
  // A line that is bright in the middle and runs out at both ends.
  const streak = (list, w, color, a) => {
    const p = spline(list, 40);
    for (let k = 1; k <= 5; k++) {
      const up = [], down = [];
      p.forEach((q, i) => {
        const o = p[Math.min(39, i + 1)], b = p[max(0, i - 1)], l = Math.hypot(o.x - b.x, o.y - b.y), e = w * 0.6 * (k / 5) * sin((i / 39) * PI) ** 0.7;
        up.push([q.x * 100 - ((o.y - b.y) / l) * e, -q.y * 100 - ((o.x - b.x) / l) * e]);
        down.unshift([q.x * 100 + ((o.y - b.y) / l) * e, -q.y * 100 + ((o.x - b.x) / l) * e]);
      });
      g.beginPath();
      [...up, ...down].forEach((q) => g.lineTo(...q));
      g.fillStyle = rgba(color, a * 0.36);
      g.fill();
    }
  };
  const shifted = (list, x, y) => list.map(([a, b]) => [a + x, b + y]);

  // ---- light on the vinyl
  spot(172, 686, 74, 84, 0, [205, 10, 100], 0.34);
  spot(232, 648, 78, 17, 0.02, [128, 100, 158], 0.62);
  spot(238, 664, 84, 26, 0.12, [58, 42, 74], 0.4);
  spot(258, 672, 40, 40, 0, [34, 30, 50], 0.5);
  spot(203, 676, 34, 25, 0, [170, 50, 115], 0.40);
  spot(201, 675, 14, 12, 0, [250, 95, 170], 0.85);
  spot(200.8, 674.8, 6.4, 6, 0, [255, 214, 232], 1);
  spot(224, 668, 30, 20, 0.9, [130, 90, 130], 0.28);
  streak([[205, 648], [214, 644.5], [230, 643.5]], 3.4, [255, 205, 195], 0.45);
  spot(292, 771, 62, 20, -0.5, [165, 26, 44], 0.42);
  // The hollow the spring sits in.
  spot(236, 785.5, 44, 6.5, 0.03, [8, 2, 3], 1);
  spot(166, 762, 34, 20, 0.7, [150, 18, 44], 0.42);
  spot(306, 675, 44, 17, 0.82, [176, 116, 96], 0.75);
  spot(290, 662, 36, 12, 0.6, [140, 112, 128], 0.7);
  spot(288, 668, 30, 9, 0.5, [196, 134, 110], 0.55);
  spot(272, 653.4, 25, 6.6, 0.42, [255, 206, 186], 0.85);
  spot(266.5, 651.4, 13, 3.6, 0.3, [255, 236, 224], 1);
  spot(277, 655.4, 12, 3.4, 0.5, [255, 240, 230], 1);
  // Fine hairs of wear.
  for (let i = 0; i < 60; i++) {
    const x = 195 + ((i * 37.7) % 80), y = 655 + ((i * 23.3) % 60);
    line(path([[x, y], [x + 3 + (i % 5), y + ((i * 7) % 5) - 2.5]]), 0.22, [190, 150, 180], 0.10);
  }
  // ---- the groove around the collar
  line(path([[206, 645], [200.6, 651.6], [193, 661.6], [186.6, 672.6], [181.6, 684.6], [178, 697], [175.4, 710], [171.4, 722], [164, 731.4], [154, 735], [145, 731.6], [138, 722.6], [134, 708]]), 2.2, [22, 2, 12], 0.95, 2);
  // ---- seams: a dark groove, and light on the edge that faces the lamp
  const groove = (list, dx, dy, light, a) => {
    line(path(shifted(list, dx * 1.1, dy * 1.1)), 0.8, light, a, 2);
    line(path(list), 1.3, [4, 2, 6], 0.95, 1.8);
  };
  groove([[272, 648.2], [262, 649], [252, 653.5], [243, 662], [236, 674.5], [231.5, 689], [230, 703], [230.6, 716], [232.5, 726]], 1, 0.6, [205, 165, 170], 0.6);
  groove([[168, 730.6], [185, 730.6], [208, 728.8], [226, 727]], 0, -1, [130, 100, 125], 0.55);
  groove([[158, 735], [161, 746], [167, 757], [175, 767], [185, 776]], 1, -0.4, [96, 42, 55], 0.5);
  {
    const cap = Array.from({ length: 24 }, (_, i) => [241 + 19.8 * cos((i / 24) * 2 * PI), 745.3 + 20 * sin((i / 24) * 2 * PI)]);
    g.fillStyle = 'rgba(14,8,11,.55)';
    g.fill(path(cap, true));
    line(path(cap, true), 0.8, [120, 70, 66], 0.5, 1.6);
    line(path(shifted(cap, 0.5, 0.8), true), 0.9, [6, 3, 6], 0.8);
    streak([[224, 734.5], [229, 729.5], [234, 726.4]], 1.5, [255, 215, 215], 0.85);
    streak([[234, 726.4], [243, 725.2], [250, 726.8]], 1.1, [150, 130, 170], 0.8);
    streak([[250, 727], [256, 732.5], [260, 741]], 1.0, [255, 190, 175], 0.75);
  }
  // ---- the eye
  const EYE = [[270, 679], [266, 688], [264.6, 699], [266, 712], [270, 724], [277, 735.5], [287, 744.5], [299, 748.6], [311, 746], [319.5, 737], [323.4, 724], [323.6, 713], [317, 700], [303, 684], [286, 677]],
    IRIS = [[293, 683], [289, 691], [288, 702], [289.8, 713], [294, 723.5], [300.5, 732.5], [308.5, 737], [315.5, 734.5], [319.6, 726], [319.8, 714], [316, 702], [307, 688], [299, 680]],
    PUPIL = [[303, 688], [299, 694], [298.7, 702.5], [301.4, 712.5], [306, 721], [311.5, 725.4], [316, 723.6], [318, 716], [316.6, 706.5], [312, 695], [307, 688]],
    BROW = [[261, 675.6], [267, 676.4], [274, 676.8], [284, 678.6], [294, 683.2], [304, 690.6], [313, 699.6], [320, 708.5], [324.5, 716]];
  const eye = path(EYE, true);
  line(eye, 4.6, [196, 118, 92], 0.75);
  line(eye, 3.4, [16, 8, 10], 1);
  g.save();
  g.clip(eye);
  let f = g.createLinearGradient(272, 680, 300, 750);
  f.addColorStop(0, '#f8d9cf');
  f.addColorStop(0.35, '#dcb5b0');
  f.addColorStop(0.7, '#bf9aa0');
  f.addColorStop(1, '#dc9a88');
  g.fillStyle = f;
  g.fillRect(255, 670, 75, 85);
  spot(264, 712, 13, 40, -0.25, [176, 142, 160], 0.75);
  spot(286, 706, 10, 34, -0.2, [250, 198, 180], 0.6);
  spot(306, 744, 16, 9, -0.3, [250, 190, 165], 0.7);
  const iris = path(IRIS, true);
  line(iris, 2.6, [255, 226, 210], 0.85, 1.5);
  g.fillStyle = '#23040f';
  g.fill(iris);
  g.save();
  g.clip(iris);
  f = g.createLinearGradient(294, 688, 312, 738);
  f.addColorStop(0, '#8a0a55');
  f.addColorStop(0.3, '#b00560');
  f.addColorStop(0.62, '#d80562');
  f.addColorStop(1, '#ff0b78');
  g.fillStyle = f;
  g.fill(iris);
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * 2 * PI + sin(i * 9.1) * 0.05, r = 0.72 + 0.2 * Math.abs(sin(i * 3.7));
    line(path([[307 + cos(a) * 9, 710 + sin(a) * 15], [306 + cos(a) * 17 * r, 710 + sin(a) * 27 * r]]), 0.5, i % 3 ? [255, 60, 150] : [90, 0, 50], 0.16);
  }
  spot(310, 731.5, 7, 4, -0.2, [255, 70, 150], 0.7);
  line(iris, 1.8, [60, 2, 28], 0.8);
  const pupil = path(PUPIL, true);
  line(pupil, 1.4, [50, 0, 24], 0.7, 2);
  g.fillStyle = '#140609';
  g.fill(pupil);
  spot(312, 716, 9, 9, 0, [58, 22, 20], 0.8);
  g.restore();
  // The shade the brow throws, then the lamps in the wet eye.
  line(path(shifted(BROW, -0.5, 2.6)), 2.4, [20, 5, 10], 0.8, 3.2);
  spot(296.2, 693.2, 3.6, 2.6, 0.9, [230, 130, 190], 0.9);
  g.restore();
  const drop = (x, y, a, b, t) => {
    g.save();
    g.translate(x, y);
    g.rotate(t);
    g.beginPath();
    g.ellipse(0, 0, a, b, 0, 0, 2 * PI);
    g.fillStyle = '#fffaf6';
    g.fill();
    g.restore();
  };
  drop(302.0, 698.3, 2.35, 6.1, -0.3);
  drop(306.3, 699.8, 1.05, 4.9, -0.24);
  // ---- the brow: a lid that overhangs
  g.save();
  const lid = path(BROW);
  line(path(shifted(BROW, 0, 0.8)), 4.0, [8, 3, 7], 1, 1.2);
  streak([[264, 664], [274, 666.5], [286, 671], [297, 678], [305, 685]], 2.6, [240, 180, 150], 0.8);
  spot(294, 675.5, 13, 3.2, 0.56, [255, 196, 158], 0.95);
  spot(290, 673.5, 13, 2.2, 0.5, [255, 226, 205], 0.9);
  streak([[266, 673.6], [280, 674.6], [294, 679.2], [307, 687.6], [321, 705]], 2.0, [250, 206, 188], 1);
  line(path([[260.4, 670], [261, 674.4]]), 0.5, [225, 200, 200], 0.6, 1.6);
  g.restore();
  // ---- the mouth
  const mouth = path([[306.6, 753], [304.6, 759], [302.8, 764.6], [304.6, 768.4], [308.6, 767], [311.8, 762], [312.2, 758], [315, 754.6], [311, 755]], true);
  line(mouth, 2.4, [185, 88, 68], 0.8);
  line(mouth, 1.4, [30, 6, 8], 1);
  g.save();
  g.clip(mouth);
  g.fillStyle = '#4a0c16';
  g.fillRect(298, 748, 22, 24);
  g.fillStyle = '#d8485a';
  g.fill(path([[305.6, 757.4], [309, 757.6], [312, 757.6], [312, 763], [308, 768], [303, 768], [303, 763]], true));
  spot(305.8, 762, 2.6, 5, 0.25, [250, 130, 130], 0.8);
  line(path([[305.5, 753.2], [309.5, 755.4], [315.5, 754.2]]), 2.4, [255, 226, 212], 1);
  g.restore();
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.NoColorSpace;
  t.premultiplyAlpha = true;
  t.anisotropy = 4;
  return t;
}

const HORN = {
  // From the tip to the root: the outer edge and the inner one.
  L: [[147, 500.8], [141.5, 501.2], [128, 508], [115, 521], [104, 539], [95.5, 559], [89, 581], [86, 604], [87.5, 628], [94, 651], [106, 672], [122, 690.5], [139, 706], [154, 717]],
  R: [[147.4, 500.9], [150.2, 504.6], [147.4, 511.5], [142.6, 523], [140, 538], [139.4, 554], [141.5, 570], [147, 586.5], [156, 602], [167, 616], [180, 628.5], [192, 638], [198, 641.8], [200, 645]],
};
export function addHead(h) {
  const live = 1;
  h.add(BALL, KIND.head, { live });
  // ---- collar: a plate that lies on the ball
  {
    const edge = spline([[205.5, 643.5], [199, 651], [191.5, 661], [185, 672], [180, 684], [176.6, 696], [174, 709], [170, 721], [163, 730], [154, 733.4], [145.6, 730], [139, 721.5], [135.6, 709], [139, 690], [150, 668], [168, 650], [188, 641]], 72, true),
      c = P(165, 690),
      ring = (inset, up, k = 1) => edge.map((p, i) => {
        const a = edge[(i + 1) % 72], b = edge[(i + 71) % 72], l = Math.hypot(a.x - b.x, a.y - b.y), d = inset / 100;
        const q = V(p.x + ((a.y - b.y) / l) * d, p.y - ((a.x - b.x) / l) * d, 0);
        q.set(c.x + (q.x - c.x) * k, c.y + (q.y - c.y) * k, 0);
        q.z = over(q.x * 100, -q.y * 100) + up;
        return q;
      });
    // Each ring is a step across the lip; the shader colors them by number.
    h.add(loft([ring(-0.6, -0.03), ring(0, 0.018), ring(1.4, 0.03), ring(2.6, 0.036), ring(3.4, 0.036), ring(4.6, 0.026), ...[0.85, 0.68, 0.5, 0.34, 0.18, 0.01].map((k) => ring(5, 0.022, k))]), KIND.collar, { live, out: false });
    const pin = stand(P(152.3, 721, over(152.3, 721) + 0.035), [-0.25, -0.05, 0.95]);
    h.add(turned([[0.026, 0], [0.024, 0.008], [0, 0.009]].reverse(), 20).applyMatrix4(pin), KIND.ink, { live });
    h.add(new T.TorusGeometry(0.032, 0.0115, 8, 28).rotateX(PI / 2).translate(0, 0.006, 0).applyMatrix4(pin), KIND.steel, { live, out: false });
  }
  screw(h, P(243.4, 747.4, over(243, 747) + 0.0), [0.1, -0.3, 0.95], 0.083, { live, spin: 0.15 });
}
export function hornShape() {
  const n = 56,
    L = spline(HORN.L, n),
    R = spline(HORN.R, n);
  const rings = L.map((l, j) => {
    const r = R[j],
      w = Math.hypot(r.x - l.x, r.y - l.y) / 2,
      z = 0.05 + 0.5 * (j / (n - 1)) ** 1.6;
    return Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * 2 * PI, k = (1 - cos(a)) / 2;
      // The root bows inward, so that the lip of the collar shows.
      const bow = -0.055 * (j / (n - 1)) ** 7 * sin(PI * k) ** 0.8;
      return V(l.x + (r.x - l.x) * k + bow * 0.83, l.y + (r.y - l.y) * k - bow * 0.55, z + sin(a) * w * 0.9);
    });
  });
  return loft(rings);
}
export { drawSkin, stand, turned };
