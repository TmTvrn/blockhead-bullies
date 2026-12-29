// What one little sponge fellow does in this picture. mood(p) picks the one thing that holds him and fills in his pose.
//   p = { i, f: the friend, me: his looks, s: what is remembered of him, rank: 0 = the newest of those who are free, golden, age: seconds since he
//         was freed, T: his own clock, late: the last one of the row, near: how far the hero is, dt, t,   and the pose: }
//   x y z yaw   jump above the ground   sway sideways, lean forwards, spin   size, grow 0..1 (a bead becomes somebody), sq squashed, duck
//   wave, up = arms   punch   legs = runs   glee, joy = laughs with shut eyes, scared, blink   face: null = as he stood, HERO, or an angle
//   snap: he is carried, so nothing swings
import { FOLLOW } from './group.js';

const { sin, cos, PI, hypot, min, max, abs, atan2, exp, floor } = Math;
export const HERO = 'hero';
const clamp = (x, a, b) => min(b, max(a, x));
const ease = (u) => u * u * (3 - 2 * u);

// How somebody stands who does nothing.
export const still = {
  jump: 0,
  sway: 0,
  wave: 0,
  legs: 0,
  glee: 0,
  sq: 0,
  up: 0,
  spin: 0,
  duck: 0,
  face: null,
  joy: false,
  scared: 0,
  punch: 0,
  lean: 0,
  snap: false,
  grow: 1,
};

