// One of the crew, ready to fight: his model, his acting, what falls when, what his attacks are.
//   const b = makeBody(id, cast, me, facts, { fx, into })    cast = his module (makeModel, makeActing, CARD, REEL)   me = { ...model, ...rig }   facts = his entry in crew.json
import * as T from 'three';
import { player, REEL as REELS } from '../../bullies-v2/reel.js';
import { fallTimes, FIRST } from '../kit/fight.js';
import { makeBurst } from '../kit/burst.js';
import { makeSkin } from './touch.js';
import { RULES } from './rules.js';
import REACH from './reach.json'; // measured by play.mjs --reach: from which distance and at which lean each attack really gets somebody
const { hypot, atan2, max, min } = Math,
  known = new Map();
// What the game needs to know of each attack: where to stand for it, which way it leans, what to draw on the floor.
export function attacksOf(id, facts) {
  const rules = RULES[id] ?? {},
    own = max(0.5, min(1.3, min(facts.r, facts.height * 0.32)));
  const list = facts.attacks
    .filter((a) => a.kind === 'attack' && !rules[a.name]?.skip)
    .map((a) => {
      const rule = rules[a.name] ?? {},
        lands = a.hits.filter((h) => h.by === 'slam' || h.by === 'blast'),
        tip = a.hits.find((h) => h.by.startsWith('reach')) ?? { at: a.full.at },
        first = lands[0]?.at ?? tip.at,
        marks = rule.marks?.slice() ?? lands.map((h) => [h.t, h.at[0], h.at[2], h.r]);
      const m = marks[0],
        ax = m ? m[1] : first[0],
        az = m ? m[2] : first[2],
        d = lands.length
          ? lands.reduce((s, h) => s + hypot(h.at[0], h.at[2]), 0) / lands.length
          : hypot(ax, az) * (m ? 1 : 0.78),
        bear = az > 0.3 && hypot(ax, az) > 0.6 && !rule.dash && !rule.shots ? max(-0.7, min(0.7, atan2(ax, az))) : 0,
        from = rule.from ?? max(own + 0.75, d);
      // Measured beats guessed. What only spills (slime, drops) touches nobody by itself: there the spot where it comes down counts.
      const r = REACH[id]?.[a.name],
        wet =
          a.hits.some((h) => /puddle|pool|drops|blobs|spray|slime|goo/.test(h.by)) && hypot(tip.at[0], tip.at[2]) > 2,
        spill = rule.spill ?? ((r?.spill || (r && wet)) && [a.hits[0]?.t ?? a.full.t, tip.at[0], tip.at[2], 0.8]);
      if (spill) marks.push(spill);
      if (spill && r && !r.spill && hypot(spill[1], spill[2]) > 0.5) {
        const d = hypot(spill[1], spill[2]);
        Object.assign(r, {
          from: d,
          lo: max(1, d - 0.8),
          hi: d + 0.7,
          bear: max(-0.7, min(0.7, atan2(spill[1], spill[2]))),
          spill: true,
        });
      }
      if (r && !rule.dash && !rule.shots)
        return {
          name: a.name,
          rule,
          marks,
          spill,
          bear: r.bear,
          from: rule.from ?? r.from,
          near: rule.near ?? r.lo,
          hi: r.hi,
          far: max(a.far, 1.2),
          line: !marks.length,
          strike: a.strike,
          seconds: a.seconds,
          hits: a.hits.map((h) => h.t),
          tell: a.tell,
        };
      return {
        name: a.name,
        rule,
        marks,
        bear,
        from,
        near: rule.near ?? max(own + 0.45, from - 1.3),
        far: max(a.far, 1.2),
        line: !lands.length && !rule.shots,
        strike: a.strike,
        seconds: a.seconds,
        hits: a.hits.map((h) => h.t),
        tell: a.tell,
      };
    });
  return list;
}
export function makeBody(id, cast, me, facts, { fx = null, into, floor = 0, land } = {}) {
  REELS[id] = cast.REEL ?? REELS[id];
  const REEL = REELS[id],
    state = {
      time: 3,
      phase: 'idle',
      p: 0,
      move: 0,
      flash: 0,
      mode: '',
      yaw: 0,
      enraged: false,
      locked: false,
      reduce: false,
      extra: { calm: false },
    };
  me.live ??= {};
  const b = {
    id,
    me,
    state,
    REEL,
    CARD: cast.CARD,
    facts,
    player: player(id, state),
    mounts: me.mounts ?? FIRST[id]?.mounts ?? [],
    core: me.core ?? FIRST[id]?.core,
    attacks: attacksOf(id, facts),
    listen: null,
    v: new T.Vector3(),
    wires: fx?.wire(me) ?? null,
  };
  // Everything his acting asks of the effects goes past us first: where his stamp makes a dent in the floor, there it hurts.
  const base = fx ?? { emit() {}, attach: () => ({ free() {}, turn: () => 0 }) };
  me.fx = Object.create(base, {
    emit: {
      value: (n, o) => {
        b.listen?.(n, o);
        base.emit(n, o);
      },
      writable: true,
    },
  });
  b.act = cast.makeActing(me);
  b.act.pose(state);
  b.act.tick?.(1 / 60, null);
  me.root.updateMatrixWorld(true);
  const act = (what) => Object.keys(REEL).find((n) => REEL[n][0][2]?.extra?.act === what);
  b.clipOf = (what) => act(what) ?? Object.keys(REEL).find((n) => new RegExp(what.slice(0, 5), 'i').test(n));
  const D = Object.values(REEL)
    .flat()
    .find((s) => s[2]?.extra?.act === 'disarmed');
  if (D && b.mounts.length > 1) {
    if (!known.has(id)) known.set(id, fallTimes(me, b.act, b.mounts, D[1]));
    b.falls = known.get(id);
  }
  b.skin = makeSkin(me);
  b.burst = makeBurst(me, { into, floor, seed: 7, land });
  return b;
}
