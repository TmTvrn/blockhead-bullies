// The Hums. One dome, one ruffled hem, ears like notes on a stave. The ears do
// the acting: they hang on springs, so whatever happens to him, they show it.
import * as T from 'three';
import { BREEDS } from './breeds.js';
import { face } from './face.js';
import { arm, body, tip } from './limbs.js';
import { ARM, EAR, MOOD } from './moods.js';
import { bend } from './soup.js';

const { PI, sin, min, max, round, hypot, exp } = Math;
const SIZE = 1.3;

const root = new T.Matrix4();
const limb = new T.Matrix4();
const spot = new T.Vector3();
const euler = new T.Euler();
const quat = new T.Quaternion();
const size = new T.Vector3();
// An ear, drawn in three: up to the band, the band, and from there to the end.
const curve = new Float32Array(7 * 3);
const BAND = curve.subarray(6, 12);
const END = curve.subarray(9);
const paints = {};
const paint = (hex) => (paints[hex] ||= new T.Color(hex));
const STIFF = [0, 300, 190, 130];
const LOOSE = [0, 15, 11, 9];
const AXES = ['x', 'y', 'z'];
// Faces whose eyes are shut already.
const SHUT = new Set(['hum', 'asleep', 'joy']);

export class Hum {
  constructor(breed = 'la', large = 1) {
    this.breed = breed;
    this.k = BREEDS[breed];
    this.size = SIZE * large;
    this.n = this.k.ears;
    this.at = new Float32Array(this.n * 12);
    this.speed = new Float32Array(this.n * 12);
    this.ears = Array.from({ length: this.n }, (_, e) => this.at.subarray(e * 12, e * 12 + 12));
    this.arm = [...ARM.hum];
    this.last = { x: NaN, y: 0, z: 0 };
    this.fast = { x: 0, y: 0, z: 0 };
    this.jolt = 0;
    this.jump = 0;
    this.mood = 'hum';
    this.phase = (breed.charCodeAt(0) * 7 + breed.length * 3) % 10;
  }

  get tall() {
    return this.k.h * this.size * 1.9;
  }

  // Where point j of ear e wants to be, in the frame of the body.
  aim(e, j, out) {
    const { k } = this;
    const m = MOOD[this.mood][0];
    let pose = EAR[m];
    let side = e ? -1 : 1;
    let wide = 1;
    let up = 0;
    if (k.ears === 1) {
      wide = 0.75;
      side = 1;
      up = 0.1;
    } else if (e === 1 && m === 'curious') pose = EAR.whimper;
    else if (e === 2) {
      pose = EAR[m === 'cower' || m === 'whimper' ? 'whimper' : 'startled'];
      wide = 0.15;
      side = 1;
      up = 0.14;
    }
    const a = pose[0];
    const p = pose[j];
    const x = a[0] + (p[0] - a[0]) * k.ear;
    out.set(side * (wide < 1 ? (x - 0.36) * wide : x) * k.w, (a[1] + up + (p[1] - a[1]) * k.ear) * k.h, (a[2] + (p[2] - a[2]) * k.ear) * k.w);
    return out;
  }

  // o: x, y (his hem), z, yaw, mood, squash, spin, roll, scale, lookX, lookY.
  draw(soup, o, t, dt, far = false) {
    const mood = MOOD[o.mood] ? o.mood : 'hum';
    const [ears, arms, look] = MOOD[mood];
    const step = min(dt, 0.04);
    this.feel(mood, step);
    const scale = this.size * (o.scale ?? 1);
    this.stand(o, scale);
    const cut = this.travel(o, dt);
    this.wear(soup, o, look, t, far);
    this.wave(soup, arms, look, t, cut ? 1 : 1 - exp(-16 * dt), far);
    for (let e = 0; e < this.n; e++) {
      this.swing(e, ears, t, step, scale, cut || dt <= 0);
      this.drawEar(soup, e, scale, far);
    }
  }

  // A wobble after every change of mind and every knock.
  feel(mood, step) {
    if (mood !== this.mood) {
      this.mood = mood;
      this.jump = 2.4;
    }
    this.jump += (-190 * this.jolt - 11 * this.jump) * step;
    this.jolt += this.jump * step;
  }

  stand(o, scale) {
    const flat = max(-0.45, min(0.72, (o.squash || 0) + this.jolt * 0.55));
    const lift = this.k.h * 0.9 * (1 - flat) * scale;
    const wide = scale * (1 + flat * 0.6);
    euler.set(o.spin || 0, o.yaw || 0, o.roll || 0, 'YXZ');
    root.compose(spot.set(o.x, o.y + lift, o.z), quat.setFromEuler(euler), size.set(wide, scale * (1 - flat), wide));
  }

