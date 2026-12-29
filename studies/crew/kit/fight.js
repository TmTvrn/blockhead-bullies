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
const { abs, hypot, max, min, round } = Math;
const FIST = 0.16,
  STOP = 3,
  DENTS = 24,
  FRONT = 0.3; // FRONT: at most 72 degrees from the side
const SHORT = 0.4; // s of `disarmed` that are still worth playing
const POWER = { fist: [1, 1], ricochet: [1, 1], rocket: [99, 2], clap: [0, 0], pull: [0, 0] }; // on a mount, on the face
// The three finished bullies have no mounts of their own yet.
// THE SWITCH for how the crew looks beaten: true = bowls, bare metal and tears (bullies-v2/skin/damage.js), false = the gray dents of the owner's approved page. Showroom, fights, arena and damage.cjs all read it here.
export const TEARS = true;
export const FIRST = {
  saw: {
    mounts: ['L', 'R'].map((n, i) => ({ node: 'wrist' + n, tool: 'blade' + n, at: [i ? -0.8 : 0.8, 0, 0], r: 0.75 })),
    core: { node: 'neck', at: [0, 1.1, 1.06], r: 1.2, half: [1.1, 1.1] },
  },
  bomb: {
    mounts: [{ node: 'fuse0', at: [0, 0.15, 0], r: 0.6 }],
    core: { node: 'petal0', at: [0, 0.95, 0.45], r: 1.35, half: [1.28, 1.26] },
  },
  walker: {
    mounts: ['L', 'R'].map((n, i) => ({ node: 'rack' + n, at: [i ? -1.6 : 1.6, 0, -0.1], r: 1.1 })),
    core: { node: 'head', at: [0, 1.92, 1.82], r: 1.8, half: [1.71, 1.8] },
  },
};
const read = (o, p) => {
  if (Array.isArray(p)) {
    o[0] = p[0];
    o[1] = p[1];
    o[2] = p[2];
  } else {
    o[0] = p.x;
    o[1] = p.y;
    o[2] = p.z;
  }
  return o;
};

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
  const full = { mount: hits.mount ?? 2, core: hits.core ?? 6 },
    fresh = mounts.map((m) => m.hits ?? full.mount);
  const parts = mounts.map((m, i) => ({ ...m, i, tool: m.tool ?? m.node, joint: joints[m.node], jammed: 0 })),
    face = core && joints[core.node] ? { ...core, joint: joints[core.node] } : null;
  const lost = [...mounts, ...(core ? [core] : [])].filter((m) => !joints[m.node]).map((m) => m.node); // names without a joint: that part can not be hit
  const rec = {
    id,
    fate: 'armed',
    mounts: fresh,
    core: full.core,
    crack: 0,
    pokes: 0,
    incident: false,
    dents: [],
    ...structuredClone(record),
  };
  if (rec.mounts.length !== mounts.length) rec.mounts = rec.fate === 'armed' ? fresh : fresh.map(() => 0);
  let time = 0,
    wait = 0,
    shownAt = rec.fate === 'spared' ? -1 : Infinity,
    due = Infinity,
    out = [];
  const presses = []; // the last ones that are used up
  const use = (n) => {
    if (n != null && !presses.includes(n) && presses.push(n) > 16) presses.shift();
  };
  const P = [0, 0, 0],
    D = [0, 0, 0],
    C = [0, 0, 0];
  const say = (type, o) => {
      const e = { type, ...o };
      out.push(e);
      on?.(e);
      return e;
    },
    armed = () => rec.fate === 'armed',
    left = () => rec.mounts.filter((h) => h > 0).length;

  // Middle of a part in the world, and its radius in metres.
  function spot(part, o) {
    part.joint.updateWorldMatrix?.(true, false);
    const e = part.joint.matrixWorld.elements,
      [x, y, z] = part.at;
    for (let k = 0; k < 3; k++) o[k] = e[k] * x + e[4 + k] * y + e[8 + k] * z + e[12 + k];
    return part.r * hypot(e[0], e[1], e[2]);
  }
  // How far the fist is from a part: below 0 it is in it (-1 = dead center), above 0 the gap in metres. It is as thick as it is, and moves on by that much.
  function gap(part, r, way) {
    const R = spot(part, C),
      x = C[0] - P[0],
      y = C[1] - P[1],
      z = C[2] - P[2],
      s = way ? max(0, min(r, x * D[0] + y * D[1] + z * D[2])) : 0,
      d = hypot(x - D[0] * s, y - D[1] * s, z - D[2] * s);
    return d <= R ? d / R - 1 : d - R;
  }
  // The part that was touched. What it hit squarely beats what is merely near; nothing farther away than the fist is thick is ever hit.
  function struck(b, r) {
    read(P, b.point);
    let l = 0;
    if (b.dir) {
      read(D, b.dir);
      l = hypot(...D);
    }
    for (let k = 0; k < 3; k++) D[k] = l ? D[k] / l : 0;
    let best = null,
      least = r;
    if (face) {
      const g = gap(face, r, l);
      if (g <= least) {
        best = face;
        least = g;
      }
    }
    for (const m of parts)
      if (rec.mounts[m.i] > 0 && m.joint) {
        const g = gap(m, r, l);
        if (g < least) {
          best = m;
          least = g;
        }
      }
    return best;
  }

  // After struck(): is it the plate itself, from the front? A quarter of the fist may stick out over its edge, no more.
  function onPlate(r) {
    const e = face.joint.matrixWorld.elements,
      s = hypot(e[0], e[1], e[2]),
      [w, h] = face.half ?? [face.r * 0.92, face.r * 0.92],
      along = (k) => (P[0] - C[0]) * e[k] + (P[1] - C[1]) * e[k + 1] + (P[2] - C[2]) * e[k + 2];
    spot(face, C);
    return (
      abs(along(0)) / s <= w * s + r / 4 &&
      abs(along(4)) / s <= h * s + r / 4 &&
      along(8) / s >= -r / 4 &&
      (!hypot(...D) || -(D[0] * e[8] + D[1] * e[9] + D[2] * e[10]) / s >= FRONT)
    );
  }

  function giveUp() {
    rec.fate = 'spared';
    rec.core = max(rec.core, STOP);
    due = time + cover;
    say('surrender');
    say('cancel');
    say('release');
  }
  const off = new Set(),
    tools = (m) => [m.tool].flat();
  function disarm(i) {
    if (!armed()) return;
    const m = parts[i];
    rec.mounts[i] = 0;
    if (m)
      for (const o of parts)
        if (tools(o).length < tools(m).length && tools(o).every((t) => tools(m).includes(t))) rec.mounts[o.i] = 0;
    if (m && !parts.some((o) => o.tool === m.tool && rec.mounts[o.i] > 0)) for (const t of tools(m)) off.add(t);
    if (m)
      say(parts.some((o) => o.tool === m.tool && rec.mounts[o.i] > 0) ? 'loose' : 'toolOff', {
        mount: i,
        tool: m.tool,
        left: left(),
      });
    if (left()) {
      wait = time + tough;
      const until = min(
        tough,
        ...parts
          .filter((o) => rec.mounts[o.i] > 0)
          .flatMap((o) =>
            falls?.by
              ? tools(o)
                  .filter((t) => !off.has(t))
                  .map((t) => falls.by[t] ?? Infinity)
              : (falls?.[o.i] ?? Infinity),
          ),
      );
      say(
        'tough',
        until < SHORT ? { time: tough, play: 'gasp', until: tough } : { time: tough, play: 'disarmed', until },
      );
    } else giveUp();
  }
  function breakUp(cause) {
    const was = armed();
    rec.fate = 'destroyed';
    rec.core = 0;
    due = Infinity;
    say('burst', { cause, armed: was });
    say('release');
  }
  function crack(n) {
    rec.core = max(0, rec.core - n);
    rec.crack = max(rec.crack, full.core - rec.core, 1);
    if (rec.core > 0) say('crack', { level: rec.crack, of: full.core, share: min(1, rec.crack / full.core) });
    return rec.core <= 0;
  }

  function onMount(m, b, kind) {
    const i = m.i,
      free = m.jammed > time && (kind === 'fist' || kind === 'pull');
    if (kind === 'clap') m.jammed = time + jam;
    else if (kind === 'pull' && !free) return say('none', { why: 'closed', mount: i });
    const was = rec.mounts[i];
    rec.mounts[i] = free ? 0 : max(0, was - POWER[kind][0] * (b.power ?? 1));
    say('mount', { mount: i, tool: m.tool, damage: was - rec.mounts[i], left: rec.mounts[i], jammed: m.jammed > time });
    if (!rec.mounts[i]) disarm(i);
  }

  const me = {
    record: rec,
    lost,
    get time() {
      return time;
    },
    get state() {
      return rec.fate === 'destroyed'
        ? 'gone'
        : rec.fate === 'spared'
          ? 'surrendered'
          : time < wait
            ? 'tough'
            : 'armed';
    },
    get visible() {
      return time >= shownAt && rec.fate === 'spared';
    },
    get mayAttack() {
      return me.state === 'armed';
    }, // never again after the surrender
    get lockable() {
      return armed();
    },
    get left() {
      return left();
    },
    jammed: (i) => parts[i].jammed > time,
    // Places for the camera, a hint or a marker: 'core' or the number of a mount. Returns the radius in metres, or 0.
    where(which, o) {
      const p = which === 'core' ? face : parts[which];
      if (!p?.joint) return 0;
      const r = spot(p, C);
      if (Array.isArray(o)) read(o, C);
      else {
        o.x = C[0];
        o.y = C[1];
        o.z = C[2];
      }
      return r;
    },
    tick(dt) {
      time += dt;
      if (time >= due) me.show();
    },
    // His cover is up and can be seen. Comes by itself `cover` seconds after the surrender; call it from the animation if you know better (then give cover: Infinity).
    show() {
      if (rec.fate !== 'spared' || shownAt < Infinity) return;
      shownAt = time;
      due = Infinity;
      on?.({ type: 'visible' });
    },
    // Outwitted: a tool goes without a blow (stuck in the floor, torn off by the crane). A bully without mounts gives up at once.
    disarm(i = rec.mounts.findIndex((h) => h > 0)) {
      out = [];
      if (i < 0 || rec.mounts[i] > 0) disarm(i);
      return out;
    },
    hit(b) {
      out = [];
      const kind = b.kind ?? 'fist';
      if (rec.fate === 'destroyed') {
        say('none', { why: 'gone' });
        return out;
      }
      if (kind === 'world') {
        breakUp('world');
        return out;
      }
      if (!POWER[kind]) throw new Error(`fight: unknown kind of blow ${kind}`);
      if (!armed()) {
        // Given up. Only a new press, made while his cover could be seen, that lands on the face.
        const meant =
          kind === 'fist' && b.fresh === true && time - (b.age ?? 0) >= shownAt && !presses.includes(b.press);
        if (kind === 'fist' && !me.visible) use(b.press); // its second fist comes too late as well
        if (!meant || !b.point) {
          say('none', { why: 'cancelled' });
          return out;
        }
        if (!face || struck(b, b.r ?? FIST) !== face || !onPlate(b.r ?? FIST)) {
          say('none', { why: 'body' });
          return out;
        }
        use(b.press);
        rec.pokes++;
        const over = crack(1);
        if (rec.pokes >= STOP && !rec.incident) {
          rec.incident = true;
          say('incident');
        }
        if (over) breakUp('fist');
        return out;
      }
      use(b.press);
      if (kind === 'clap' && !b.point) {
        for (const m of parts) if (rec.mounts[m.i] > 0) onMount(m, b, kind);
        if (!out.length) say('none', { why: 'body' });
        return out;
      }
      const part = struck(b, b.r ?? FIST);
      if (!part) say('none', { why: 'body' });
      else if (part === face) {
        const n = POWER[kind][1] * (b.power ?? 1);
        if (!n) say('none', { why: 'closed' });
        else if (crack(n)) breakUp(kind);
      } else if (kind !== 'clap' && !me.jammed(part.i) && guard?.(part.i, kind))
        say('none', { why: 'closed', mount: part.i }); // the moment is wrong: it clinks
      else onMount(part, b, kind);
      return out;
    },
    // How strong, blow by blow. On the face you can read how far he is: 1 a bowl with a bare ring, 2 a deeper one, 3 the first tear, 4 a longer one, 5 it runs across him. Scratches run out from each.
    // `soot` means tears where the rig was dressed with { tears: true }; the old look has its own numbers.
    scar(damage, toy, at, crack) {
      const s = crack?.share ?? 0,
        new_ = damage?.tears,
        along = crack && { x: 0.8, y: 0.6 - crack.level * 0.3, z: 0 };
      if (!crack) return me.dent(damage, toy, at, new_ ? { r: 0.42, dent: 1, scrape: 0.8, chip: 1 } : { r: 0.26 });
      if (new_)
        me.dent(damage, toy, at, {
          r: 0.52 + 0.06 * s,
          dent: 0.9 + 0.25 * s,
          scrape: 1,
          chip: 1,
          soot: max(0, s - 0.38) * 2,
        });
      else me.dent(damage, toy, at, { r: 0.3 + 0.25 * s, dent: 1, scrape: 1, chip: 1 });
      me.dent(damage, toy, at, { r: 0.4 + 0.3 * s, dent: new_ ? 0 : 0.2, scrape: 1, chip: new_ ? 0 : 0.5, along });
    },
    // o: { r, dent, scrape, chip, soot, along } of skin/damage.js. `toy` = mesh.userData.toy, `at` in that mesh's own space.
    dent(damage, toy, at, o = {}) {
      const a = o.along ?? { x: Math.sin(at.x * 37 + rec.dents.length), y: 0.4, z: Math.cos(at.z * 53) },
        c = (v) => round(v * 100);
      const d = [
        toy,
        c(at.x),
        c(at.y),
        c(at.z),
        c(o.r ?? 0.2),
        c(o.dent ?? 1),
        c(o.scrape ?? 0.8),
        c(o.chip ?? 0.8),
        c(o.soot ?? 0),
        c(a.x),
        c(a.y),
        c(a.z),
      ];
      rec.dents.push(d);
      if (rec.dents.length > DENTS) rec.dents.shift();
      stamp(damage, d);
    },
  };
  return me;
}
// A dent is twelve whole numbers: which mesh, then hundredths: place (3), size, dent, scrape, chip, soot, way of the scratches (3).
const stamp = (damage, d) => {
  const [, x, y, z, r, dent, scrape, chip, soot, ax, ay, az] = d.map((v) => v / 100);
  damage?.hit(d[0], { x, y, z }, { r, dent, scrape, chip, soot, along: { x: ax, y: ay, z: az } });
};
export function wearDents(record, damage) {
  damage.clear?.();
  for (const d of record.dents) stamp(damage, d);
}

