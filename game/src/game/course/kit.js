// The words a stage is written in. A course file calls these and gets back
// plain data: no drawing, no rules.
//
// Heights step in 1.5 m. A gap of 3 to 5 m is a jump, 7 to 8.5 m wants a
// hand-up, and anything wider needs a grip, a hook, a spring or a friend.
import { disc, rect, turned } from './solids.js';

const { sin, cos, max, PI } = Math;
export const N = PI;
export const S = 0;
export const E = PI / 2;
export const W = -PI / 2;

// `held` says why a piece of ground is up in the air. It is set for a whole
// stretch at a time with `hang` and can be overruled piece by piece.
export function courseKit() {
  const course = {
    solids: [], foes: [], springs: [], grips: [], gates: [], drawers: [], bells: [], marbles: [], shooters: [],
    yarns: [], mallets: [], rails: [], crates: [], walls: [], signs: [], decor: [], route: [], acts: [],
    frames: [], things: [], hums: [], scenes: [], marks: {},
  };
  let ox = 0;
  let oy = 0;
  let oz = 0;
  let turn = 0;
  let id = 0;
  let seed = 1;
  let held = 'root';
  // Where the next pieces go, and which way they face.
  const frame = (x, y, z, yaw = 0) => {
    ox = x;
    oy = y;
    oz = z;
    turn = yaw;
    course.frames.push({ x, y, z });
  };
  const world = (x, y, z) => ({ x: ox + x * cos(turn) + z * sin(turn), y: oy + y, z: oz + z * cos(turn) - x * sin(turn) });
  const hang = (why) => {
    held = why;
  };
  const put = (list, o) => {
    course[list].push({ ...o, ...world(o.x, o.y || 0, o.z), ...(turn ? { yaw: (o.yaw || 0) + turn } : {}) });
    return course[list].at(-1);
  };

  // Ground. `y` is the height you stand on.
  const solid = (skin, x, y, z, poly, depth, more = {}) => {
    const at = world(x, y, z);
    const s = { id: `${skin}${id++}`, skin, x: at.x, top: at.y, z: at.z, poly: turn ? turned(poly, turn) : poly, depth, seed: seed++, held, act: max(0, course.acts.length - 1), ...more };
    course.solids.push(s);
    return s;
  };
  const lawn = (x, y, z, w, d, depth = 5, cut = 2) => solid('lawn', x, y, z, rect(w, d, cut), depth);
  const knoll = (x, y, z, r, depth = 3.4) => solid('lawn', x, y, z, disc(r, 20), depth, { round: true });
  const stone = (x, y, z, w, d, depth = 3, cut = 0.8) => solid('stone', x, y, z, rect(w, d, cut), depth);
  const plaza = (x, y, z, r, depth = 3.5) => solid('stone', x, y, z, disc(r, 28), depth, { round: true });
  const plank = (x, y, z, w, d) => solid('plank', x, y, z, rect(w, d), 0.5);
  const block = (skin, x, y, z, w, d, depth) => solid(skin, x, y, z, rect(w, d), depth);
  const swap = (n, x, y, z, w = 3, d = 3) => solid(n ? 'swapBlue' : 'swapRed', x, y, z, rect(w, d), 1.1, { swap: n });
  const mover = (x, y, z, w, d, path, period, more = {}) => solid('lift', x, y, z, rect(w, d), 0.7, {
    path: path.map(([a, b, c]) => {
      const at = world(a, b, c);
      return { x: at.x, top: at.y, z: at.z };
    }),
    period, move: true, ...more,
  });

  const foe = (kind, x, y, z, more = {}) => put('foes', { kind, x, y, z, yaw: S, ...more });
  const gem = (x, y, z) => {
    const at = world(x, y, z);
    course.marbles.push([at.x, at.y + 0.72, at.z]);
  };
  const trail = (x0, y0, z0, x1, y1, z1, n, arc = 0) => {
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) : 0;
      gem(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + 4 * arc * u * (1 - u), z0 + (z1 - z0) * u);
    }
  };
  const ring = (x, y, z, r, n) => {
    for (let i = 0; i < n; i++) gem(x + r * sin(i * 2 * PI / n), y, z + r * cos(i * 2 * PI / n));
  };
  const spring = (x, y, z, height) => put('springs', { x, y, z, ...(height ? { height } : {}) });
  const grip = (x, y, z, more = {}) => put('grips', { x, y, z, style: 'float', ...more });
  const crate = (x, y, z) => put('crates', { x, y, z });
  // A bell with a name is also a mark: a place other files can ask for.
  const bell = (x, y, z, sx, sz, yaw = N, name = '') => put('bells', { x, y, z, name, spawn: { ...world(sx, y, sz), yaw: yaw + turn } });
  const mark = (name, x, y, z) => {
    course.marks[name] = world(x, y, z);
  };
  const sign = (hint, text, x, y, z, more = {}) => put('signs', { kind: hint, hint, text, x, y, z, yaw: 0, ...more });
  const yarn = (x, y, z) => put('yarns', { x, y, z });
  const rail = (a, b, y, more = {}) => course.rails.push({ from: world(a[0], y, a[1]), to: world(b[0], y, b[1]), y: oy + y, ...more });
  const decor = (kind, x, y, z, s = 1, yaw = 0, more = {}) => put('decor', { kind, x, y, z, s, yaw, ...more });
  const gate = (x, y, z, yaw, to, more = {}) => put('gates', { x, y, z, yaw, to, ...more });

  // The line the camera follows. Anything left out stays as it was.
  let feel = { yaw: 0, pitch: 0.47, dist: 12.2, kill: 9, lift: 0, hold: 2.3 };
  const way = (x, y, z, more = {}) => {
    feel = { ...feel, ...more };
    course.route.push({ ...world(x, y, z), ...feel, yaw: feel.yaw + turn });
  };
  const act = (title, sub, more = {}) => course.acts.push({ at: course.route.length, title, sub, warmth: 0, works: 0, sky: 0, ...more });

  // Everything that is neither ground nor bully.
  const thing = (kind, x, y, z, more = {}) => put('things', { kind, x, y, z, yaw: 0, ...more });
  // A crane hook. Pip swings from it. `path` puts it on a trolley.
  const hook = (x, y, z, { path, ...more } = {}) => thing('hook', x, y, z, { ...more, ...(path ? { path: path.map(([a, b, c]) => world(a, b, c)) } : {}) });
  // A cable that runs. Points are where the fist goes over, not the boots.
  const cable = (points, more = {}) => thing('cable', ...points[0], { points: points.map(([a, b, c]) => world(a, b, c)), ...more });
  const hum = (x, y, z, more = {}) => put('hums', { id: `hum${course.hums.length}`, kind: 'hum', x, y, z, held: null, secret: false, ...more });
  // Somebody being picked on. Whoever `foe` and `hum` gave back can be cast.
  const scene = (kind, x, y, z, { foes = [], hums = [], ...more } = {}) => put('scenes', {
    kind, x, y, z, yaw: 0, r: 7, foes: foes.map((f) => course.foes.indexOf(f)), hums: hums.map((h) => course.hums.indexOf(h)), ...more,
  });

  return {
    course, frame, world, hang, put, solid, lawn, knoll, stone, plaza, plank,
    block, swap, mover, foe, gem, trail, ring, spring, grip, hook, cable, crate,
    bell, sign, yarn, rail, decor, gate, way, act, thing, hum, scene, mark,
  };
}
