// The Hums on screen, with whatever holds them. All of it is one mesh, written
// fresh each frame, plus one for the glass.
import * as T from 'three';
import { Soup } from '../../actors/natives/soup.js';
import { cage, glass } from '../../actors/natives/cage.js';
import { breedOf } from '../../actors/natives/breeds.js';
import { Hum } from '../../actors/natives/hum.js';
import { prop } from '../../actors/natives/props.js';
import { Sight } from './sight.js';

const { PI, sin, cos, min, max, hypot } = Math;
const FAR = 64;
const FINE = 27;
const LARGE = 1.64;
const CAGE = 2.5;
const BITS = 60;
// How far it is from his hem to the top of his head.
const CROWN = 0.92;
const SIZE = 1.15;
// Half a width and half a height of him, in metres.
const BODY = 1.3;

// What a hidden one has around him, wears, and holds. Places are x, y, z and
// how it is turned, seen from him.
const HOBBY = {
  hider: { set: [['tally', 1.5, 0, -0.7, -0.35]] },
  painter: { set: [['easel', -1.5, 0, 0.2, 0.5], ['paintingA', -3.3, 1.15, -4.16, 0], ['paintingB', 0.1, 1.25, -4.16, 0], ['paintingC', 3.2, 1.1, -4.16, 0]], wear: 'beret', hold: 'brush' },
  sandwich: { set: [['breadLow', 0, 0.14, 0, 0]], wear: 'bread', cage: 'lunch' },
  waiter: { set: [['deckchair', -1.62, 0, 0.1, 0.5], ['parasol', -2, 0, -0.9, 0], ['drink', -0.9, 0, 1.1, 0]], wear: 'bow', hold: 'fan' },
  anchor: { set: [['shackle', 0, 1.5, 0, 0]] },
  conductor: { set: [['desk', 0, 0, 1.15, 0]], wear: 'curls', hold: 'baton' },
  dancer: { set: [], cage: 'costume' },
  knitter: { set: [['basket', 1.1, 0, 0.5, 0.4]], wear: 'scarf' },
  wigstand: { set: [['stand', 0, 0, 0, 0], ['rail', 0, 0, -1.9, 0]], wear: 'wig' },
};
// How high on him it sits, from hem to crown.
const WORN = { scarf: 0.34, bow: 0.3, curls: 0.92, wig: 0.86, bread: 0.98, beret: 0.93 };

// With no wall to hang them on they stand about on the floor.
const LEAN = [['easel', -1.4, 0, 0.2, 0.5], ['paintingA', 1.35, 0.6, -0.9, -0.5], ['paintingB', 0.1, 0.6, -1.3, 0.1], ['paintingC', -1.5, 0.6, -1.2, 0.4]];
const cageOf = (h) => HOBBY[h.kind]?.cage || h.held;

