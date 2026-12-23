// Every bully the stage knows. One line per kind.
import { Boing, Bomb, Bonk, Rotor, Saw, Timber } from './bullies.js';
import { Achoo, Blockade, Thud } from './builders.js';
import { Walker } from './walker.js';
import { Bruiser } from './bruiser.js';

export const ROSTER = {
  boing: Boing,
  bonk: Bonk,
  timber: Timber,
  saw: Saw,
  bomb: Bomb,
  rotor: Rotor,
  achoo: Achoo,
  blockade: Blockade,
  thud: Thud,
  walker: Walker,
  bruiser: Bruiser,
};

export const makeFoe = (data) => {
  const Kind = ROSTER[data.kind];
  if (!Kind) throw new Error(`Unknown bully ${data.kind}`);
  const foe = new Kind(data);
  foe.data = data;
  return foe;
};
