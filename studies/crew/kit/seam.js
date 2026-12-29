// Hit in the opening of his attack he lies, sits or hangs, and the clip that follows was drawn for somebody who stands. This carries him from the pose he is in into what comes: no hard cut.
// From a standing start, tools still on him, nothing here does anything: the clips stay as they are.
//   const seam = makeSeam(me, 'body>thigh*>shin*>foot* body>head')   in makeActing, once everything is built. The words say what hangs on what when it is not the parent in model.js (most joints hang straight on `all` there);
//                                                   * stands for L and for R; the very first name is what carries him. What nobody names and what hangs on `all` goes its own way (props).
//                                                   A third text: joints that spin and carry something ('rotor').
//   downed = seam.next(s, wasK, wasT)               in pose(), when the clip changes, before the joints are moved. s = the state, wasK = his name for the last clip (begins with its phase). true: he comes from the opening.
//                                                   A fourth word, true: this clip has a beginning of its own from the floor, leave it alone.
//   seam.free(); apply(); seam.mend(t)              around EVERY apply() of pose() and tick(). Every joint goes from where it was to where it belongs; a shin stays on its thigh, a thigh on its hip, and nothing goes under the floor
//   seam.k(t), seam.lag(t)                          for those with skins of their own (chains, ribbons, tails) that hang on his numbers, not on joints: how much of the OLD numbers still counts; lag for boots and hands, a moment later
// While he only takes the blow (`ouch`) he stays nearly as he lies, and gets up in the clip after it. The weight goes first, limbs follow.
// The files: seam/places.js where every joint was, belongs and is put, seam/tree.js what hangs on what.
import * as T from 'three';
import { ease } from '../../../game/src/core/math.js';
import { forgetTurn, placesOf, turnBack } from './seam/places.js';
import { treeOf } from './seam/tree.js';
const { min, max } = Math,
  LONG = 0.48, // seconds from the old pose into the new clip
  LATE = 0.08, // boots and hands start so much later
  STAY = 0.93, // how much of the old pose he keeps while he takes the blow
  NEAR = 0.12; // a longer gap between two pictures is a cut
/** The clip that comes begins with a blow. */
const isHurt = ({ phase, extra }) =>
  phase === 'ouch' ||
  phase === 'gasp' ||
  (phase === 'act' && (extra?.act === 'disarmed' || extra?.act === 'surrender'));
const q0 = new T.Quaternion(),
  q1 = new T.Quaternion(),
  v0 = new T.Vector3(),
  v1 = new T.Vector3(),
  back = new T.Matrix4(),
  size = new T.Vector3();

export function makeSeam(me, tree = '', spin = '') {
  const places = placesOf(me),
    { list, above, follow, isThere, read, undo, lowest } = places,
    hang = treeOf(me, places, tree, spin),
    tools = (me.mounts ?? [])
      .flatMap((m) => m.tool ?? m.node)
      .map((n) => me.joints[n])
      .filter(Boolean);
  let start = -99,
    wince = false, // he only takes the blow, and gets up in the clip after it
    live = false,
    taken = false,
    down = false,
    lowWas = 0,
    order = [];
  const k = (t) => {
      if (!live) return 0;
      return wince ? 1 - (1 - STAY) * ease((t - start) / 0.3) : 1 - ease((t - start) / LONG);
    },
    lag = (t) => {
      if (!live) return 0;
      return wince ? k(t) : 1 - ease((t - start - LATE) / (LONG - LATE));
    },
    first = (t) => (wince ? k(t) : 1 - ease((t - start) / (LONG - LATE)));
  const hasLost = () => tools.some((j) => j.userData.off);

  /** From where, and who hangs on whom. Again after the first tick: his springs have only just heard of the new clip. */
  function begin() {
    taken = true;
    for (const e of list) {
      e.on = e.was.on && isThere(e.j);
      forgetTurn(e);
    }
    order = hang();
    lowWas = min(0, lowest(order, 'a'));
  }
  /** Works out where e goes: `w` of the old place, as seen from what it hangs on. */
  function between(e, w) {
    const { a, b, up: u } = e;
    if (!u) {
      e.p.lerpVectors(b.p, a.p, w);
      turnBack(e, b.q, a.q, w, e.q);
      return;
    }
    q0.copy(u.a.q).invert();
    q1.copy(u.b.q).invert();
    v0.subVectors(a.p, u.a.p).applyQuaternion(q0);
    v1.subVectors(b.p, u.b.p).applyQuaternion(q1);
    e.p.copy(v1.lerp(v0, w)).applyQuaternion(u.q).add(u.p);
    q0.multiply(a.q);
    q1.multiply(b.q);
    turnBack(e, q1, q0, w, e.q).premultiply(u.q);
  }
  /** Moves the joint there, `lift` higher, and keeps what his acting had written. */
  function put({ j, p, q, own, was }, lift, w) {
    own.p.copy(j.position);
    own.r.copy(j.rotation);
    own.s.copy(j.scale);
    const parent = above(j.parent);
    parent.decompose(v0, q0, size);
    p.y += lift;
    j.position.copy(p).applyMatrix4(back.copy(parent).invert());
    j.quaternion.copy(q0.invert().multiply(q));
    j.scale.lerp(was.s, w);
  }

  return {
    k,
    lag,
    free: undo,
    next(s, wasK, wasT, own = false) {
      const t = s.time ?? 0,
        goesOn = t >= wasT && t - wasT < NEAR,
        hurt = isHurt(s),
        cut = s.phase === 'idle' && /^act.*disarmed/.test(wasK) && hasLost(), // in a fight that clip is stopped half way
        going = live && (wince || t - start < LONG);
      down = goesOn && ((hurt && /^(strike|recover|stun)/.test(wasK)) || (down && wasK.startsWith('ouch')));
      live = !own && goesOn && (down || cut || going || (hurt && hasLost()));
      if (live) {
        start = t;
        wince = down && s.phase === 'ouch';
        taken = false;
        live = read('a');
        for (const e of list) {
          e.was.on = isThere(e.j);
          e.was.s.copy(e.j.scale);
        }
      }
      undo();
      return down;
    },
    mend(t) {
      if (!live) return;
      live = t >= start - 1e-3 && (wince || t - start < LONG) && read('b') && Number.isFinite(t);
      if (!live) return;
      if (!taken || t <= start) begin();
      const body = first(t),
        limbs = lag(t),
        half = (body + limbs) / 2,
        now = [body, half, limbs];
      for (const e of order) between(e, now[min(2, e.deep)]);
      const floor = min(0, half * lowWas + (1 - half) * min(0, lowest(order, 'b'))),
        lift = max(0, floor - lowest(order));
      for (const e of list) {
        if (e.on && !e.j.userData.off) {
          put(e, lift, half);
          e.wrote = true;
        }
        follow(e);
      }
    },
  };
}
