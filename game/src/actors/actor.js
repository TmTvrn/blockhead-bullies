// What every model on the stage has in common, whoever is inside: one paint,
// faces that blink and gape, the flash and squash of a hit, one draw.
import * as T from 'three';
import { KO, clamp01, ease } from '../core/math.js';
import { blender } from './kit/blend.js';
import { expression, facePaint, joint, shape } from './kit/builder.js';
import { beat, pulse } from './kit/curves.js';
import { weld } from './weld.js';

const { sin } = Math;

// Bullies read their own numbers (coil length, blocks left) from here.
const none = Object.freeze({});
// How far a dizzy one rocks up. A wide stance needs room for the rear toes.
const ROCK = { walker: 0.66 };

// `build(part, body, face)` makes the parts and hands back the pose:
// (time, phase, p, move, drive, c) with `c` as below.
export function makeRig(kind, build) {
  const root = new T.Group();
  const body = joint(root);
  root.name = kind;
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  const rock = ROCK[kind] ?? 0.218;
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
  const part = (parent, draw, x, y, z) => mesh(parent, shape(`${kind}/${count++}`, draw), x, y, z);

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

  const animate = build(part, body, face);
  const skin = weld(root, material);
  const blend = blender(body, kind === 'king' ? KO.boss : KO.regular);
  const c = { extra: none, mode: '', yaw: 0, roar: 0, anger: 0, reduce: false };

  // The same for everybody: the face of a blow, the paint and the squash.
  function react(t, k, p, flash, wind, locked) {
    const jolt = k === 'stun' ? pulse(p, 0.117, 0.31) : 0;
    // Wide-eyed disbelief first, crosses on the big pop.
    reaction = '';
    if (k === 'die') reaction = p < KO.split ? 'shock' : 'ko';
    else if (k === 'stun') reaction = p < 0.32 ? 'stun' : 'dazed';
    else if (k === 'idle' && flash > 0.42) reaction = 'stun';
    blinkTime = k === 'idle' ? t % 2.96 : -1;
    flinch = k === 'die' ? beat(p, 0, 0.079, 0.103, KO.split) : -jolt;
    // Lighten the paint instead of bleaching the silhouette.
    const light = clamp01(flash);
    material.color.setScalar(1 + 0.57 * light);
    material.emissive.setRGB(0.086 * light, 0.054 * light, 0.031 * light);
    const safe = k === 'idle' || k === 'recover' || k === 'stun';
    const impact = safe ? light : wind && !locked ? 0.46 * light * (1 - ease(p / 0.65)) : 0;
    const tense = wind ? 0.071 * beat(p, 0, 0.164, 0.168, 0.432) - 0.036 * beat(p, 0.431, 0.571, 0.579, 0.65) : 0;
    const press = tense + 0.105 * jolt + 0.164 * impact;
    body.rotation.set(-0.248 * jolt - 0.107 * impact, 0, 0.158 * jolt * sin(22 * t));
    body.position.y = rock * jolt;
    body.scale.set(1 + 0.435 * press, 1 - press, 1 + 0.361 * press);
  }

  function pose({ time: t = 0, phase: k = 'idle', p = 0, move = 0, flash = 0, mode = '', yaw = 0, enraged = false, locked = false, reduce = false, extra = none } = {}) {
    c.extra = extra;
    c.mode = mode;
    c.yaw = yaw;
    c.reduce = reduce;
    c.roar = k === 'roar' ? beat(p, 0.178, 0.345, 0.76, 0.976) : 0;
    c.anger = k === 'roar' ? ease((p - 0.23) / 0.126) : +enraged;
    const wind = k === 'wind';
    blend.begin(t, k, p);
    react(t, k, p, flash, wind, locked);
    animate(t, k, p, move, wind ? ease(p / 0.65) : k === 'strike' ? 1 - ease(p / 0.216) : 0, c);
    blend.end(t);
    skin.sync();
  }
  pose();
  return { root, pose };
}