  // How fast he is, a little late. True if he was somewhere else altogether.
  travel(o, dt) {
    const { last, fast } = this;
    const cut = !(hypot(o.x - last.x, o.y - last.y, o.z - last.z) < 3);
    const q = 1 / max(dt, 1e-4);
    for (const c of AXES) {
      fast[c] = cut || dt <= 0 ? 0 : fast[c] + ((o[c] - last[c]) * q - fast[c]) * min(1, dt * 24);
      last[c] = o[c];
    }
    return cut;
  }

  // Far away three faces are enough, and nobody sees him blink.
  wear(soup, o, look, t, far) {
    soup.add(body(this.breed, !far), root);
    if (far) soup.add(face(this.breed, look === 'joy' || look === 'hum' ? look : 'curious', 0, 0, false), root);
    else {
      const shut = !SHUT.has(look) && (t * 0.31 + this.phase) % 1 < 0.036;
      soup.add(face(this.breed, look, round(o.lookX || 0), round(o.lookY || 0), shut), root);
    }
  }

  wave(soup, arms, look, t, near, far) {
    const { k, arm: a } = this;
    const want = ARM[arms];
    for (let i = 0; i < 4; i++) a[i] += (want[i] - a[i]) * near;
    const wag = look === 'joy' ? 0.35 * sin(t * 13 + this.phase) : 0;
    for (let s = -1; s <= 1; s += 2) {
      euler.set(-0.2, 0, s * (a[3] + wag * s), 'XYZ');
      limb.compose(spot.set(s * a[0] * k.w, a[1] * k.h, a[2] * k.w), quat.setFromEuler(euler), size.set(1, 1, 1)).premultiply(root);
      soup.add(arm(this.breed, !far), limb);
    }
  }

  // Every joint of an ear hangs on a spring from where his mood wants it.
  swing(e, ears, t, step, scale, still) {
    const { k, fast, at, speed } = this;
    const run = 1 / (1 + hypot(fast.x, fast.y, fast.z) * 0.12);
    for (let j = 0; j < 4; j++) {
      this.aim(e, j, spot);
      // Content ears sway on his own slow beat.
      if (ears === 'hum' || ears === 'curious' || ears === 'asleep') spot.x += 0.03 * j * k.w * sin(t * 2.6 + this.phase + e);
      else if (ears === 'whimper') spot.x += 0.014 * j * k.w * sin(t * 31 + e * 2);
      else if (ears === 'joy') spot.y += 0.09 * j * k.h * sin(t * 13 + this.phase + e * PI);
      spot.applyMatrix4(root);
      const i = (e * 4 + j) * 3;
      if (still || !j) {
        spot.toArray(at, i);
        speed[i] = speed[i + 1] = speed[i + 2] = 0;
        continue;
      }
      const lag = 0.016 * j * run;
      for (let c = 0; c < 3; c++) {
        const drive = fast[AXES[c]];
        const goal = spot.getComponent(c) - drive * lag;
        let v = speed[i + c];
        v += (STIFF[j] * (goal - at[i + c]) - LOOSE[j] * (v - drive)) * step;
        at[i + c] += v * step;
        speed[i + c] = v;
      }
      // Never longer than an ear can be.
      const l = hypot(at[i] - spot.x, at[i + 1] - spot.y, at[i + 2] - spot.z);
      const most = 0.3 * j * scale * k.w * 1.6;
      if (l > most) for (let c = 0; c < 3; c++) at[i + c] += (spot.getComponent(c) - at[i + c]) * (1 - most / l);
    }
  }

  drawEar(soup, e, scale, far) {
    const { k, at } = this;
    const r = k.w * scale;
    const back = paint(k.back);
    if (far) soup.tube(this.ears[e], 4, r * 0.17, r * 0.1, back, 3);
    else {
      bend(this.ears[e], curve);
      soup.tube(curve, 3, r * 0.17, r * 0.147, back, 6);
      soup.tube(BAND, 2, r * 0.15, r * 0.14, paint(k.tip), 6);
      soup.tube(END, 4, r * 0.135, r * 0.1, back, 6);
    }
    limb.compose(spot.fromArray(at, e * 12 + 9), quat.identity(), size.set(scale, scale, scale));
    soup.add(tip(this.breed, !far), limb);
  }

  // Somebody bumped into him.
  poke(power = 1) {
    this.jump += 3 * power;
  }
}

