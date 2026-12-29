// How finely everything is drawn, and the watchman who lowers it when pictures come late.
import { LEVELS, STEPS } from './options.js';

const { min, max } = Math;
const PICTURES = 90; // so many are timed before he judges
const SPARED = 10; // so many of the fastest and of the slowest do not count: a shader that was built, a tab that was hidden
// What he takes away, one after the other: first what costs most and is seen least. Every pixel is lit by all the lamps, and between 2 and 1.5 pixels
// a point nobody sees a difference; what stands on low (the hero's and the bullies' fine paint, small things far away) goes only when pixels are not enough.
const RUNGS = [
  { pixel: 1.5 },
  { level: 'medium' },
  { pixel: 1.22 },
  { pixel: 1 },
  { level: 'low' },
  { pixel: 0.8 },
  { pixel: 0.64 },
];

export function makeQuality({ ctx, renderer, camera, room, hero, crew, fx, sparks }, first) {
  const q = { level: first, pixel: 1, fit, set };
  function fit() {
    renderer.setPixelRatio(q.pixel);
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    fx.size?.(innerHeight * q.pixel, camera.fov);
    sparks.size?.(innerHeight * q.pixel);
  }
  // most: never more pixels a point than that
  function set(name, most = Infinity) {
    const l = LEVELS[name];
    q.level = name;
    ctx.quality = l;
    hero.fine(l.fine);
    for (const list of Object.values(crew.pools ?? {})) for (const b of list) b.me.paint.shared.uFine.value = l.fine;
    room.shadow(l.shadow);
    ctx.detail = l.detail;
    q.pixel = min(devicePixelRatio, l.pixel, most);
    for (const f of ctx.tune) f(l);
    fit();
  }
  addEventListener('resize', fit);
  set(first);
  return q;
}

// Too slow for this machine: one rung down, never under 720 lines. A rung that gained nothing is taken back (not when it is very slow),
// and the next one is tried: it takes away more, or something else. Gives watch(seconds of the last picture), to be called once a picture.
export function makeWatchman(quality, done) {
  const laps = new Float32Array(PICTURES),
    left = [...RUNGS];
  let n = -60, // the first ones do not count
    was = 0,
    undo = null;
  function lower() {
    const { level, pixel } = quality,
      least = min(1, 720 / innerHeight);
    while (left.length) {
      const rung = left.shift(),
        dots = max(least, rung.pixel ?? pixel);
      if (rung.level ? STEPS.indexOf(rung.level) >= STEPS.indexOf(level) : dots > pixel - 0.05) continue;
      quality.set(rung.level ?? level, dots);
      undo = () => quality.set(level, pixel);
      return;
    }
    done = true;
  }
  // The mean, not the middle one: a screen shows a picture after one beat or after two, so the middle one jumps where the mean says how many were late.
  function judge() {
    laps.sort();
    let t = 0;
    for (let i = SPARED; i < PICTURES - SPARED; i++) t += laps[i];
    t /= PICTURES - 2 * SPARED;
    n = -20;
    if (undo && t > was * 0.95 && t < 0.036) undo();
    else was = t;
    undo = null;
    if (t >= 0.0185) lower();
  }
  return (seconds) => {
    if (done || seconds >= 0.5) return;
    if (n >= 0) laps[n] = seconds;
    if (++n === PICTURES) requestAnimationFrame(judge); // before the next picture: a new size wipes the one that was just drawn
  };
}
