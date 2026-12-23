// Every bully the stage knows. One line per kind.
import { Boing, Bomb, Bonk, Imp, Saw, Timber } from './bullies.js';
import { Achoo, Blockade, Thud } from './builders.js';
import { Walker } from './walker.js';
import { King } from '../royals/king.js';
import { Airship } from '../machines/airship.js';
import { Crane } from '../machines/crane.js';
import { Muncher } from '../machines/muncher.js';
import { Conk, Oi, Yoink } from './hires.js';
import { Queen } from '../royals/queen.js';
import { Helper } from '../royals/helpers.js';

export const ROSTER = {
  boing: Boing,
  bonk: Bonk,
  timber: Timber,
  saw: Saw,
  bomb: Bomb,
  imp: Imp,
  achoo: Achoo,
  blockade: Blockade,
  thud: Thud,
  walker: Walker,
  king: King,
  oi: Oi,
  yoink: Yoink,
  conk: Conk,
  airship: Airship,
  muncher: Muncher,
  queen: Queen,
  crane: Crane,
  nut: Helper,
  bolt: Helper,
};

export const makeFoe = (data) => {
  const Kind = ROSTER[data.kind];
  if (!Kind) throw new Error(`Unknown bully ${data.kind}`);
  const foe = new Kind(data);
  foe.data = data;
  return foe;
};
