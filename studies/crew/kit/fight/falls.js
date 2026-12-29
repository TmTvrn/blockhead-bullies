// When does the clip `disarmed` drop the tool of each mount? Seconds from its beginning, Infinity if not within `span`. Asks his acting for one pose after the other and watches where every tool
// is as seen from its parent and the four joints it is nearest to: it has moved for all of them only when the tool itself goes. Afterwards he stands idle. `long` = how many seconds the act lasts.
const { hypot, max, min } = Math;
const STEP = 1 / 30,
  STILL = 0.12, // units a tool may shift and still counts as held
  AWAY = 0.6, // units from all its neighbours: it is off
  NEIGHBOURS = 8,
  NEAREST = 5; // of them count first

const far = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const isUnder = (o, j) => {
  for (; o; o = o.parent) if (o === j) return true;
  return false;
};
const isSeen = (o) => {
  for (; o; o = o.parent) if (!o.visible) return false;
  return true;
};
/** Place in the world, and size. */
const placeOf = (j) => {
  const e = j.matrixWorld.elements;
  return [e[12], e[13], e[14], hypot(e[0], e[1], e[2])];
};
/** The place p as joint j sees it, in units of that joint. */
const seenBy = (j, p) => {
  const e = j.matrixWorld.elements,
    s = e[0] ** 2 + e[1] ** 2 + e[2] ** 2 || 1;
  return [0, 4, 8].map((k) => ((p[0] - e[12]) * e[k] + (p[1] - e[13]) * e[k + 1] + (p[2] - e[14]) * e[k + 2]) / s);
};

/** One tool: who is near it, and how it lies to them while he still has it. */
function watcherOf(t, J, others) {
  const p = placeOf(J[t]),
    near = others
      .map((n) => ({ n, d: J[t].parent === J[n] ? 0 : far(p, placeOf(J[n])) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, NEIGHBOURS)
      .map(({ n }) => ({ n, was: seenBy(J[n], p) }));
  return { t, size: p[3], near, held: 0, heldByOthers: 0, off: Infinity, later: Infinity };
}

/** Who has left the joint `heart` himself does not count as a neighbour: a joint that stays where it was while he goes away (the leg he hopped out of still has its piston), or half a skirt with the blade on it. -> a function that names them now. */
function strayFinder(J, others, heart) {
  const first = new Map(others.map((n) => [n, placeOf(J[n])])),
    from = first.get(heart),
    unit = from[3] || 1,
    local = new Map(others.map((n) => [n, seenBy(J[heart], first.get(n))]));
  return () => {
    const gone = far(placeOf(J[heart]), from) / unit,
      strays = new Set();
    for (const n of others) {
      if (n === heart) continue;
      const p = placeOf(J[n]),
        left = far(seenBy(J[heart], p), local.get(n));
      if (left > 3.5 || (left > 1 && gone > 0.6 && far(p, first.get(n)) / unit < gone * 0.25)) strays.add(n);
    }
    return strays;
  };
}

/** Second s of the clip: is it still on him? */
function watch(w, J, s, strays) {
  if (w.off < Infinity) return;
  const p = placeOf(J[w.t]),
    ways = w.near.map(({ n, was }) => far(seenBy(J[n], p), was)),
    moved = min(...ways.slice(0, NEAREST)),
    alone = min(...ways.filter((_, i) => !strays.has(w.near[i].n)));
  if (moved < STILL) w.held = s;
  if (moved > AWAY || p[3] < w.size * 0.1 || !isSeen(J[w.t])) w.off = max(0, w.held - STEP);
  if (alone < STILL) w.heldByOthers = s;
  if (alone > AWAY && w.later === Infinity) w.later = max(0, w.heldByOthers - STEP);
}

export function fallTimes(rig, acting, mounts, long, { span = 1.6, state = {}, core = rig.core } = {}) {
  const J = rig.joints,
    calm = { move: 0, flash: 0, mode: '' };
  const pose = (s) => {
    acting.pose({ ...calm, ...s, ...state });
    rig.root.updateMatrixWorld(true);
  };
  const act = (s) => pose({ time: s, phase: 'act', p: s / long, extra: { from: 0.6, act: 'disarmed' } });
  act(0);

  const tools = mounts.map((m) => [m.tool ?? m.node].flat().filter((n) => J[n])),
    others = Object.keys(J).filter((n) => !tools.flat().some((t) => isUnder(J[n], J[t]))),
    perMount = tools.map((l) => l.map((t) => watcherOf(t, J, others))),
    all = perMount.flat(),
    heart = core && others.includes(core.node) ? core.node : null;
  if (heart)
    for (const w of all)
      if (!w.near.some(({ n }) => n === heart)) w.near.push({ n: heart, was: seenBy(J[heart], placeOf(J[w.t])) });
  const straysNow = heart ? strayFinder(J, others, heart) : () => new Set();

  for (let s = 0; s <= long; s += STEP) {
    if (s > span && !all.some((w) => w.off === Infinity && w.later < Infinity)) break;
    act(s);
    const strays = straysNow();
    for (const w of all) watch(w, J, s, strays);
  }
  // Only where nothing leaves ALL his neighbours: then those that went with it, or stayed behind with it, are left out.
  for (const w of all) {
    if (w.off === Infinity) w.off = w.later;
    if (w.off > span) w.off = Infinity;
  }
  pose({ time: long, phase: 'idle', p: 0, extra: {} });
  return Object.assign(
    perMount.map((l) => min(Infinity, ...l.map((w) => w.off))),
    { by: Object.fromEntries(all.map((w) => [w.t, w.off])) },
  );
}
