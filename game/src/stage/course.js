// Spring Valley, first lawn to last crown.
//
// Heights step in 1.5 m. A gap of 3 to 5 m is a jump, 7 to 8.5 m wants a
// hand-up, and anything wider needs a grip, a spring or a friend. Each act is
// written in its own frame so it can move as a piece.
import { disc, rect, turned } from './solids.js';

const { sin, cos, PI } = Math;
const N = PI;
const S = 0;
const E = PI / 2;
const W = -PI / 2;

export function buildCourse() {
  const course = {
    solids: [], foes: [], springs: [], grips: [], gates: [], drawers: [], bells: [], marbles: [], shooters: [],
    yarns: [], mallets: [], rails: [], crates: [], walls: [], signs: [], decor: [], route: [], acts: [],
    frames: [],
  };
  let ox = 0;
  let oy = 0;
  let oz = 0;
  let id = 0;
  let seed = 1;
  const frame = (x, y, z) => {
    ox = x;
    oy = y;
    oz = z;
    course.frames.push({ x, y, z });
  };
  const put = (list, o) => {
    course[list].push({ ...o, x: ox + o.x, y: oy + (o.y || 0), z: oz + o.z });
    return course[list].at(-1);
  };

  // Ground. `y` is the height you stand on.
  const solid = (skin, x, y, z, poly, depth, more = {}) => {
    const s = { id: `${skin}${id++}`, skin, x: ox + x, top: oy + y, z: oz + z, poly, depth, seed: seed++, ...more };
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
    path: path.map(([a, b, c]) => ({ x: ox + a, top: oy + b, z: oz + c })), period, move: true, ...more,
  });

  const foe = (kind, x, y, z, more = {}) => put('foes', { kind, x, y, z, yaw: S, ...more });
  const gem = (x, y, z) => course.marbles.push([ox + x, oy + y + 0.72, oz + z]);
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
  const bell = (x, y, z, sx, sz, yaw = N) => put('bells', { x, y, z, spawn: { x: ox + sx, y: oy + y, z: oz + sz, yaw } });
  const sign = (hint, text, x, y, z, more = {}) => put('signs', { kind: hint, hint, text, x, y, z, yaw: 0, ...more });
  const yarn = (x, y, z) => put('yarns', { x, y, z });
  const rail = (a, b, y, more = {}) => course.rails.push({
    from: { x: ox + a[0], z: oz + a[1] }, to: { x: ox + b[0], z: oz + b[1] }, y: oy + y, ...more,
  });
  const decor = (kind, x, y, z, s = 1, yaw = 0, more = {}) => put('decor', { kind, x, y, z, s, yaw, ...more });
  const gate = (x, y, z, yaw, to, more = {}) => put('gates', { x, y, z, yaw, to, ...more });

  // The line the camera follows. Anything left out stays as it was.
  let feel = { yaw: 0, pitch: 0.47, dist: 12.2, kill: 9, lift: 0, hold: 2.3 };
  const way = (x, y, z, more = {}) => {
    feel = { ...feel, ...more };
    course.route.push({ x: ox + x, y: oy + y, z: oz + z, ...feel });
  };
  const act = (title, sub, more = {}) => course.acts.push({ at: course.route.length, title, sub, warmth: 0, works: 0, sky: 0, ...more });

  // ---- Act 1. Front Lawn -------------------------------------------------
  frame(0, 0, 0);
  course.start = { x: 0, y: 0, z: 3.4, yaw: N };
  act('Act 1', 'Front Lawn');
  way(0, 0, 6, { pitch: 0.4, dist: 12.2 });
  lawn(0, 0, 0, 17, 15, 5, 3.4);
  trail(0, 0, 0.6, 0, 0, -4.6, 3);
  sign('jump', 'Jump', 3, 0, -4.9, { r: 7 });
  decor('blossom', -6, 0, 1.6, 1.15);
  decor('cone', 6.3, 0, 3.4, 0.9);
  decor('fence', -5, 0, 6.2, 1, 0.3);
  decor('fence', 5.4, 0, 6.2, 1, -0.3);
  decor('flowers', 5, 0, -2.4, 1);
  decor('stump', -5.4, 0, -4.4, 0.8);

  way(0, 0, -8, { pitch: 0.44 });
  trail(0, 0.9, -7.6, 0, 0.9, -10.4, 3, 0.7);
  lawn(0, 0, -17, 15, 13, 4.6, 2.6);
  // A sleeping Boing under a three metre ledge. Bounce, or climb. Both work.
  foe('boing', 3.4, 0, -19.6, { sleep: true });
  trail(3.4, 3.1, -19.8, 3.4, 4.6, -21.6, 3);
  sign('bounce', 'Bounce on the sleepy one', 5.6, 0, -17.4, { r: 4.6 });
  decor('bush', -6, 0, -13.4, 1);
  decor('rock', 6.2, 0, -12.6, 0.8);

  way(0, 1.5, -21, { pitch: 0.47 });
  lawn(0, 3, -31, 21, 18, 6.4, 3);
  sign('punch', 'Throw a punch', -3.4, 3, -25.4, { r: 8 });
  foe('boing', -4.2, 3, -31.4);
  foe('boing', 4.4, 3, -34.2);
  crate(-7.6, 3, -27);
  crate(7.4, 3, -27.6);
  crate(7.4, 3, -29.4);
  trail(-1.4, 3, -28, 1.4, 3, -36.4, 4);
  decor('tree', -8.2, 3, -36, 1.05);
  decor('flowers', 8, 3, -36.4, 1);
  decor('pennant', 0, 3, -39.2, 0.9, 0, { v: 0 });

  // Eight metres, with a lawn below so nobody pays for learning.
  way(0, 3, -37, { dist: 12.7, kill: 10 });
  sign('handup', 'Jump again in the air', 3, 3, -37.8, { r: 7 });
  lawn(0, -0.2, -44.2, 15, 9.6, 4.4, 2);
  spring(4.4, -0.2, -44.2, 5.4);
  spring(-4.8, -0.2, -44.2, 5.4);
  trail(0, 4.4, -41.4, 0, 4.4, -47, 5, 1.3);
  knoll(-12.6, 5.2, -45, 2.3, 3);
  put('shooters', { x: -12.6, y: 6, z: -45 });
  trail(-7.6, 4.6, -44.6, -10, 6, -44.8, 2);
  way(0, 3, -48.5);
  lawn(0, 3, -53.4, 15, 9.4, 5.4, 2.4);
  bell(-4.6, 3, -54, -2.6, -53);
  yarn(4.8, 3, -52);
  decor('blossom', 5.6, 3, -56, 1);
  decor('fence', -5.4, 3, -57.2, 0.8);

  way(0, 3.6, -59);
  knoll(1.4, 4.5, -61.4, 2.1, 3);
  gem(1.4, 4.5, -61.4);

  // One Bonk, one lawn, nobody watching.
  way(0, 5, -66, { pitch: 0.51, dist: 13.2 });
  solid('lawn', 0, 5, -73.6, disc(9.6, 26), 5.6, { round: true });
  foe('bonk', 0, 5, -76.4, { quick: 0.86, sight: 9.2 });
  sign('punch', 'Let him miss first', -4.6, 5, -67.4, { r: 12, foe: 'bonk' });
  // Far too high, unless somebody throws you.
  ring(0, 11.6, -74.6, 1.1, 5);
  decor('pennant', -7, 5, -78.4, 1, 0.3, { v: 1 });
  decor('pennant', 7, 5, -78.4, 1, -0.3, { v: 2 });
  decor('tower', -9.8, 1, -83, 0.8);
  decor('isle', -9.8, 1, -83, 1);
  decor('rock', 7.6, 5, -69.6, 0.7);

  way(0, 5, -83, { pitch: 0.4, dist: 12.7 });
  stone(0, 5, -88, 9, 9, 3.4, 1.6);
  sign('sling', 'Stretch, then let go', -3.4, 5, -86, { r: 5.5 });
  gate(0, 5, -88.6, N, { x: 0, y: 9.4, z: -139 }, { arc: 9.5, time: 2.3 });
  trail(0, 10.2, -100, 0, 13.4, -127, 7, 4.3);

  // ---- Act 2. High Shelf -------------------------------------------------
  frame(0, 9.4, -140);
  way(0, 0, 40, { pitch: 0.24, dist: 13.2, kill: 30 });
  way(0, 0, 8, { pitch: 0.35, kill: 9 });
  act('Act 2', 'High Shelf', { works: 0.15 });
  way(0, 0, 0, { pitch: 0.46, dist: 12.7 });
  lawn(0, 0, 0, 17, 16, 6, 3);
  bell(5.6, 0, 1.6, 3.6, 1);
  ring(0, 0, 1, 2.6, 6);
  sign('grab', 'Grab the knob', -3.6, 0, -3.4, { r: 6.5 });
  decor('blossom', -6.4, 0, 3.4, 1.1);
  decor('cone', 6.8, 0, -4, 0.95);

  // Six metres of cliff and one drawer. Pull it out and it is a step.
  way(0, 1.5, -7, { dist: 13.2 });
  lawn(3, 6, -14.4, 25, 14, 10, 2.4);
  put('drawers', { x: 0, y: 1.9, z: -7.4, yaw: S });
  trail(-0.8, 2.5, -6.2, 0.8, 2.5, -6.2, 2);
  way(0, 6, -11);
  foe('boing', -4.8, 6, -15);
  foe('boing', -1.4, 6, -18);
  foe('bonk', 9.4, 6, -16.2, { sight: 7.6 });
  trail(8.4, 12.4, -15.6, 10.4, 12.4, -15.6, 3);
  crate(-7.2, 6, -11.2);
  crate(-7.2, 6, -17.4);
  decor('tree', 1.4, 6, -19.4, 1.1);
  decor('fence', -5.6, 6, -20.2, 1);
  decor('bush', 9.6, 6, -19, 0.9);

  // East along the shelf. First grip over a ledge, then two over nothing.
  way(8, 6, -14, { yaw: -0.42, dist: 13.6 });
  sign('grab', 'Grab it. Hold on.', 13, 6, -18.4, { r: 6, count: 2 });
  grip(21, 9.7, -14.4, { style: 'float' });
  lawn(21, 0.8, -14.4, 9.4, 8.6, 4, 2);
  spring(21, 0.8, -14.4, 6.6);
  way(20, 6, -14.4);
  lawn(31.4, 6, -14.4, 9, 9.6, 5, 2.2);
  gem(29.4, 6, -14.4);
  gem(31.4, 6, -14.4);
  foe('boing', 32.6, 6, -16.4);
  way(31, 6, -14.4, { yaw: -0.5 });
  grip(42, 9.8, -14.4);
  grip(51, 10.6, -14.4);
  trail(43.6, 9.9, -14.4, 49, 10.6, -14.4, 4, 0.6);
  // Look up from the second grip and there is a third.
  grip(51.4, 16, -21.4, { range: 9.5 });
  knoll(51.4, 14.6, -30.4, 2.4, 3);
  put('shooters', { x: 51.4, y: 15.4, z: -30.4 });
  way(46, 7, -14.4);
  lawn(60.6, 7.5, -14.4, 10, 11, 5.6, 2.4);
  yarn(62.8, 7.5, -11.6);
  decor('blossom', 56.9, 7.5, -18.3, 1);

  // A bridge, and somebody who thinks he owns it.
  way(60, 7.5, -15, { yaw: -0.2, dist: 12.7 });
  plank(60, 7.5, -26.4, 3.6, 13.2);
  way(60, 7.5, -22, { yaw: 0, pitch: 0.44 });
  foe('blockade', 60, 7.5, -28, { post: true, sight: 9 });
  sign('grab', 'Take his door', 63.4, 7.5, -18.6, { r: 7, count: 3 });
  way(60, 7.5, -32);

  // Timber on the flat first. Then his big brother, across a gap.
  way(60, 7.5, -38, { dist: 13.2, pitch: 0.47 });
  lawn(60, 7.5, -41, 18, 16, 5.6, 3);
  foe('timber', 60, 7.5, -43.4);
  foe('boing', 64.8, 7.5, -45.6);
  crate(53.4, 7.5, -36.4);
  crate(66.6, 7.5, -36.4);
  trail(53.2, 7.5, -41, 53.2, 7.5, -45, 3);
  trail(66.8, 7.5, -41, 66.8, 7.5, -45, 3);
  decor('pennant', 52.6, 7.5, -48, 0.9, 0.2, { v: 1 });
  decor('rock', 67.6, 7.5, -46.8, 0.9);
  way(60, 7.5, -48, { dist: 15.5, pitch: 0.46 });
  lawn(60, 6.2, -63.6, 15, 11.4, 6, 2.4);
  // His head lands on the lip of our lawn, so nobody is under it.
  foe('timber', 60, 6.2, -60.7, {
    scale: 2.2, bridge: true, fixed: true, sight: 16, hp: 4, pay: 6, slick: false,
  });
  trail(60, 9, -51, 60, 9, -56, 3);
  way(60, 6.6, -57.4, { dist: 14.1 });

  // The Prop Imp swoops. The next one can be caught by the boots.
  way(60, 6.2, -63, { yaw: 0.35, dist: 13.2 });
  foe('rotor', 63.4, 8.9, -66, { sight: 7.6 });
  yarn(65.4, 6.2, -62);
  decor('cone', 65.8, 6.2, -66.8, 1);
  sign('grab', 'Catch his boots', 55, 6.2, -66.2, { r: 6, count: 4 });
  foe('rotor', 50.4, 10, -63, {
    taxi: { speed: 6.4, path: [{ x: 38, y: 21.4, z: -207 }, { x: 24, y: 19.6, z: -199 }, { x: 11.6, y: 20.6, z: -203 }] },
    yaw: W,
  });
  way(52, 7, -63, { yaw: 0.5, dist: 15, kill: 14 });
  gem(43.6, 9.4, -65.4);
  gem(40, 9.6, -66.8);
  gem(36, 9.6, -67.4);
  gem(31, 8.7, -63);
  gem(27, 7.9, -59.6);
  gem(20, 7.9, -61);
  way(34, 8.4, -63);

  // ---- Act 3. The Works --------------------------------------------------
  frame(5, 16.9, -203);
  way(10, 0, 0, { yaw: 0.35, dist: 13.6 });
  act('Act 3', 'The Works', { works: 1 });
  way(4, 0, 0, { yaw: 0.12, kill: 9, dist: 13.2 });
  stone(1, 0, 0, 15, 11, 4, 1.4);
  bell(5, 0, 3, 3, 1.6, W);
  decor('crane', 7, 0, -9.4, 1.1, 0.4);
  decor('isle', 7, 0, -9.4, 1.1);
  decor('gear', -4.6, 1.6, -5.2, 1.2);

  // Round and round. Jump it, or walk with it.
  put('mallets', { x: 1, y: 0, z: -0.4, len: 3, arms: 2, speed: 1.25 });
  ring(1, 0, -0.4, 1.6, 4);

  // One long lane and one bad cold.
  way(-7, 0, 0, { yaw: 0, pitch: 0.41, dist: 14.1 });
  stone(-19.4, 0, 0, 25, 6, 3, 0);
  block('blue', -13, 2.2, -4.1, 6, 2.2, 5);
  block('red', -20, 3, -4.2, 8, 2.4, 6);
  block('gold', -27.4, 2, -4.1, 6, 2.2, 4.8);
  sign('clap', 'Clap to catch it', -5.6, 0, -4, { r: 9 });
  foe('achoo', -29.4, 0, 0, { yaw: E, fixed: true, sight: 26, shot: 9.6, pause: 1.1 });
  trail(-12, 0, 0, -24, 0, 0, 5);
  way(-20, 0, 0);
  stone(-36, 0, -3, 9, 15, 4, 0.8);
  // A cracked wall and somebody with a short fuse.
  stone(-43.6, 0, 0.6, 6.2, 6.4, 4, 0);
  block('blue', -47.4, 3.2, 0.6, 2, 6.4, 6);
  block('gold', -44.6, 3.2, -3.4, 8, 2, 6);
  put('walls', { x: -40.9, y: 0, z: 0.6, w: 6, h: 4.4, d: 0.9, yaw: E });
  foe('bomb', -35, 0, 2.4, { again: true, sight: 6.4 });
  put('shooters', { x: -44, y: 0.8, z: 0.6 });
  ring(-44, 0, 0.6, 1.7, 5);
  way(-34, 0, 0, { yaw: 0, pitch: 0.46, dist: 13.6 });

  // Clap blocks, over a floor. Clap in the air and the next one is there.
  sign('clap', 'Clap flips the blocks', -32.6, 0, -5.4, { r: 7, count: 3 });
  swap(0, -38.4, 1.8, -7.6, 3, 3);
  swap(1, -33.8, 3.7, -7.6, 3, 3);
  swap(0, -38.4, 5.6, -7.6, 3, 3);
  gem(-33.8, 3.7, -7.6);
  gem(-38.4, 5.6, -7.6);
  way(-36, 1.5, -6, { dist: 14.1, lift: 1 });
  stone(-36, 6.6, -14.4, 13, 9.6, 9, 0.8);
  way(-36, 6.6, -12, { lift: 0, dist: 13.2 });
  yarn(-31.4, 6.6, -12.4);

  // The same four blocks with nothing under them.
  swap(0, -36, 6.6, -22.4, 3.4, 3.2);
  swap(1, -36, 6.6, -26.9, 3.4, 3.2);
  swap(0, -36, 6.6, -31.4, 3.4, 3.2);
  swap(1, -36, 6.6, -35.9, 3.4, 3.2);
  trail(-36, 7.7, -24.7, -36, 7.7, -33.6, 3);
  way(-36, 6.6, -20, { pitch: 0.52 });
  way(-36, 6.6, -36);
  stone(-36, 6.6, -43, 11, 9, 4, 0.8);
  bell(-39.6, 6.6, -42, -37.6, -41.6);
  decor('scaffold', -42.6, 6.6, -46, 1);
  decor('gear', -30, 8, -47.6, 1.4);

  // One saw, one rail. It never changes its mind.
  rail([-40.6, -45.6], [-31.4, -45.6], 6.6, { period: 3.4 });

  // Three presses in a row. Then one that goes your way.
  way(-36, 6.6, -44, { pitch: 0.54, dist: 13.6 });
  stone(-36, 6.6, -57.4, 4.6, 20, 3, 0);
  for (let i = 0; i < 3; i++) foe('thud', -36, 6.6, -51.4 - i * 5.4, { cycle: 3.4, offset: 2.27 * i, lift: 3.3, rests: 0.8 });
  for (let i = 0; i < 4; i++) gem(-36, 6.6, -48.8 - i * 5.4);
  way(-36, 6.6, -57);
  stone(-36, 6.6, -72, 11, 9.4, 4, 0.8);
  way(-36, 6.6, -66, { lift: 1, dist: 14.2, pitch: 0.46, yaw: -0.62 });
  sign('bounce', 'Ride him up', -32.4, 6.6, -69.6, { r: 7, count: 99 });
  foe('thud', -37.4, 6.6, -74, { cycle: 4.6, lift: 4.9, rests: 1.7, climb: 1.5 });
  stone(-36, 13.2, -80.6, 12, 8.4, 11, 0.8);
  trail(-37.4, 12, -73.6, -37.4, 12, -73.6, 1);
  way(-36, 13.2, -78, { lift: 0, yaw: -0.34, dist: 13.6 });
  yarn(-39.8, 13.2, -82);
  foe('bonk', -33.6, 13.2, -81, { sight: 6.4 });

  // Now both at once. Every catch drops the floor you are standing on.
  way(-29, 13.2, -80.6, { yaw: -0.24, pitch: 0.43, dist: 15 });
  for (let i = 0; i < 5; i++) swap(i % 2, -27.6 + i * 4, 13.2, -80.6, 3.7, 4.2);
  for (let i = 0; i < 4; i++) gem(-25.6 + i * 4, 14.4, -80.6);
  foe('achoo', -4.6, 13.2, -80.6, { yaw: W, fixed: true, sight: 24, shot: 9.6, pause: 1 });
  way(-12, 13.2, -80.6);
  stone(-3.4, 13.2, -81.4, 9.8, 11, 4.4, 0.8);
  way(-3, 13.2, -81, { yaw: 0, pitch: 0.46, dist: 13.2 });
  bell(-6, 13.2, -85, -3.6, -84);
  crate(-0.4, 13.2, -78);
  yarn(0, 13.2, -83);

  // The foreman.
  plank(-3.4, 13.2, -88.9, 3.8, 4.6);
  way(-3.4, 13.2, -90, { pitch: 0.49, dist: 15.5 });
  plaza(-3.4, 13.2, -102, 11.6, 5);
  foe('walker', -3.4, 13.2, -104.4);
  decor('tower', -17.6, 9, -108, 1);
  decor('isle', -17.6, 9, -108, 1.2);
  decor('tower', 11, 9, -109, 0.9, 0.4, { v: 1 });
  decor('isle', 11, 9, -109, 1.1);
  way(-3.4, 13.2, -108);
  mover(-3.4, 13.2, -115.6, 4, 4, [[-3.4, 13.2, -115.6], [-3.4, 22.8, -115.6]], 2.6, { wake: true, lock: 'walker' });
  way(-3.4, 13.4, -115, { pitch: 0.4, dist: 14.1 });

  // ---- Act 4. Skyline ----------------------------------------------------
  frame(1.6, 39.7, -324);
  way(0, 0, 4.4, { pitch: 0.33, dist: 13.2, kill: 11 });
  act('Act 4', 'Skyline', { works: 0.5, sky: 1, warmth: 0.35 });
  way(0, 0, 0, { pitch: 0.44 });
  stone(0, 0, -1, 12, 9, 3.4, 0.8);
  bell(-4, 0, -0.6, -2, 0);
  decor('pennant', 4.8, 0, -4.4, 1, -0.2, { v: 0 });
  trail(0, 0.9, -6.4, 0, 0.9, -8.6, 2);

  // He cannot stop. The edge is right there.
  way(0, 0, -10, { pitch: 0.49, dist: 14.1 });
  stone(0, 0, -16.4, 13, 14, 3.6, 0.8);
  foe('saw', 0, 0, -20, { sight: 11, quick: 0.92 });
  crate(-5, 0, -21.6);
  crate(5, 0, -21.6);

  // Two lanes, two saws, no rails.
  way(0, 0, -24, { yaw: 0.16, dist: 15 });
  stone(0, 0, -36.6, 5.6, 24, 2.6, 0);
  for (const [x, a, b] of [[-1.25, -26.4, -47], [1.25, -47, -26.4]]) {
    foe('saw', x, 0, a, { patrol: [{ x: ox + x, z: oz + a }, { x: ox + x, z: oz + b }], speed: 13, sight: 30 });
  }
  for (let i = 0; i < 5; i++) gem(i % 2 ? 1.4 : -1.4, 0, -28.6 - i * 4);
  way(0, 0, -46);
  stone(0, 0, -53, 12, 9, 3.6, 0.8);
  bell(4, 0, -53, 2, -52.4, W);
  yarn(-3.4, 0, -55.4);
  foe('rotor', 2.4, 3, -55, { sight: 7.4 });
  decor('scaffold', 5.4, 0, -58.6, 0.9);

  // The conga line. Their heads are the only floor there is, and one beat of
  // the dance is exactly one bounce. Find the rhythm and it carries you over.
  way(-3, 0, -53, { yaw: 0.1, pitch: 0.5, dist: 15.5, kill: 10 });
  way(-9, 0, -53, { yaw: 0.04, pitch: 0.6, dist: 17.5, lift: 0.4, hold: 6 });
  const posts = [];
  for (let i = 0; i < 6; i++) posts.push([-9.4 - i * 4, -54.8]);
  for (let i = 5; i >= 0; i--) posts.push([-9.4 - i * 4, -51.2]);
  posts.forEach(([x, z], i) => block(['red', 'blue', 'gold'][i % 3], x, -1.6, z, 1.5, 1.5, 7));
  const line = posts.map(([x, z]) => ({ x: ox + x, y: oy - 1.6, z: oz + z }));
  for (let i = 0; i < 6; i++) foe('boing', posts[i * 2][0], -1.6, posts[i * 2][1], { line: { posts: line, beat: 1.3, offset: i * 2 } });
  trail(-9, 3.4, -54.6, -30, 3.4, -54.6, 6);
  way(-29, 0, -53);
  stone(-37.4, 0, -53, 9.6, 11, 3.6, 0.8);
  way(-36, 0, -53, { yaw: 0, pitch: 0.47, dist: 14.1, lift: 0, hold: 2.3 });
  yarn(-40.4, 0, -50.4);
  foe('blockade', -37.6, 0, -56, { rush: true, sight: 7 });

  // Platforms on the move, and a draught from the left.
  mover(-41, 0, -62, 3.6, 3.2, [[-41, 0, -62], [-33.8, 0, -62]], 2.3);
  mover(-33.8, 0, -67.6, 3.6, 3.2, [[-33.8, 0, -67.6], [-41, 0, -67.6]], 2.3);
  block('blue', -52, 0, -62, 3.6, 3.6, 9);
  foe('achoo', -52, 0, -62, { yaw: E, fixed: true, sight: 24, shot: 9.4, pause: 1.7 });
  way(-37.4, 0, -60, { pitch: 0.47, dist: 15 });
  way(-37.4, 0, -68);
  stone(-37.4, 0, -75.4, 11, 9, 3.6, 0.8);
  bell(-41, 0, -73.4, -39, -73);
  yarn(-34, 0, -77.6);
  foe('bonk', -35.4, 0, -77, { twice: true, sight: 6.6 });

  // Everything the hands can do, one breath.
  way(-37.4, 0, -78, { pitch: 0.4, dist: 15.5, kill: 14 });
  grip(-37.4, 4.2, -86.6);
  block('red', -37.4, 0.6, -94.6, 3.4, 3.4, 8);
  spring(-37.4, 0.6, -94.6, 6.2);
  grip(-37.4, 9.6, -102.4);
  grip(-37.4, 12, -111.4);
  trail(-37.4, 4.4, -88.6, -37.4, 3.2, -92.8, 3, 0.6);
  trail(-37.4, 5, -95.4, -37.4, 8.6, -100, 3);
  trail(-37.4, 10.4, -104.4, -37.4, 12.2, -109, 3, 0.5);
  way(-37.4, 1.4, -95);
  way(-37.4, 9, -111);
  stone(-37.4, 9, -120.8, 11, 10.4, 4, 1.4);
  way(-37.4, 9, -118, { pitch: 0.32 });
  bell(-41, 9, -120.4, -39, -119.4);

  // ---- Act 5. Crown Keep -------------------------------------------------
  // The hill is round, so this act is written round the hill: an angle from
  // due south, a distance from the middle and a height.
  const keep = { x: 0, y: 72, z: -585, s: 1.75 };
  const at = (deg, r, y = 0) => {
    const a = deg * PI / 180;
    return { x: keep.x + r * sin(a), y: keep.y + y, z: keep.z + r * cos(a), a };
  };
  frame(0, 0, 0);
  const slab = (skin, deg, r, y, w, d, depth = 3, more = {}) => {
    const p = at(deg, r, y);
    return solid(skin, p.x, p.y, p.z, turned(rect(w, d, skin === 'stone' ? 0.8 : skin === 'lawn' ? 1.8 : 0), p.a), depth, more);
  };
  const bend = (deg, r, y, more) => {
    const p = at(deg, r, y);
    way(p.x, p.y, p.z, { yaw: p.a, ...more });
  };
  const add = (list, deg, r, y, more = {}) => {
    const p = at(deg, r, y);
    return put(list, { x: p.x, y: p.y, z: p.z, yaw: p.a, ...more });
  };
  const bead = (deg, r, y) => {
    const p = at(deg, r, y);
    gem(p.x, p.y, p.z);
  };
  decor('castle', keep.x, keep.y, keep.z, keep.s);

  const land = at(-64, 78, -21);
  frame(1.6, 39.7, -324);
  gate(-37.4, 9, -122.4, Math.atan2(land.x - (ox - 37.4), land.z - (oz - 122.4)), { x: land.x, y: land.y, z: land.z }, { arc: 11, time: 2.6 });
  frame(0, 0, 0);
  bend(-70, 84, -20, { pitch: 0.24, dist: 15, kill: 40 });
  act('Act 5', 'Crown Keep', { works: 0.7, sky: 0.6, warmth: 1 });
  bend(-64, 78, -21, { pitch: 0.4, dist: 14.6, kill: 11 });
  slab('lawn', -64, 78, -21, 14, 12, 5);
  {
    const b = at(-66, 81, -21);
    const p = at(-64, 79, -21);
    put('bells', { x: b.x, y: b.y, z: b.z, yaw: b.a, spawn: { x: p.x, y: p.y, z: p.z, yaw: b.a + E } });
  }
  for (const d of [-65.6, -64, -62.4]) bead(d, 78, -21);
  add('foes', -61.6, 75, -21, { kind: 'boing', quick: 1.15 });

  // Sleepy first, as at the start. Then the clap blocks, turning the corner.
  slab('stone', -53, 77, -16.4, 9, 8, 4);
  add('foes', -59.6, 78, -21, { kind: 'boing', sleep: true });
  bead(-57, 77.6, -15.4);
  bend(-54, 77, -16.4);
  for (const [i, d] of [-47.6, -44, -40.4].entries()) {
    const p = at(d, 76.5, -16.4 + i * 0.6);
    solid(i % 2 ? 'swapBlue' : 'swapRed', p.x, p.y, p.z, turned(rect(3.4, 3.4), p.a), 1.1, { swap: i % 2 });
    if (i < 2) bead(d + 1.8, 76.5, -15 + i * 0.6);
  }
  bend(-44, 76.5, -15.6, { dist: 15 });
  slab('stone', -34.6, 76, -14.4, 12, 9, 4);
  bend(-35, 76, -14.4);
  add('yarns', -32, 78, -14.4);
  for (const [d, offset] of [[-37, 0], [-35, 1.4]]) {
    const a = at(d, 80);
    const b = at(d, 72.4);
    course.rails.push({ from: { x: a.x, z: a.z }, to: { x: b.x, z: b.z }, y: keep.y - 14.4, period: 2.9, offset });
  }

  // A press to ride, a grip to swing on.
  add('foes', -31, 74.6, -14.4, { kind: 'thud', cycle: 4.2, lift: 4.9, rests: 1.5, climb: 1.4 });
  slab('stone', -24.4, 74.6, -7.8, 11, 8, 6);
  bend(-25, 74.6, -7.8, { dist: 15.5 });
  add('foes', -23.6, 74.6, -7.8, { kind: 'bonk', twice: true, quick: 1.15, sight: 8 });
  add('grips', -14.4, 74, -3.8, { kind: 'grip', style: 'float' });
  bead(-13.4, 74, -3.2);
  bead(-12, 74, -3);

  // The last two bullies between Pip and the top. They have met before.
  slab('stone', -4, 72.6, -6, 19, 11, 5);
  bend(-9, 73, -6);
  add('foes', -4.4, 72.8, -6, { kind: 'blockade', rush: true, sight: 10 });
  add('foes', 0.8, 71, -6, { kind: 'achoo', sight: 14, volley: 2, pause: 1.2 });
  bend(-1, 72.6, -6, { pitch: 0.44 });
  add('drawers', 1.6, 67.1, -4.1, { yaw: 0 });

  // Top of the hill: a lawn, a gap in the ropes and a champion.
  bend(0, 66, 0, { pitch: 0.33, dist: 14.1 });
  solid('lawn', keep.x, keep.y, keep.z + 61.6, rect(26, 11, 2.4), 5);
  {
    const z = keep.z + 64.6;
    put('bells', { x: keep.x + 5, y: keep.y, z, spawn: { x: keep.x + 2.6, y: keep.y, z, yaw: N } });
    put('yarns', { x: keep.x - 5, y: keep.y, z });
  }
  way(keep.x, keep.y, keep.z + 63, { pitch: 0.3, dist: 14.6, yaw: 0, lift: 0.5 });
  act('Act 5', 'Vertex Bruiser', { boss: true, warmth: 1 });
  const ringside = keep.z + 50.2;
  solid('stone', keep.x, keep.y + 0.2, ringside, disc(12.4, 32), 2, { round: true });
  add('foes', 0, 50.2, 0.2, { kind: 'bruiser', yaw: 0, arena: 11.8 });
  way(keep.x, keep.y + 0.2, ringside, { pitch: 0.28 });
  way(keep.x, keep.y + 0.2, ringside - 12);
  // Hedges and ropes, as far as boots are concerned.
  const wall = (x, z, w, d, yaw = 0) => solid('none', x, keep.y + 14, z, turned(rect(w, d), yaw), 15);
  for (const side of [-1, 1]) {
    wall(keep.x + side * 13.8, keep.z + 61.4, 1.2, 12.6);
    wall(keep.x + side * 12.6, keep.z + 55.1, 2.4, 1.2);
  }
  for (let i = 0; i < 20; i++) {
    const a = 1.16 + (i + 0.5) * (2 * PI - 2.32) / 20;
    wall(keep.x + 13.4 * sin(a), ringside + 13.4 * cos(a), 3, 1.2, a);
  }
  course.ring = { x: keep.x, y: keep.y + 0.2, z: ringside, r: 12.75, gap: 1.1 };
  course.keep = keep;

  course.clear = [course.route.map((p) => [p.x, p.y, p.z])];
  return course;
}

