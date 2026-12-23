// Every bully the stage knows. One line per kind.
import { Boing } from './boing.js';
import { Bomb } from './bomb.js';
import { Bonk } from './bonk.js';
import { Imp } from './imp.js';
import { Saw } from './saw.js';
import { Timber } from './timber.js';
import { Achoo } from './achoo.js';
import { Blockade } from './blockade.js';
import { Thud } from './thud.js';
import { Walker } from './walker.js';
import { King } from '../royals/king/king.js';
import { Airship } from '../machines/airship.js';
import { Crane } from '../machines/crane.js';
import { Muncher } from '../machines/muncher.js';
import { Conk } from './conk.js';
import { Oi } from './oi.js';
import { Yoink } from './yoink.js';
import { Queen } from '../royals/queen/queen.js';
import { Helper } from '../royals/nutAndBolt.js';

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
