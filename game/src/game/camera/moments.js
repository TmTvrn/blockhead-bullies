// The staged pictures, as shots for the Director.
import { ease, mix } from '../../core/math.js';

const { hypot } = Math;

// Low behind Pip, looking up the whole way ahead, then up into the play camera.
export const opening = {
  shots: [{
    time: 3.6, out: 1.7, fov: 46,
    eye: ({ hero: h }) => [h.x + 2.6, h.y + 1.05, h.z + 6.4],
    at: ({ hero: h }) => [h.x - 0.4, h.y + 2.7, h.z - 8],
  }],
};

// Low over Pip's shoulder at whoever has just made an entrance.
export const facing = (who, { time = 3.1, wide = 62, lift = 6.4 } = {}) => {
  const line = ({ hero: h, stage }) => {
    const b = who(stage) || h;
    const l = hypot(b.x - h.x, b.z - h.z) || 1;
    return [(b.x - h.x) / l, (b.z - h.z) / l];
  };
  return {
    shots: [{
      time, in: 0.55, out: 0.7, fov: wide,
      eye: (c) => {
        const [dx, dz] = line(c);
        const { hero: h } = c;
        return [h.x - dx * 7 + dz * 2.5, h.y + 0.95, h.z - dz * 7 - dx * 2.5];
      },
      at: (c) => {
        const [dx, dz] = line(c);
        const { hero: h } = c;
        return [h.x + dx * 12, h.y + lift, h.z + dz * 12];
      },
    }],
  };
};

// A slow half turn around a place, for rooms with no road through them.
export const survey = ({ x, y, z, r = 17, h = 9, from = -0.9, to = 0, time = 2.8 }) => ({
  shots: [{
    time, out: 1.2, fov: 46,
    eye: (c, u) => {
      const a = mix(from, to, ease(u));
      return [x + r * Math.sin(a), y + mix(h * 0.55, h, u), z + r * Math.cos(a)];
    },
    at: () => [x, y + 1.2, z],
  }],
});
