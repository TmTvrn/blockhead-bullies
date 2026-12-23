// Which routine he plays, and how one runs into the next.
import * as T from 'three';
import { ease } from '../../../core/math.js';
import { PI, sin, abs, beat } from '../../kit/curves.js';
import { adore, meek, taunt } from './court.js';
import { loose, rip } from './fists.js';
import { burst, prop, reel } from './hurt.js';
import { lane } from './lane.js';
import { blast, tug } from './lastStand.js';
import { crouch, hop, slam } from './leap.js';
import { makeRig } from './rig.js';
import { stance } from './stance.js';
import { makeTears, sob, tantrum } from './tantrum.js';

const still = () => {};
const ROUTINES = { punch: lane, leap: hop, slam, rip, loose, tug, taunt, tantrum, sob, adore, meek, blast, stun: reel, die: burst };
// The same phase looks different after a different blow.
const BY_MODE = { wind: { lane, slam: crouch }, recover: { lane, leap: still, spin: prop } };
// These play on top of a stance that already knows about them.
const ON_TOP = new Set([reel, burst, prop]);
// Strikes and landings must begin on their first frame.
const CRISP = new Set(['punch', 'slam', 'leap', 'spin', 'die', 'blast']);

export function makeActing(parts) {
  const rig = makeRig({ ...parts, tears: makeTears(parts.body) });
  const { chest, head, crown, cape, wings, limbs, tears } = rig;

  function reset() {
    for (const limb of limbs) {
      limb.coil = 0;
      limb.off = false;
      limb.shape = null;
      limb.ripple = 0;
      limb.radius = 0.33;
      limb.whip = 0;
      limb.fist.visible = true;
    }
    head.position.x = head.position.z = 0;
    crown.position.y = 0.38;
    if (tears[0].visible) for (const m of tears) m.visible = false;
  }

  // Cross-fade the soft changes of heart here. The actor covers the rest.
  const joints = [chest, head, ...wings, ...limbs.flatMap((l) => [l.shoulder, l.fist, l.foot])].map((o) => ({ o, from: snap(), now: snap() }));
  let last = '',
    lastT = -Infinity,
    since = -Infinity;
  function fade(t, k) {
    if (k !== last) {
      since = !CRISP.has(k) && t >= lastT && t - lastT < 0.12 ? t : -Infinity;
      if (since === t) for (const j of joints) [j.from, j.now] = [j.now, j.from];
    }
    last = k;
    lastT = t;
    const a = 1 - ease((t - since) / 0.16);
    for (const { o, from, now } of joints) {
      if (a > 0) {
        o.position.lerp(from.pos, a);
        o.quaternion.slerp(from.q, a);
        o.scale.lerp(from.scale, a);
      }
      now.pos.copy(o.position);
      now.q.copy(o.quaternion);
      now.scale.copy(o.scale);
    }
  }

  // The cape is a board with a hinge. It hangs, streams and slaps.
  const flap = (t, k, p, m) =>
    k === 'tantrum' || k === 'sob'
      ? 0.12 + 0.3 * abs(sin(t * 9))
      : k === 'leap'
        ? 1.5 * sin(PI * p)
        : 0.2
          + 0.12 * sin(t * 2.7)
          + 0.3 * m
          + (k === 'spin' ? 0.9 : k === 'roar' ? 0.7 * beat(p, 0.2, 0.34, 0.7, 0.95) : k === 'blast' ? 1.2 + 0.3 * sin(t * 29) : 0);
  // It is not his size. It rides a beat behind the head.
  const ride = (t, k, p, m) =>
    0.05 * abs(sin(t * 4.3)) * Math.sign(m)
    + (k === 'slam' ? 0.34 * beat(p, 0.02, 0.12, 0.14, 0.3) : k === 'roar' ? 0.2 * beat(p, 0.2, 0.34, 0.4, 0.6) : 0);

  return (t, k, p, m, w, c) => {
    reset();
    // He does not get angry. He is only loud, or in round three he is both.
    if (k === 'roar') c.anger *= 1 - ease((p - 0.8) / 0.2);
    const routine = k in BY_MODE ? BY_MODE[k][c.mode] : ROUTINES[k];
    if (routine && !ON_TOP.has(routine)) stance(rig, t, 'idle', 0, 0, 0, c);
    else stance(rig, t, k, p, m, w, c);
    rig.settle();
    routine?.(rig, t, p, c, k);
    fade(t, k);
    rig.arms(t);
    cape.rotation.x = flap(t, k, p, m);
    crown.position.y += ride(t, k, p, m);
    crown.rotation.set(0.02, 0.06, -0.07 + 0.05 * sin(t * 3.1));
  };
}

const snap = () => ({ pos: new T.Vector3(), q: new T.Quaternion(), scale: new T.Vector3() });
