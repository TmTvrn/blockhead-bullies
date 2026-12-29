// What follows when a mount is spent, a tool falls, the face cracks. `f` is the state of one fight, made here and kept by fight.js.
const { max, min } = Math;
export const STOP = 3; // fresh blows on the face after the surrender that break him
const SHORT = 0.4; // s of `disarmed` that are still worth playing
export const POWER = { fist: [1, 1], ricochet: [1, 1], rocket: [99, 2], clap: [0, 0], pull: [0, 0] }; // on a mount, on the face

export function newFight({ id, joints, mounts, core, hits, record, tough, cover, jam, falls, on }) {
  const each = hits.mount ?? 2,
    whole = mounts.map((m) => m.hits ?? each),
    full = hits.core ?? 6,
    rec = {
      id,
      fate: 'armed',
      mounts: whole,
      core: full,
      crack: 0,
      pokes: 0,
      incident: false,
      dents: [],
      ...structuredClone(record),
    };
  if (rec.mounts.length !== mounts.length) rec.mounts = rec.fate === 'armed' ? whole : whole.map(() => 0);
  return {
    rec,
    full, // blows his face takes
    ...{ tough, cover, jam, falls, on },
    parts: mounts.map((m, i) => ({ ...m, i, tool: m.tool ?? m.node, joint: joints[m.node], jammed: 0 })),
    face: core && joints[core.node] ? { ...core, joint: joints[core.node] } : null,
    off: new Set(), // joints that have fallen
    out: [], // events of the call that runs
    time: 0,
    wait: 0, // until then he only gasps
    shownAt: rec.fate === 'spared' ? -1 : Infinity,
    due: Infinity, // then his cover is up
  };
}
export function say(f, type, o) {
  const e = { type, ...o };
  f.out.push(e);
  f.on?.(e);
}
export const isArmed = (f) => f.rec.fate === 'armed';
export const leftOf = (f) => f.rec.mounts.filter((h) => h > 0).length;
const toolsOf = (m) => [m.tool].flat();
const holds = (f, part) => f.rec.mounts[part.i] > 0;

function giveUp(f) {
  f.rec.fate = 'spared';
  f.rec.core = max(f.rec.core, STOP);
  f.due = f.time + f.cover;
  say(f, 'surrender');
  say(f, 'cancel');
  say(f, 'release');
}

/** The first of several tools is gone: he plays `disarmed`, but only until the next one would drop in it. */
function gasp(f) {
  const { tough: time, falls, off } = f;
  f.wait = f.time + time;
  const fallsOf = (part) => {
    if (!falls?.by) return falls?.[part.i] ?? Infinity;
    const there = toolsOf(part).filter((t) => !off.has(t));
    return min(...there.map((t) => falls.by[t] ?? Infinity));
  };
  const until = min(time, ...f.parts.filter((part) => holds(f, part)).map(fallsOf));
  if (until < SHORT) say(f, 'tough', { time, play: 'gasp', until: time });
  else say(f, 'tough', { time, play: 'disarmed', until });
}

/** Mount i is spent. */
export function disarm(f, i) {
  if (!isArmed(f)) return;
  const { rec, parts, off } = f,
    m = parts[i];
  rec.mounts[i] = 0;
  if (m) {
    const gone = toolsOf(m);
    for (const o of parts) {
      const its = toolsOf(o);
      if (its.length < gone.length && its.every((t) => gone.includes(t))) rec.mounts[o.i] = 0;
    }
    const hangs = parts.some((o) => o.tool === m.tool && holds(f, o));
    if (!hangs) for (const t of gone) off.add(t);
    say(f, hangs ? 'loose' : 'toolOff', { mount: i, tool: m.tool, left: leftOf(f) });
  }
  if (leftOf(f)) gasp(f);
  else giveUp(f);
}

export function breakUp(f, cause) {
  const armed = isArmed(f);
  f.rec.fate = 'destroyed';
  f.rec.core = 0;
  f.due = Infinity;
  say(f, 'burst', { cause, armed });
  say(f, 'release');
}

/** `n` blows on the face. It never heals. true: that was the last one it takes. */
export function crackFace(f, n) {
  const { rec, full } = f;
  rec.core = max(0, rec.core - n);
  rec.crack = max(rec.crack, full - rec.core, 1);
  if (rec.core > 0) say(f, 'crack', { level: rec.crack, of: full, share: min(1, rec.crack / full) });
  return rec.core <= 0;
}

export function hitMount(f, part, kind, power = 1) {
  const { rec, time } = f,
    { i } = part,
    free = part.jammed > time && (kind === 'fist' || kind === 'pull');
  if (kind === 'clap') part.jammed = time + f.jam;
  else if (kind === 'pull' && !free) {
    say(f, 'none', { why: 'closed', mount: i });
    return;
  }
  const was = rec.mounts[i],
    left = free ? 0 : max(0, was - POWER[kind][0] * power);
  rec.mounts[i] = left;
  say(f, 'mount', { mount: i, tool: part.tool, damage: was - left, left, jammed: part.jammed > time });
  if (!left) disarm(f, i);
}
