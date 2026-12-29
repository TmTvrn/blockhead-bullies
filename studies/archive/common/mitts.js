// The toy studies use larger units and have no incoming attack system.
// A close clap repels nearby toys and earns the same charged double as a catch.
import * as T from 'three';
import { CLAP, MITT, FOLLOW } from '../../../game/src/game/tuning.js';

const { sin, cos, hypot, min, max } = Math;
const smooth = (t) => t * t * (3 - 2 * t);
export function mitts(root, me, events, calm) {
  const wave = new T.Mesh(
    new T.RingGeometry(0.93, 1, 24),
    new T.MeshBasicMaterial({ color: 0xff2988, transparent: true, depthWrite: false, side: T.DoubleSide }),
  );
  wave.rotation.x = -Math.PI / 2;
  root.add(wave);
  let targets = [],
    queue,
    guard,
    chain,
    expires,
    reach,
    yaw,
    caught;
  function reset() {
    queue = guard = chain = expires = 0;
    caught = false;
    wave.visible = false;
    Object.assign(me, {
      spent: false,
      boost: 0,
      clap: 0,
      charged: 0,
      punch: -1,
      power: 0,
      charging: false,
      charge: 0,
      early: 0,
      late: 0,
      side: 0,
      struck: true,
    });
  }
  function tick(dt, want) {
    me.boost = max(0, me.boost - dt);
    me.charged = max(0, me.charged - dt);
    guard -= dt;
    if (me.wet) {
      reset();
      return;
    }
    if (me.clap > 0) {
      me.clap = max(0, me.clap - dt);
      const age = CLAP.miss - me.clap;
      if (!caught && age <= CLAP.window) {
        const near = targets.filter(
          (b) => b.hop < 0 && hypot(b.x - me.x, b.z - me.z) <= b.r + 2.6 && me.y < b.y + b.tall && me.y + 3 > b.y,
        );
        if (near.length) {
          caught = true;
          me.charged = CLAP.charge;
          guard = CLAP.hit;
          for (const b of near) events.impact.forEach((f) => f(me, b, Math.atan2(b.x - me.x, b.z - me.z), 1));
        }
      }
      wave.visible = me.clap > 0;
      wave.position.y = 1.25;
      wave.scale.setScalar(0.25 + (caught ? 4 : 2.6) * (1 - (me.clap / CLAP.miss) ** 3));
      wave.material.opacity = ((calm ? 0.4 : 0.9) * me.clap) / CLAP.miss;
      wave.material.color.setHex(caught ? 0xfff4de : 0xff2988);
    }
    if (me.punch >= 0) {
      me.punch += dt;
      const distance = min(reach, me.punch * MITT.speed * 1.6);
      if (!me.struck) {
        for (const b of targets) {
          const dx = b.x - me.x,
            dz = b.z - me.z,
            along = dx * sin(yaw) + dz * cos(yaw);
          if (
            b.hop >= 0 ||
            along < 0 ||
            along > distance + b.r + 0.5 ||
            Math.abs(dx * cos(yaw) - dz * sin(yaw)) > b.r + 0.45 ||
            me.y > b.y + b.tall ||
            me.y + 3 < b.y
          )
            continue;
          reach = max(1, distance);
          // Jumping into a small toy chains into the next hand-up.
          if (me.air && me.late > 0.12 && b.kind !== 'walker' && !me.charged && me.power < 1) {
            me.vx = sin(yaw) * FOLLOW.on;
            me.vz = cos(yaw) * FOLLOW.on;
            me.vy = FOLLOW.up;
            me.cut = true;
            me.spent = false;
          }
          me.struck = true;
          events.impact.forEach((f) => f(me, b, yaw, reach));
          break;
        }
        if (distance >= reach) me.struck = true;
      }
      if (me.punch >= duration()) me.punch = -1;
    }
    if (queue > 0 && me.punch < 0 && me.boost < 0.13 && (me.clap <= 0 || (caught && guard <= 0))) {
      queue = 0;
      me.clap = 0;
      wave.visible = false;
      if (me.t > expires) chain = 0;
      me.side = me.charged > 0 || chain === 2 ? 0 : chain === 0 ? -1 : 1;
      chain = me.side ? chain + 1 : 0;
      me.power = me.charged > 0 ? 1 : me.side ? 0.33 : 0.72;
      me.charged = 0;
      reach = MITT.range * 1.45;
      expires = me.t + MITT.chain + 0.12;
      yaw = hypot(want.x, want.z) > 0.15 ? Math.atan2(want.x, want.z) : me.turn;
      let best = Infinity,
        target;
      for (const b of targets) {
        const dx = b.x - me.x,
          dz = b.z - me.z,
          d = hypot(dx, dz);
        if (
          b.hop >= 0 ||
          d > reach + b.r ||
          d >= best ||
          me.y > b.y + b.tall ||
          me.y + 3 < b.y ||
          dx * sin(yaw) + dz * cos(yaw) < d * 0.2
        )
          continue;
        best = d;
        target = b;
      }
      if (best < Infinity) yaw = Math.atan2(target.x - me.x, target.z - me.z);

      me.punch = 0;
      me.struck = false;
    }
    queue = max(0, queue - dt);
  }
  function duration() {
    return max(0.2, reach / (MITT.speed * 1.6) + 0.045 + reach / (MITT.home * 1.6));
  }
  function pose(g, d, close) {
    if (me.punch >= 0 && (!me.side || me.side === d)) {
      const out = reach / (MITT.speed * 1.6);
      const u = min(1, me.punch / out, max(0, (duration() - me.punch) / (duration() - out - 0.045)));
      const k = smooth(u),
        a = yaw - me.turn;
      g.position.lerp(temp.set(reach * sin(a) + d * 0.45 * cos(a), 1.55, reach * cos(a) - d * 0.45 * sin(a)), k);
      g.scale.setScalar(1 + k * (0.28 + 0.48 * me.power));
      g.rotation.set(-Math.PI / 2, a, -d * 0.28);
      close(1);
    } else if (me.boost > 0) {
      const k = smooth(min(1, me.boost / 0.18, (0.31 - me.boost) / 0.05));
      g.position.lerp(temp.set(d * 0.44, -0.34, 0.08), k);
      g.rotation.z += d * k * 1.45;
      close(0);
    } else if (me.clap > 0) {
      const k = smooth(min(1, (CLAP.miss - me.clap) / 0.065, me.clap / 0.28));
      g.position.lerp(temp.set(d * 0.29, 1.55, 1.16), k);
      g.rotation.z -= d * k * 1.5;
      close(0);
    } else if (me.charged > 0) g.scale.setScalar(1.18 + 0.05 * sin(me.t * 22));
  }
  const temp = new T.Vector3();
  return {
    reset,
    tick,
    pose,
    bind: (list) => {
      targets = list;
    },
    fire: () => {
      queue = MITT.queue;
    },
    clap: () => {
      if (guard > 0 || me.wet) return;
      guard = CLAP.miss;
      caught = false;
      chain = queue = 0;
      me.punch = -1;
      me.boost = 0;
      me.clap = CLAP.miss;
      me.power = 0.87;
    },
  };
}