export function makeHums({ course, reduce }) {
  const root = new T.Group();
  const list = course.hums || [];
  const paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const soup = new Soup(list.length ? 24000 : 8, paint);
  soup.mesh.castShadow = soup.mesh.receiveShadow = true;
  const clear = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.13, depthWrite: false, side: T.DoubleSide });
  const panes = new Soup(list.some((h) => h.held === 'jar') ? 400 : 8, clear);
  root.add(soup.mesh, panes.mesh);
  const pane = glass();
  const bodies = list.map((data, index) => new Hum(breedOf({ ...data, index }), data.kind === 'large' ? LARGE : 1));
  const link = new T.Vector3();
  const knitter = list.find((h) => h.kind === 'knitter');
  const cables = (knitter && course.things || []).filter((o) => o.kind === 'cable' && hypot(o.points[0][0] - knitter.x, o.points[0][2] - knitter.z) < 9).map((o) => o.points);
  const roofed = list.map((h) => course.solids.some((s) => s.role === 'cave' && hypot(s.x - h.x, s.z - h.z) < 6));
  const shown = {};
  const bits = [];
  const sight = new Sight();
  const m = new T.Matrix4();
  const base = new T.Matrix4();
  const at = new T.Vector3();
  const size = new T.Vector3();
  const quat = new T.Quaternion();
  const turn = new T.Euler();
  const from = new T.Vector3();
  const to = new T.Vector3();
  const ahead = new T.Vector3(0, 0, 1);
  const flip = new T.Quaternion().setFromAxisAngle(ahead, PI / 2);

  const place = (o, x, y, z, rx, ry, rz, s) => o.compose(at.set(x, y, z), quat.setFromEuler(turn.set(rx, ry, rz, 'YXZ')), size.set(s, s, s));

  function drawCage(h, t) {
    const s = h.large ? CAGE : 1;
    const grab = h.grab < 0.32 ? min(1, h.grab / 0.3) : 0;
    const shake = grab ? 0.05 * sin(t * 70) : h.sob < 0.8 ? 0.02 * sin(t * 40) * (1 - h.sob) : 0;
    // A costume goes where he goes.
    const worn = h.kind === 'dancer';
    place(base, h.home.x, worn ? h.y : h.home.y, h.home.z, 0, worn ? h.yaw : h.home.yaw, shake + (worn ? h.roll : 0), s);
    for (const p of cage(cageOf(h))) {
      const open = p.bends ? p.side * grab : 0;
      place(m, p.x + open * 0.22, p.y + (p.lid ? grab * 0.12 : 0), p.z, 0, 0, open * 0.28, 1).premultiply(base);
      soup.add(p.g, m);
    }
    if (h.held === 'jar') panes.add(pane, base);
  }

  // The room he has made himself. It stays when he has gone.
  function drawRoom(h) {
    const anchor = h.kind === 'anchor';
    // Freed, the chain goes home without him.
    if (anchor && h.free && h.state !== 'pop') return;
    const up = anchor && h.free ? 13 * h.age ** 2 : 0;
    // Hers reaches out along the cables.
    if (!sight.sees(h.home.x, h.home.y + 3 + up, h.home.z, h.kind === 'knitter' ? 18 : 9)) return;
    place(base, h.home.x, h.home.y, h.home.z, 0, h.home.yaw, 0, 1);
    const loose = h.kind === 'painter' && !roofed[h.index];
    for (const [kind, x, y, z, yaw] of loose ? LEAN : HOBBY[h.kind].set) soup.add(prop(kind), place(m, x, y + up, z, loose && y ? -0.22 : 0, yaw, 0, 1).premultiply(base));
    if (anchor) for (let i = 0; i < 18; i++) soup.add(prop('bigLink'), place(m, 0, 2.16 + i * 0.36 + up, 0, PI / 2, i % 2 * PI / 2, 0, 1).premultiply(base));
    if (h.kind === 'knitter') for (const [a, b] of cables) {
      // This end of the cable has been cold long enough.
      from.set(...a);
      to.set(...b);
      const n = min(5, from.distanceTo(to) - 3);
      link.subVectors(to, from).normalize();
      quat.setFromUnitVectors(ahead, link);
      for (let i = 0; i < n; i++) soup.add(prop('sleeve'), m.compose(at.copy(from).addScaledVector(link, i + 2.2), quat, size.set(1, 1, 1)));
    }
  }

  function drawWorn(h, { w, h: tall }) {
    const { wear, hold } = HOBBY[h.kind];
    const give = BODY * (1 - max(-0.45, min(0.72, h.squash || 0)));
    place(base, shown.x, shown.y + tall * 0.9 * give, shown.z, h.spin, h.yaw, h.roll, h.scale);
    if (wear) soup.add(prop(wear), place(m, 0, (WORN[wear] * 1.9 - 0.9) * tall * give, wear === 'bow' ? w * BODY : 0, 0, 0, 0, w / 0.4).premultiply(base));
    if (!hold || h.free) return;
    const u = (h.p || 0) * 2 * PI;
    const [x, y, tilt] = hold === 'baton' ? [0.1 * sin(u), 0.3 * Math.abs(cos(u)), -0.5 * sin(u)] : hold === 'fan' ? [0, 0.05 * sin(u * 2), 0.6 * sin(u * 2)] : [0.04 * sin(u * 3), 0.06 * cos(u * 3), 0.3 * sin(u * 3)];
    soup.add(prop(hold), place(m, w * 1.32 + x, 0.02 + y, w * 0.7, 0.2, 0, tilt - 0.2, 1).premultiply(base));
  }

  // From one place to another, sagging as far as it is slack.
  function line(a, b, slack, gap = 0.2) {
    const l = a.distanceTo(b);
    const n = min(24, max(2, Math.ceil(l / gap)));
    const g = prop('link');
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      link.lerpVectors(a, b, u);
      link.y -= slack * 4 * u * (1 - u);
      quat.setFromUnitVectors(ahead, size.subVectors(b, a).normalize());
      if (i % 2) quat.multiply(flip);
      m.compose(link, quat, size.set(1, 1, l / n / 0.24));
      soup.add(g, m);
    }
  }

  function drawProps({ props, hums, playing, over, data }) {
    const { cup, girder, hat, rope, chain } = props;
    if (cup) soup.add(prop('cup'), place(m, cup.x, cup.y, cup.z, 0, cup.yaw, 0, 1));
    if (girder && playing) soup.add(prop('girder'), place(m, girder.x, girder.y, girder.z, 0, girder.yaw, 0, 1));
    if (hat && !over) {
      if (!playing) hat.y = max(data.y, hat.y - 0.12);
      soup.add(prop('hat'), place(m, hat.x, hat.y, hat.z, hat.spin, hat.yaw, 0, SIZE));
    }
    if (rope) {
      soup.add(prop('pulley'), place(m, rope.x, rope.y, rope.z, 0, rope.yaw, 0, 1));
      from.set(rope.x, rope.y, rope.z);
      if (playing) to.set(hums[0].x, hums[0].y + 0.95, hums[0].z);
      else to.set(rope.x, rope.y - 2.2, rope.z);
      line(from, to, 0);
    }
    if (chain && !over) {
      from.set(chain.x, chain.y, chain.z);
      for (const h of hums) {
        to.set(h.x, h.y + 0.5, h.z);
        if (playing) line(from, to, max(0, 0.34 - 0.5 * max(0, from.distanceTo(to) - 1.1)));
        soup.add(prop('ring'), place(m, h.x, h.y + 0.42, h.z, 0, 0, 0, 1));
        from.copy(to);
      }
    }
  }

  function shatter(e, h) {
    const s = h.large ? CAGE : 1;
    const { x, y, z, yaw } = h.home;
    cage(cageOf(h)).forEach((p, i) => {
      if (bits.length >= BITS) return;
      const a = yaw + Math.atan2(p.x, p.z || 0.01);
      const out = p.lid ? 0.6 : 3.4 + (i * 37 % 5) * 0.6;
      bits.push({
        g: p.g, s, x: x + s * (p.x * cos(yaw) + p.z * sin(yaw)), y: y + p.y * s, z: z + s * (p.z * cos(yaw) - p.x * sin(yaw)),
        vx: sin(a) * out + sin(e.yaw || 0) * 2, vy: p.lid ? 12.5 : 5 + (i * 29 % 4), vz: cos(a) * out + cos(e.yaw || 0) * 2,
        ry: yaw, rx: 0, rz: 0, wx: p.lid ? 9 : 5 + i % 4 * 3, wz: (i % 2 ? 1 : -1) * 7, floor: y + 0.06, age: 0, life: p.lid ? 1.7 : 1.1 + (i % 3) * 0.12,
      });
    });
  }

  function drawBits(dt) {
    for (const b of bits) {
      b.age += dt;
      b.vy -= 30 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.rx += b.wx * dt * (reduce ? 0.3 : 1);
      b.rz += b.wz * dt * (reduce ? 0.3 : 1);
      if (b.y < b.floor && b.vy < 0 && b.y > b.floor - 0.8) {
        b.y = b.floor;
        b.vy *= -0.4;
        for (const k of ['vx', 'vz', 'wx', 'wz']) b[k] *= 0.55;
      }
      const s = b.s * min(1, max(0, (b.life - b.age) * 6));
      if (s > 0) soup.add(b.g, place(m, b.x, b.y, b.z, b.rx, b.ry, b.rz, s));
    }
    for (let i = bits.length - 1; i >= 0; i--) if (bits[i].age > bits[i].life) bits.splice(i, 1);
  }

  return {
    root,
    bodies,
    bind() {
      bits.length = 0;
    },
    update() {},
    // After the camera has settled, so nobody is drawn who cannot be seen.
    frame(camera, stage, t, dt) {
      soup.begin();
      panes.begin();
      sight.look(camera);
      stage.hums.list.forEach((h, i) => {
        const eye = camera.position;
        if (HOBBY[h.kind] && hypot(h.home.x - eye.x, h.home.y - eye.y, h.home.z - eye.z) < FAR * 0.7) drawRoom(h);
        if (h.state === 'gone') return;
        const d = hypot(h.x - camera.position.x, h.y - camera.position.y, h.z - camera.position.z);
        const s = h.large ? LARGE : 1;
        if (d > FAR || !sight.sees(h.x, h.y + s, h.z, 1.9 * s)) return;
        Object.assign(shown, { x: h.x, y: h.y, z: h.z, yaw: h.yaw, mood: h.mood, squash: h.squash, spin: h.spin, roll: h.roll, scale: h.scale, lookX: h.lookX, lookY: h.lookY });
        const caged = h.held && h.held !== 'scene' && !h.free;
        if (caged) shown.y += h.kind === 'dancer' ? 0.42 : 0.14 * s;
        else if (!h.free && h.state !== 'acting') shown.y += 0.12 + (reduce ? 0 : 0.07 * sin(t * 2.4 + i));
        bodies[i].draw(soup, shown, t, dt, d > FINE * s);
        if (caged) drawCage(h, t);
        if (HOBBY[h.kind]) drawWorn(h, bodies[i].k);
        if (h.hat && h.free) {
          place(base, h.x, h.y + CROWN * 0.5, h.z, h.spin, h.yaw, h.roll, h.scale);
          soup.add(prop('hat'), place(m, 0, CROWN * 0.42, 0, 0, 0, 0, SIZE).premultiply(base));
        }
      });
      for (const s of stage.hums.scenes) if (hypot(s.data.x - camera.position.x, s.data.z - camera.position.z) < FAR) drawProps(s);
      if (bits.length) drawBits(dt);
      soup.end();
      panes.end();
    },
    event(e, stage) {
      if (e.type === 'cageBreak') {
        const h = stage.hums.list.find((o) => o.held && hypot(o.home.x - e.x, o.home.z - e.z) < 0.3);
        if (h) shatter(e, h);
      } else if (e.type === 'cageHit' || e.type === 'humHit') bodies[e.hum]?.poke(1.4);
    },
    dispose() {
      pane.dispose();
    },
  };
}
