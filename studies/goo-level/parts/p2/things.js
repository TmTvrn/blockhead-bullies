// Pictures of what moves in part 2, by view name: (ctx, thing) => ({ tick?(dt, time) }), and what its solids look like, by skin: (shape, solid, ctx) => parts.
import { brass, deck } from '../../view/shapes/lacquer.js';
import { bar } from './raft.js';
import { shutter, sluiceWall } from './sluice.js';

export { bumper } from './bumper.js';
export { crane } from './crane.js';
export { gum } from './gum.js';
export { raft } from './raft.js';
export { scale } from './scale.js';
export { sluice } from './sluice.js';

const drawnByItsThing = () => [];

export const skins = {
  // The decks of parts 1 and 2 and of the way home. down: how deep their columns go.
  toy: (K, solid, ctx) => {
    brass(ctx);
    solid.down ??= solid.partId === 'p1' ? 24.5 : 30;
    return deck(K, solid);
  },
  sluice: sluiceWall,
  shutter,
  bar,
  raft: drawnByItsThing, // it dips its nose
  dish: drawnByItsThing, // both pans of a scale hang on its beam
};
