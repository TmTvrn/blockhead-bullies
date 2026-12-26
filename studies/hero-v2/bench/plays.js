// What a player does, as little plays: used by the bench to look at and by acting.test.mjs to measure.
// from: where he starts; each(t): the stick, and the buttons he presses; fake(t): what is laid over `me`, for states these moves never reach;
// view, a, b, n, far: for the bench: camera yaw against his facing, first and last picture, how many, from how far.
export function plays(moves, place, dt = 1 / 60) {
  const hook = place.hook,
    gate = place.gate,
    near = (o, d, yaw) => ({ x: o.x - Math.sin(yaw) * d, z: o.z - Math.cos(yaw) * d, yaw });
  const at = (t, a) => t - a >= -dt / 2 && t - a < dt / 2,
    run = { x: 0, z: 1 },
    no = {};
  // from: where he starts; each(t): what the player does; view: camera yaw against his facing; a: first picture, b: last one.
  const S = {
    walk: { a: 0, b: 0.4, view: 1.35, each: () => ({ x: 0, z: 0.35 }) },
    start: { a: 0, b: 0.4, view: 1.35, each: () => run },
    run: { a: 0.8, b: 1.036, view: 1.57, n: 12, each: () => run },
    runFront: { a: 0.8, b: 1.036, view: 0.45, n: 12, each: () => run },
    runBack: { a: 0.8, b: 1.036, view: 2.7, n: 12, each: () => run },
    stop: { a: 0.68, b: 1.5, view: 1.35, each: (t) => (t < 0.7 ? run : no) },
    turn: { a: 0.68, b: 1.1, view: 0.6, fix: 1, each: (t) => (t < 0.7 ? run : { x: -1, z: 0.1 }) },
    back: { a: 0.68, b: 1.2, view: 1.2, fix: 1, each: (t) => (t < 0.7 ? run : { x: 0, z: -1 }) },
    jump: {
      a: 0.08,
      b: 1.05,
      view: 0.9,
      each: (t) => (at(t, 0.1) && moves.press.jump(), at(t, 0.45) && moves.release.jump(), no),
    },
    runJump: {
      a: 0.6,
      b: 1.6,
      view: 1.3,
      each: (t) => (at(t, 0.65) && moves.press.jump(), at(t, 1) && moves.release.jump(), run),
    },
    handUp: {
      a: 0.35,
      b: 1.5,
      view: 0.7,
      each: (t) => (
        at(t, 0.1) && moves.press.jump(),
        at(t, 0.3) && moves.release.jump(),
        at(t, 0.42) && moves.press.jump(),
        no
      ),
    },
    punch: {
      a: 0.08,
      b: 0.75,
      n: 12,
      far: 8.5,
      view: 1.0,
      each: (t) => (at(t, 0.1) && (moves.press.hands(), moves.release.hands()), no),
    },
    double: {
      a: 0.7,
      b: 1.4,
      n: 12,
      far: 9,
      view: 1.2,
      each: (t) => ([0.1, 0.42, 0.74].some((x) => at(t, x)) && (moves.press.hands(), moves.release.hands()), no),
    },
    punchRun: {
      a: 0.6,
      b: 1.2,
      view: 1.2,
      each: (t) => (at(t, 0.62) && (moves.press.hands(), moves.release.hands()), run),
    },
    clap: { a: 0.08, b: 0.75, view: 0.7, each: (t) => (at(t, 0.1) && moves.press.clap(), no) },
    charged: {
      a: 0.08,
      b: 1.3,
      view: 0.7,
      from: () => near(place.dummies[2], 1.7, 0),
      each: (t) => (at(t, 0.1) && moves.press.clap(), at(t, 0.8) && (moves.press.hands(), moves.release.hands()), no),
    },
    hook: {
      a: 0.05,
      b: 1.4,
      n: 12,
      view: 1.45,
      far: 17,
      up: 2.4,
      from: () => near(hook, 5, 0.3),
      each: (t) => (
        at(t, 0.05) && moves.press.jump(),
        at(t, 0.2) && moves.release.jump(),
        at(t, 0.3) && moves.press.hands(),
        at(t, 1.12) && moves.release.hands(),
        t < 0.4 ? { x: 0.3, z: 0.95 } : { x: 0.3, z: 0.95 }
      ),
    },
    carry: {
      a: 0.08,
      b: 1.0,
      view: 0.7,
      from: () => near(place.dummies[1], 1.5, 0),
      each: (t) => (at(t, 0.1) && moves.press.clap(), t > 0.5 ? run : no),
    },
    throw: {
      a: 0.6,
      b: 1.2,
      view: 1.2,
      from: () => near(place.dummies[1], 1.5, 0),
      each: (t) => (at(t, 0.1) && moves.press.clap(), at(t, 0.65) && (moves.press.hands(), moves.release.hands()), no),
    },
    ledge: {
      blocks: 1,
      a: 0.15,
      b: 1.3,
      n: 12,
      view: 2.3,
      far: 10,
      from: () => ({ x: 1.6, z: -8.2, yaw: Math.PI }),
      each: (t) => (
        at(t, 0.05) && moves.press.jump(),
        at(t, 0.35) && moves.release.jump(),
        at(t, 0.95) && (moves.press.jump(), moves.release.jump()),
        t < 0.6 ? { x: 0, z: -1 } : no
      ),
    },
    sling: {
      a: 0.1,
      b: 1.5,
      view: 1.2,
      far: 10,
      from: () => ({ x: gate.x - Math.sin(gate.yaw) * 0.6, z: gate.z - Math.cos(gate.yaw) * 0.6, yaw: gate.yaw }),
      each: (t) => (at(t, 0.1) && moves.press.hands(), at(t, 0.95) && moves.release.hands(), no),
    },
    bounce: { a: 0.1, b: 1.2, view: 0.9, from: () => ({ ...near(place.dummies[1], 0.02, 0), y: 2.4 }), each: () => no },
    fallFar: { a: 0.4, b: 1.6, view: 0.8, far: 9, from: () => ({ x: 3, y: 14, z: 2, yaw: 0 }), each: () => run },
    zigzag: { a: 0.6, b: 2.4, view: 0.6, each: (t) => ({ x: Math.sin(t * 9) > 0 ? 0.9 : -0.9, z: 0.5 }) },
    // Never reached by these moves, but the game knows them.
    hurt: {
      a: 0,
      b: 0.7,
      view: 0.7,
      each: () => no,
      fake: (t) => (t > 0.05 ? { act: 'hurt', actT: t - 0.05, air: t < 0.6 } : null),
    },
    tug: { a: 0, b: 1, view: 1.2, each: () => no, fake: (t) => (t > 0.05 ? { act: 'tug', actT: t - 0.05 } : null) },
    press: {
      a: 0,
      b: 0.5,
      view: 0.9,
      each: () => no,
      fake: (t) => (t > 0.05 && t < 0.3 ? { act: 'press', actT: t - 0.05 } : null),
    },
    fling: {
      a: 0,
      b: 1.1,
      view: 1.2,
      each: () => no,
      fake: (t) => (t > 0.05 && t < 0.8 ? { act: 'fling', actT: t - 0.05, air: true, vy: 6 - 16 * t, vz: 6 } : null),
    },
    drop: { blocks: 0, a: 0.4, b: 1.5, view: 0.8, far: 9, from: () => ({ x: 3, y: 7, z: 2, yaw: 0 }), each: () => no },
  };
  return S;
}
