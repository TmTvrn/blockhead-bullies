// The beats of what they do to a Hum, for everybody who keeps to the usual
// ones. The Hum itself runs on ACTS in game/hums/teasing.js.
import { hop } from '../../core/math.js';
import { beat, max, recoil, span } from './curves.js';

// bounce: both feet on it at p=.5
export const air = (p) => hop((p + 0.5) % 1);
export const gloat = (p, land) => (land > 0.2 || p < 0.25 ? 'haha' : 'chuckle');
// poke: lean back, and there
export const back = (p) => span(p, 0.16, 0.34, 0.1);
export const jab = (p) => beat(p, 0.37, 0.5, 0.55, 0.8);
// shove: all of him at once, and it shakes him too
export const push = (p) => beat(p, 0.28, 0.4, 0.46, 0.85);
export const jolt = (p) => recoil(max(0, (p - 0.4) / 0.6), 3);
// fume: one foot, three times a second
export const stamp = (p) => beat(p % 0.3, 0.05, 0.12, 0.16, 0.25);
