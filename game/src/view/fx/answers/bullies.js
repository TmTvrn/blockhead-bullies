// What the bullies do, and what is left of them.
import { ink, red, blue, gold } from '../../../core/palette.js';
import { white, pink, dust, shade, soot, bully, quiet } from '../colours.js';
import { CUBE } from '../motes.js';

const { sin, cos, PI, min, random } = Math;

export function bullies(say, on) {
  const { cut, facing, emit, some, thump, ground, star, blow, shards, floorRing, box, puffs, chips, sparks, crack } = say;
  return {
    // The mark over his head is in emotes.js.
    notice: quiet,
    lock(e) {
      const o = box(e.x, e.y, e.z, 0.6, 0.18, 0.1, red, 0);
      o.r0 = 1.8;
    },
    gag: quiet,
    ouch: quiet,
    laugh: quiet,
    gasp: quiet,
    panic: quiet,
    fume: quiet,
    hop(e) {
      puffs(e.x, e.y, e.z, 3, 2, 0.17, 0.28);
    },
    foeDrop(e) {
      puffs(e.x, ground(e, 0), e.z, 5, 3, 0.24, 0.36);
      crack(e.x, ground(e, 0), e.z, 0.8, 5, 0.05, 0.6);
      thump(0.12);
    },
    drop(e) {
      box(e.x, e.y, e.z, 1, 0.34, 0.16, gold, 0, true);
      puffs(e.x, e.y, e.z, 5, 3, 0.24, 0.36);
      thump(0.1);
    },
    strike(e) {
      puffs(e.x, ground(e, 0.6), e.z, 3, 3.2, 0.2, 0.32);
    },
    // The hammer comes round low.
    sweep(e) {
      const y = e.y + 0.1,
        r = e.power || 2;
      const o = floorRing(e.x, y, e.z, r, 0.34, 0.5, white, gold);
      o.r0 = 0.85;
      puffs(e.x, e.y, e.z, 7, r * 2, 0.24, 0.36);
    },
    slam(e) {
      const r = e.power || 2;
      box(e.x, e.y, e.z, r * 0.95, 0.34, 0.3, gold, red, true);
      const o = star(e.x, e.y + 0.35, e.z, 0.55 * r, 0.24, gold, white, 10);
      o.r0 = 0.5;
      crack(e.x, e.y, e.z, r * 0.95, 8, 0.09, 1.1);
      puffs(e.x, e.y, e.z, 9, r * 3, 0.3 + 0.04 * r, 0.44);
      chips(e.x, e.y + 0.1, e.z, 8, 5, 0.16, [ink, gold, red], null, e.y, 0.6);
      thump(min(0.8, 0.3 + 0.12 * r));
    },
    wave(e) {
      box(e.x, e.y, e.z, 1.2, 0.2, 0.24, gold, 0, true);
    },
    timberFall(e) {
      const s = sin(e.yaw || 0),
        c = cos(e.yaw || 0),
        n = some(10);
      for (let i = 0; i < n; i++) {
        const d = 0.5 + (4.2 * (i >> 1)) / (n / 2),
          w = i % 2 ? 1 : -1;
        const o = cut('cloud', e.x + s * d + c * 0.55 * w, e.y + 0.2, e.z + c * d - s * 0.55 * w, 0.3 + 0.14 * random(), 0.46, dust, shade, 0);
        o.vx = c * 4.4 * w;
        o.vz = -s * 4.4 * w;
        o.vy = 0.8;
        o.n = 6;
        o.hold = 0.3;
      }
      for (let i = 1; i < 4; i++) crack(e.x + s * 1.3 * i, e.y, e.z + c * 1.3 * i, 0.9, 5, 0.06, 1);
      const o = star(e.x + s * 3.4, e.y + 0.4, e.z + c * 3.4, 1, 0.22, gold, white, 9);
      o.r0 = 0.5;
      thump(0.6);
    },
    thudSlam(e) {
      const n = some(12);
      for (let i = 0; i < n; i++) {
        // Dust leaves by the four sides of the block, not in a circle.
        const h = ((i % 4) * PI) / 2,
          u = ((i >> 2) / (n / 4) - 0.33) * 2.2,
          s = sin(h),
          c = cos(h);
        const o = cut('cloud', e.x + s * 1.35 + c * u, e.y + 0.25, e.z + c * 1.35 - s * u, 0.32 + 0.12 * random(), 0.44, dust, shade, 0);
        o.vx = s * 5.4;
        o.vz = c * 5.4;
        o.vy = 0.7;
        o.n = 6;
        o.hold = 0.3;
      }
      box(e.x, e.y, e.z, 2.3, 0.32, 0.26, gold, red, true).r0 = 0.7;
      crack(e.x, e.y, e.z, 2.4, 8, 0.09, 1);
      thump(0.55);
    },
    ah(e) {
      const k = e.power || 1;
      // Air is drawn in towards the nose.
      const o = box(e.x, e.y, e.z, 0.35, 0.2, 0.07, k > 2 ? gold : white, 0);
      o.r0 = 2.6 + 0.5 * k;
    },
    achoo(e) {
      const aim = facing(e.yaw || 0),
        o = star(e.x, e.y, e.z, 0.9, 0.24, gold, white, 10);
      o.aim = aim;
      o.wide = 1;
      const s = shards(e.x, e.y, e.z, 2.3, 0.3, 9, 0.09, white, gold);
      s.aim = aim;
      s.fan = 1.1;
      thump(0.2);
    },
    cube(e) {
      chips(e.x, e.y, e.z, 12, 5.5, 0.2, [blue, blue, ink, gold], null, ground(e, 0.4));
      star(e.x, e.y, e.z, 0.7, 0.2, gold, white, 8);
    },
    sawRev(e) {
      sparks(e, 4, 3);
    },
    sawGo(e) {
      sparks(e, 10, 6);
      const o = cut('slash', e.x, e.y + 0.2, e.z, 1.7, 0.22, gold, white);
      o.aim = facing(e.yaw || 0);
      o.w = 0.1;
      puffs(e.x, ground(e, 0.5), e.z, 3, 2.5, 0.2, 0.3);
    },
    sawStop(e) {
      sparks(e, 10, 4);
      on.strike(e);
      star(e.x, e.y + 0.2, e.z, 0.6, 0.2, gold, white, 8);
    },
    edge(e) {
      const o = cut('shards', e.x, e.y + 1.6, e.z, 0.8, 0.3, white, 0);
      o.n = 4;
      o.aim = PI / 2;
      o.fan = 2.2;
      o.w = 0.05;
      o.r0 = 0.5;
    },
    flap: quiet,
    fuse(e) {
      const k = e.power || 1,
        o = star(e.x, e.y, e.z, 0.24 + 0.12 * k, 0.16, k > 2 ? red : gold, white, 7);
      o.edge = 0.035;
      for (let i = 0; i < some(2 + 2 * k); i++) {
        const p = emit(CUBE, i % 2 ? gold : red, e.x, e.y, e.z, (random() - 0.5) * 4, 2 + 3 * random(), (random() - 0.5) * 4, 0.07, 0.35);
        p.g = 12;
        p.spin = 14;
      }
    },
    boom(e) {
      const r = e.power || 2,
        y = e.y,
        floorY = ground(e, 0.5);
      // Soot first, so the fire lies on top of it. The star eats itself, the soot stays.
      for (let i = 0; i < some(9); i++) {
        const a = i * 2.4,
          v = r * (1.6 + 1.6 * random()),
          o = cut(
            'cloud',
            e.x + 0.3 * sin(a),
            y + 0.2 + 0.5 * random(),
            e.z + 0.3 * cos(a),
            r * (0.34 + 0.2 * random()),
            0.62 + 0.2 * random(),
            i % 3 ? soot : ink,
            i % 3 ? ink : 0,
            0,
          );
        o.vx = v * sin(a);
        o.vz = v * cos(a);
        o.vy = 1.4 + random();
        o.n = 7;
        o.hold = 0.34;
        o.age = -0.03 * (i % 3);
      }
      let o = star(e.x, y, e.z, r * 1.3, 0.34, red, 0, 15);
      o.r0 = 0.66;
      o.hold = 0.4;
      o = star(e.x, y, e.z, r * 0.98, 0.4, gold, white, 13);
      o.hold = 0.45;
      o.r0 = 0.58;
      o.core = 0.62;
      box(e.x, floorY, e.z, r * 1.35, 0.42, 0.4, red, gold, true);
      crack(e.x, floorY, e.z, r * 1.1, 9, 0.12, 1.3);
      chips(e.x, y, e.z, 14, 9, 0.18, [ink, red, gold], null, floorY, 0.9);
      thump(1);
    },
    doorBash(e) {
      on.strike(e);
      const o = star(e.x, e.y, e.z, 0.95, 0.24, gold, red, 9);
      o.aim = facing(e.yaw || 0);
      o.wide = 0.6;
      thump(0.25);
    },
    doorOff(e) {
      chips(e.x, e.y, e.z, 14, 6, 0.17, [blue, blue, gold, ink], null, ground(e), 0.8);
      star(e.x, e.y, e.z, 1.25, 0.3, white, pink, 11);
      shards(e.x, e.y, e.z, 2.2, 0.32, 9, 0.07);
      thump(0.25);
    },
    // Off he goes. The strokes behind him are drawn while he flies.
    knock(e) {
      const k = e.power || 1,
        aim = facing(e.yaw || 0, 0.35);
      const o = blow(2, e, 0.8 + 0.18 * k, 0.26, 11);
      if (o) o.wide = 0.4;
      const s = shards(e.x, e.y, e.z, 1.9 + 0.5 * k, 0.28, 6, 0.1);
      s.aim = aim + PI;
      s.fan = 1.7;
      s.r0 = 0.4;
      puffs(e.x, ground(e), e.z, 5, 4, 0.26, 0.36);
      thump(0.25 + 0.1 * k);
    },
    // Skittles.
    bowl(e) {
      const o = blow(2, e, 1, 0.28, 10, gold, white);
      if (o) o.wide = 0.6;
      shards(e.x, e.y, e.z, 2, 0.3, 8, 0.09, gold, red);
      chips(e.x, e.y, e.z, 6, 6, 0.16, bully, e.yaw ?? null, ground(e));
      thump(0.35);
    },
    ko(e) {
      const y = e.y + 0.7,
        floorY = e.groundY ?? e.y,
        k = e.power > 1 ? 1.2 : 1;
      let o = star(e.x, y + 0.25, e.z, 2.5 * k, 0.36, white, pink, 15);
      o.hold = 0.42;
      o.r0 = 0.52;
      o.core = 0.6;
      o = shards(e.x, y, e.z, 3.6 * k, 0.42, 13, 0.12, gold, white);
      o.r0 = 0.5;
      o.age = -0.03;
      const f = floorRing(e.x, floorY, e.z, 2.7 * k, 0.42, 0.3);
      f.hold = 0.45;
      chips(e.x, y, e.z, 9, 8, 0.17, bully, null, floorY, 0.8);
      puffs(e.x, floorY, e.z, 6, 4.6, 0.3, 0.42);
      crack(e.x, floorY, e.z, 1.3 * k, 7, 0.07, 0.9);
      thump(0.45);
    },
    // The hired hands: a shouter, a net, a pair of juggling balls.
    inhale(e) {
      on.ah({ ...e, power: 2 });
    },
    shout(e) {
      const aim = facing(e.yaw || 0),
        o = star(e.x, e.y, e.z, 0.8, 0.24, gold, white, 9);
      o.aim = aim;
      o.wide = 1;
      const s = shards(e.x, e.y, e.z, 1.8, 0.26, 7, 0.09, gold, white);
      s.aim = aim;
      s.fan = 0.9;
      s.r0 = 0.3;
      thump(0.25);
    },
    // His own voice comes back out of the horn.
    feedback(e) {
      for (let i = 0; i < 3; i++) {
        const o = box(e.x, e.y, e.z, 1.1 + 0.6 * i, 0.4, 0.16, i % 2 ? white : gold, 0);
        o.r0 = 1.4;
        o.age = -i * 0.07;
        o.pull = -1.2;
      }
      const f = floorRing(e.x, ground(e, 2.4), e.z, e.power || 8, 0.5, 0.5, gold, white);
      f.r0 = 0.1;
      f.hold = 0.5;
      thump(0.3);
    },
    ladder(e) {
      puffs(e.x, e.y, e.z, 3, 2.2, 0.18, 0.3);
    },
    net(e) {
      box(e.x, e.y + 0.05, e.z, 1.05, 0.3, 0.18, gold, red, true);
      puffs(e.x, e.y, e.z, 5, 2.8, 0.2, 0.32);
      thump(0.14);
    },
    hooded(e) {
      star(e.x, e.y, e.z, 1.1, 0.3, white, pink, 10).hold = 0.5;
      thump(0.2);
    },
    conkBack(e) {
      on.counter(e);
    },
    rocket(e) {
      const s = sin(e.yaw || 0),
        c = cos(e.yaw || 0);
      for (let i = 0; i < some(5); i++) {
        const o = cut('cloud', e.x - s * 0.2, e.y, e.z - c * 0.2, 0.22 + 0.08 * random(), 0.4, dust, shade, 0);
        o.vx = -s * (2 + 2 * random()) + random() - 0.5;
        o.vz = -c * (2 + 2 * random()) + random() - 0.5;
        o.vy = 1;
        o.n = 5;
        o.hold = 0.3;
      }
      sparks(e, 6, 5);
      star(e.x, e.y, e.z, 0.5, 0.18, gold, red, 7);
    },
    revive(e) {
      const y = e.groundY ?? e.y;
      puffs(e.x, y, e.z, 4, 2, 0.2, 0.32);
      box(e.x, y, e.z, 0.8, 0.26, 0.14, white, 0, true);
    },
  };
}
