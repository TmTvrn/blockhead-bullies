// Shared flat-shaded vertex-colour geometry baker and recurring bell/note motifs.
import * as T from 'three';

const { PI, sin, cos } = Math;
const grape = 0x39284d;
const ink = 0x17152e;
const bronze = 0x9c5150;
const copper = 0xe77a4b;
const apricot = 0xffb571;
const cream = 0xfff0c5;
const tint = new T.Color();

// Bake every rigid piece into one flat-shaded vertex-colour mesh. Chamfered
// organ keys and octagonal brass pipes share the same polygon extruder.
export function solid(draw, material) {
  const xyz = [];
  const rgb = [];

  function prism(x, y, z, h, c, base, top, tilt = 0) {
    const ct = cos(tilt);
    const st = sin(tilt);
    const ring = (outline, dy) => outline.map(([u, v]) => [x + u * ct - dy * st, y + dy * ct + u * st, z + v]);
    const a = ring(base, -h / 2);
    const b = ring(top, h / 2);
    tint.setHex(c);

    function tri(i, j, k) {
      xyz.push(...i, ...j, ...k);
      for (let n = 0; n < 3; n++) rgb.push(tint.r, tint.g, tint.b);
    }

    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      tri(a[i], b[i], b[j]);
      tri(a[i], b[j], a[j]);
      if (i > 1) {
        tri(a[0], a[i - 1], a[i]);
        tri(b[0], b[i], b[i - 1]);
      }
    }
  }

  function box(x, y, z, w, h, d, c, cut = 0, tilt = 0, yaw = 0) {
    const u = w / 2;
    const v = d / 2;
    const k = cut;
    const p = k
      ? [[-u + k, -v], [u - k, -v], [u, -v + k], [u, v - k], [u - k, v], [-u + k, v], [-u, v - k], [-u, -v + k]]
      : [[-u, -v], [u, -v], [u, v], [-u, v]];
    const q = yaw ? p.map(([a, b]) => [a * cos(yaw) + b * sin(yaw), b * cos(yaw) - a * sin(yaw)]) : p;
    prism(x, y, z, h, c, q, q, tilt);
  }

  function drum(x, y, z, r0, r1, h, c, n = 8) {
    const rim = (r) => Array.from({ length: n }, (_, i) => {
      const a = ((i + 0.5) * 2 * PI) / n;
      return [r * cos(a), r * sin(a)];
    });
    prism(x, y, z, h, c, rim(r0), rim(r1));
  }

  // Fixed views see only the front of windows and the top of inlays.
  // Give each one two triangles instead of six faces of a thin box.
  function panel(x, y, z, w, d, c, upright = false, a = 0) {
    const ct = cos(a);
    const st = sin(a);
    tint.setHex(c);
    for (const i of [0, 2, 1, 1, 2, 3]) {
      const u = (i & 1 ? 0.5 : -0.5) * w;
      const v = (i & 2 ? 0.5 : -0.5) * d;
      if (upright) xyz.push(x + u, y - v, z);
      else xyz.push(x + u * ct + v * st, y, z + v * ct - u * st);
      rgb.push(tint.r, tint.g, tint.b);
    }
  }

  draw(box, drum, panel);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  g.computeVertexNormals();
  return new T.Mesh(g, material);
}

export function bell(box, drum) {
  drum(0, -0.83, 0, 0.15, 0.25, 0.27, apricot);
  drum(0, -0.56, 0, 0.94, 0.91, 0.17, bronze);
  drum(0, -0.42, 0, 0.99, 0.93, 0.17, cream);
  drum(0, -0.04, 0, 0.85, 0.69, 0.63, copper);
  drum(0, 0.39, 0, 0.69, 0.4, 0.29, apricot);
  drum(0, 0.55, 0, 0.29, 0.29, 0.13, bronze);
  box(0, -0.025, 0.65, 1.24, 0.68, 0.35, ink, 0.065);
  for (const s of [-1, 1]) box(s * 0.48, -0.16, 0.828, 0.14, 0.07, 0.04, copper);
}

export function note(box, _drum, color = cream) {
  box(-0.08, -0.14, -0.095, 0.47, 0.375, 0.15, grape, 0.07);
  box(0.065, 0.16, -0.095, 0.197, 0.75, 0.15, grape);
  box(0.22, 0.39, -0.095, 0.46, 0.27, 0.15, grape, 0, -0.36);
  box(-0.08, -0.14, 0, 0.39, 0.29, 0.15, color, 0.07);
  box(0.065, 0.16, 0, 0.104, 0.65, 0.15, color);
  box(0.22, 0.39, 0, 0.37, 0.18, 0.15, color, 0, -0.36);
}
