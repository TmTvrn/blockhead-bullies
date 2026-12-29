// Break the tool, not the toy: what a blow does to a bully, by the owner's rules (game/docs/DESIGN_V3.md, page 1). No drawing, no three.js.
//   const m = makeModel(), rig = dress(...), fight = makeFight({ id: 'valley-saw-1', joints: rig.joints, mounts: m.mounts, core: m.core });
//   fight.tick(dt)                      once a frame. While `fight.mayAttack` is false his brain must not start or finish an attack.
//   fight.hit({ point, dir, fresh, kind, press, age, power, r })   a fist, rocket or clap has TOUCHED him. Returns a list of events, always at least one.
//     point   where it touched him, metres, {x,y,z} or [x,y,z]. The place alone decides: never hand in the middle of a locked target instead.
//     dir     the way the fist flies (any length, may be left out)          r   thickness of what strikes, metres (.16 = the hero's fist)
//     fresh   true only for the blow that answers a new press of the button. Automatic combo hits and the second fist of a pair: false.
//     press   number of that press, if you count them: two fists of one press count once, also when the next press overtakes the second fist.   age   seconds since the press (.0), for blows that waited in a queue
//     kind    'fist' | 'clap' (jams the mount; without a point it jams all of them; the next fist or pull takes a jammed one off) | 'pull' | 'rocket' (one that was returned) | 'ricochet' | 'world' (acid, a fall: no point needed)
//   Events: { type }
//     mount { mount, tool, damage, left, jammed }     toolOff { mount, tool, left }  -> burst.toolOff(tool)     tough { time, play, until }: the first of several is gone. Play `disarmed` from its beginning, but only `until` seconds of it,
//                       then let him stand: after that the clip would drop the next tool, which still hangs on him. Is there no time for it, `play` is 'gasp'. He does not attack for `time` seconds in any case.
//                       `until` needs `falls`, measured once per kind of bully and kept:  const falls = fallTimes(rig, acting, m.mounts, seconds of his act 'disarmed');  makeFight({ ..., falls })
//     loose { mount, tool, left }: comes instead of toolOff while the same tool still hangs on another mount: it sags, nothing flies
//     surrender -> play `surrender`     cancel -> empty the hero's queue of blows     release -> let go of the lock-on     (these three always come together)
//     crack { level, of, share }: never goes back     incident     burst { cause, armed } -> burst.burst()     none { why: 'body' | 'closed' | 'cancelled' | 'gone' }
//     `on(event)` hears the same events, and later `visible`: his cover is up. From then on fresh blows on the face count.
//   After the surrender nothing but a fresh fist on the face does anything, and it takes three of them to break him, however cracked he was: nobody bursts by mistake.
//   On the face then means on its plate, from the front: chest, hat and the back of the head are 'body'. While he is armed the whole head (the ball `r`) will do.
//   fight.record                        plain data for the savegame: { id, fate: 'armed' | 'spared' | 'destroyed', mounts, core, crack, pokes, incident, dents }. makeFight({ record }) goes on from there.
//                                       Fate, incident, cracks and dents hold whatever `mounts` you pass: a helper may have none. If their number changed, an armed bully starts with whole ones.
//   guard: (mount, kind) => true        while a mount is shut to fists, pulls and rockets. A clap jams it all the same, and a jammed mount is open.
//   fight.scar(rig.damage, toy, at, crack)   what a fist leaves where it landed: `crack` = the event of that name for a blow on the face, nothing for one on the body. Uses dent().
//   fight.dent(rig.damage, toy, at, o)  stamps a dent and remembers it; wearDents(record, rig.damage) puts them all on a fresh rig.
//   const tally = makeTally(saved); tally.note(fight.record); tally.clean      "Know When to Stop": no incidents
// A mount is { node, at, r } in rig units; `tool` names the joint (or a list of joints) that falls off when it is not `node` itself, `hits` how many blows it takes.
// Does one tool hang on another, name both at the lower one: { node: 'hook', tool: ['hook', 'pail'] }. Hit first, it takes the pail along, and the pail's own mount { node: 'pail' } is done with too.
// The core is { node, at, r, half }: `at` = middle of the FRONT of the face plate, which looks along +z of its node; half = [x, y], half its size (.92 r each if left out).
// The files: fight/aim.js what was touched, fight/rules.js what follows, fight/dents.js what it leaves on him, fight/falls.js when his tools drop in a clip, fight/tally.js the counting over a level.
import { makeAim } from './fight/aim.js';
import { addDent, dentsOf } from './fight/dents.js';
import { POWER, STOP, breakUp, crackFace, disarm, hitMount, isArmed, leftOf, newFight, say } from './fight/rules.js';
export { wearDents } from './fight/dents.js';
export { fallTimes } from './fight/falls.js';
export { makeTally } from './fight/tally.js';
const FIST = 0.16,
  PRESSES = 16; // so many used up presses are remembered

