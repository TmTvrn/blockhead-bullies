// Places and sizes of his moves that several files share, in his own units.
import { SCALE } from '../../../bullies-v2/rig.js';
import { Q, TAU, V } from './clockwork.js';
import { NUT } from './model.js';

const U = 1 / SCALE;
export const WALK = 0.72 * U;
export const LOW = 1.08;
export const WEDGE = -1.72;
// ---- Clean sweep. Arm one, arm two, down with the ring. Then five ticks backwards, like a clock being wound.
export const COCK = 1.3;
export const FULL = 2 * TAU;
// ---- Tick, tock. Here he is the clock: six exact ticks, each one a blow. And then the whole half hour back at once.
export const DRAW = 0.12;
// A good bit too far. He leans after the log, puts it back: too far the other way. After it again. One eye shut ... one last tiny tick. So.
export const OVER = 0.27;
// He sits. The world turns a little longer. And then something small comes back from very far up.
export const LEAN = 0.32;
export const flatNut = Q(0, 0.3, 0);
export const spot = V(...NUT);
export const FAR = V(-3.68, 0, 6.43);
export const A2 = 0.5;
