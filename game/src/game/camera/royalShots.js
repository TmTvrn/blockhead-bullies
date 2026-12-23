// Shots for the royal household, for the Director.
import { mix } from '../../core/math.js';

// Low behind Pip while they get smaller and smaller.
export const farewell = (king) => {
  let last = null;
  const at = () => {
    if (!king.dead) last = [king.x, king.y + 1.4 * king.scale, king.z];
    return last;
  };
  return {
    shots: [{
      time: 3.1, in: 0.35, out: 0.5, fov: (c, u) => mix(56, 40, u),
      eye: ({ hero: h }) => [h.x + 1.5, h.y + 1, h.z + 6.6],
      at,
    }],
  };
};

// The whole hill: eyes, mouth and what is on his head.
const face = (oom, time) => ({
  time, fov: 50, eye: (c, u) => [oom.x + mix(34, 26, u), oom.y + 90, oom.z + mix(360, 350, u)], at: () => [oom.x, oom.y + 75, oom.z + 60],
});

// Everybody else has gone home. He has a flower on.
export const smile = (oom) => ({ shots: [{ ...face(oom, 2.6), in: 0, out: 0 }] });

// The four in the box, then what they were standing on, then only sky.
export const goodbye = (king, oom) => {
  const { x, y, z } = king.lady;
  const last = farewell(king).shots[0];
  return {
    shots: [
      { time: 1.6, in: 0.3, out: 0, fov: 40, eye: (c, u) => [x + mix(3.4, 2.6, u), y + 3.6, z + mix(13.5, 11.5, u)], at: () => [x + 0.4, y + 2.1, z] },
      { ...face(oom, 2.1), in: 0, out: 0 },
      { ...last, time: 2.1, in: 0 },
    ],
  };
};

// No more road, and somebody is looking at us about it.
export const stare = (it) => ({
  shots: [{
    time: 1.75, in: 0.25, out: 0, fov: 44,
    eye: (c, u) => [it.x + mix(9.5, 7.6, u), it.y + 3.4, it.z + mix(9, 7.4, u)],
    at: () => [it.x - 0.6, it.y + 2.9, it.z],
  }],
});
