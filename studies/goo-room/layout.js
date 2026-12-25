// Where everything stands. Owner: the director. Metres; the floor is y = 0; the picture's camera looks to -z.
// `box` is the size a part must keep to (width x, height y, depth z). A part's origin is the middle of its foot,
// unless `origin` says otherwise. A part that is not made yet shows as a plain box.
const K = 1 / 1.5, F = 1100, EYE = 3.4 * K, P = Math.atan(62 / 1100);
export const CAMERA = { eye: [0, EYE, 0], pitch: -P, fov: (2 * Math.atan(512 / F) * 180) / Math.PI };
// The point `d` metres into the picture under a pixel (1536 x 1024), and the point of the floor under it.
export function ray(px, py, d) { const x = (px - 768) / F, y = (512 - py) / F, c = Math.cos(P), s = Math.sin(P), z = c + y * s; return [(x * d) / z, EYE + ((y * c - s) * d) / z, -d]; }
export function spot(px, py, h = 0) { const x = (px - 768) / F, y = (512 - py) / F, c = Math.cos(P), s = Math.sin(P), k = (h - EYE) / (y * c - s); return [x * k, h, -(c + y * s) * k]; }
export const POOL = -1.27; // surface of the slime
// The rim of the melted hole from above, [x, z], closed.
export const HOLE = [[696, 922], [660, 882], [642, 842], [668, 806], [740, 788], [830, 775], [920, 770], [990, 775], [1040, 755], [1085, 728], [1160, 708], [1215, 696], [1290, 703], [1370, 718], [1450, 735], [1505, 755], [1550, 795], [1610, 860], [1600, 930], [1420, 985], [1200, 1000], [950, 985], [800, 960]].map(([x, y]) => { const p = spot(x, y); return [p[0], p[2]]; });
const T = (id, team, at, box, turn = 0, more = {}) => ({ id, team, at, box, turn, ...more });
export const LAYOUT = [
  T('big-tank', 'Gemini 1', ray(345, 50, 13.5), [3.8, 5.2, 3.8], 0.2, { origin: 'middle of the outlet' }),
  T('tube-kit', 'Gemini 2', [6.1, 3.9, -12], [6, 3.5, 1.4], 0.25),
  T('small-tank', 'Gemini 3', ray(980, 235, 16), [2.8, 2.6, 2.8]),
  T('valve', 'Gemini 4', ray(235, 230, 11), [1.6, 1.3, 1.1], 0.3, { origin: 'middle of the wheel' }),
  T('floor-plates', 'Gemini 5', [-2.7, 0.02, -9], [2.4, 0.3, 2.4], 0.28, { origin: 'middle of the walked-on top' }),
  T('hall', 'Gemini 6', [0, 0, -24], [34, 16, 5], 0, { origin: 'middle of the wall foot' }),
  T('melted-rim', 'GPT 1', [0, 0, 0], [12, 2.2, 8], 0, { origin: 'the origin of the room' }),
  T('slime-fall', 'GPT 2', ray(345, 50, 13.5), [2.2, 6.2, 1.8], 0, { origin: 'middle of the pipe mouth; the slime falls to y = -5.9, into the basin' }),
  T('bubbles', 'GPT 3', [3.2, POOL, -6.8], [4, 1.1, 4], 0, { origin: 'surface of the slime' }),
  T('foam-steps', 'GPT 4', [-3, 0, -5.4], [3.6, 1.1, 2.6], 0.2),
  T('broken-dome', 'GPT 5', ray(70, 390, 8.5), [1.7, 2.8, 1.7], 0, { origin: 'middle of the foot; the director puts a column under it' }),
  T('clear-basin', 'Gemini 1', [-4.7, 0, -13], [3.4, 1.3, 3.4]),
  T('slime-puddle', 'GPT 2', spot(232, 690, 0.005), [5, 0.9, 3]),
  T('melting-plate', 'GPT 6', [-0.6, 0.02, -12], [2.4, 1.2, 2.4], 0.28, { origin: 'middle of the walked-on top' }),
  T('floor-cut', 'Gemini 5', [0, 0, 0], [18, 0.4, 20], 0, { origin: 'the origin of the room', waits: true }),
  T('bomb-splash', 'GPT 3', spot(845, 690, 0.01), [2.4, 1.3, 1.6], 0, { waits: true }),
  T('glass-steps', 'Gemini 3', [5.6, 0, -15.5], [3.6, 1.2, 3.6], 0, { waits: true }),
  T('dome-stand', 'Gemini 1', [-5.37, 0, -8.5], [1.4, 2.75, 1.4], 0, { waits: true }),
  T('side-wall', 'Gemini 4', [-14, 0, -13], [2, 12, 20], 0, { waits: true }),
  T('pool-shaft', 'Gemini 5', [0, 0, 0], [14, 3.2, 12], 0, { origin: 'the origin of the room', waits: true }),
  T('ceiling', 'Gemini 6', [0, 13, -13], [30, 3, 20], 0, { origin: 'middle of the underside', waits: true }),
  T('pool-surface', 'GPT 1', [2.4, POOL, -7.2], [9, 0.6, 9], 0, { origin: 'middle of the calm surface', waits: true }),
];
// Where the four stand in the picture. `size` makes them as large as there; `at` is the floor under them (the hero flies).
export const CAST = {
  hero: { at: ray(705, 690, 4.7), size: 1.05, turn: 0.45, still: 'sceneB' },
  saw: { at: spot(232, 690, 0), size: 0.97, turn: 0.08, time: 0.52 },
  bomb: { at: spot(985, 715, 0), size: 1.12, turn: -0.4, lean: [-0.12, 0, -0.3], time: 0.72 },
  walker: { at: spot(1275, 585, 0), size: 1.6, turn: -0.62, time: 0.32 },
};
