// How finely everything is drawn, and the watchman who lowers it when pictures come late.
import { LEVELS, STEPS } from './options.js';

const { min, max } = Math;
const PICTURES = 90; // so many are timed before he judges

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
  function set(name) {
    const l = LEVELS[name];
    q.level = name;
    ctx.quality = l;
    hero.fine(l.fine);
    for (const list of Object.values(crew.pools ?? {})) for (const b of list) b.me.paint.shared.uFine.value = l.fine;
    room.shadow(l.shadow);
    ctx.detail = l.detail;
    q.pixel = min(devicePixelRatio, l.pixel);
    for (const f of ctx.tune) f(l);
    fit();
  }
  addEventListener('resize', fit);
  set(first);
  return q;
}

// Too slow for this machine: one level down, then fewer pixels (down to 720 lines). A step that gained nothing is taken back.
// Gives watch(seconds of the last picture), to be called once a picture.
export function makeWatchman(quality, done) {
  const laps = new Float32Array(PICTURES);
  let n = -60, // the first ones do not count
    was = 0,
    undo = null;
  function lower() {
    const { level, pixel } = quality,
      i = STEPS.indexOf(level),
      least = min(1, 720 / innerHeight);
    if (i > 0) {
      quality.set(STEPS[i - 1]);
      undo = () => quality.set(level);
    } else if (pixel > least) {
      quality.pixel = max(least, pixel * 0.8);
      quality.fit();
      undo = () => {
        quality.pixel = pixel;
        quality.fit();
      };
    } else done = true;
  }
  function judge() {
    laps.sort();
    const t = laps[PICTURES >> 1];
    n = -20;
    if (undo && t > was * 0.92 && t < 0.036) {
      undo();
      done = true;
      return;
    }
    undo = null;
    was = t;
    if (t >= 0.0185) lower();
  }
  return (seconds) => {
    if (done || seconds >= 0.5) return;
    if (n >= 0) laps[n] = seconds;
    if (++n === PICTURES) judge();
  };
}
