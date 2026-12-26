// The two vehicles of the canyon and everything that flies.
//   car, truck: { root, seat, grip, roll(distance), steer(angle), bounce, lean(ax, az), tilt(pitch, roll), lights(power) }
//   sparks(position, direction, amount), dust(position, velocity, amount), streaks(position, direction, strength)
//   star: a Vector3, where the star of Bomb crackles. Keep it up to date, or set it to null for silence.
//   show: true while the moment of the picture is staged here (dust of the wheels, the saw on its rail).
import * as T from 'three';
import { Spring } from '../valley/bullies.js';
import { makeDust, makeSparks, makeStreaks } from './cars-fly.js';
import { makeRacer } from './cars-racer.js';
import { makeTruck } from './cars-truck.js';
import { CAR, TRUCK, ray, road } from './place.js';

const { max, min, PI, sin } = Math;
const between = (a, b, x) => max(a, min(b, x));

// Springs, wheels and places shared by both.
function drive(v, home, { stiff = 11, damp = 0.2, radius = 0.59 } = {}) {
  const pitch = new Spring(stiff, damp),
    roll = new Spring(stiff * 0.9, damp),
    heave = new Spring(stiff * 1.4, damp),
    { bounce, wheels: set, wheel, blur } = v,
    first = new T.Vector3(1e6, 0, 0);
  let turned = 0,
    steered = 0,
    want = 0,
    hum = 0,
    basePitch = 0,
    baseRoll = 0,
    fast = 0,
    gone = 0;
  v.root.position.copy(first);
  Object.assign(v, {
    roll(distance) {
      turned = (turned + distance / radius) % (PI * 2000);
      gone += Math.abs(distance);
    },
    steer(angle) {
      want = angle;
    },
    // Side and forward acceleration, in units per second squared. The body leans out and dives.
    lean(ax, az) {
      roll.to = between(-0.075, 0.075, ax * 0.004);
      pitch.to = between(-0.05, 0.05, -az * 0.0028);
    },
    // A standing lean, on top of the springs.
    tilt(p, r) {
      basePitch = p;
      baseRoll = r;
    },
    knock: (k) => (heave.v -= k),
    step(dt, calm) {
      const h = min(0.02, dt / max(1, Math.ceil(dt / 0.02)));
      for (let t = 0; t < dt - 1e-6; t += h) for (const s of [pitch, roll, heave]) s.step(h);
      steered += (want - steered) * (dt ? 1 - Math.exp(-dt * 14) : 1);
      if (dt) fast += (gone / dt - fast) * min(1, dt * 8);
      gone = 0;
      blur.value = between(0, 1, fast / 7);
      hum += dt * 31;
      const shiver = calm ? 0 : 0.0035 * between(0, 1, fast / 6);
      bounce.rotation.set(basePitch + pitch.x, 0, baseRoll + roll.x);
      bounce.position.y = heave.x * 0.1 + sin(hum) * shiver + sin(hum * 1.7) * shiver * 0.6;
      set.set(turned, steered);
      if (wheel) wheel.rotation.z = -steered * 1.6;
    },
    // Nobody has moved it yet: stand where the picture has it.
    home() {
      if (v.root.position.x !== first.x) return;
      v.root.position.copy(home.at).setY(road(home.at.x, home.at.z));
      v.root.rotation.set(0, home.turn, 0);
    },
  });
  return v;
}

