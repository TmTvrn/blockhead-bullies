// The part of the picture that is shapes, in the order in which it is built. The page builds it (main.js), and so does bake.js to work out beforehand
// what is the same on every load.
import chute from '../parts/home/chute.js';
import decor from './decor.js';
import scenery from './engine/scenery.js';
import finds from './people/finds.js';
import slime from './slime/slime.js';
import sponges from './slime/sponges.js';
import things from './things.js';

export const STANDING = { slime, scenery, sponges, things, finds, chute, decor };
