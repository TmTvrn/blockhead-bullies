// The booster: a big turned drum lying along x in a cast cradle. Origin: middle of the drum.
import { quarry } from '../../kit/rock.js';
export const info = { id: 'roller', size: [0.85, 0.95, 0.75], triangles: 14000 };
export function make(kit) {
  const { T, Board, at } = kit, { cos, sin, PI } = Math, { bolt } = quarry(kit), LIE = at(0, 0, 0, 0, 0, -PI / 2), LOOK = at(0, 0, 0, 0, -PI / 2, 0); // y becomes x; a plate looks along -x
  const parts = [], drum = [], out = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationZ(PI / 2));
  // The drum: a stepped, hollow end, a heavy rim, turned grooves, and a rubber ring with a steel lip at the far end.
  const d = new Board();
  d.turned([[0.085, -0.292], [0.092, -0.288, 1], [0.096, -0.25], [0.178, -0.246], [0.184, -0.25, 0.4], [0.186, -0.278, 0.4], [0.192, -0.284, 1], [0.222, -0.284], [0.228, -0.288, 0.4], [0.23, -0.302, 0.4], [0.236, -0.308, 1], [0.268, -0.31, 0.4], [0.279, -0.306, 1], [0.285, -0.296, 1], [0.285, -0.243, 0.2], [0.282, -0.238, 1], [0.274, -0.235], [0.274, -0.224], [0.278, -0.22, 1], [0.28, -0.214], [0.28, 0.176], [0.278, 0.181, 1], [0.275, 0.183], [0.275, 0.188], [0.278, 0.19, 1], [0.28, 0.195], [0.28, 0.222], [0.275, 0.229, 1], [0.262, 0.231]], 72, { at: LIE });
  d.turned([[0.262, 0.283], [0.272, 0.285, 0.6], [0.276, 0.29, 1], [0.276, 0.3, 1], [0.27, 0.308, 1], [0.2, 0.31], [0.194, 0.306, 1], [0.19, 0.29], [0, 0.29]], 64, { at: LIE }); drum.push(d.take('chrome', 'drum'));
  d.turned([[0.262, 0.228], [0.276, 0.23], [0.284, 0.235, 0.7], [0.285, 0.249, 0.7], [0.281, 0.254], [0.276, 0.257], [0.281, 0.26], [0.285, 0.265, 0.7], [0.284, 0.279, 0.7], [0.276, 0.284], [0.262, 0.286]], 64, { at: LIE }); drum.push(d.take('rubber', 'tire'));
  // Five ribs and five screws in the hollow end show that it turns.
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI, m = new T.Matrix4().makeRotationX(a); d.box(-0.262, 0.14, 0, 0.034, 0.1, 0.022, { bevel: 0.005, at: m }); bolt(drum, new T.Matrix4().makeRotationX(a + PI / 5).multiply(out(-0.249, 0.138, 0)), 0.019); } drum.push(d.take('iron', 'ribs'));
  // The cradle: the arm in front with its round head, a plain one behind, the beam between them.
  const b = new Board(), arm = (r, foot) => { const l = []; for (let i = 0; i <= 20; i++) l.push([r * cos((i / 20) * PI), r * sin((i / 20) * PI)]); l.push([-r * 1.04, -0.27], [-foot, -0.47], [-foot, -0.6], [foot, -0.6], [foot, -0.47], [r * 1.04, -0.27]); return l; };
  b.plate(arm(0.148, 0.19), 0.334, 0.4, { bevel: 0.011, at: LOOK });
  b.plate(arm(0.105, 0.15), -0.392, -0.348, { bevel: 0.009, at: LOOK });
  b.turned([[0.098, -0.345], [0.098, -0.315, 0.5], [0.092, -0.31, 1], [0, -0.31]], 32, { at: LIE }); // spacer between arm and drum
  b.turned([[0, -0.416], [0.082, -0.416, 0.4], [0.09, -0.412, 1], [0.093, -0.396, 0.4], [0.093, -0.38]], 36, { at: LIE }); // boss
  b.box(0, -0.555, 0, 0.7, 0.085, 0.17, { bevel: 0.012 }); b.box(0, -0.505, 0, 0.66, 0.03, 0.04, { bevel: 0.007 });
  b.box(-0.338, -0.628, 0, 0.174, 0.06, 0.74, { bevel: 0.012 }); b.box(0.338, -0.628, 0, 0.15, 0.06, 0.6, { bevel: 0.012 });
  for (const z of [-1, 1]) b.plate([[0.17 * z, -0.6], [0.32 * z, -0.6], [0.32 * z, -0.585], [0.17 * z, -0.46]], 0.355, 0.385, { bevel: 0.006, at: LOOK }); // gussets
  parts.push(b.take('iron', 'cradle'));
  b.turned([[0.052, -0.345], [0.052, 0.36]], 28, { at: LIE }); b.turned([[0, 0.35], [0.05, 0.35], [0.05, 0.402, 0.3], [0.044, 0.41, 1], [0, 0.41]], 28, { at: LIE }); parts.push(b.take('steel', 'axle'));
  b.turned([[0.1, -0.336], [0.115, -0.334, 0.4], [0.115, -0.317, 0.4], [0.1, -0.312]], 36, { at: LIE }); parts.push(b.take('rubber', 'seal'));
  bolt(parts, out(-0.414, 0, 0).multiply(at(0, 0, 0, 0, 0.5, 0)), 0.052); bolt(parts, out(-0.399, -0.215, 0).multiply(at(0, 0, 0, 0, 0.2, 0)), 0.056);
  for (const z of [-0.27, 0.27]) bolt(parts, at(-0.298, -0.599, z, 0, z * 5, 0), 0.028);
  return { parts, moving: [{ name: 'drum', at: [0, 0, 0], parts: drum }], tick(t, nodes) { nodes.drum.rotation.x = (t * 7) % (2 * PI); } };
}
