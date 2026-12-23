// What Pip does: moves, fists, lines and slings, and what hits him.
import { red, gold } from '../../../core/palette.js';
import { clamp01 } from '../../../core/math.js';
import { white, pink, dust, shade, bully, party, quiet } from '../colours.js';
import { DOT } from '../motes.js';

const { sin, cos, PI, min, random } = Math,
  TAU = 2 * PI;

export function pip(say, on) {
  const { cut, facing, emit, some, thump, ground, star, blow, shards, ring, floorRing, box, puffs, chips, sparks, crack } = say;
  return {
    jump(e) {
      puffs(e.x, e.y, e.z, 4, 3, 0.19, 0.3);
      floorRing(e.x, e.y, e.z, 0.8, 0.24, 0.12, white, 0).c = 0;
    },
    handup(e) {
      // His own two palms were the step.
      const s = sin(e.yaw || 0),
        c = cos(e.yaw || 0);
      for (const d of [-1, 1]) {
        const o = star(e.x + d * 0.34 * c, e.y - 0.05, e.z - d * 0.34 * s, 0.34, 0.24, white, pink, 6);
        o.r0 = 0.6;
      }
      floorRing(e.x, e.y - 0.1, e.z, 1.2, 0.34, 0.2);
    },
    land(e) {
      const k = clamp01(((e.power ?? 5) - 2) / 14);
      if (k <= 0) return;
      puffs(e.x, e.y, e.z, 4 + 4 * k, 2.4 + 4 * k, 0.17 + 0.17 * k, 0.34 + 0.1 * k);
      if (k > 0.3) floorRing(e.x, e.y, e.z, 0.9 + 1.1 * k, 0.28, 0.15, white, 0);
      if (k > 0.75) {
        crack(e.x, e.y, e.z, 0.8 + 0.5 * k, 5, 0.05, 0.6);
        thump(0.25 * k);
      }
    },
    skid(e) {
      const s = sin(e.yaw || 0),
        c = cos(e.yaw || 0);
      for (let i = 0; i < some(3); i++) {
        const o = cut('cloud', e.x + (random() - 0.5) * 0.3, e.y + 0.14, e.z + (random() - 0.5) * 0.3, 0.17 + 0.08 * random(), 0.34, dust, shade, 0);
        o.vx = s * 2.4;
        o.vz = c * 2.4;
        o.vy = 0.8;
        o.n = 5;
        o.hold = 0.3;
      }
    },
    step(e) {
      const o = cut('cloud', e.x, e.y + 0.1, e.z, 0.11, 0.24, dust, shade, 0);
      o.n = 5;
      o.hold = 0.25;
      o.vy = 0.4;
    },
    ledge(e) {
      shards(e.x, e.y + 0.05, e.z, 0.42, 0.18, 5, 0.035);
      puffs(e.x, e.y, e.z, 2, 1.2, 0.11, 0.28);
    },
    hoist(e) {
      puffs(e.x, e.y, e.z, 3, 2.2, 0.15, 0.3);
    },
    bounce(e) {
      const k = e.power || 1;
      floorRing(e.x, e.y, e.z, 0.9 + 0.45 * k, 0.32, 0.2 + 0.05 * k);
      const o = shards(e.x, e.y + 0.1, e.z, 1 + 0.5 * k, 0.26, 3 + 2 * k, 0.05);
      o.aim = PI / 2;
      o.fan = 1.3;
      puffs(e.x, e.y, e.z, 3 + k, 2.6 + k, 0.17 + 0.03 * k, 0.32);
      if (k > 1) thump(0.08 * k);
    },
    fall(e) {
      puffs(e.x, e.y, e.z, 5, 2, 0.3, 0.6, white, 0xffc2dd);
    },
    respawn(e) {
      const o = floorRing(e.x, e.y, e.z, 1.5, 0.6, 0.24);
      o.hold = 0.5;
      for (let i = 0; i < some(12); i++) {
        const a = (i * TAU) / 6,
          s = emit(DOT, party[i % 5], e.x + 0.6 * sin(a), e.y + 0.1, e.z + 0.6 * cos(a), 0, 3.4, 0, 0.07, 0.55);
        s.age = -i * 0.022;
        s.drag = 1.5;
      }
    },
    punch: quiet,
    double(e) {
      const o = shards(e.x, e.y, e.z, 1.1, 0.18, 4, 0.07);
      o.aim = facing(e.yaw || 0);
      o.fan = 0.8;
    },
    mittBack(e) {
      const o = star(e.x, e.y, e.z, 0.17, 0.12, white, 0, 5);
      o.edge = 0.03;
    },
    hit(e) {
      const k = min(1.6, e.power || 1),
        aim = facing(e.yaw || 0);
      // A star that leans the way the blow was going, and splinters ahead of it.
      const o = blow(1, e, 0.42 + 0.17 * k, 0.2 + 0.03 * k);
      if (o) {
        o.wide = 0.55;
        o.hold = 0.45;
      }
      const s = shards(e.x, e.y, e.z, 1.35 + 0.4 * k, 0.24, 4 + k, 0.075);
      s.aim = aim;
      s.fan = 1.5;
      s.r0 = 0.42;
      chips(e.x, e.y, e.z, 3 + 3 * k, 5.5, 0.16, bully, e.yaw ?? null, ground(e));
      thump(0.16 * k);
    },
    // He read the bully right. The best hit in the game.
    counter(e) {
      const k = e.power > 1 ? 1.25 : 1,
        aim = facing(e.yaw || 0);
      let o = cut('slash', e.x, e.y, e.z, 3.3 * k, 0.3, white, pink);
      o.aim = aim;
      o.w = 0.17 * k;
      o.hold = 0.35;
      o.pull = 1.2;
      o = cut('slash', e.x, e.y, e.z, 1.8 * k, 0.26, white, 0);
      o.aim = aim + PI / 2;
      o.w = 0.11 * k;
      o.hold = 0.3;
      o.pull = 1.2;
      o = blow(3, e, 1.1 * k, 0.32, 12);
      if (o) {
        o.r0 = 0.4;
        o.wide = 0.5;
        o.hold = 0.45;
      }
      o = shards(e.x, e.y, e.z, 2.5 * k, 0.36, 11, 0.09);
      o.r0 = 0.5;
      floorRing(e.x, ground(e), e.z, 2.2 * k, 0.4, 0.26);
      thump(0.42 * k);
    },
    clink(e) {
      // Square and hollow: that did nothing, try another way.
      const o = box(e.x, e.y, e.z, 0.5, 0.24, 0.15, white, gold);
      o.hold = 0.5;
      const s = cut('shards', e.x, e.y, e.z, 0.95, 0.2, gold, white);
      s.n = 4;
      s.turn = PI / 4;
      s.w = 0.04;
      s.aim = PI / 4;
      s.r0 = 0.7;
      sparks(e, 6, 3);
    },
    clap(e) {
      for (let i = 0; i < 2; i++) {
        const o = ring(e.x, e.y, e.z, 0.62 + 0.42 * i, 0.24, 0.15 - 0.05 * i, i ? pink : white, 0);
        o.age = -0.045 * i;
      }
      const s = shards(e.x, e.y, e.z, 1, 0.22, 8, 0.045);
      s.r0 = 0.55;
    },
    catch(e) {
      const k = 1 + 0.16 * (min(5, e.power || 1) - 1),
        floorY = ground(e);
      const o = star(e.x, e.y, e.z, 1.05 * k, 0.3, white, pink, 10);
      o.hold = 0.5;
      o.r0 = 0.55;
      ring(e.x, e.y, e.z, 1.75 * k, 0.36, 0.17).r0 = 0.6;
      const f = floorRing(e.x, floorY, e.z, 2.9 * k, 0.5, 0.34);
      f.hold = 0.5;
      shards(e.x, e.y, e.z, 2.3 * k, 0.34, 12, 0.07).r0 = 0.55;
      thump(0.5);
    },
    bigmitts(e) {
      // Only sparkles: his new hands are the picture.
      const s = sin(e.yaw || 0),
        c = cos(e.yaw || 0);
      for (const d of [-1, 1]) {
        const o = shards(e.x + d * 0.7 * c, e.y, e.z - d * 0.7 * s, 1, 0.36, 7, 0.06);
        o.r0 = 0.7;
      }
      floorRing(e.x, ground(e, 0.8), e.z, 1.6, 0.4, 0.24);
      thump(0.2);
    },
    grab(e) {
      ring(e.x, e.y, e.z, 0.6, 0.24, 0.15).r0 = 0.7;
      shards(e.x, e.y, e.z, 0.75, 0.2, 6, 0.045).r0 = 0.6;
    },
    throw(e) {
      const o = shards(e.x, e.y, e.z, 1.3, 0.22, 5, 0.07);
      o.aim = facing(e.yaw || 0);
      o.fan = 0.9;
      o.r0 = 0.2;
      ring(e.x, e.y, e.z, 0.65, 0.2, 0.14);
    },
    // Up, over the head and after him.
    haul(e) {
      const o = cut('slash', e.x, e.y + 0.8, e.z, 1.5, 0.24, white, pink);
      o.aim = PI / 2;
      o.w = 0.16;
      puffs(e.x, e.y, e.z, 5, 2.8, 0.2, 0.34);
      thump(0.12);
    },
    follow(e) {
      const aim = facing(e.yaw || 0);
      const o = cut('slash', e.x, e.y, e.z, 2.4, 0.26, white, pink);
      o.aim = aim;
      o.w = 0.15;
      const s = shards(e.x, e.y, e.z, 1.5, 0.24, 6, 0.07);
      s.aim = aim;
      s.fan = 1.1;
    },
    kick(e) {
      if (e.kind) {
        on.strike(e);
        const o = star(e.x, e.y, e.z, 0.5, 0.18, gold, white, 7);
        o.aim = facing(e.yaw || 0);
        o.wide = 0.5;
        return;
      }
      const aim = facing(e.yaw || 0),
        o = star(e.x, e.y, e.z, 0.75, 0.22);
      o.aim = aim;
      o.wide = 0.7;
      const s = shards(e.x, e.y, e.z, 1.6, 0.24, 6, 0.08);
      s.aim = aim;
      s.fan = 1.2;
      thump(0.22);
    },
    hook(e) {
      star(e.x, e.y, e.z, 0.5, 0.2, white, pink, 7);
      sparks(e, 8, 4, pink);
    },
    cable(e) {
      star(e.x, e.y, e.z, 0.55, 0.2, white, pink, 7);
      sparks(e, 12, 6, pink);
    },
    zip(e) {
      const o = cut('slash', e.x, e.y, e.z, 1.9, 0.24, white, pink);
      o.aim = facing(e.yaw || 0);
      o.w = 0.12;
      ring(e.x, e.y, e.z, 0.7, 0.24, 0.14);
    },
    fling(e) {
      const o = shards(e.x, e.y, e.z, 1.4, 0.28, 7, 0.07);
      o.aim = facing(e.yaw || 0, 0.6);
      o.fan = 2;
      puffs(e.x, e.y - 0.3, e.z, 3, 2.2, 0.17, 0.32, white, 0xffc2dd);
    },
    tug(e) {
      shards(e.x, e.y, e.z, 0.6, 0.16, 5, 0.035);
    },
    yank(e) {
      blow(2, e, 0.85, 0.24);
      shards(e.x, e.y, e.z, 1.6, 0.28, 8, 0.06);
      thump(0.18);
    },
    slingPull(e) {
      const k = e.power ?? 0.5,
        a = random() * TAU;
      const o = cut(
        'shards',
        e.x + 0.9 * sin(a),
        e.y + 0.3 * random(),
        e.z + 0.9 * cos(a),
        0.3 + 0.25 * k,
        0.16,
        random() < 0.5 ? pink : white,
        0,
        0,
      );
      o.n = 1;
      o.w = 0.03 + 0.03 * k;
      o.aim = facing(a + PI);
      o.fan = 0.1;
      o.r0 = 0.1;
    },
    slingGo(e) {
      const aim = facing(e.yaw || 0, 0.5),
        y = ground(e, 0.6);
      let o = star(e.x, e.y, e.z, 1.35, 0.32, white, pink, 12);
      o.aim = aim;
      o.wide = 1.1;
      o.hold = 0.4;
      o = cut('slash', e.x, e.y, e.z, 3.6, 0.32, white, pink);
      o.aim = aim;
      o.w = 0.2;
      floorRing(e.x, y, e.z, 2.5, 0.44, 0.3);
      puffs(e.x, y, e.z, 8, 5.5, 0.34, 0.44);
      crack(e.x, y, e.z, 1.2, 6);
      thump(0.55);
    },
    tugStart(e) {
      star(e.x, e.y, e.z, 1, 0.28, white, pink, 10);
      ring(e.x, e.y, e.z, 1.6, 0.36, 0.2);
      thump(0.3);
    },
    snap(e) {
      star(e.x, e.y, e.z, 1.8, 0.36, white, pink, 13).hold = 0.5;
      shards(e.x, e.y, e.z, 3.4, 0.42, 14, 0.1).r0 = 0.5;
      thump(0.7);
    },
    hurt(e) {
      // Behind him: the face he makes is the point.
      const y = e.y + 0.35,
        o = star(e.x, y, e.z, 1.5, 0.32, gold, red, 10);
      o.hold = 0.5;
      o.r0 = 0.58;
      o.core = 0.7;
      o.pull = -0.7;
      box(e.x, y, e.z, 1.35, 0.3, 0.12, red, 0).pull = -0.6;
      chips(e.x, y, e.z, 6, 5, 0.11, [pink, white], null, ground(e), 0.8);
      thump(0.45);
    },
    dead(e) {
      on.hurt(e);
      puffs(e.x, e.y, e.z, 9, 3.4, 0.34, 0.5);
      const o = ring(e.x, e.y + 0.4, e.z, 2.2, 0.5, 0.2, white, 0);
      o.age = -0.06;
    },
    // Everything he had stays in the air for one more moment.
    flowDown: quiet,
    flowUp(e) {
      const k = e.power || 1,
        y = ground(e, 0);
      const o = floorRing(e.x, y, e.z, 1.4 + 0.55 * k, 0.44, 0.2 + 0.06 * k);
      o.hold = 0.5;
      const s = shards(e.x, e.y + 0.8, e.z, 1.3 + 0.6 * k, 0.34, 6 + 3 * k, 0.05 + 0.015 * k);
      s.r0 = 0.55;
      if (k > 2) {
        star(e.x, e.y + 0.8, e.z, 1.5, 0.34, white, pink, 13).core = 0.7;
        thump(0.2);
      }
    },
  };
}
