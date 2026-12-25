// The old snub toy truck that Bomb rides in. Looks to +z, stands on y = 0. The bomb sits at `seat`: a cylinder of `free` metres
// around it stays empty above its height.
import { band, brick, arc, bolt, grille, headlight, hose, piece, pillow, pressed, screw, soften, tailLight, turned } from '../../kit/car-shapes.js';
import { wheel } from '../../kit/car-wheel.js';
const { PI, sin, cos, sqrt, abs } = Math;
export const info = { id: 'truck', size: [1.2, 0.85, 1.6], triangles: 60000, seat: [0, 0.42, -0.23], free: 0.42 };
const [, SEAT, BZ] = info.seat, FRONT = { r: 0.208, w: 0.205, x: 0.42, z: 0.4 }, REAR = { r: 0.155, w: 0.17, x: 0.405, z: [-0.205, -0.54] };
export function make(kit) {
  const { at } = kit, parts = [], p = parts, side = PI / 2, box = (kind, name, x, y, z, w, h, d, r = 0.005, o = {}) => (r <= 0.006 && !o.mid ? brick : pillow)(p, kind, name, [w, h, d], r, { n: 1, at: at(x, y, z, o.rx, o.ry, o.rz), ...o });
  // A sheet drawn in z and y and pressed out along x. s = 1 right, -1 left; x0 inside, x1 outside.
  const flank = (kind, name, line, s, x0, x1, o) => pressed(p, kind, name, line.map(([z, y]) => [-s * z, y]), x0, x1, { ...o, holes: (o?.holes ?? []).map((h) => h.map(([z, y]) => [-s * z, y])), at: at(0, 0, 0, 0, s * side, 0) });
  // A sheet drawn in x and z and pressed out along y.
  const lying = (kind, name, line, y0, y1, o) => pressed(p, kind, name, line.map(([x, z]) => [x, -z]), y0, y1, { ...o, holes: (o?.holes ?? []).map((h) => h.map(([x, z]) => [x, -z])), at: at(0, 0, 0, -side) });
  const out = (s, x, y, z, turn = 0) => at(x * s, y, z, 0, turn, -s * side), ahead = (x, y, z) => at(x, y, z, side);

  // A dark slot with round ends that follows the curve of a pipe of radius k.
  const slotOn = (m, k, half, high) => { const P = [], N = [], I = []; for (let i = 0; i <= 10; i++) { const u = -cos((i / 10) * PI), x = u * half, y = high * sqrt(Math.max(0, 1 - Math.max(0, (abs(x) - half + high) / high) ** 2)); for (const s of [-1, 1]) { P.push(sin(x / k) * k, s * y, cos(x / k) * k); N.push(sin(x / k), 0, cos(x / k)); } if (i) { const b = i * 2; I.push(b - 2, b, b + 1, b - 2, b + 1, b - 1); } } piece(p, 'dark', 'shield slot', P, N, new Array(22).fill(0), I, { at: m }); };

  // ---- Ladder frame, axles, springs, drive.
  for (const s of [1, -1]) {
    box('iron', 'rail', s * 0.17, 0.262, -0.045, 0.012, 0.07, 1.27, 0.004); for (const y of [0.231, 0.293]) box('iron', 'rail flange', s * 0.156, y, -0.045, 0.036, 0.01, 1.27, 0.003);
    for (const [z, r] of [[FRONT.z, FRONT.r], [REAR.z[0], REAR.r], [REAR.z[1], REAR.r]]) {
      for (let i = 0; i < 2; i++) box('steel', 'spring leaf', s * 0.2, r + 0.032 + i * 0.014, z, 0.034, 0.011, 0.26 - (1 - i) * 0.12, 0.003, i && { mid: [1, 1, 3], warp: ([x, y, q]) => [x, y + q * q * 1.6, q] });
      brick(p, 'iron', 'spring clip', [0.044, 0.05, 0.07], 0.004, { at: at(s * 0.2, r + 0.035, z) });
    }
  }
  for (const z of [0.52, 0.2, -0.05, -0.37, -0.62]) box('iron', 'cross beam', 0, 0.262, z, 0.33, 0.045, 0.035, 0.005);
  for (const [z, r, big] of [[FRONT.z, FRONT.r, 0], [REAR.z[0], REAR.r, 1], [REAR.z[1], REAR.r, 1]]) {
    turned(p, 'iron', 'axle', [[0, -0.33], [0.018, -0.33], [0.018, 0.33], [0, 0.33]], 16, at(0, r, z, 0, 0, side));
    if (big) { turned(p, 'iron', 'axle case', [[0.02, -0.12], [0.032, -0.085], [0.055, -0.045], [0.064, 0], [0.055, 0.045], [0.032, 0.085], [0.02, 0.12]], 16, at(0, r, z, 0, 0, side)); turned(p, 'worn', 'case lid', [[0.046, 0], [0.046, 0.058, 0.5], [0.04, 0.066, 1], [0.02, 0.071], [0, 0.072]], 24, at(0, r, z, -side)); }
  }
  hose(p, 'steel', 'drive shaft', [[0, 0.24, 0.24], [0, 0.2, 0.02], [0, 0.165, -0.16]], 0.013, { n: 12, steps: 6 }); hose(p, 'steel', 'drive shaft', [[0, 0.16, -0.25], [0, 0.16, -0.5]], 0.013, { n: 12, steps: 2 });
  box('iron', 'engine', 0, 0.27, 0.38, 0.22, 0.13, 0.26, 0.02); box('iron', 'oil pan', 0, 0.19, 0.4, 0.17, 0.05, 0.18, 0.016);

  // ---- Hood: a lower box and a lid with a dark gap between, narrower to the front, with a raised spine.
  const slim = ([x, y, z]) => [x * (1 - 0.13 * (z - 0.23) / 0.36), y - (y > 0.6 ? 0.055 * (z - 0.23) * (y - 0.6) / 0.15 / 0.36 : 0), z];
  pressed(p, 'dark', 'under the hood', [[-0.272, 0.32], [0.272, 0.32], [0.272, 0.64], [-0.272, 0.64]], 0.236, 0.57, { r: 0.004, n: 1, warp: slim });
  pressed(p, 'blue', 'hood side', soften([[-0.29, 0.305, 0.02], [0.29, 0.305, 0.02], [0.29, 0.602, 0.017], [-0.29, 0.602, 0.017]], 4), 0.23, 0.59, { r: 0.016, n: 3, edge: 0.9, warp: slim });
  const lid = [[-0.29, 0.604, 0.019], [0.29, 0.604, 0.019], [0.29, 0.7, 0.05], [0.225, 0.755, 0.05], [0.08, 0.768, 0.05], [-0.08, 0.768, 0.05], [-0.225, 0.755, 0.05], [-0.29, 0.7, 0.05]];
  pressed(p, 'blue', 'hood lid', soften(lid, 4), 0.23, 0.592, { r: 0.018, n: 3, edge: 0.9, warp: slim });
  pillow(p, 'blue', 'hood spine', [0.13, 0.034, 0.345], 0.015, { n: 3, edge: 0.8, at: at(0, 0.7475, 0.4, 0.152) });
  for (const s of [1, -1]) {
    // Louvers in the side of the hood: a dark slot under a pressed lip.
    for (let i = 0; i < 4; i++) { const z = 0.3 + i * 0.05, x = 0.29 * (1 - 0.13 * (z - 0.23) / 0.36); box('dark', 'slot', s * x, 0.545, z + 0.008, 0.003, 0.06, 0.016, 0.001, { n: 1 }); pillow(p, 'blue', 'louver', [0.016, 0.074, 0.022], 0.0075, { n: 1, edge: 0.8, at: at(s * x, 0.545, z - 0.008, 0, s * 0.35, 0) }); }
    // The round heads of the picture.
    screw(p, at(s * 0.232, 0.689, 0.587, side), 0.018, { turn: 0.5 + s }); screw(p, at(s * 0.17, 0.761, 0.3, 0.12, 0, -s * 0.09), 0.017, { turn: s });
  }
  for (const [z, y, r] of [[0.545, 0.7455, 0.019], [0.285, 0.785, 0.024]]) { const m = at(0, y - 0.004, z, 0.15); turned(p, 'worn', 'cap ring', [[r * 1.35, -0.004], [r * 1.35, 0.004, 1], [r * 1.22, 0.008, 1], [r, 0.008]], 26, m); turned(p, 'chrome', 'cap', [[r, 0.004], [r, 0.013, 0.5], [r * 0.9, 0.022], [r * 0.6, 0.029], [0, 0.032]], 26, m); }
  // Grille: a heavy upright frame.
  const F = (w, a, b, c) => soften([[-w, a, 0.012], [w, a, 0.012], [w * 0.985, b - c * 0.55, 0.03], [w - c, b, 0.03], [-w + c, b, 0.03], [-w * 0.985, b - c * 0.55, 0.03]], 3);
  grille(p, { frame: F(0.236, 0.33, 0.715, 0.055), open: F(0.178, 0.4, 0.66, 0.026), z: 0.598, thick: 0.046, r: 0.013, back: 0.006, bars: [0.427, 0.472, 0.517, 0.562, 0.607].map((y, i) => [y, 0.182]).concat([[0.642, 0.165]]), bar: [0.017, 0.03], tilt: 0.45 });
  for (const [x, y] of [[-0.206, 0.39], [0.206, 0.39], [-0.206, 0.65], [0.206, 0.65]]) screw(p, ahead(x, y, 0.644), 0.0085, { n: 14, washer: false, turn: x * 9 + y });

  // ---- Cowl, bent around the bomb, and the open cab.
  const R = 0.437, far = (x) => BZ + sqrt(R * R - x * x), hug = Array.from({ length: 17 }, (_, i) => { const x = -0.3 + (0.6 * i) / 16; return [x, far(x)]; });
  lying('blue', 'cowl', soften([[0.3, 0.2245, 0.008], [-0.3, 0.2245, 0.008], ...hug.map(([x, z]) => [x, z])], 3), 0.4, 0.79, { r: 0.007, n: 3 });
  hose(p, 'black', 'cowl pad', hug.map(([x, z]) => [x * 0.985, 0.792, z + 0.006]), 0.0105, { n: 10, steps: 26 });
  for (const s of [1, -1]) {
    // Small windshields left and right of the bomb.
    const m = at(s * 0.222, 0.785, 0.178, -0.2, s * 0.25), line = [[-0.062, 0, 0.006], [0.062, 0, 0.006], [0.05, 0.052, 0.014], [-0.05, 0.052, 0.014]], hole = [[-0.049, 0.01, 0.004], [0.049, 0.01, 0.004], [0.041, 0.043, 0.008], [-0.041, 0.043, 0.008]];
    pressed(p, 'worn', 'windshield frame', soften(line, 3), -0.008, 0.008, { r: 0.004, n: 2, holes: [soften(hole, 3)], at: m }); pressed(p, 'black', 'windshield', soften(hole, 3), -0.002, 0.002, { r: 0.001, n: 1, at: m });
    // Low door: frame, door, handle, hinges.
    const X = 0.302, D = (g) => soften([[-0.02 + g, 0.375 + g, 0.012], [0.196 - g, 0.375 + g, 0.012], [0.196 - g, 0.7 - g, 0.02], [0.145, 0.7 - g, 0.05], [0.085, 0.6 - g, 0.07], [-0.02 + g, 0.575 - g, 0.03]], 4);
    flank('blue', 'cab side', soften([[-0.05, 0.36, 0.008], [0.225, 0.36, 0.008], [0.225, 0.775, 0.012], [0.12, 0.775, 0.05], [0.065, 0.63, 0.06], [-0.05, 0.605, 0.02]], 4), s, X, X + 0.022, { r: 0.006, n: 2 });
    flank('dark', 'door gap', D(-0.0035), s, X + 0.02, X + 0.0226, { r: 0.0005, n: 1 }); flank('blue', 'door', D(0.001), s, X + 0.018, X + 0.031, { r: 0.0055, n: 1 });
    box('worn', 'handle plate', s * (X + 0.032), 0.545, 0.016, 0.006, 0.022, 0.05, 0.003); hose(p, 'chrome', 'handle', [[s * (X + 0.032), 0.545, 0.0], [s * (X + 0.047), 0.545, 0.003], [s * (X + 0.047), 0.545, 0.03], [s * (X + 0.032), 0.545, 0.033]], 0.0045, { n: 6, steps: 9 });
    for (const y of [0.43, 0.63]) turned(p, 'steel', 'hinge', [[0, -0.018], [0.006, -0.018], [0.007, -0.015, 1], [0.007, 0.015, 1], [0.006, 0.018], [0, 0.018]], 12, at(s * (X + 0.029), y, 0.2));
    screw(p, out(s, X + 0.03, 0.41, 0.05), 0.009, { n: 14, turn: 1 + s }); screw(p, out(s, X + 0.03, 0.41, 0.15), 0.009, { n: 14, turn: 2 - s });
  }

  // ---- Bed: deck, round dish, and the wall that holds the bomb from behind.
  box('blue', 'deck', 0, 0.335, -0.225, 0.6, 0.075, 0.88, 0.012);
  turned(p, 'red', 'ring', [[0.37, 0.365], [0.388, 0.372], [0.393, 0.385, 1], [0.393, 0.404], [0.388, 0.415, 1], [0.375, 0.4195, 0.6], [0.352, 0.4195, 0.6], [0.342, 0.415, 1], [0.34, 0.405]], 44, at(0, 0, BZ));
  turned(p, 'black', 'cushion', [[0.341, 0.4], [0.334, 0.411], [0.315, 0.4155], [0.24, 0.41], [0.225, 0.404], [0.2, 0.404], [0.185, 0.409], [0.1, 0.404], [0, 0.402]], 36, at(0, 0, BZ));
  const from = PI * 0.97, to = PI * 2.03, wall = (r) => arc(0, 0, r, from, to, 28).map(([x, z]) => [x, BZ + z]);
  lying('red', 'bed wall', band(wall(0.463), wall(0.437)), 0.365, 0.56, { r: 0.006 });
  hose(p, 'worn', 'rolled rim', wall(0.45).map(([x, z]) => [x, 0.563, z]), 0.0165, { n: 10, steps: 36 }); lying('worn', 'hoop', band(wall(0.4685), wall(0.46)), 0.4, 0.428, { r: 0.0025, n: 1 });
  for (let i = 0; i < 7; i++) { const a = from + ((i + 0.5) / 7) * (to - from); bolt(p, at(cos(a) * 0.4685, 0.414, BZ + sin(a) * 0.4685).multiply(at(0, 0, 0, 0, side - a, 0)).multiply(at(0, 0, 0, side)), 0.0085, { washer: false, kind: 'steel', turn: i }); }
  for (const a of [1.25, 1.5, 1.75].map((v) => v * PI)) pillow(p, 'blue', 'stave', [0.05, 0.15, 0.022], 0.007, { n: 1, at: at(cos(a) * 0.471, 0.487, BZ + sin(a) * 0.471, 0, side - a, 0) });

  // ---- Fenders. Front: a thick red pressing with a round arch and the pods of the headlights.
  for (const s of [1, -1]) {
    const z = FRONT.z, y = FRONT.r, A = 0.234, a0 = Math.asin((0.365 - y) / A), front = [...arc(z, y, A, a0, PI - 0.02, 18)];
    const line = [...front, ...soften([[z - A, 0.2], [0.122, 0.2, 0.012], [0.13, 0.36, 0.08], [0.178, 0.575, 0.1], [0.34, 0.622, 0.12], [0.596, 0.598, 0.045], [0.6, 0.365, 0.03]], 5).slice(1)];
    flank('red', 'front fender', line, s, 0.293, 0.543, { r: 0.021, n: 4, edge: 0.7 });
    flank('worn', 'arch lip', band(arc(z, y, A + 0.007, a0 + 0.02, PI, 18), arc(z, y, A - 0.006, a0 + 0.02, PI, 18)), s, 0.5, 0.546, { r: 0.0045, n: 1 });
    headlight(p, at(s * 0.418, 0.495, 0.597), 0.098, { shell: 'red', deep: 0.036, rim: 'worn' });
    screw(p, at(s * 0.42, 0.609, 0.33, 0.02), 0.013, { turn: s }); for (const q of [0.185, 0.235]) screw(p, out(s, 0.5425, 0.5 + (q - 0.185), q), 0.0085, { n: 14, turn: q * 20 });
    // Rear: one dark sheet over both wheels of a side.
    const r = REAR.r, [z1, z2] = REAR.z, half = (z1 - z2) / 2, two = (k, n) => { const w = Math.acos(half / k); return [...arc(z1, r, k, -0.12, PI - w, n), ...arc(z2, r, k, w, PI + 0.12, n).slice(1)]; };
    flank('iron', 'rear fender', band(two(0.198, 14), two(0.183, 14)), s, 0.3, 0.503, { r: 0.005, n: 1 }); flank('worn', 'rear fender lip', band(two(0.202, 14), two(0.18, 14)), s, 0.492, 0.506, { r: 0.004, n: 1 });
    brick(p, 'iron', 'fender bracket', [0.07, 0.02, 0.05], 0.004, { at: at(s * 0.3, 0.343, z1) }); brick(p, 'iron', 'fender bracket', [0.07, 0.02, 0.05], 0.004, { at: at(s * 0.3, 0.343, z2) });
    for (const q of [z1, z2]) screw(p, at(s * 0.44, r + 0.1975, q), 0.011, { turn: q * 9 });
    // Step with tread over tank (right) or battery box (left), then tool box and stack upon it.
    const mz = 0.043; box('worn', 'step', s * 0.425, 0.318, mz, 0.24, 0.016, 0.168, 0.004); for (let i = 0; i < 4; i++) box('steel', 'tread', s * 0.505, 0.327, mz - 0.054 + i * 0.036, 0.06, 0.006, 0.012, 0.0025, { n: 1 });
    if (s > 0) { const T0 = at(0.42, 0.236, mz, side); turned(p, 'chrome', 'tank', [[0, -0.074], [0.05, -0.0735], [0.063, -0.068, 0.4], [0.07, -0.058], [0.07, 0.058], [0.063, 0.068, 0.4], [0.05, 0.0735], [0, 0.074]], 36, T0); for (const q of [-0.036, 0.036]) turned(p, 'iron', 'tank strap', [[0.07, q - 0.009], [0.074, q - 0.008, 1], [0.074, q + 0.008, 1], [0.07, q + 0.009]], 36, T0); turned(p, 'worn', 'tank cap', [[0.02, 0], [0.02, 0.012, 1], [0.017, 0.016, 1], [0, 0.017]], 20, out(1, 0.478, 0.262, mz).multiply(at(0, 0, 0, 0, 0, 0.45))); } else {
      box('iron', 'battery box', -0.415, 0.244, mz, 0.19, 0.128, 0.146, 0.008); box('worn', 'battery lid', -0.512, 0.244, mz, 0.01, 0.1, 0.12, 0.004); for (const [a, b] of [[-0.045, -0.035], [0.045, -0.035], [-0.045, 0.035], [0.045, 0.035]]) screw(p, out(-1, 0.516, 0.244 + b, mz + a), 0.006, { n: 10, washer: false, turn: a * 40 });
      box('worn', 'lower step', -0.5, 0.166, mz, 0.075, 0.012, 0.14, 0.004); for (const q of [-0.055, 0.055]) box('iron', 'step strap', -0.47, 0.2, mz + q, 0.012, 0.08, 0.016, 0.003); }
    const bx = 0.475; box('iron', 'tool box foot', s * bx, 0.36, -0.02, 0.09, 0.075, 0.034, 0.005);
    pillow(p, 'blue', 'tool box', [0.105, 0.27, 0.12], 0.012, { n: 2, at: at(s * bx, 0.532, -0.032) }); pillow(p, 'iron', 'tool box lid', [0.111, 0.026, 0.126], 0.009, { n: 2, at: at(s * bx, 0.672, -0.032) });
    brick(p, 'worn', 'tool box door', [0.006, 0.17, 0.084], 0.0025, { at: at(s * (bx + 0.0535), 0.53, -0.032) }); box('steel', 'latch', s * (bx + 0.06), 0.53, 0.0, 0.01, 0.034, 0.012, 0.003); for (const q of [0.462, 0.598]) screw(p, out(s, bx + 0.056, q, -0.06), 0.006, { n: 10, washer: false, turn: q * 30 });
    // Exhaust: pipe, slotted heat shield with clamps, rounded cap that opens to the back.
    const S = at(s * bx, 0, 0.083); turned(p, 'worn', 'stack foot', [[0.05, 0.325], [0.05, 0.335, 1], [0.046, 0.34, 1], [0.034, 0.342], [0.034, 0.41]], 28, S);
    turned(p, 'chrome', 'heat shield', [[0.034, 0.402], [0.046, 0.402], [0.05, 0.406, 1], [0.05, 0.41, 0.6], [0.05, 0.674, 0.6], [0.05, 0.678, 1], [0.046, 0.682], [0.034, 0.682]], 28, S);
    for (let i = 0; i < 6; i++) { const h = 0.445 + i * 0.04; for (const a of [s * 0.75]) { slotOn(S.clone().multiply(at(0, h, 0, 0, a, 0)), 0.0505, 0.02, 0.0058); } }
    for (const h of [0.424, 0.662]) { turned(p, 'worn', 'clamp', [[0.05, h - 0.008], [0.0535, h - 0.007, 1], [0.0535, h + 0.007, 1], [0.05, h + 0.008]], 24, S); bolt(p, S.clone().multiply(at(0, h, 0, 0, s * 0.95, 0)).multiply(at(0, 0, 0.0525, side)), 0.006, { washer: false, kind: 'steel' }); }
    turned(p, 'chrome', 'stack pipe', [[0.036, 0.675], [0.036, 0.742], [0.0375, 0.744, 0.6], [0.0375, 0.75, 0.6], [0.036, 0.752], [0.036, 0.766]], 28, S); turned(p, 'iron', 'stack cap', [[0.034, 0.76], [0.039, 0.762, 1], [0.0385, 0.775, 0.3], [0.034, 0.792], [0.024, 0.804], [0.01, 0.81], [0, 0.811]], 28, S);
    box('worn', 'stack stay', s * 0.385, 0.6, 0.083, 0.14, 0.014, 0.02, 0.003);
  }

  // ---- Bumper with its bolts, tow eyes; rear beam with lights and hook.
  pressed(p, 'worn', 'bumper', soften([[-0.53, 0.2, 0.022], [0.53, 0.2, 0.022], [0.53, 0.362, 0.022], [-0.53, 0.362, 0.022]], 6), 0.65, 0.718, { r: 0.013, n: 4, edge: 1 });
  for (const x of [-0.345, -0.215, 0.215, 0.345]) abs(x) > 0.3 ? bolt(p, ahead(x, 0.281, 0.718), 0.023, { turn: x }) : screw(p, ahead(x, 0.281, 0.718), 0.024, { n: 24, turn: x * 3 });
  for (const s of [1, -1]) { box('iron', 'bumper arm', s * 0.17, 0.262, 0.62, 0.05, 0.08, 0.08, 0.006); hose(p, 'iron', 'tow eye', [[s * 0.09, 0.206, 0.673], [s * 0.09, 0.172, 0.686], [s * 0.09, 0.155, 0.708], [s * 0.09, 0.172, 0.73], [s * 0.09, 0.212, 0.718]], 0.009, { n: 8, steps: 13 }); }
  pressed(p, 'worn', 'rear beam', soften([[-0.3, 0.225, 0.012], [0.3, 0.225, 0.012], [0.3, 0.325, 0.012], [-0.3, 0.325, 0.012]], 4), -0.722, -0.682, { r: 0.008, n: 3 });
  for (const s of [1, -1]) { tailLight(p, at(s * 0.235, 0.275, -0.721, 0, PI), 0.036); bolt(p, at(s * 0.15, 0.275, -0.722, -side), 0.013, { turn: s }); }
  box('iron', 'hook plate', 0, 0.272, -0.727, 0.09, 0.075, 0.014, 0.004); for (const [x, y] of [[-0.03, 0.022], [0.03, 0.022], [-0.03, -0.022], [0.03, -0.022]]) bolt(p, at(x, 0.272 + y, -0.734, -side), 0.006, { washer: false, kind: 'steel', turn: x * 30 });
  turned(p, 'steel', 'hook shank', [[0.016, 0], [0.016, 0.018, 0.6], [0.011, 0.024], [0.011, 0.034]], 16, at(0, 0.272, -0.733, -side));
  hose(p, 'steel', 'tow hook', [[0, 0.272, -0.755], [0, 0.268, -0.775], [0, 0.247, -0.787], [0, 0.226, -0.778], [0, 0.22, -0.757], [0, 0.231, -0.742]], 0.0105, { n: 10, steps: 16 });

  // ---- Wheels.
  const moving = [], add = (name, x, z, k, s, o) => { const w = []; wheel(w, { r: k.r, w: k.w, left: s < 0, ...o }); moving.push({ name, at: [s * x, k.r, z], parts: w }); };
  [1, -1].forEach((s, i) => add('wheel' + i, FRONT.x, FRONT.z, FRONT, s, { lugs: 18, grooves: 2, n: 33 }));
  REAR.z.forEach((z, j) => [1, -1].forEach((s, i) => add('wheel' + (2 + j * 2 + i), REAR.x, z, REAR, s, { lugs: 16, grooves: 1, n: 26 })));
  // Rolls forward at `speed` metres a second; the front wheels hunt a little.
  return { parts, moving, tick(t, nodes) { const speed = 2.6; moving.forEach((m, i) => { const w = nodes[m.name]; w.rotation.order = 'YXZ'; w.rotation.x = (t * speed) / (i < 2 ? FRONT.r : REAR.r) + i * 0.7; if (i < 2) w.rotation.y = 0.05 * sin(t * 1.9) + 0.02 * sin(t * 4.3); }); } };
}
