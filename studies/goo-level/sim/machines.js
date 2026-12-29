// Words for everything that does something: taps, hooks, cables, knobs, things to hit, places that call. See words.js.
import { cable as runCable } from '../../../game/src/game/course/things/cable.js';

const { hypot, abs, max } = Math;

export function thingWords(k, now) {
  const { L } = k;
  // { at, before?(L, dt), tick?(L, dt), hold?, target?, danger?(h), always?, range?, view: 'name for the picture', ...anything }
  k.thing = (t) => {
    t.partId = now.part.id;
    L.things.push(t);
    return t;
  };
  // Something a fist can hit. hit(blow) is called on the target itself (`this`); return 'clink' to bounce him off.
  k.target = (o) => ({
    minor: true,
    dead: false,
    r: 0.6,
    h: 1.2,
    vx: 0,
    vz: 0,
    kind: 'thing',
    ...o,
    hit(s, b) {
      s.freeze = max(s.freeze, 0.03);
      const out = o.hit.call(this, b) ?? 'hit';
      s.emit({
        type: out === 'clink' ? 'clink' : 'hit',
        kind: o.kind ?? 'thing',
        x: b.x,
        y: b.y,
        z: b.z,
        yaw: b.yaw,
        power: b.dmg,
      });
      return out;
    },
  });
  // A place that calls: enter(L) once (or every time with again: true) when he is within r and about as high.
  k.trigger = ([x, y, z], r, enter, o = {}) =>
    k.thing({
      at: { x, y, z },
      tick() {
        const h = L.s.hero;
        const inside = hypot(h.x - x, h.z - z) < r && abs(h.y - y) < (o.tall ?? 2.5);
        if (inside && !this.was && !(this.done && !o.again)) {
          this.done = true;
          enter(L);
        }
        this.was = inside;
      },
    });
  // A tap that pours on something: { on: true } or opened by a punch for `time` seconds.
  k.tap = ([x, y, z], onto, o = {}) =>
    k.thing({
      view: 'tap',
      at: { x, y, z },
      onto,
      on: false,
      rate: 0.16,
      ...o,
      before(_, dt) {
        if (this.time && this.on && (this.left -= dt) <= 0) this.on = false;
        if (this.on) onto?.soak(this.rate * dt, this);
      },
      open(time) {
        this.on = true;
        if (time) {
          this.time = time;
          this.left = time;
        }
        L.emit('tap', { x, y, z });
      },
    });
  // Tug it with both hands: pull(p) while he pulls, done() when it is out.
  k.knob = (x, y, z, o) =>
    k.thing({
      view: 'knob',
      at: { x, y, z },
      yaw: 0,
      ...o,
      hold: { kind: 'knob', range: 6.6, cone: 1.25, x, y, z, off: false, pull: o.pull ?? (() => {}), done: o.done },
    });
}

export function ropeWords(k) {
  const { L } = k;
  k.hook = (x, y, z, o = {}) =>
    k.thing({
      view: 'hook',
      at: { x, y, z },
      lean: { x: 0, z: 0, vx: 0, vz: 0 },
      ...o,
      hold: {
        kind: 'hook',
        range: 12,
        held: false,
        off: false,
        x,
        y,
        z,
        vx: 0,
        vz: 0,
        tug(a, b) {
          this.l.vx += a * 0.12;
          this.l.vz += b * 0.12;
        },
        l: null,
      },
      tick(_, dt) {
        const l = (this.hold.l = this.lean);
        const g = L.s.hero.state === 'swing' && L.s.hero.swing.hook === this.hold ? L.s.hero.swing : null;
        for (const [a, v, w] of [
          ['x', 'vx', g?.dx ?? 0],
          ['z', 'vz', g?.dz ?? 0],
        ]) {
          l[v] += (((g ? 0.3 * g.a : 0) * w - l[a]) * (g ? 160 : 26) - l[v] * (g ? 16 : 1.5)) * dt;
          l[a] += l[v] * dt;
        }
      },
    });
  k.cable = (points, o = {}) => {
    const c = runCable(L.s, { points: points.map(([x, y, z]) => ({ x, y, z })), ...o });
    return k.thing({
      view: 'cable',
      at: { x: c.x, y: c.y, z: c.z },
      always: true,
      cable: c,
      hold: c.hold,
      before() {
        const all = L.s.cables;
        const i = all.indexOf(c);
        if (this.off) {
          if (i >= 0) all.splice(i, 1);
          c.hold.off = true;
          return;
        }
        if (i < 0) all.push(c);
        c.tick(L.s);
      },
    });
  };
}
