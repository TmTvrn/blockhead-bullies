// The gang. One rig per kind, posed from the phase a bully is in and how far
// through it he is. What they all share lives here: faces that blink and gape,
// the flash and squash of a hit, and easing out of a move that was cut short.
import * as T from 'three';
import { KO } from './timing.js';
import { beat, ease, expression, facePaint, joint, pulse, ramp, shape } from './kit/builder.js';
import { buildAchoo } from './bullies/achoo.js';
import { buildBlockade } from './bullies/blockade.js';
import { buildBoing } from './bullies/boing.js';
import { buildBomb } from './bullies/bomb.js';
import { buildBonk } from './bullies/bonk.js';
import { buildKing } from './royals/king.js';
import { buildBolt } from './royals/bolt.js';
import { buildAirship } from './machines/airship.js';
import { buildMuncher } from './machines/muncher.js';
import { buildConk } from './bullies/conk.js';
import { buildOi } from './bullies/oi.js';
import { buildYoink } from './bullies/yoink.js';
import { buildCrane } from './machines/crane.js';
import { buildNut } from './royals/nut.js';
import { buildQueen } from './royals/queen.js';
import { buildImp } from './bullies/imp.js';
import { buildSaw } from './bullies/saw.js';
import { buildThud } from './bullies/thud.js';
import { buildTimber } from './bullies/timber.js';
import { buildWalker } from './bullies/walker.js';
import { weld } from './weld.js';

const { sin } = Math;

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

// Bullies read their own numbers (coil length, blocks left) from here.
const none = Object.freeze({});
// Acting, not fighting: these ease into each other instead of snapping.
const soft = new Set(['laugh', 'act', 'notice', 'gasp', 'panic', 'fume', 'ouch', 'idle', 'sleep']);
const BLEND = 0.087;

export function makeActor(kind) {
  if (!Object.hasOwn(models, kind)) throw new Error(`Unknown actor ${kind}`);
  const root = new T.Group();
  const body = joint(root);
  root.name = kind;
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  let count = 0;
  let reaction = '';
  let blinkTime = -1;
  let flinch = 0;

  function mesh(parent, geo, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geo, material);
    parent.add(m);
    m.position.set(x, y, z);
    return m;
  }
  const part = (parent, build, x, y, z) => mesh(parent, shape(`${kind}/${count++}`, build), x, y, z);

  function face(parent, size, depth = size * 0.5 + 0.007, id = kind) {
    const panel = mesh(parent, expression(id, 'idle'), 0, 0, depth);
    panel.name = 'face';
    panel.material = facePaint;
    panel.scale.setScalar(size);
    // Stagger the idle blinks so partners never close their eyes in unison.
    const blinkAt = 0.58 + 0.085 * ((id.charCodeAt(0) + id.charCodeAt(2)) % 23);
    let previous = 'idle';
    return (mood) => {
      const closed = blinkTime >= blinkAt && blinkTime < blinkAt + 0.091;
      const next = reaction || (closed ? 'blink' : mood);
      if (next !== previous) {
        panel.geometry = expression(id, next);
        previous = next;
      }
      panel.scale.set(size * (1 - 0.06 * flinch), size * (1 + 0.12 * flinch), size);
    };
  }

  const animate = models[kind](part, body, face);
  const skin = weld(root, material);
  const c = { extra: none, mode: '', yaw: 0, time: 0, roar: 0, anger: 0, reduce: false, tuck: 0, land: 0, swing: 0, travel: 0, duetAge: Infinity, duetYaw: 0, echo: -1, deflectAt: -Infinity };

  // A wall can cut short any dash. Save the last transforms only for a short
  // interrupted transition, never smooth the contact frames of a normal strike.
  const joints = [];
  body.traverse((o) => {
    if (o.matrixAutoUpdate) joints.push({ o, pos: new T.Vector3(), q: new T.Quaternion(), scale: new T.Vector3() });
  });
  let was = '';
  let lastP = 0;
  let lastT = -Infinity;
  let blendStart = -Infinity;

  function pose({ time: t = 0, phase: k = 'idle', p = 0, move = 0, flash = 0, mode = '', yaw = 0, enraged = false, locked = false, reduce = false, extra = none } = {}) {
    const roar = k === 'roar' ? beat(p, 0.178, 0.345, 0.76, 0.976) : 0;
    Object.assign(c, { time: t, extra, mode, yaw, reduce, roar, anger: k === 'roar' ? ease((p - 0.23) / 0.126) : +enraged });
    if (was !== k || t < lastT) {
      blendStart = -Infinity;
      const cut = (k === 'recover' && lastP < 0.955) || k === 'stun' || k === 'die' || k === 'roar' || k === 'wind' ||
        soft.has(k) || (soft.has(was) && k !== 'strike');
      if (cut && t >= lastT && t - lastT < 0.12) {
        blendStart = k === 'die' ? t - p * (kind === 'king' ? KO.boss : KO.regular) : t;
        for (const j of joints) {
          j.pos.copy(j.o.position);
          j.q.copy(j.o.quaternion);
          j.scale.copy(j.o.scale);
        }
      }
    }
    was = k;
    lastP = p;
    lastT = t;
    const wind = k === 'wind';
    const charge = wind ? ease(p / 0.65) : 0;
    const drive = wind ? charge : k === 'strike' || k === 'jab' || k === 'hook' ? 1 - ease(p / 0.216) : 0;
    const preload = wind ? beat(p, 0, 0.164, 0.168, 0.432) : 0;
    const lock = wind ? beat(p, 0.431, 0.571, 0.579, 0.65) : 0;
    const jolt = k === 'stun' ? pulse(p, 0.117, 0.31) : 0;
    // Wide-eyed disbelief first, crosses on the big pop.
    reaction = '';
    if (k === 'die') reaction = p < KO.split ? 'shock' : 'ko';
    else if (k === 'stun') reaction = p < 0.32 ? 'stun' : 'dazed';
    else if (k === 'idle' && flash > 0.42) reaction = 'stun';
    blinkTime = k === 'idle' ? t % 2.96 : -1;
    flinch = k === 'die' ? beat(p, 0, 0.079, 0.103, KO.split) : -jolt;
    // Lighten the paint instead of bleaching the silhouette.
    const light = ramp(flash);
    material.color.setScalar(1 + 0.57 * light);
    material.emissive.setRGB(0.086 * light, 0.054 * light, 0.031 * light);
    const safe = k === 'idle' || k === 'recover' || k === 'stun';
    const impact = safe ? light : wind && !locked ? 0.46 * light * (1 - charge) : 0;
    const press = 0.071 * preload - 0.036 * lock + 0.105 * jolt + 0.164 * impact;
    body.rotation.set(-0.248 * jolt - 0.107 * impact, 0, 0.158 * jolt * sin(22 * t));
    // A wide stance needs room for the rear toes to clear the floor.
    body.position.y = (kind === 'walker' ? 0.66 : 0.218) * jolt;
    body.scale.set(1 + 0.435 * press, 1 - press, 1 + 0.361 * press);
    animate(t, k, p, move, drive, c);
    const blend = 1 - ease((t - blendStart) / BLEND);
    if (blend > 0) for (const j of joints) {
      j.o.position.lerp(j.pos, blend);
      j.o.quaternion.slerp(j.q, blend);
      j.o.scale.lerp(j.scale, blend);
    }
    skin.sync();
  }
  pose();
  return { root, pose };
}