// headTop(): the top of the hero's head in the world, null before there is one
export function makeMoods(ctx, { folk, group, trail, places, headTop }) {
  const { L, calm } = ctx,
    { order } = folk,
    h = L.me,
    cam = ctx.camera.position,
    spot = { x: 0, y: 0, z: 0 };
  const stand = (p, x, y, z) => {
    p.s.x = p.x = x;
    p.s.y = p.y = y;
    p.s.z = p.z = z;
  };
  const stay = (p) => {
    p.x = p.s.x;
    p.y = p.s.y;
    p.z = p.s.z;
  };
  // Where he jumps off from, as long as `ready`.
  const leave = (s, ready) => {
    if (!ready) return;
    s.fx = s.x;
    s.fy = s.y;
    s.fz = s.z;
  };

  // ---- not free yet
  function captive(p) {
    const seen = p.near < 14;
    p.wave = seen ? 1 : 0;
    p.sway = 0.08 * sin(p.T * 3);
    p.jump = seen ? 0.12 * abs(sin(p.T * 6)) : 0;
    p.face = p.near < 16 ? HERO : null;
    p.scared = seen ? 0.5 : 0.25;
  }
  // Bounces from one side of his jar to the other.
  function inJar(p) {
    const { f, s, near } = p,
      seen = near < 9,
      u = p.T * (seen ? 1.5 : 0.8),
      side = abs((((u % 2) + 2) % 2) - 1) * 2 - 1,
      hit = max(0, abs(side) - 0.82) / 0.18;
    p.x += cos(f.yaw) * side * 0.2;
    p.z -= sin(f.yaw) * side * 0.2;
    p.jump = 0.26 * abs(sin(u * PI));
    p.sq = hit * 0.35;
    p.glee = seen ? 0.7 : 0.1;
    p.face = near < 12 ? HERO : null;
    p.sway = -side * 0.18;
    p.size = min(p.size, 0.95);
    if (hit > 0.5 && !s.hit && seen) ctx.sound?.play?.('tink', p.x, p.y, p.z, 0.35);
    s.hit = hit > 0.5;
    p.wave = seen ? 0.6 : 0;
  }
  // Nobody is near: everybody has a habit of his own. c: 0 to 1 in nine seconds
  const HABITS = [
    (p, c) => {
      p.wave = c < 0.35 ? 1 : 0;
      p.face = p.near < 20 ? HERO : null;
    },
    (p, c) => {
      p.duck = c < 0.6 ? 0.55 : 0;
    },
    (p, c) => {
      p.jump = c < 0.3 ? 0.4 * abs(sin(c * 10 * PI)) : 0;
    },
    (p, c) => {
      p.blink = c < 0.75 ? 1 : 0;
      p.sway = 0.1 * sin(p.T * 0.9);
      p.sq = 0.06 * sin(p.T * 1.8);
    },
    (p) => {
      p.sway = 0.22 * sin(p.T * 4);
      p.jump = 0.07 * abs(sin(p.T * 4));
      p.wave = 0.3 + 0.3 * sin(p.T * 4);
    },
    (p) => {
      p.s.yaw = p.f.yaw + 0.8 * sin(p.T * 0.7);
    },
  ];
  function waits(p) {
    const { f, s, me } = p;
    if (f.hop) {
      p.up = 1;
      p.glee = 1;
    } else if (f.captive) captive(p);
    else if (f.jar) inJar(p);
    else if (p.near < 4.5 && abs(h.y - f.y) < 4) {
      p.glee = 1;
      p.wave = 1;
      p.up = 0.5;
      p.jump = 0.35 * abs(sin(p.T * 7));
      p.face = HERO;
    } else {
      HABITS[me.habit](p, (p.T % 9) / 9);
      if (p.face === null && me.habit !== 5) p.yaw = f.yaw;
    }
    if (p.i === group.caller && group.called < 0.7) {
      p.jump += 0.3 * abs(sin((group.called / 0.7) * 2 * PI));
      p.glee = max(p.glee, 0.8);
      p.duck = 0;
      p.blink = 0;
    }
    stand(p, p.x, p.y, p.z);
    s.show = 1;
    s.back = 0;
    s.off = 9;
  }

  // ---- at the goal
  // Where the crowd stands: round him before the open door, faces to us. Two rows, whoever is left on their heads, nobody in front of him,
  // all of it within the last picture (about 4 m to each side). Returns where they look.
  function crowdAt(j, out) {
    const b = L.band ?? { x: -19.2, y: 28.6, z: 2, yaw: PI / 2 },
      up = j >= 12 ? 1 + floor((j - 12) / 6) : 0,
      back = j < 6 || up,
      k = up ? (j - 12) % 6 : back ? j : j - 6,
      d = k % 2 ? 1 : -1,
      r = back ? 1.0 + (k >> 1) * 0.86 : 1.42 + (k >> 1) * 0.82,
      f = back ? -0.75 + 0.12 * (k >> 1) : 0.45 + 0.16 * (k >> 1);
    out.x = b.x + sin(b.yaw) * f + cos(b.yaw) * d * r;
    out.z = b.z + cos(b.yaw) * f - sin(b.yaw) * d * r;
    out.y = b.y + up * 0.8;
    return b.yaw;
  }
  function celebrates(p) {
    const { s, T, rank, dt } = p,
      claps = (T * 0.22 + rank * 0.13) % 1 < 0.55,
      k = 1 - exp(-dt * 6);
    p.yaw = p.face = crowdAt(rank, spot);
    s.x += (spot.x - s.x) * k;
    s.z += (spot.z - s.z) * k;
    if (hypot(spot.x - s.x, spot.z - s.z) > 9 || !dt) {
      s.x = spot.x;
      s.z = spot.z;
    }
    stand(p, s.x, spot.y, s.z);
    p.jump = claps ? 0.05 * abs(sin(T * 10)) : 0.42 * abs(sin(T * 6.4));
    if (claps) p.punch = 0.62 + 0.38 * sin(T * 20);
    else p.up = 1;
    if (p.i === group.popper && group.pops < 0.9) {
      p.jump = 1.1 * sin((group.pops / 0.9) * PI);
      p.up = 1;
      p.punch = 0;
    }
    p.sway = 0.1 * sin(T * 4.6);
    p.size *= 0.86;
    p.glee = 1;
    p.joy = (T * 0.35) % 1 > 0.4;
    s.show = min(1, s.show + dt * 2);
  }

  // ---- just freed
  const bounce = (age, from, long, high) => high * sin(((age - from) / long) * PI);
  // A big bead falls, bounces twice, and is somebody.
  function falls(p) {
    const { s, f, age } = p;
    p.x = s.x;
    p.z = s.z;
    p.y = f.y;
    const drop = age < 0.42 ? 1 - (age / 0.42) ** 2 : 0;
    let up = 0;
    if (age >= 0.42 && age < 0.92) up = bounce(age, 0.42, 0.5, 1.1);
    else if (age >= 0.92 && age < 1.22) up = bounce(age, 0.92, 0.3, 0.35);
    p.jump = 7 * drop + up;
    p.spin = age < 1.22 && !calm ? age * 9 : 0;
    p.grow = clamp((age - 1.15) * 6, 0, 1);
    p.glee = 1;
    p.up = age > 1.3 ? 1 : 0;
    p.face = HERO;
    p.sq = age > 1.15 && age < 1.3 ? 0.3 : 0;
    if (age <= 0.42 || s.bang) return;
    s.bang = true;
    ctx.effects?.stars?.({ x: p.x, y: p.y + 0.3, z: p.z }, 14, 3, '#ffd45c', 0.3, 1.2);
    ctx.effects?.paper?.({ x: p.x, y: p.y + 0.6, z: p.z }, 12, 2.4, 5);
  }
  function rejoices(p) {
    const u = p.age / 1.7;
    p.jump = 1.15 * abs(sin(u * 2 * PI)) * (1 - u * 0.35);
    p.spin = u < 0.5 && !calm ? u * 4 * PI : 0;
    p.glee = 1;
    p.up = 1;
    p.x = p.s.x;
    p.z = p.s.z;
    p.y = p.f.y;
    p.face = u > 0.5 ? HERO : null;
  }

  // ---- on the way with him
  // Up on his head he holds on to the horn and looks where we go.
  function rides(p, top) {
    const { s, T, dt } = p,
      { hop } = group,
      u = ease(hop),
      yaw = h.yaw ?? 0;
    leave(s, hop === 0 || hop <= dt * 2.7);
    stand(
      p,
      s.fx + (top.x - sin(yaw) * 0.2 - s.fx) * u,
      s.fy + (top.y + 0.34 - s.fy) * u + 1.3 * sin(u * PI),
      s.fz + (top.z - cos(yaw) * 0.2 - s.fz) * u,
    );
    const fast = min(1, h.speed / 8);
    p.size = p.me.size * (1 - 0.42 * u);
    p.face = yaw;
    p.sway = 0.05 * sin(T * 5) + 0.12 * sin(T * 3) * (1 - fast);
    p.lean = -0.22 * fast;
    p.up = L.s.hero.state !== 'ground' ? 1 : 0;
    p.wave = fast < 0.2 && T % 4 < 1.6 ? 1 : 0;
    p.glee = p.up ? 1 : 0.75;
    p.joy = !p.up && (T * 0.3) % 1 > 0.6;
    p.snap = true;
    s.show = 1;
    s.back = 0;
  }
  // The tower: the first below, everyone else climbs on.
  function climbs(p) {
    const { s, rank, T } = p,
      at = group.spot,
      u = clamp((group.stack - rank * 0.42) / 0.4, 0, 1),
      e = ease(u),
      here = group.high,
      last = rank === min(FOLLOW, order.length) - 1,
      w = 0.045 * rank * sin(p.t * 1.9) * (calm ? 0.3 : 1);
    p.size *= 0.8 - 0.05 * rank;
    group.high += p.body.top * p.size * 0.92;
    leave(s, u <= 0);
    stand(
      p,
      s.fx + (at.x + w - s.fx) * e,
      s.fy + (at.y + here - s.fy) * e + (u > 0 && u < 1 ? 0.9 * sin(u * PI) : 0),
      s.fz + (at.z - s.fz) * e,
    );
    p.sway = -w * 1.4;
    p.up = last && u >= 1 ? 1 : 0;
    p.glee = last ? 1 : 0.5;
    p.joy = last && (T * 0.4) % 1 > 0.5;
    if (!last && u >= 1) {
      p.duck = 0.12;
      p.scared = rank === 0 ? 0.3 : 0;
    }
    p.face = atan2(cam.x - p.x, cam.z - p.z);
    p.snap = true;
    s.show = 1;
    s.back = 2 + rank * 2;
  }

  // His place in the row: a footstep of the hero, a little beside it. Leaves it in spot, says whether he is in the air there.
  function placeInRow(p) {
    const { s, rank, late, dt, T } = p,
      want = 4 + rank * 3.2 + (late ? 6 + 4 * sin(T * 0.7) : 0);
    s.back += (want - s.back) * (1 - exp(-dt * (late ? 1.1 : 2.2)));
    const step = trail.at(s.back);
    let { y, air } = step;
    if (!air && !calm) {
      const ground = places.floor(step.x, step.z, step.y + 1.4, 0.05)?.y;
      if (ground === undefined || ground < step.y - 2.2) {
        s.back = max(1.2, s.back - dt * 30);
        air = true;
      } else y = ground;
    }
    if (trail.count < 3) y = h.y;
    let dx = 0.35 * sin(rank * 2.4 + 1),
      dz = 0.35 * cos(rank * 2.4 + 1);
    // No footsteps yet (he has just come back): they stand to both sides of him as we see him, where there is floor.
    const lack = clamp((want - trail.count + 1) / 5, 0, 1);
    if (lack > 0) {
      const a = atan2(cam.x - h.x, cam.z - h.z) + (rank % 2 ? 1 : -1) * (1.4 + 0.5 * (rank >> 1)),
        r = 1.5 * lack,
        g = places.floor(h.x + sin(a) * r, h.z + cos(a) * r, h.y + 1);
      if (g && abs(g.y - h.y) < 0.4) {
        dx += (sin(a) * 1.5 - dx) * lack;
        dz += (cos(a) * 1.5 - dz) * lack;
      }
    }
    spot.far = hypot(step.x - s.x, step.z - s.z);
    const out = places.aside(step.x + dx, step.z + dz, y, s, rank);
    spot.x = out.x;
    spot.z = out.z;
    spot.y = air ? y : out.y;
    spot.low = out.low;
    return air;
  }
  function follows(p) {
    const { s, rank, dt, T } = p,
      down = group.tumble < 0.6, // the tower has just come down: they roll
      ox = s.x,
      oz = s.z,
      air = placeInRow(p),
      k = 1 - exp(-dt * (spot.far > 6 ? 30 : down ? 4 : 13));
    s.low = (s.low ?? 0) + ((spot.low ? 1 : 0) - (s.low ?? 0)) * (1 - exp(-dt * 8));
    p.size *= 1 - 0.45 * s.low;
    s.x += (spot.x - s.x) * k;
    s.z += (spot.z - s.z) * k;
    s.y += (spot.y - s.y) * (1 - exp(-dt * (down ? 9 : 18)));
    s.v += ((dt ? hypot(s.x - ox, s.z - oz) / dt : 0) - s.v) * min(1, dt * 10);
    s.off = (s.off ?? 9) + dt;
    s.show = min(1, s.show + dt * 3);
    stay(p);
    p.legs = min(1, s.v / 3);
    p.up = air ? 1 : 0;
    p.glee = 0.6 + 0.4 * p.up;
    if (s.v > 0.6 && dt) p.face = atan2(s.x - ox, s.z - oz);
    else {
      p.face = HERO;
      p.jump = T % 5 < 0.7 ? 0.3 * abs(sin(((T % 5) / 0.7) * PI)) : 0;
    }
    if (p.legs > 0.3 && !air) p.jump = 0.13 * abs(sin(T * 11 + rank));
    if (s.off < 0.5) p.jump += 1.2 * sin((s.off / 0.5) * PI);
    if (group.tumble < 0.8 && !calm) {
      p.spin = group.tumble * 8 * (rank % 2 ? 1 : -1);
      p.lean = 0.5 * sin(group.tumble * 9 + rank);
      p.glee = 1;
    }
    if (p.late && !air) stumbles(p);
    copies(p);
  }
  // The last one: over his own boots, flat on his nose, up again.
  function stumbles(p) {
    const { s } = p,
      c = p.T % 7;
    if (c < 1.1 && (p.legs > 0.3 || s.down)) {
      s.down = c < 1.05;
      p.lean = 1.45 * min(1, c / 0.18) * min(1, max(0, (1.1 - c) / 0.25));
      p.scared = c < 0.2 ? 1 : 0;
      p.blink = c > 0.2 && c < 0.8 ? 1 : 0;
      p.legs = 0;
      p.jump = c < 0.2 ? 0.25 : 0;
      p.glee = 0.2;
      if (c > 0.16 && !s.bump) {
        s.bump = true;
        ctx.sound?.play?.('squeak', p.x, p.y, p.z, 0.35, 0.9);
      }
      return;
    }
    s.down = false;
    s.bump = false;
    if (p.legs > 0.3) {
      p.up = 1;
      p.scared = 0.4;
    }
  }
  // They do what the hero does, one after the other.
  function copies(p) {
    const { box, clap, cheer, fright } = group,
      d = 0.1 * (p.rank + 1);
    if (box > d && box < d + 0.28) {
      p.punch = sin(((box - d) / 0.28) * PI);
      p.jump += 0.14 * p.punch;
    }
    if (clap > d && clap < d + 0.3) {
      p.punch = 0.8;
      p.glee = 1;
    }
    if (cheer < 2.2) {
      p.up = 1;
      p.glee = 1;
      p.joy = true;
      p.jump += 0.55 * abs(sin(max(0, cheer - p.rank * 0.08) * 7));
    } else if (fright < 1.1) {
      p.up = 1;
      p.scared = 1;
    }
  }

  // ---- who does not run along
  function onTheRim(p) {
    const { i, s, T } = p,
      { line } = L.chute,
      q = 6 + ((i * 11) % (line.length - 12)),
      a = line[q],
      b = line[q + 1],
      l = hypot(b[0] - a[0], b[2] - a[2]) || 1,
      out = ((L.chute.wide ?? 4.6) / 2 + 0.55) * (i % 2 ? 1 : -1);
    stand(p, a[0] + ((b[2] - a[2]) / l) * out, a[1] + 1.45, a[2] - ((b[0] - a[0]) / l) * out);
    p.jump = 0.5 * abs(sin(T * 6));
    p.up = 1;
    p.glee = 1;
    p.joy = (T * 0.4) % 1 > 0.5;
    p.face = HERO;
    s.show = min(1, s.show + p.dt * 3);
  }
  function leaves(p) {
    p.s.show = max(0, p.s.show - p.dt * 2.5);
    stay(p);
    p.wave = 1;
    p.glee = 1;
    p.jump = 0.4 * abs(sin(p.T * 7));
  }

  // The first that holds.
  return function mood(p) {
    const { f, s, T, rank, age } = p;
    Object.assign(p, still, { x: f.x, y: f.y, z: f.z, yaw: s.yaw, size: p.me.size });
    p.blink = (T * 0.31) % 1 > 0.965 || (T * 0.31 + 0.07) % 1 > 0.985 ? 1 : 0;
    const runs = rank < FOLLOW,
      top = p.i === group.ride ? headTop() : null;
    if (!f.free) waits(p);
    else if (L.won) celebrates(p);
    else if (p.golden && age < 1.9) falls(p);
    else if (age < 1.7) rejoices(p);
    else if (top) rides(p, top);
    else if (runs && group.stack >= 0 && group.spot) climbs(p);
    else if (runs && !(L.flags.chute && h.y < 34)) follows(p);
    else if (L.flags.chute && L.chute) onTheRim(p);
    else leaves(p);
  };
}