export function makeFight({
  id = 'bully',
  joints,
  mounts = [],
  core,
  hits = {},
  record,
  tough = 1.5,
  cover = 0.8,
  jam = 2.4,
  falls,
  guard,
  on,
} = {}) {
  const f = newFight({ id, joints, mounts, core, hits, record, tough, cover, jam, falls, on }),
    { rec, parts, face } = f,
    aim = makeAim(parts, face),
    presses = []; // the last ones that are used up
  const use = (n) => {
      if (n != null && !presses.includes(n) && presses.push(n) > PRESSES) presses.shift();
    },
    none = (why, o) => say(f, 'none', { why, ...o }),
    counts = (part) => rec.mounts[part.i] > 0;

  /** Given up. Only a new press, made while his cover could be seen, that lands on the face. */
  function hitTheBeaten(b, kind, r) {
    const isNew = b.fresh === true && f.time - (b.age ?? 0) >= f.shownAt && !presses.includes(b.press);
    if (kind === 'fist' && !me.visible) use(b.press); // its second fist comes too late as well
    if (kind !== 'fist' || !isNew || !b.point) return none('cancelled');
    if (!face || aim.struck(b, r, counts) !== face || !aim.onPlate(r)) return none('body');
    use(b.press);
    rec.pokes++;
    const over = crackFace(f, 1);
    if (rec.pokes >= STOP && !rec.incident) {
      rec.incident = true;
      say(f, 'incident');
    }
    if (over) breakUp(f, 'fist');
  }
  function hitTheArmed(b, kind, r) {
    use(b.press);
    if (kind === 'clap' && !b.point) {
      for (const part of parts) if (counts(part)) hitMount(f, part, kind, b.power);
      if (!f.out.length) none('body');
      return;
    }
    const part = aim.struck(b, r, counts);
    if (!part) none('body');
    else if (part === face) {
      const n = POWER[kind][1] * (b.power ?? 1);
      if (!n) none('closed');
      else if (crackFace(f, n)) breakUp(f, kind);
    } else if (kind !== 'clap' && !me.jammed(part.i) && guard?.(part.i, kind))
      none('closed', { mount: part.i }); // the moment is wrong: it clinks
    else hitMount(f, part, kind, b.power);
  }

  const me = {
    record: rec,
    lost: [...mounts, ...(core ? [core] : [])].map((m) => m.node).filter((n) => !joints[n]), // names without a joint: that part can not be hit
    get time() {
      return f.time;
    },
    get state() {
      if (rec.fate === 'destroyed') return 'gone';
      if (rec.fate === 'spared') return 'surrendered';
      return f.time < f.wait ? 'tough' : 'armed';
    },
    get visible() {
      return f.time >= f.shownAt && rec.fate === 'spared';
    },
    get mayAttack() {
      return me.state === 'armed';
    }, // never again after the surrender
    get lockable() {
      return isArmed(f);
    },
    get left() {
      return leftOf(f);
    },
    jammed: (i) => parts[i].jammed > f.time,
    // Places for the camera, a hint or a marker: 'core' or the number of a mount. Returns the radius in metres, or 0.
    where(which, o) {
      const p = which === 'core' ? face : parts[which];
      if (!p?.joint) return 0;
      if (Array.isArray(o)) return aim.spot(p, o);
      const at = [0, 0, 0],
        r = aim.spot(p, at);
      [o.x, o.y, o.z] = at;
      return r;
    },
    tick(dt) {
      f.time += dt;
      if (f.time >= f.due) me.show();
    },
    // His cover is up and can be seen. Comes by itself `cover` seconds after the surrender; call it from the animation if you know better (then give cover: Infinity).
    show() {
      if (rec.fate !== 'spared' || f.shownAt < Infinity) return;
      f.shownAt = f.time;
      f.due = Infinity;
      on?.({ type: 'visible' });
    },
    // Outwitted: a tool goes without a blow (stuck in the floor, torn off by the crane). A bully without mounts gives up at once.
    disarm(i = rec.mounts.findIndex((h) => h > 0)) {
      f.out = [];
      if (i < 0 || rec.mounts[i] > 0) disarm(f, i);
      return f.out;
    },
    hit(b) {
      f.out = [];
      const kind = b.kind ?? 'fist',
        r = b.r ?? FIST;
      if (rec.fate === 'destroyed') none('gone');
      else if (kind === 'world') breakUp(f, 'world');
      else if (!POWER[kind]) throw new Error(`fight: unknown kind of blow ${kind}`);
      else if (isArmed(f)) hitTheArmed(b, kind, r);
      else hitTheBeaten(b, kind, r);
      return f.out;
    },
    // How strong, blow by blow. On the face you can read how far he is: 1 a bowl with a bare ring, 2 a deeper one, 3 the first tear, 4 a longer one, 5 it runs across him. Scratches run out from each.
    // `soot` means tears where the rig was dressed with { tears: true }; the old look has its own numbers.
    scar(damage, toy, at, crack) {
      for (const o of dentsOf(crack, damage?.tears)) me.dent(damage, toy, at, o);
    },
    // o: { r, dent, scrape, chip, soot, along } of skin/damage.js. `toy` = mesh.userData.toy, `at` in that mesh's own space.
    dent: (damage, toy, at, o) => addDent(rec, damage, toy, at, o),
  };
  return me;
}