// When does the clip `disarmed` drop the tool of each mount? Seconds from its beginning, Infinity if not within `span`. Asks his acting for one pose after the other and watches where every tool
// is as seen from its parent and the four joints it is nearest to: it has moved for all of them only when the tool itself goes. Afterwards he stands idle. `long` = how many seconds the act lasts.
export function fallTimes(rig, acting, mounts, long, { span = 1.6, state = {}, core = rig.core } = {}) {
  // Who does not count as his neighbour: a joint that stays where it was while he goes away (the leg he hopped out of still has its piston), and one that has left him itself (half a skirt with the blade on it).
  const J = rig.joints,
    tools = mounts.map((m) => [m.tool ?? m.node].flat().filter((n) => J[n])),
    under = (o, j) => {
      for (; o; o = o.parent) if (o === j) return true;
      return false;
    };
  const others = Object.keys(J).filter((n) => !tools.flat().some((t) => under(J[n], J[t]))),
    at = (n) => {
      const e = J[n].matrixWorld.elements;
      return [e[12], e[13], e[14], hypot(e[0], e[1], e[2])];
    },
    far = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const seenBy = (n, p) => {
    const e = J[n].matrixWorld.elements,
      s = e[0] ** 2 + e[1] ** 2 + e[2] ** 2 || 1;
    return [0, 4, 8].map((k) => ((p[0] - e[12]) * e[k] + (p[1] - e[13]) * e[k + 1] + (p[2] - e[14]) * e[k + 2]) / s);
  }; // in units of that joint
  const act = (s) => {
    acting.pose({
      time: s,
      phase: 'act',
      p: s / long,
      move: 0,
      flash: 0,
      mode: '',
      extra: { from: 0.6, act: 'disarmed' },
      ...state,
    });
    rig.root.updateMatrixWorld(true);
  };
  act(0);
  const seen = (o) => {
    for (; o; o = o.parent) if (!o.visible) return false;
    return true;
  };
  const watch = tools.map((l) =>
    l.map((t) => {
      const p = at(t);
      return {
        t,
        size: p[3],
        near: others
          .map((n) => ({ n, d: J[t].parent === J[n] ? 0 : far(p, at(n)) }))
          .sort((a, b) => a.d - b.d)
          .slice(0, 8)
          .map(({ n, d }) => ({ n, d, was: seenBy(n, p) })),
        calm: 0,
        calm2: 0,
        off: Infinity,
        later: Infinity,
      };
    }),
  );
  const first = Object.fromEntries(others.map((n) => [n, at(n)])),
    heart = core && first[core.node] ? core.node : null,
    from = heart ? first[heart] : null,
    unit = from?.[3] || 1,
    strays = new Set();
  if (heart)
    for (const w of watch.flat())
      if (!w.near.some(({ n }) => n === heart)) w.near.push({ n: heart, was: seenBy(heart, at(w.t)) });
  const local = heart && Object.fromEntries(others.map((n) => [n, seenBy(heart, first[n])]));
  for (let s = 0; s <= long; s += 1 / 30) {
    if (s > span && !watch.flat().some((w) => w.off === Infinity && w.later < Infinity)) break;
    act(s);
    strays.clear();
    if (heart) {
      const gone = far(at(heart), from) / unit;
      for (const n of others) {
        if (n === heart) continue;
        const p = at(n),
          left = far(seenBy(heart, p), local[n]);
        if (left > 3.5 || (left > 1 && gone > 0.6 && far(p, first[n]) / unit < gone * 0.25)) strays.add(n);
      }
    }
    for (const w of watch.flat()) {
      if (w.off < Infinity) continue;
      const p = at(w.t),
        ways = w.near.map(({ n, was }) => far(seenBy(n, p), was)),
        moved = min(...ways.slice(0, 5)),
        alone = min(...ways.filter((_, i) => !strays.has(w.near[i].n)));
      if (moved < 0.12) w.calm = s;
      if (moved > 0.6 || p[3] < w.size * 0.1 || !seen(J[w.t])) w.off = max(0, w.calm - 1 / 30);
      if (alone < 0.12) w.calm2 = s;
      if (alone > 0.6 && w.later === Infinity) w.later = max(0, w.calm2 - 1 / 30);
    }
  }
  // Only where nothing leaves ALL his neighbours: then those that went with it, or stayed behind with it, are left out.
  for (const w of watch.flat()) {
    if (w.off === Infinity) w.off = w.later;
    if (w.off > span) w.off = Infinity;
  }
  acting.pose({ time: long, phase: 'idle', p: 0, move: 0, flash: 0, mode: '', extra: {}, ...state });
  rig.root.updateMatrixWorld(true);
  return Object.assign(
    watch.map((l) => min(Infinity, ...l.map((w) => w.off))),
    { by: Object.fromEntries(watch.flat().map((w) => [w.t, w.off])) },
  );
}

// "Know When to Stop": one incident per bully at most, for ever, whatever became of him. Hand in every record when it changes, or all of them at the end.
export function makeTally(saved) {
  const seen = new Map(saved ?? []),
    count = (f) => [...seen.values()].filter(f).length;
  return {
    note(r) {
      seen.set(r.id, { fate: r.fate, incident: r.incident || !!seen.get(r.id)?.incident });
    },
    get incidents() {
      return count((r) => r.incident);
    },
    get spared() {
      return count((r) => r.fate === 'spared');
    },
    get destroyed() {
      return count((r) => r.fate === 'destroyed');
    },
    get clean() {
      return !count((r) => r.incident);
    },
    toJSON: () => [...seen],
  };
}
