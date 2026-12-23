// The whole cast. One line per kind: who builds the body for it.
import { makeRig } from './actor.js';
import { buildAchoo } from './bullies/achoo.js';
import { buildBlockade } from './bullies/blockade.js';
import { buildBoing } from './bullies/boing.js';
import { buildBomb } from './bullies/bomb.js';
import { buildBonk } from './bullies/bonk.js';
import { buildConk } from './bullies/conk.js';
import { buildImp } from './bullies/imp.js';
import { buildOi } from './bullies/oi.js';
import { buildSaw } from './bullies/saw.js';
import { buildThud } from './bullies/thud.js';
import { buildTimber } from './bullies/timber.js';
import { buildWalker } from './bullies/walker.js';
import { buildYoink } from './bullies/yoink.js';
import { buildAirship } from './machines/airship.js';
import { buildCrane } from './machines/crane.js';
import { buildMuncher } from './machines/muncher.js';
import { buildBolt } from './royals/bolt.js';
import { buildKing } from './royals/king/king.js';
import { buildNut } from './royals/nut.js';
import { buildQueen } from './royals/queen/queen.js';

const models = {
  boing: buildBoing,
  bonk: buildBonk,
  timber: buildTimber,
  saw: buildSaw,
  bomb: buildBomb,
  imp: buildImp,
  achoo: buildAchoo,
  blockade: buildBlockade,
  thud: buildThud,
  walker: buildWalker,
  king: buildKing,
  oi: buildOi,
  yoink: buildYoink,
  conk: buildConk,
  airship: buildAirship,
  muncher: buildMuncher,
  queen: buildQueen,
  nut: buildNut,
  bolt: buildBolt,
  crane: buildCrane,
};

export const KINDS = Object.keys(models);

export function makeActor(kind) {
  if (!Object.hasOwn(models, kind)) throw new Error(`Unknown actor ${kind}`);
  return makeRig(kind, models[kind]);
}
