// The crane: carries a bale of sponge from here to there under the roof, for ever.
import * as T from 'three';
import { LAST } from './cells.js';
import { Mass } from './kit.js';
import { VIOLET, INK, BRASS } from './colors.js';
import { MIDDLE } from './places.js';

const { sin } = Math;

export function roofCrane(group, material) {
  const crane = new T.Group();
  const m = new Mass();
  m.ink(BRASS).box(0, 0, 0, 150, 1.6, 2.4, 0.3);
  m.ink(VIOLET).box(34, -1.4, 0, 9, 2.2, 5, 0.4);
  const hang = new T.Matrix4().makeTranslation(34, -24, 0);
  m.at(hang);
  m.ink(INK).box(-2.6, 11, 0, 0.16, 22, 0.16).box(2.6, 11, 0, 0.16, 22, 0.16);
  m.ink(BRASS).box(0, 0.4, 0, 6.4, 0.8, 1.4, 0.2);
  m.ink('#b8551a', 0, 0.12).box(0, -3, 0, 6, 5.4, 4.6, 1.1);
  m.ink(VIOLET).box(-1.6, -3, 0, 0.5, 5.7, 4.9, 0.1).box(1.6, -3, 0, 0.5, 5.7, 4.9, 0.1);
  crane.add(Object.assign(new T.Mesh(m.take(), material), { renderOrder: LAST }));
  crane.position.set(MIDDLE.x, 100, -40);
  group.add(crane);
  return (t) => {
    crane.position.z = -40 + 22 * sin(t * 0.035);
  };
}