export function makeCars({ calm, mist }) {
  const root = new T.Group(),
    car = drive(makeRacer(mist), CAR),
    truck = drive(makeTruck(mist), TRUCK, { stiff: 9, damp: 0.16, radius: 0.61 }),
    sparks = makeSparks(road),
    dust = makeDust(road),
    streaks = makeStreaks(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    fore = new T.Vector3(),
    aside = new T.Vector3();
  root.name = 'cars';
  root.add(car.root, truck.root, dust.mesh, sparks.mesh, streaks.mesh);
  // Where the blade of the saw bites the rail, and which way the two fans fly.
  const BITE = ray(84, 438, 21.5),
    DOWN = ray(205, 552, 18.2).sub(BITE).multiplyScalar(2.1).add(new T.Vector3(0, 1.7, 0)),
    UP = ray(-25, 318, 21.5).sub(BITE).multiplyScalar(2.2).add(new T.Vector3(0, 1.6, 0)),
    STAR = ray(408, 246, 15.2),
    AWAY = ray(340, 205, 14.9).sub(STAR).multiplyScalar(3.4).add(new T.Vector3(0, 0.6, 0)),
    HORN = ray(715, 470, 8.5),
    TRAIL = ray(520, 395, 9.0).sub(HORN);
  const was = new T.Vector3();
  let few = calm ? 0.35 : 1,
    owed = 0,
    puffs = 0,
    level = 1,
    away = false,
    wrote = null;
  const CRACKLE = { spread: 0.62, life: 0.4, thick: 0.0055, fall: 4 },
    spray = { spread: 0.15, life: 0.75, thick: 0.0062 },
    api = {
      root,
      car,
      truck,
      star: STAR.clone(),
      show: true,
      sparks: (p, dir, amount = 10, o) => sparks.throw(p, dir, Math.ceil(amount * few * level), o),
      dust: (p, v, amount = 1, o) => dust.throw(p, v, max(1, Math.round(amount * few)), o),
      streaks(p, dir, strength) {
        wrote = strength;
        streaks.set(p, dir, strength);
      },
    };
  // Dust from the wheels of `v`, blown back by the wind of the ride.
  function trail(v, spots, speed, o) {
    v.root.updateMatrixWorld();
    fore.set(0, 0, 1).transformDirection(v.root.matrixWorld);
    aside.set(1, 0, 0).transformDirection(v.root.matrixWorld);
    for (const [x, z, out] of spots) {
      v.root.localToWorld(a.set(x, 0.1, z));
      b.copy(fore).multiplyScalar(-speed * (0.7 + 0.5 * Math.random())).addScaledVector(aside, out);
      b.y += 0.35 + 0.5 * Math.random();
      dust.throw(a, b, 1, o);
    }
  }
  function stage(dt) {
    owed += dt * 60 * few * level;
    for (; owed >= 1; owed--) {
      sparks.throw(BITE, DOWN, 13, spray);
      sparks.throw(BITE, UP, 7, { ...spray, spread: 0.24, life: 0.5 });
      if (api.star) sparks.throw(api.star, AWAY, 5, CRACKLE);
    }
    puffs += dt * 26 * few;
    for (; puffs >= 1; puffs--) {
      trail(car, [[-1.35, 0.9, -1.0], [-1.35, -1.6, -1.3], [-1.35, 0.4, -2.6], [-1.4, -1.6, -0.5]], 4.6, { size: 0.50, life: 1.2, dense: 0.66 });
      if (Math.random() < 0.7) trail(truck, [[-1.6, 1.0, -0.4], [1.5, 1.2, 0.5], [-1.6, -0.9, -0.5]], 1.7, { size: 0.5, life: 0.9, dense: 0.7 });
    }
  }
  api.update = (dt, time, still, me) => {
    few = still ? 0.35 : 1;
    car.home();
    truck.home();
    // He has driven off: from here on the dust comes from those who call for it.
    const far = Math.hypot(car.root.position.x - CAR.at.x, car.root.position.z - CAR.at.z);
    if (far > 1.2) away = true;
    else if (away && far < 1e-3) away = false;
    const on = api.show && !away;
    if (on) stage(dt);
    else if (api.show) {
      owed += dt * 60 * few * level;
      for (; owed >= 1; owed--) {
        sparks.throw(BITE, DOWN, 3, spray);
        if (api.star && Math.random() < 0.8) sparks.throw(api.star, AWAY, 1, CRACKLE);
      }
    }
    // Bomb raises dust wherever he drives.
    const { x, z } = truck.root.position,
      pace = dt ? Math.hypot(x - was.x, z - was.z) / dt : 0;
    was.set(x, 0, z);
    if (!on && pace > 0.8 && pace < 30) {
      puffs += dt * 7 * few;
      for (; puffs >= 1; puffs--) trail(truck, [[-1.5, -1.2, -0.3], [1.5, -1.2, 0.3]], 1.4, { size: 0.32, life: 0.7, dense: 0.5 });
    }
    if (wrote === null) streaks.set(HORN, TRAIL, on ? 0.55 : 0);
    car.step(dt, still);
    truck.step(dt, still);
    if (dt) {
      sparks.step(min(dt, 0.05));
      dust.step(min(dt, 0.05));
    }
    streaks.time(still ? 0 : time);
    sparks.draw();
    dust.draw();
  };
  api.quality = (name) => {
    level = { light: 0.5, medium: 1, high: 1.3 }[name] ?? 1;
    sparks.limit({ light: 300, medium: 860, high: 1100 }[name] ?? 860);
    dust.limit({ light: 60, medium: 130, high: 150 }[name] ?? 130);
  };
  api.quality('medium');
  // The still picture must show everything in full flight.
  car.home();
  truck.home();
  for (let i = 0; i < 80; i++) {
    stage(1 / 50);
    sparks.step(1 / 50);
    dust.step(1 / 50);
  }
  car.tilt(0, 0);
  car.steer(0.12);
  truck.steer(0.1);
  car.root.updateMatrixWorld();
  return api;
}
