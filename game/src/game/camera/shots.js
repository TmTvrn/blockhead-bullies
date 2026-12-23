// Ways of looking at Pip while he is busy. None of these takes his hands off
// the buttons: he plays on, somebody else holds the camera.
import { clamp01, ease, mix, wrapAngle } from '../../core/math.js';

const { sin, cos, tan, hypot, atan, atan2, exp, max, min, PI } = Math;
const body = ({ hero: h }) => [h.x, h.y + 0.75, h.z];

// Whatever it reads, without its every twitch.
const steady = (rate, read) => {
  let at = null;
  return (c, u) => {
    const to = read(c, u);
    if (!at) at = [...to];
    else {
      const k = 1 - exp(-rate * c.dt);
      for (let i = 0; i < 3; i++) at[i] += (to[i] - at[i]) * k;
    }
    return at;
  };
};

// Which way he is going, turning no faster than a person with a camera could.
const heading = (rate = 3.4) => {
  let yaw = null;
  return ({ hero: h, dt }) => {
    const to = hypot(h.vx, h.vz) > 1.5 ? atan2(h.vx, h.vz) : h.yaw;
    if (yaw === null) yaw = to;
    yaw += wrapAngle(to - yaw) * (1 - exp(-rate * dt));
    return yaw;
  };
};

// Turns a camera at `eye` so that `who` stands at `put` in the picture: [0, 0]
// is the middle, [1, 1] the corner at the top right.
export const framed = (eye, who, [px, py], fov = 46, aspect = 16 / 9) => {
  const x = who[0] - eye[0], y = who[1] - eye[1], z = who[2] - eye[2];
  const t = tan((fov * PI) / 360);
  const flat = hypot(x, z);
  const yaw = atan2(x, z) + atan(px * t * min(aspect, 1.78));
  const pitch = atan2(y, flat) - atan(py * t);
  const d = max(1, hypot(flat, y));
  return [eye[0] + sin(yaw) * cos(pitch) * d, eye[1] + sin(pitch) * d, eye[2] + cos(yaw) * cos(pitch) * d];
};

const live = (shot) => ({ hold: false, fov: 46, ...shot });

// ---- Who a picture is about ---------------------------------------------------

export const head = ({ hero: h }) => [h.x, h.y + 1.05, h.z];

export const foe = (kind, up = 1) => {
  let o = null;
  return ({ stage }) => {
    o ||= stage.foes.find((f) => f.kind === kind);
    return [o.x, o.y + up, o.z];
  };
};

export const scene = (kind, up = 1) => ({ stage }) => {
  const s = stage.course.scenes.find((o) => o.kind === kind);
  return [s.x, s.y + up, s.z];
};

// ---- Ways of looking ------------------------------------------------------------

// A camera put up next to somebody, or at a place, that looks at somebody else.
export const beside = ({ who, from = who, off, to = off, put = [0, 0], fov = 46, ...more }) => {
  let e = null;
  let still = null;
  return live({
    fov, ...more,
    eye: (c, u) => {
      still ||= typeof from === 'function' ? [...from(c)] : from;
      e = still.map((v, i) => v + mix(off[i], to[i], ease(u)));
      return e;
    },
    at: (c) => framed(e, typeof who === 'function' ? who(c) : who, put, fov, c.aspect),
  });
};

// Low behind him, the whole road ahead over his shoulder.
export const trail = ({ back = 5.2, up = 1.5, side = 1.2, far = 9, lift = 1.4, ...more } = {}) => {
  const at = steady(11, body);
  const turn = heading();
  let yaw = 0;
  let p = null;
  return live({
    fov: 58, ...more,
    eye: (c) => {
      yaw = turn(c);
      p = at(c);
      return [p[0] - sin(yaw) * back + cos(yaw) * side, p[1] + up, p[2] - cos(yaw) * back - sin(yaw) * side];
    },
    at: () => [p[0] + sin(yaw) * far, p[1] + lift, p[2] + cos(yaw) * far],
  });
};

// Running backwards in front of him, his face first and everything he leaves behind.
export const lead = ({ dist = 5.4, up = 0.7, side = 1.5, lift = 0.35, put = [0, 0], fov = 48, ...more } = {}) => {
  const at = steady(12, body);
  const turn = heading(4);
  let p = null;
  let e = null;
  return live({
    fov, ...more,
    eye: (c) => {
      const yaw = turn(c);
      p = at(c);
      e = [p[0] + sin(yaw) * dist + cos(yaw) * side, p[1] + up, p[2] + cos(yaw) * dist - sin(yaw) * side];
      return e;
    },
    at: (c) => framed(e, [p[0], p[1] + lift, p[2]], put, fov, c.aspect),
  });
};

// Alongside on rails. `off` is where the camera is from Pip, `to` where it ends
// up, `put` where he stands in the picture, `chase` how closely it follows him.
export const dolly = ({ off = [12, 2.5, 3], to = off, put = [0, 0], who = body, chase = 7, fov = 46, ...more } = {}) => {
  const at = steady(chase, who);
  let p = null;
  let e = null;
  return live({
    fov, ...more,
    eye: (c, u) => {
      p = at(c);
      const k = ease(u);
      e = [p[0] + mix(off[0], to[0], k), p[1] + mix(off[1], to[1], k), p[2] + mix(off[2], to[2], k)];
      return e;
    },
    at: (c) => framed(e, p, put, fov, c.aspect),
  });
};

// Planted somewhere, following him past. Keeps him `size` of the picture high.
export const post = ({ spot, size = 0.26, near = 26, wide = 74, chase = 14, who = body, ...more }) => {
  const at = steady(chase, who);
  let p = null;
  return live({
    ...more,
    eye: () => spot,
    at: (c, u) => (p = at(c, u)),
    fov: () => {
      const d = hypot(p[0] - spot[0], p[1] - spot[1], p[2] - spot[2]);
      return max(near, min(wide, (2 * Math.atan(0.85 / size / d) * 180) / PI));
    },
  });
};

// From one place to another, looking at a place or at somebody.
export const travel = ({ from, to, look, lookTo = look, curve = ease, ...more }) => live({
  ...more,
  eye: (c, u) => from.map((v, i) => mix(v, to[i], curve(u))),
  at: (c, u) => {
    if (typeof look === 'function') return look(c, u);
    return look.map((v, i) => mix(v, lookTo[i], curve(u)));
  },
});

// Round somebody.
export const orbit = ({ who = ({ boss, hero }) => boss || hero, r = 9, up = 2.2, lift = 1.4, from = -0.6, to = 0.6, ...more } = {}) => {
  const at = steady(9, (c) => {
    const o = who(c);
    return [o.x, o.y, o.z];
  });
  let p = null;
  return live({
    ...more,
    eye: (c, u) => {
      p = at(c);
      const a = mix(from, to, ease(u));
      return [p[0] + sin(a) * r, p[1] + up, p[2] + cos(a) * r];
    },
    at: () => [p[0], p[1] + lift, p[2]],
  });
};

// Slow at the instant that matters, then back up to speed.
export const slow = (at, { to = 0.25, before = 0.12, hold = 0.35, after = 0.3 } = {}) => (c) => {
  const t = c.t - at;
  if (t < -before || t > hold + after) return 1;
  if (t < 0) return mix(1, to, clamp01(1 + t / before));
  return t < hold ? to : mix(to, 1, ease((t - hold) / after));
};
