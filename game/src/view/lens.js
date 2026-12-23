// The eye. It takes the play camera, lets a staged shot take over from it, and
// frames both for whatever window there is.
import { ease, mix } from '../core/math.js';

const { sin, min, max, PI, atan2, tan, atan, exp } = Math;
const KEYS = ['x', 'y', 'z', 'tx', 'ty', 'tz', 'fov'];
const PLAY = 46;
// The top of the face on the keep, in castle units.
const BROW = { y: 34.4, z: 6 };
// Every picture is composed for 16:10. A wider window sees more to the sides.
// A narrower one opens the lens to win back most of the lost width.
const BOX = 1.6;
const framed = (fov, aspect) => (aspect >= BOX ? fov : (2 * atan(tan((fov * PI) / 360) * (BOX / aspect) ** 0.62) * 180) / PI);

export function makeLens(camera, { eye, reduce }) {
  const now = {};
  const last = {};
  let fov = PLAY;
  let won = 0;

  // The last picture. Every other one is a shot for the Director. From the
  // boards up past the falling crown to the castle, out cold. Once it lands,
  // come round to the front of the new king.
  function win({ hero: h, course: { keep } }) {
    const t = min(1, h.age / 6);
    const k = ease((h.age - 2.35) / 1.4);
    // Wide enough for his boots and the top of that face, from anywhere.
    const top = atan2(keep.y + BROW.y * keep.s - h.y, h.z + 4.5 - keep.z - BROW.z * keep.s);
    const tilt = (top - 0.11) / 2;
    last.x = h.x + mix(1.1, mix(1.8, -1, t), k);
    last.y = h.y + mix(0.42, 0.95, k);
    last.z = h.z + mix(4.5, 5.1, k);
    last.tx = h.x - mix(0.3, 0.1, k);
    last.ty = h.y + mix(0.42 + tan(tilt) * 4.5, 1.42, k);
    last.tz = h.z;
    last.fov = mix(min(80, ((top + 0.16) * 180) / PI), 43, k);
    last.k = ease(won);
    return last;
  }

  // A staged moment lies over the win picture and hands back to it, never to
  // the play camera underneath.
  function staged(stage, dt, shot) {
    if (stage.hero.state !== 'win') return shot;
    won = reduce ? 1 : min(1, won + dt / 1.15);
    if (!stage.course.keep) return shot;
    const base = win(stage);
    if (!shot?.k) return base;
    for (const key of KEYS) base[key] = mix(base[key], shot[key], shot.k);
    base.k = max(base.k, shot.k);
    return base;
  }

  return {
    bind() {
      won = 0;
    },
    // `shot` is an eye, a target, a lens and k: 1 is all shot, 0 the play camera.
    look(stage, t, dt, { shot, kick, canvas: { width, height } }) {
      shot = staged(stage, dt, shot);
      const cam = stage.camera;
      cam.eye(eye);
      const a = t * 61;
      const wide = PLAY + (stage.hero.state === 'fly' ? 7 : 0);
      fov = mix(fov, wide, 1 - exp(-4 * dt));
      now.x = eye.x;
      now.y = eye.y;
      now.z = eye.z;
      now.tx = cam.x + sin(a) * kick * 0.16;
      now.ty = cam.y + sin(a * 1.37 + 1) * kick * 0.2;
      now.tz = cam.z;
      now.fov = fov;
      if (shot?.k > 0) for (const key of KEYS) now[key] = mix(now[key], shot[key], shot.k);
      camera.position.set(now.x + sin(a * 1.1) * kick * 0.1, now.y, now.z);
      camera.lookAt(now.tx, now.ty, now.tz);
      const aspect = width / (height || 1);
      const open = framed(now.fov, aspect);
      if (camera.aspect !== aspect || camera.fov !== open) {
        camera.aspect = aspect;
        camera.fov = open;
        camera.updateProjectionMatrix();
      }
      camera.updateMatrixWorld();
    },
  };
}
