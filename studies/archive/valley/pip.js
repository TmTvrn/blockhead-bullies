// Him, on his own two feet: the hero of studies/archive/hero with somewhere to go.
import * as T from 'three';
import { makeHero, REST } from '../hero/hero.js';
import { Spring } from './bullies.js';

const { sin, cos, min, max, abs, PI, sign, hypot, atan2 } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const STEP = 1 / 120,
  FAST = 9.5,
  LEAP = 12.6,
  FALL = 27,
  TALL = 3.4;

export function makePip(tex, place, calm) {
  const hero = makeHero(tex),
    root = hero.root;
  // His own parts are too fine for a shadow, so a few plain eggs cast it.
  root.traverse((o) => (o.castShadow = o.name === 'horn'));
  const eggs = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 6);
  eggs.castShadow = true;
  eggs.frustumCulled = false;
  root.add(eggs);
  const blob = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'),
      f = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    f.addColorStop(0, 'rgba(40,8,18,.8)');
    f.addColorStop(0.5, 'rgba(40,8,18,.4)');
    f.addColorStop(1, 'rgba(40,8,18,0)');
    g.fillStyle = f;
    g.fillRect(0, 0, 64, 64);
    const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 2);
    m.frustumCulled = false;
    root.add(m);
    return m;
  })();

  const S = {
    y: new Spring(40, 0.9),
    head: new Spring(21, 0.17),
    hx: new Spring(17, 0.17),
    hz: new Spring(17, 0.17),
    trailX: new Spring(9, 0.35),
    trailY: new Spring(9, 0.35),
    trailZ: new Spring(9, 0.35),
    lean: new Spring(14, 0.6),
    bank: new Spring(12, 0.6),
    stream: new Spring(7, 0.55),
    grip: new Spring(34, 0.8),
    aim: new Spring(24, 0.75),
  };
  const hands = [-1, 1].map((d) => ['x', 'y', 'z'].map((k, i) => new Spring(17, 0.42, i ? REST.hand[i] : REST.hand[0] * d))),
    all = [...Object.values(S), ...hands.flat()];
  const me = { t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, turn: PI, run: 0, step: 0, air: false, late: 0, early: 0, charging: false, wants: false, charge: 0, punch: -1, power: 0, struck: true, flare: 0, blink: 1.6, blinkAt: -1, safe: [0, 0, 0], wet: 0, floor: null, resets: 0 };
  const events = { land: [], step: [], strike: [], splash: [] };
  const say = (n, ...a) => events[n].forEach((f) => f(...a));

  function reset(p = place.start) {
    Object.assign(me, { x: p.x, y: (p.y ?? 0) + 0.02, z: p.z, vx: 0, vy: 0, vz: 0, wet: 0, air: true, safe: [p.x, p.y ?? 0, p.z] });
  }
  const back = () => {
    const [x, , z] = me.safe,
      y = place.stand(x, z, me.safe[1] + 2.5).h;
    Object.assign(me, { x, y: y + 2.4, z, vx: 0, vy: 0, vz: 0, wet: 0, air: true });
    me.resets++;
  };
  function sim(dt, want, others) {
    me.t += dt;
    const t = me.t,
      quiet = calm ? 0.25 : 1;
    // ---- going
    const push = min(1, hypot(want.x, want.z)),
      grab = me.air ? 3.2 : (place.grip ?? 11),
      slow = me.charging ? 0.45 : 1;
    if (me.wet > 0) {
      me.wet += dt;
      me.vx *= 1 - dt * 5;
      me.vz *= 1 - dt * 5;
      me.y = mix(me.y, place.water - 1.3, dt * 4);
      if (me.wet > 0.75) back();
    } else {
      me.vx += (want.x * FAST * (place.fast ?? 1) * slow - me.vx) * min(1, dt * grab);
      me.vz += (want.z * FAST * (place.fast ?? 1) * slow - me.vz) * min(1, dt * grab);
      const nx = me.x + me.vx * dt,
        nz = me.z + me.vz * dt,
        now = place.stand(me.x, me.z, me.y + 0.7).h,
        // What is too high to step on is a wall. Slopes are steps, many of them.
        wall = (x, z) => {
          const p = place.stand(x, z);
          return p.h > me.y + 0.55 && place.stand(x, z, me.y + 0.55).h > now - 9 && p.h < me.y + TALL + 1.5 && p.h > now + 0.4;
        };
      if (!wall(nx, nz)) {
        me.x = nx;
        me.z = nz;
      } else if (!wall(nx, me.z)) {
        me.x = nx;
        me.vz *= 0.8;
      } else if (!wall(me.x, nz)) {
        me.z = nz;
        me.vx *= 0.8;
      } else me.vx = me.vz = 0;
      // Trees, bullies, and the edge of the valley.
      for (const b of [...place.blocks, ...others]) {
        const dx = me.x - b.x,
          dz = me.z - b.z,
          d = hypot(dx, dz) || 1e-3,
          r = b.r + 0.75;
        if (d < r && me.y < b.y && me.y > b.y - (b.tall ?? 30)) {
          me.x += (dx / d) * (r - d);
          me.z += (dz / d) * (r - d);
        }
      }
      const L = place.limit,
        dx = me.x - L.x,
        dz = me.z - L.z,
        d = hypot(dx, dz);
      if (d > L.r) {
        me.x = L.x + (dx / d) * L.r;
        me.z = L.z + (dz / d) * L.r;
      }
      // ---- up and down
      const p = place.stand(me.x, me.z, me.y + 0.7),
        h = p.h;
      me.late = me.air ? me.late + dt : 0;
      me.early = max(0, me.early - dt);
      if (me.early > 0 && me.late < 0.12) {
        me.early = 0;
        me.late = 1;
        me.air = true;
        me.vy = LEAP;
        S.head.v += 4.2 * quiet;
        S.y.v += 3 * quiet;
      }
      if (me.air) {
        me.vy -= FALL * dt * (me.vy > 0 && !want.jump ? 1.7 : 1);
        me.y += me.vy * dt;
        if (me.y <= h && me.vy <= 0) {
          if (p.water) {
            me.wet = 0.01;
            say('splash', me);
          } else {
            const hard = clamp(-me.vy / 14);
            me.y = h;
            me.air = false;
            S.head.v -= 6 * hard * quiet;
            S.y.v -= 6 * hard * quiet;
            S.trailY.v += 5 * hard * quiet;
            hands.forEach((q) => (q[1].v -= 6 * hard * quiet));
            say('land', me, hard);
          }
          me.vy = 0;
        }
      } else if (h < me.y - 0.5) {
        me.air = true;
        me.vy = 0;
        me.late = 0.02;
      } else {
        me.y = h;
        if (p.water) {
          me.wet = 0.01;
          say('splash', me);
        }
        me.floor = p.floor;
        if (p.floor?.safe) me.safe = [me.x, me.y, me.z];
      }
      if (me.y < -30 || !Number.isFinite(me.x + me.y + me.z)) back();
    }
    const speed = hypot(me.vx, me.vz);
    if (push > 0.1 || speed > 2) {
      let d = atan2(push > 0.1 ? want.x : me.vx, push > 0.1 ? want.z : me.vz) - me.turn;
      d = atan2(sin(d), cos(d));
      me.turn += d * min(1, dt * 11);
      S.bank.to = clamp(-d * 0.35, -0.3, 0.3) * clamp(speed / FAST);
    } else S.bank.to = 0;
    me.run += (clamp(speed / FAST) - me.run) * min(1, dt * 12);
    const was = me.step;
    if (!me.air) me.step += dt * (2 + 10.5 * me.run) * (me.run > 0.04 ? 1 : 0);
    if (!me.air && me.run > 0.4 && Math.floor(was / PI) !== Math.floor(me.step / PI)) say('step', me);

    // ---- the punch: hold to wind up, let go to throw
    if (me.wants && me.charge > 0.18) Object.assign(me, { charging: false, wants: false, punch: 0, power: me.charge, struck: false });
    if (me.charging) me.charge = min(1, me.charge + dt / 0.8);
    if (me.punch >= 0) {
      me.punch += dt;
      me.charge = max(0, me.charge - dt * 5);
      if (!me.struck && me.punch > 0.05) {
        me.struck = true;
        say('strike', me);
      }
      if (me.punch > 0.5) me.punch = -1;
    }
    const wind = me.charging ? me.charge : 0,
      throwing = me.punch >= 0 ? ease(0, 0.05, me.punch) * (1 - ease(0.2, 0.46, me.punch)) : 0,
      R = me.run,
      step = me.step,
      up = me.air ? 1 : 0;

    // ---- everything that follows
    S.y.to = -0.06 * wind + R * 0.06 * abs(sin(step)) * (1 - up) + 0.006 * sin(t * 2.4) * quiet;
    S.head.to = -0.1 * wind + 0.014 * sin(t * 2.4 - 0.6) * quiet + (up ? 0.36 * quiet : 0) + 0.06 * R;
    S.stream.to = max(R * 0.95, up ? 0.5 : 0, throwing * 0.55) * (calm ? 0.5 : 1);
    S.grip.to = me.charging || me.punch >= 0 || R > 0.5 ? 1 : 0;
    S.aim.to = me.charging || me.punch >= 0 ? 1 : 0;
    S.lean.to = 0.22 * R - 0.12 * wind + 0.2 * throwing;
    S.hx.to = 0.07 * wind + 0.05 * R * sin(step) + 0.012 * sin(t * 1.3) * quiet;
    S.hz.to = 0.06 * R - 0.14 * wind + 0.2 * throwing;
    for (const [n, d] of [
      [0, -1],
      [1, 1],
    ]) {
      const [x, y, z] = hands[n],
        swing = sin(step + (d > 0 ? PI : 0)) * (up ? 0.3 : 1),
        fly = up ? clamp(me.vy * 0.05, -0.45, 0.35) : 0;
      x.to = d * (REST.hand[0] - 0.02 * R + 0.12 * up);
      y.to = REST.hand[1] + 0.03 * sin(t * 2.4 - 1 - n * 0.5) * quiet + R * (0.1 + 0.12 * abs(swing)) - fly + S.y.x * 0.5;
      z.to = REST.hand[2] + R * 0.7 * swing;
      if (d > 0 && (wind || throwing)) {
        x.to = mix(x.to, 1.18, wind) - throwing * 0.75;
        y.to = mix(y.to, 1.45, max(wind, throwing));
        z.to = mix(z.to, -0.95, wind) + throwing * (1.7 + 1.5 * me.power);
      }
      if (d < 0 && wind) {
        y.to += 0.35 * wind;
        z.to += 0.55 * wind;
        x.to += 0.25 * wind;
      }
    }
    S.trailX.to = -0.1 * S.hx.v - 1.2 * S.bank.x;
    S.trailZ.to = -0.2 * R - 0.1 * S.hz.v + 0.25 * wind - 0.9 * throwing;
    S.trailY.to = up ? clamp(-me.vy * 0.055, -0.55, 0.6) : -0.05 * S.head.v;
    me.flare += (max(R * 0.6, wind, throwing, up * 0.5) - me.flare) * min(1, dt * 8);
    for (const s of all) s.step(dt);
    S.head.x = clamp(S.head.x, -0.25, 0.75);
    if (t > me.blink) {
      me.blinkAt = t;
      me.blink = t + 1.8 + Math.random() * 3.4;
    }
  }

  const m4 = new T.Matrix4(),
    egg = (i, o, x, y, z, a, b, c) => {
      o.updateMatrix();
      eggs.setMatrixAt(i, m4.makeScale(a, b, c).setPosition(x, y, z).premultiply(o.matrix));
    };
  function pose(camera) {
    const t = me.t,
      R = me.run * (me.air ? 0.5 : 1),
      step = me.step,
      y = S.y.x;
    root.position.set(me.x, me.y, me.z);
    root.rotation.set(0, me.turn, S.bank.x);
    hero.body.position.set(0, REST.bowl + y, 0);
    hero.body.rotation.set(S.lean.x * 0.6, 0, R * 0.05 * sin(step));
    hero.head.position.set(S.hx.x * 0.9, REST.bowl + y + 1.29 + S.head.x, S.hz.x * 0.9 + S.lean.x * 0.55);
    hero.head.rotation.set(S.lean.x * 0.5 + S.hz.x * 0.8, 0, -S.hx.x * 0.8);
    hero.hands.forEach(({ g, close, d }, n) => {
      const [hx, hy, hz] = hands[n],
        aim = clamp(S.aim.x, -0.1, 1.1) * (d > 0 ? 1 : 0.8),
        swing = 1 - clamp(aim);
      g.position.set(hx.x, hy.x, hz.x);
      close(S.grip.x);
      g.rotation.set(-PI * 0.5 * aim + swing * (clamp(-hz.v * 0.05, -0.7, 0.7) - R * 0.45), 0, swing * (clamp(-hx.v * 0.05, -0.4, 0.4) + d * clamp(-hy.v * 0.05, -0.5, 0.5)) - d * 0.35 * clamp(aim));
      g.scale.setScalar(d > 0 ? 1 + 0.35 * me.charge + (me.punch >= 0 ? 0.75 * me.power * ease(0, 0.06, me.punch) * (1 - ease(0.25, 0.5, me.punch)) : 0) : 1);
      egg(2 + n, g, 0, 0, 0, 0.38, 0.38, 0.32);
    });
    hero.boots.forEach((b, n) => {
      const d = n ? 1 : -1,
        p = step + (n ? 0 : PI),
        lift = max(0, sin(p)) * R,
        dangle = me.air ? 1 : 0;
      b.position.set(d * REST.foot[0] * (1 - 0.12 * R), lift * 0.46 + dangle * (0.12 + 0.1 * n), REST.foot[2] - cos(p) * 0.62 * R - dangle * 0.12 * (n ? 1 : -1.6));
      // The back foot peels off and shows its sole.
      b.rotation.set(dangle * 0.45 + R * (cos(p) > 0 ? 1.15 * ease(0, 0.75, sin(p) * 0.6 + cos(p) * 0.55) : -0.35 * max(0, sin(p))), d * 0.1, 0);
      if (cos(p) > 0) b.position.y += 0.34 * max(0, sin(b.rotation.x)) * R;
      egg(4 + n, b, -0.03 * d, 0.36, 0.05, 0.4, 0.33, 0.48);
      const s = max(0.25, 1 - b.position.y * 0.5);
      m4.makeScale(1.3 * s, 1, 1.5 * s).setPosition(b.position.x, 0.02 + n * 0.003 + place.stand(me.x, me.z, me.y + 0.7).h - me.y, b.position.z + 0.03);
      blob.setMatrixAt(n, m4);
    });
    egg(0, hero.head, 0, 0, 0, 0.94, 0.86, 0.92);
    egg(1, hero.body, 0, -0.2, 0, 0.5, 0.36, 0.5);
    eggs.instanceMatrix.needsUpdate = blob.instanceMatrix.needsUpdate = true;
    const high = me.y - place.stand(me.x, me.z, me.y + 0.7).h;
    blob.material.opacity = 0.7 * clamp(1 - high * 0.3, 0.1, 1);
    blob.visible = me.wet === 0;
    const quiet = calm ? 0.12 : 1,
      side = (s) => {
        const w = sin((t - s * 0.42) * 1.25 + PI / 2);
        return sign(w) * abs(w) ** 0.7;
      },
      A = (0.055 + 0.075 * me.flare) * quiet,
      fast = 5.2 + 4 * me.flare,
      still = me.still;
    hero.bendHorn(
      still ? () => 1 : calm ? (s) => 1 - 0.12 * s * (1 + sin(t * 0.8)) : side,
      (s) => {
        const e = s * s;
        return [A * s * sin(t * fast - s * 7) + S.trailX.x * e, S.trailY.x * e * 0.9 + 0.02 * e * sin(t * 3.1) * quiet, A * 0.6 * s * cos(t * fast * 0.83 - s * 6) + S.trailZ.x * e];
      },
      me.flare,
      clamp(S.stream.x, 0, 1.15),
    );
    hero.U.time.value = calm ? 0 : t;
    hero.U.charge.value = max(me.charge * (me.charging ? 1 : 0.8), 0);
    hero.U.flare.value = me.flare + 0.12 * sin(t * 6.1) * sin(t * 3.7) * quiet;
    const b = me.blinkAt < 0 ? 0 : clamp(1 - abs(t - me.blinkAt - 0.07) / 0.07);
    hero.lid.value.set(1.2 - 1.95 * b - 0.4 * me.charge * (me.charging ? 1 : 0), -1.2 + 0.72 * b);
    hero.gaze.value.set(0.05 * sin(t * 0.7) * quiet, 0);
    hero.smile.value = 1 + 0.12 * me.flare;
    hero.wind();
    hero.glints(camera);
  }
  reset();
  return {
    root,
    hero,
    me,
    S,
    events,
    pose,
    reset,
    jump: () => (me.early = 0.14),
    hold: () => me.punch < 0 && !me.charging && Object.assign(me, { charging: true, charge: 0, wants: false }),
    loose: () => me.charging && (me.wants = true),
    update(dt, want, others) {
      for (let left = min(dt, 0.1); left > 1e-6; left -= STEP) sim(min(STEP, left), want, others);
    },
  };
}
