// Easing out of a move that was cut short. A wall can stop any dash, so the
// last pose is kept and fades into the new one. Never on the contact frames of
// a normal strike: those have to be where the simulation says.
import * as T from 'three';
import { KO, ease } from '../../core/math.js';

const TIME = 0.087;
// Acting, not fighting: these ease into each other instead of snapping.
const SOFT = new Set(['laugh', 'act', 'notice', 'gasp', 'panic', 'fume', 'ouch', 'idle', 'sleep']);
const CUT = new Set([...SOFT, 'stun', 'die', 'roar', 'wind']);

// Call begin() before a pose and end() after it. `fall` is how long he takes to
// go down.
export function blender(body, fall = KO.regular) {
  const joints = [];
  body.traverse((o) => {
    if (o.matrixAutoUpdate) joints.push({ o, at: new T.Vector3(), turn: new T.Quaternion(), size: new T.Vector3() });
  });
  let was = '',
    lastP = 0,
    lastT = -Infinity,
    from = -Infinity;
  return {
    begin(t, k, p) {
      if (was !== k || t < lastT) {
        from = -Infinity;
        const cut = CUT.has(k) || (k === 'recover' && lastP < 0.955) || (SOFT.has(was) && k !== 'strike');
        if (cut && t >= lastT && t - lastT < 0.12) {
          from = k === 'die' ? t - p * fall : t;
          for (const j of joints) {
            j.at.copy(j.o.position);
            j.turn.copy(j.o.quaternion);
            j.size.copy(j.o.scale);
          }
        }
      }
      was = k;
      lastP = p;
      lastT = t;
    },
    end(t) {
      const left = 1 - ease((t - from) / TIME);
      if (left > 0)
        for (const { o, at, turn, size } of joints) {
          o.position.lerp(at, left);
          o.quaternion.slerp(turn, left);
          o.scale.lerp(size, left);
        }
    },
  };
}
