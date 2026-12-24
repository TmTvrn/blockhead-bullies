// Sky and light, gliding from one act to the next as Pip walks across.
//
// `lights.now` says what the light is doing this frame, for anybody whose own
// work has to match it: { look, sun, sky, ground, rim, mist, cloud } as colours
// you must not write to, sunI and skyI as strengths, `dusk` 0 to 1 and `glow`,
// how strongly a furnace lights things from below. `near` and `far` are metres:
// where the mist begins, and where it has swallowed everything.
import * as T from 'three';
import { ease } from '../../core/math.js';
import { AIR, lookOf } from './script.js';

const { PI, abs, cos, floor, sin, min, max } = Math;
const INKS = ['sun', 'sky', 'ground', 'rim', 'mist', 'cloud'];
// Radii of the rings round the sun, in degrees.
const RINGS = [6.5, 13, 21, 31, 44, 62, 180];
const FAR = 780;
// The next act's light starts this many metres before its first step.
const GLIDE = 34;
const GLOW = { works: 1, keep: 0.7 };

const ready = {};
const inkOf = (look) => {
  if (!ready[look]) {
    const a = AIR[look];
    ready[look] = { sunI: a.sunI, skyI: a.skyI, dusk: look === 'keep' ? 1 : 0, glow: GLOW[look] || 0, near: a.haze[0], far: a.haze[1], rings: a.rings.map((c) => new T.Color(c)) };
    for (const k of INKS) ready[look][k] = new T.Color(a[k]);
  }
  return ready[look];
};

function mixNow(now, from, to, k) {
  const a = inkOf(from);
  const b = inkOf(to);
  now.look = k < 0.5 ? from : to;
  for (const n of INKS) now[n].lerpColors(a[n], b[n], k);
  for (const n of ['sunI', 'skyI', 'dusk', 'glow', 'near', 'far']) now[n] = a[n] + (b[n] - a[n]) * k;
  now.rings.forEach((c, i) => c.lerpColors(a.rings[i], b.rings[i], k));
  return now;
}
export function makeNow(look = 'meadow') {
  const now = { rings: RINGS.map(() => new T.Color()) };
  for (const k of INKS) now[k] = new T.Color();
  return mixNow(now, look, look, 0);
}

// Rings of light, one inside the other, on a dome that travels along.
function makeDome(bearing) {
  const axis = new T.Vector3(...bearing).normalize();
  const side = new T.Vector3(0, 1, 0).cross(axis).normalize();
  const up = axis.clone().cross(side);
  const at = [];
  const ring = [];
  const N = 56;
  const spot = (deg, j) => {
    const r = deg * PI / 180;
    const a = j * 2 * PI / N;
    return new T.Vector3().addScaledVector(axis, cos(r)).addScaledVector(side, sin(r) * cos(a)).addScaledVector(up, sin(r) * sin(a)).multiplyScalar(FAR).toArray();
  };
  RINGS.forEach((deg, i) => {
    // The widest ring is most of the sky, so it is built in slices.
    for (let a = i ? RINGS[i - 1] : 0; a < deg; a += 30) {
      const b = min(deg, a + 30);
      for (let j = 0; j < N; j++) for (const q of [[a, j], [b, j], [b, j + 1], [a, j], [b, j + 1], [a, j + 1]]) {
        at.push(...spot(...q));
        ring.push(i);
      }
    }
  });
  const shape = new T.BufferGeometry();
  shape.setAttribute('position', new T.Float32BufferAttribute(at, 3));
  shape.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(at.length), 3));
  const mesh = new T.Mesh(shape, new T.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false, depthTest: false, side: T.DoubleSide }));
  mesh.name = 'sky';
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return {
    mesh,
    ink(rings) {
      const { color } = shape.attributes;
      // Written out, not toArray: that copies every number on the way, for thousands of corners.
      const to = color.array;
      for (let n = 0; n < ring.length; n++) {
        const c = rings[ring[n]];
        to[n * 3] = c.r;
        to[n * 3 + 1] = c.g;
        to[n * 3 + 2] = c.b;
      }
      color.needsUpdate = true;
    },
  };
}

export function makeAir({ scene, course, lights, bearing = [-0.5, 0.42, -0.76] }) {
  const { now } = lights;
  const looks = course.acts.map((_, i) => lookOf(course, i));
  const last = looks.length - 1;
  const dome = makeDome(bearing);
  scene.fog = new T.Fog(0xffffff);
  scene.background = new T.Color();
  // A mix of two looks: from, to, and how far along.
  const mixed = { look: 0, to: 0, k: 0 };
  let drawn = '';
  const show = () => {
    const key = `${mixed.look},${mixed.to},${mixed.k.toFixed(3)}`;
    if (key === drawn) return;
    drawn = key;
    mixNow(now, looks[mixed.look], looks[mixed.to], mixed.k);
    lights.wear(now);
    scene.fog.color.copy(now.mist);
    scene.background.copy(now.mist);
    Object.assign(scene.fog, { near: now.near, far: now.far });
    dome.ink(now.rings);
  };
  // Along a route the last steps before the next act count in, so the light
  // changes with every one of them. Elsewhere it simply takes its time.
  const want = ({ act, rail, camera }) => {
    const next = course.acts[act + 1];
    if (!rail || !next) return act;
    return act + ease(max(0, min(1, 1 - (rail.at[next.at] - camera.spot.s) / GLIDE)));
  };
  show();
  return {
    root: dome.mesh,
    bind(stage) {
      const w = want(stage);
      mixed.look = floor(w);
      mixed.to = min(last, mixed.look + 1);
      mixed.k = w - mixed.look;
      show();
    },
    update(stage, dt) {
      const w = want(stage);
      const near = floor(w);
      const rest = w - near;
      if (mixed.look === near && (mixed.to === near + 1 || rest === 0)) {
        const d = rest - mixed.k;
        mixed.k += abs(d) < 1e-3 ? d : d * min(1, dt * 1.4);
      } else if (mixed.to === near) {
        mixed.k = min(1, mixed.k + dt * 0.6);
        if (mixed.k === 1) Object.assign(mixed, { look: near, to: min(last, near + 1), k: 0 });
      } else if (mixed.k < 0.5) Object.assign(mixed, { to: near, k: 0 });
      else Object.assign(mixed, { look: mixed.to, to: near, k: 0 });
      show();
    },
    frame(camera) {
      dome.mesh.position.copy(camera.position);
    },
  };
}
