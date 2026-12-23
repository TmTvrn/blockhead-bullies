// Everything the course lists by name: springs, bells, gates, marbles and the
// rest. One line in FITTINGS is a list on the course, the state Stage keeps for
// it, the model, how far off it is still drawn, and what the model wants to know.
import { clamp01, ease } from '../core/math.js';
import { makeBell } from './props/bell.js';
import { makeCrate, makeWall } from './props/boxes.js';
import { makeDrawer } from './props/drawer.js';
import { makeGate } from './props/gate.js';
import { makeGrip } from './props/grip.js';
import { makeMallet, makeRailSaw, makeSawRail } from './props/hazards.js';
import { makeMarbles, makeShooter } from './props/marbles.js';
import { makeSign } from './props/signs.js';
import { makeSpring } from './props/spring.js';
import { makeYarn } from './props/yarn.js';
import { shade } from './pool.js';

const { sin, cos, hypot, min, atan2 } = Math;
const FAR = 58;
const nothing = {};

const FITTINGS = [
  {
    list: 'springs', make: makeSpring,
    tell: (s, _m, { hero: h }) => ({ press: h.state === 'press' && h.pad.at === s ? ease(h.age / h.pad.time) : 0, age: s.age }),
  },
  {
    list: 'grips', far: 75, make: (g) => makeGrip(g.style, g.length ? { length: g.length } : {}),
    tell: (g, m, stage, _t, dt) => {
      m.near = (m.near || 0) + ((stage.focus === g ? 1 : 0) - (m.near || 0)) * min(1, dt * 14);
      return { near: m.near, held: g.held };
    },
  },
  {
    list: 'gates', far: 80, make: makeGate,
    tell: (g, _m, { hero: h }) => {
      // The band stretches in the gate's own frame.
      const dx = h.x - g.x;
      const dz = h.z - g.z;
      const s = sin(g.yaw);
      const c = cos(g.yaw);
      return { pull: h.state === 'sling' && h.gate === g ? h.stretch : 0, x: dx * c - dz * s, y: 0.8, z: dx * s + dz * c };
    },
  },
  {
    list: 'drawers', make: (d) => makeDrawer(d.w, d.h, d.d),
    tell: (d, m) => {
      const out = d.out * (d.d - 0.12);
      m.root.position.set(d.x + sin(d.yaw) * out, d.y, d.z + cos(d.yaw) * out);
      return { out: d.out };
    },
  },
  { list: 'bells', far: 75, make: makeBell, tell: (b) => ({ rung: b.rung, age: b.age }) },
  { list: 'shooters', state: 'bigs', far: 75, make: makeShooter, tell: (_s, _m, _stage, t) => ({ spin: t * 1.4 }) },
  { list: 'yarns', make: makeYarn, tell: () => nothing },
  { list: 'mallets', make: (m) => makeMallet(m.len ?? 3, m.arms ?? 2), tell: (m) => ({ angle: m.angle }) },
  { list: 'crates', make: makeCrate, tell: () => ({ hit: 0 }) },
  { list: 'walls', make: (w) => makeWall(w.w, w.h, w.d), tell: () => nothing },
  { list: 'signs', make: (s) => makeSign(s.kind) },
];
// Marbles knocked out of somebody, at most this many in the picture.
const LOOSE = 48;

export function makeFittings({ scene, course, eye }) {
  function place(prop, x, y, z, yaw = 0) {
    shade(prop.root);
    prop.root.position.set(x, y, z);
    prop.root.rotation.y = yaw;
    scene.add(prop.root);
    return prop;
  }
  const rows = FITTINGS.map(({ list, state = list, far = FAR, make, tell }) => ({
    state, far, tell, models: course[list].map((o) => place(make(o), o.x, o.y, o.z, o.yaw)),
  })).filter((r) => r.tell && r.models.length);

  // A saw on a rail lies between two points, not on one.
  const rails = course.rails.map(({ from: a, to: b, y }) => {
    const yaw = atan2(-(b.z - a.z), b.x - a.x);
    const [rail, saw] = [makeSawRail(hypot(b.x - a.x, b.z - a.z)), makeRailSaw()]
      .map((prop) => place(prop, (a.x + b.x) / 2, y, (a.z + b.z) / 2, yaw));
    return { rail, saw };
  });

  const most = course.marbles.length + LOOSE;
  const marbles = makeMarbles(most);
  marbles.mesh.castShadow = false;
  scene.add(marbles.mesh);

  function drawMarbles(stage, t) {
    const h = stage.hero;
    let n = 0;
    const bead = (x, y, z, k, size = 1) => {
      // Nothing may fill the lens.
      const d = hypot(x - eye.x, y - eye.y, z - eye.z);
      if (d < 3.2) return;
      size *= clamp01((d - 3.2) / 2);
      marbles.set(n++, x, y + 0.08 * sin(t * 2.6 + x + z), z, t * 1.8 + k, size);
    };
    for (let i = 0; i < stage.gems.length; i++) {
      const g = stage.gems[i];
      if (!g.taken && hypot(g.x - h.x, g.z - h.z) < 70) bead(g.x, g.y, g.z, i);
    }
    for (const g of stage.loose) if (g.age >= 0 && n < most) bead(g.x, g.y, g.z, n, 0.86);
    marbles.count = n;
  }

  return {
    update(stage, t, dt) {
      const h = stage.hero;
      const near = (o, far) => hypot(o.x - h.x, o.z - h.z) < far;
      for (const { state, far, models, tell } of rows) {
        const things = stage[state];
        for (let i = 0; i < things.length; i++) {
          const o = things[i];
          const m = models[i];
          m.root.visible = !o.taken && !o.dead && near(o, far);
          if (m.root.visible) m.update(tell(o, m, stage, t, dt), t, dt);
        }
      }
      stage.rails.forEach((r, i) => {
        const { rail, saw } = rails[i];
        rail.root.visible = saw.root.visible = !r.dead && near(r.from, FAR);
        if (saw.root.visible) saw.update({ x: r.at, spin: t * 14 }, t, dt);
      });
      drawMarbles(stage, t);
    },
  };
}
