// The camera crew of a full run through Spring Valley. Most of it is seen the
// way a player sees it. Now and then somebody is standing where the picture is
// best. Every entry waits for a moment, not for a time, so it still fits when a
// room moves: `on` for something that happens, `ready` for how things stand.
// The bosses bring their own pictures.
import { beside, dolly, foe, lead, orbit, slow, trail } from '../../game/camera/shots.js';

const at = (x, z, r = 7) => ({ hero: h }) => Math.hypot(h.x - x, h.z - z) < r;
const act = (n) => (s) => s.act === n;
const pip = ({ hero }) => hero;

// Both hands on the posts, a breath, and gone.
const sling = (...after) => [orbit({ who: pip, r: 4.6, up: 0.9, lift: 0.7, from: 2.6, to: 3.4, time: 0.75 }), ...after];

export const walkthrough = () => [
  // The Torn Meadow
  { ready: (s) => s.time > 6 && Math.hypot(s.hero.vx, s.hero.vz) > 6, shots: [lead({ dist: 4.6, up: 0.2, side: 1.1, time: 1.7 })] },
  { on: 'cageRip', shots: [dolly({ off: [4, 0.5, -4], to: [3.4, 0.4, -3.6], fov: 52, time: 1.1 })] },
  { ready: (s) => s.hero.state === 'sling' && s.act === 0, shots: sling(trail({ back: 6, up: 1.2, side: 0.6, time: 1.1 })) },
  // Crane Row
  { on: 'hook', ready: act(1), shots: [dolly({ off: [5, -1.6, 7.6], to: [-1, -1, 7.8], fov: 56, time: 1.7 })] },
  { on: 'cable', ready: act(1), shots: [dolly({ off: [-2.4, 0.4, 6.2], to: [1.8, 0.8, 6.6], put: [-0.05, -0.16], fov: 48, time: 2.4 })] },
  // The Works
  { on: 'wallBreak', ready: act(2), shots: [dolly({ off: [3.8, 0.5, 4], to: [4.4, 0.7, 4.4], put: [0.2, -0.24], fov: 54, time: 1.1, rate: slow(0, { to: 0.35, hold: 0.4 }) })] },
  { on: 'cable', ready: act(2), shots: [dolly({ off: [-9, 1.4, 6], to: [-7, 0.8, 7], fov: 50, time: 2.2 })] },
  { on: 'rocket', shots: [dolly({ off: [2.6, 0.5, 4.2], put: [0.3, 0.05], fov: 54, time: 1.6 })] },
  { ready: (s) => s.act === 2 && at(-24, -369, 6)(s), shots: [lead({ dist: 4.6, side: 1, up: 0.1, lift: 0.9, fov: 62, time: 1.4 })] },
  { ready: (s) => s.act === 2 && at(30, -368, 6)(s), shots: [dolly({ off: [-1, 3.6, 17], to: [1, 3.2, 17], put: [0.16, -0.3], fov: 44, time: 2 })] },
  // The Big Haul
  { ready: at(88, -431, 5), shots: [dolly({ off: [2, 1.2, 10], to: [-1.4, 0.8, 9], put: [0.1, 0], fov: 50, time: 2 })] },
  { ready: at(40, -430, 4), shots: [dolly({ off: [2, 1.6, 8.6], to: [-2.4, 1, 8.4], put: [0.05, 0.1], fov: 50, time: 2.2 })] },
  { on: 'cable', ready: act(3), shots: [dolly({ off: [3.4, 0.9, 6.4], to: [-1.6, 0.5, 6.8], put: [0.12, 0.3], fov: 56, time: 2.2 })] },
  { ready: (s) => s.hero.state === 'sling' && s.act === 3, shots: sling(trail({ back: 7, up: 1.4, side: 0.6, time: 1.8 })) },
  // The Overhang
  { on: 'liftGo', ready: act(4), shots: [dolly({ off: [3.4, 7, 13], to: [2, 3, 13], put: [0, -0.3], fov: 56, time: 2.2 })] },
  { on: 'tantrum/king', shots: [beside({ who: foe('king', 1.4), off: [-5.6, 1.1, 5], to: [-7, 0.9, 2.2], fov: 54, time: 1.8 })] },
  { on: 'topple', shots: [beside({ who: foe('king', 1.6), off: [4.6, 0, 6.6], to: [3.6, 0, 6.2], fov: 52, time: 1.4 })] },
];
