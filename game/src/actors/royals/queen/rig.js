// Puts the Queen into one pose. A routine names only what is different from
// standing straight, and everything it does not name goes back to where it was.
import { clamp01, mix } from '../../../core/math.js';
import { sin, abs, sides } from '../../kit/curves.js';

const NONE = [0, 0, 0];
// How far each box of hair sits above the one below it.
const STACK = [0.46, 0.4, 0.44];

export function makeRig(parts) {
  const { rig, shoes, shins, skirt, waist, puffs, arms, neck, rings, tiers, boxes, crown, blades, grin, act } = parts;
  // The fan does the smiling, but only when it is open.
  function spread(a) {
    blades.forEach((b, i) => (b.rotation.z = -(i - (blades.length - 1) / 2) * 0.29 * a));
    grin.visible = a > 0.6;
    grin.scale.set(clamp01((a - 0.5) * 2), 1, 1);
  }
  // `lost` is how many boxes of hair are gone.
  function pose(
    {
      lean = 0,
      tilt = 0,
      nod = 0,
      roll = 0,
      turn = 0,
      squash = 0,
      lift = 0,
      pop = NONE,
      tower = 0,
      sway = 0,
      crownUp = 0,
      crownRoll = -0.16,
      hand = [0.62, -0.1, 0.3],
      handRot = NONE,
      pole = [1, -0.4, -0.4],
      fanAt = [-0.95, 0.1, 0.35],
      fanRot = [0, 0.3, 0.3],
      fanPole = [-1, -0.3, -0.4],
      open = 0,
      mood = 'idle',
      tip = 0,
      ears = 0,
    },
    lost,
  ) {
    const high = abs(sin(tip)),
      step = clamp01(-tip * 4);
    rig.position.set(0, lift + 0.98 * high, 0);
    rig.rotation.set(tip, 0, roll * 0.4);
    skirt.scale.set(1 + 0.22 * squash, 1 - 0.2 * squash, 1 + 0.22 * squash);
    waist.position.y = 1.84 * (1 - 0.2 * squash);
    waist.rotation.set(lean, turn, roll);
    neck.rotation.set(tilt, nod, sway);
    tiers.forEach((j, i) => {
      boxes[i].visible = lost <= i;
      j.position.y = (i && lost >= i ? 0 : STACK[i]) + pop[i];
      j.rotation.set(tower * (i + 1) * 0.5, 0, -sway * 0.45 - roll * 0.2);
    });
    crown.position.y = (lost > 2 ? 0 : 0.48) + crownUp;
    crown.rotation.set(-crownUp * 0.5, 0, crownRoll);
    puffs.forEach((p) => (p.position.y = 0.34 - 0.05 * squash));
    arms[1].send(...hand, ...pole, ...handRot);
    arms[0].send(...fanAt, ...fanPole, ...fanRot);
    rings.forEach((r, i) => r.rotation.set(-tilt * 0.9 - lean - tip, 0, sides[i] * 0.12 + ears * sides[i] - sway));
    spread(open);
    act(mood);
    shoes.forEach((s, i) => {
      s.position.set(sides[i] * 0.28, 0.95 * high * step, mix(0.72 + 0.3 * squash, 0.62, step));
      s.rotation.x = tip * 1.4 * step;
    });
    shins.forEach((s) => (s.visible = tip < -0.04));
  }
  return { ...parts, pose };
}
