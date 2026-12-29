// The original game's Solid with the fields that only this level gives it. Each stands in the object from the start, so that all solids look the same and
// reading them is quick. Whoever gives solids a new field writes it here too; forgetting it costs only speed.
import { Solid } from '../../../game/src/game/course/solids.js';

class LevelSolid extends Solid {
  partId = '';
  w = undefined;
  d = undefined;
  yaw = undefined;
  r = undefined;
  a = undefined;
  b = undefined;
  s = undefined;
  dx = undefined;
  dz = undefined;
  v = undefined;
  run = undefined;
  open = undefined;
  sponge = undefined;
  feet = undefined;
  medal = undefined;
  belt = undefined;
  down = undefined;
  stood = undefined;
  arm = undefined;
  leg = undefined;
  thin = undefined;
  bend = undefined;
  bv = undefined;
}

export const makeSolid = (o, more) => Object.assign(new LevelSolid(o), more);
