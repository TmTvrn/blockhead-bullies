// The camera: the original's, plus what the player turns by hand, and never inside a wall.
import * as T from 'three';
import { wallAt } from '../../../../game/src/game/course/solids.js';

const { sin, cos, min, max, exp, atan2 } = Math;
const clamp = (x, a, b) => min(b, max(a, x));
// These never push the camera forward: view/engine/clear.js makes a hole in them where it must.
const SEEN_THROUGH = new Set(['hidden', 'sponge', 'roller', 'sluice', 'shutter']);
const BALL = 0.4; // so thick is what must fit between the walls
const NEAREST = 2.4; // no wall is looked for nearer than this
const STEP = 0.6;

// How far back the way is free, 0.2 to 1 of `far`.
function makeProbe(L) {
  const close = []; // the solids that may touch the rays of this picture, in the order of the level
  // Everything in a box round two rays of the length `far`, half a metre wider than the ball.
  function gather(from, to, dir, far) {
    const wide = BALL + 0.5,
      x0 = min(from.x, to.x) + min(0, dir.x * far) - wide,
      x1 = max(from.x, to.x) + max(0, dir.x * far) + wide,
      z0 = min(from.z, to.z) + min(0, dir.z * far) - wide,
      z1 = max(from.z, to.z) + max(0, dir.z * far) + wide;
    close.length = 0;
    for (const s of L.solids)
      if (s.on && s.x + s.reach > x0 && s.x - s.reach < x1 && s.z + s.reach > z0 && s.z - s.reach < z1) close.push(s);
  }
  const solid = (x, y, z) => {
    const s = wallAt(close, x, y, z);
    return s && !SEEN_THROUGH.has(s.skin);
  };
  function along(from, dir, far) {
    const yaw = atan2(dir.x, dir.z),
      rx = cos(yaw) * BALL,
      rz = -sin(yaw) * BALL,
      hit = (d) => {
        const x = from.x + dir.x * d,
          y = from.y + dir.y * d,
          z = from.z + dir.z * d;
        return solid(x, y, z) || solid(x + rx, y, z + rz) || solid(x - rx, y, z - rz);
      };
    for (let d = NEAREST; d <= far; d += STEP) {
      if (!hit(d)) continue;
      let lo = d - STEP,
        hi = d;
      for (let i = 0; i < 3; i++) {
        const m = (lo + hi) / 2;
        if (hit(m)) hi = m;
        else lo = m;
      }
      return clamp((lo - 0.3) / far, 0.2, 1);
    }
    return 1;
  }
  // from here and from where he will be in a moment, so that it starts early and never slams
  return (from, soon, dir, far) => {
    gather(from, soon, dir, far);
    return min(along(from, dir, far), along(soon, dir, far));
  };
}

export function makeCamera({ L, camera, room, calm }) {
  const H = L.me,
    free = makeProbe(L),
    own = { yaw: 0, pitch: 0, zoom: 1, idle: 9, near: 1, stay: 0 }, // idle: seconds since the player turned it
    film = { on: null }, // (camera, dt) => ...: somebody else holds the camera (window.go.view)
    at = new T.Vector3(),
    soon = new T.Vector3(),
    eye = new T.Vector3(),
    dir = new T.Vector3(),
    to = new T.Vector3(),
    target = { x: 0, z: 0 };
  // How near it has to come: at once when something is in the way, slowly back again.
  function approach(far, dt) {
    soon.set(at.x + clamp(H.vx ?? 0, -9, 9) * 0.35, at.y, at.z + clamp(H.vz ?? 0, -9, 9) * 0.35);
    let open = free(at, soon, dir, far);
    if (open < own.near - 0.01) own.stay = 0.5;
    else if ((own.stay -= dt) > 0) open = min(open, own.near);
    own.near = dt ? clamp(open, own.near - (24 / far) * dt, own.near + (5 / far) * dt) : open;
  }
  // What the player turned goes back by itself while he runs.
  function relax(dt) {
    own.idle += dt;
    if (own.idle <= 2.5 || H.speed <= 2) return;
    const k = exp(-1.2 * dt);
    own.yaw *= k;
    own.pitch *= k;
  }
  return {
    own,
    film,
    turn(x, y) {
      own.yaw += x;
      own.pitch = clamp(own.pitch + y, -0.5, 0.8);
      own.idle = 0;
    },
    zoom(k) {
      own.zoom = clamp(own.zoom * k, 0.5, 1.6);
    },
    // which way it looks, seen from above
    heading: () => atan2(target.x - camera.position.x, target.z - camera.position.z),
    tick(dt) {
      const c = L.camera;
      relax(dt);
      const yaw = c.yaw + own.yaw,
        pitch = clamp(c.pitch + own.pitch + (1 - own.near) * 0.3, 0.04, 1.3),
        far = c.dist * own.zoom * clamp(1.25 / camera.aspect, 1, 1.5);
      target.x = c.x;
      target.z = c.z;
      at.set(c.x, c.y, c.z);
      dir.set(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch));
      approach(far, dt);
      eye.copy(at).addScaledVector(dir, far * own.near);
      const p = L.poolAt(eye.x, eye.y, eye.z);
      if (p && eye.y < p.y + 0.6) eye.y = p.y + 0.6;
      if (!calm) eye.x += sin(H.t * 61) * H.kick * 0.13;
      // A film the level shows for some seconds (L.film): the eye travels there and back again.
      const f = L.show;
      if (f) {
        eye.lerp(to.set(...f.eye), f.blend);
        at.lerp(to.set(...f.at), f.blend);
      }
      camera.position.copy(eye);
      camera.lookAt(at);
      film.on?.(camera, dt);
      camera.updateMatrixWorld();
      room.span(17, 90);
      room.follow(H.x, H.y, H.z, 2.4);
    },
  };
}
