// Shots for the royal household, for the Director.
import { mix } from '../core/math.js';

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
