// The camera crew's list for Spring Valley. Every entry waits for a moment,
// not for a place, so it still fits when a room moves. The trailer plays the
// numbered ones in that order. A full run shows each as it comes by.
import { dolly, lead, orbit, trail } from '../shots.js';

const on = (state) => (s) => s.hero.state === state;
const sum = (shots) => shots.reduce((n, s) => n + s.time, 0);

const moments = () => [
  {
    name: 'run', cut: 1, from: 'home', ready: (s) => s.time > 1.2 && Math.hypot(s.hero.vx, s.hero.vz) > 6,
    shots: [lead({ time: 1.8 }), trail({ time: 1.6 })],
  },
  {
    name: 'sling', cut: 2, from: 'cave', ready: on('sling'),
    shots: [orbit({ who: ({ hero }) => hero, r: 4.6, up: 0.9, lift: 0.7, from: 2.6, to: 3.5, time: 1.1 }), dolly({ off: [9, 3, 2], to: [6, 1, 7], time: 2.2 })],
  },
  {
    name: 'boss', cut: 3, from: 'crown', ready: (s) => s.boss?.awake && s.time > 6,
    shots: [orbit({ r: 10, up: 1.4, lift: 2.2, time: 2.6 })],
  },
];

export const walkthrough = () => moments().map((m) => ({ ...m, time: sum(m.shots) }));
export const trailer = () => walkthrough().filter((m) => m.cut).sort((a, b) => a.cut - b.cut);
