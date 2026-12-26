// The raft of the canal. A sponge sits at its stern and drinks out of the canal: wring it, and it squirts the raft ahead.
// It comes to the island when he is there, and home again when he is gone. Two bars lie across its way: hop them or be tossed, and they wring the sponge.
const { max, min, hypot, abs, sqrt, sign } = Math;

const WAY = [
  [-22.3, -60.6],
  [-15.5, -56.2],
  [-7, -53.4],
  [2, -52.8],
  [11, -55.6],
  [18.6, -63.2],
];
const STEPS = 10; // points between two of them
const TOP = 34.9;
const AWAY = 8; // where it waits before he has seen the island, in metres along its way
const FULL_SPEED = 9.5;
const BARS = [-10.6, 8]; // their x
const BAR_Z = -54.4;

// A smooth line through the points, and how far along it each of its points is.
function layWay() {
  const points = [];
  const at = (j) => WAY[max(0, min(WAY.length - 1, j))];
  for (let i = 0; i < WAY.length - 1; i++)
    for (let n = 0; n < STEPS; n++) {
      const u = n / STEPS;
      const onLine = (axis) => {
        const [a, b, c, d] = [at(i - 1)[axis], at(i)[axis], at(i + 1)[axis], at(i + 2)[axis]];
        return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
      };
      points.push([onLine(0), onLine(1)]);
    }
  points.push(WAY.at(-1));
  const far = [0];
  for (let i = 1; i < points.length; i++)
    far.push(far[i - 1] + hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return { points, far, long: far.at(-1) };
}

// isle: the checkpoint of the calm island, sawyer: who sits on it.
export function raftRide(k, water, isle, sawyer) {
  const { L } = k;
  const { points, far, long } = layWay();
  const [startX, startZ] = WAY[0];
  const raft = k.deck([startX, TOP, startZ], 5, 4.4, { skin: 'raft', move: true, depth: 0.8, cut: 0.7 });
  const bars = [];
  const wake = { x: 0, y: water, z: 0 }; // where the motor squirts
  const motor = k.sponge([startX - 1.7, TOP, startZ], [0.72], {
    dry: 0.7,
    full: 1.45,
    spring: 1.6,
    w: 1,
    aim: wake,
    onWring: (n) => {
      if (ride.idle > 1.5) return;
      ride.v = min(FULL_SPEED, max(ride.v, 0) + 1 + 7 * n ** 1.5);
      L.emit('jet', { x: motor.x, y: TOP, z: motor.z, n });
    },
    onPunch: (n) => {
      if (n < 0.12 && ride.idle < 1.5) ride.v = min(FULL_SPEED, max(ride.v, 0) + 0.8);
    },
  });
  // On the raft one looks along the way it goes, from low enough that the sluice stays behind the camera and the next bar lies across the picture.
  const eye = k.zone([0, 35, -56], -999, { look: k.N - 0.8, pitch: 0.46, dist: 12.5, lift: 0.8 });

  // Who jumps up on it comes down on it, however fast it glides: near the raft he flies along with it, and off it with its speed.
  // kin: he took off from it and still belongs to it, along: right now he flies with it.
  const carryJumper = (hero, on) => {
    const near =
      !on &&
      hero.state === 'air' &&
      abs(hero.x - raft.x) < 3.4 &&
      abs(hero.z - raft.z) < 3.2 &&
      hero.y > raft.top - 0.3;
    if (on) {
      ride.kin = true;
      ride.along = false;
    } else if (hero.state !== 'air') ride.kin = ride.along = false;
    else if (ride.kin && near !== ride.along) {
      ride.along = near;
      const way = near ? -1 : 1;
      hero.vx += raft.vx * way;
      hero.vz += raft.vz * way;
      if (!near) ride.kin = false;
    }
  };

  // With him on it: glides on what the sponge gave, and never quite stands still. Without him: home, once he has seen the island.
  const drive = (on, dt) => {
    if (ride.idle < 1.6) {
      ride.v += (max(on ? 0.7 : 0, ride.v * 0.0) - ride.v) * min(1, 0.62 * dt);
      ride.v = min(ride.v, sqrt(12 * max(0, long - ride.s)) + 0.02);
    } else {
      const to = ride.seen > 4 || sawyer.beaten ? 0 : AWAY;
      const left = to - ride.s;
      ride.v += max(-7 * dt, min(7 * dt, sign(left) * min(7, sqrt(7 * abs(left))) - ride.v));
    }
    ride.s = max(0, min(long, ride.s + ride.v * dt));
    if ((ride.s === 0 && ride.v < 0) || (ride.s === long && ride.v > 0)) ride.v = 0;
  };

  // Puts the raft on its line. Gives back the direction of the line there.
  const follow = (on, dt) => {
    let i = 0;
    while (i < far.length - 2 && far[i + 1] < ride.s) i++;
    const [a, b] = [points[i], points[i + 1]];
    const length = far[i + 1] - far[i];
    const u = (ride.s - far[i]) / length;
    raft.x = a[0] + (b[0] - a[0]) * u;
    raft.z = a[1] + (b[1] - a[1]) * u;
    ride.dv += ((on ? -0.1 : 0) - ride.dip) * 60 * dt - ride.dv * 5 * dt;
    ride.dip += ride.dv * dt;
    raft.top = TOP + ride.dip + 0.03 * Math.sin(L.time * 1.7);
    return [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
  };

  const drinkOnBoard = (on, dt) => {
    motor.x = motor.solid.x = raft.x - 1.75;
    motor.z = motor.solid.z = raft.z;
    motor.y = raft.top;
    motor.solid.vx = raft.vx;
    motor.solid.vz = raft.vz;
    motor.soak(dt * 0.95);
    if (motor.w > 0.85 === ride.full) return;
    ride.full = !ride.full;
    if (!ride.full) return;
    // full: one hiccup
    motor.hv += 5;
    motor.pv -= 3;
    if (on) L.emit('glug', { x: motor.x, y: motor.solid.top, z: motor.z, w: 1, sponge: motor });
  };

  // The bars wring the motor, and that is one more jet for nothing. Whoever stands there and does not hop is tossed over, and the raft slips away under him.
  const passBar = (bar, hero, on, air, dt) => {
    if (abs(motor.x - bar.x) < 1.05) {
      if (!bar.on) {
        bar.on = true;
        motor.wring(1);
        if (on || air) ride.v = max(ride.v, 6.5);
      }
      motor.press = 0.85;
      motor.pv = 0;
      motor.h = min(motor.h, 0.62);
      motor.hv = min(0, motor.hv);
      motor.w = min(motor.w, 0.1);
    } else bar.on = false;
    const ahead = bar.x - hero.x;
    bar.bend += bar.bv * dt;
    bar.bv += (-bar.bend * 240 - bar.bv * 7) * dt;
    if (on && ahead > -0.2 && ahead < 0.98 && abs(hero.z - bar.z) < 3 && hero.state === 'ground') {
      ride.v = max(ride.v, 5);
      L.bounce(1.7, 1.01);
      hero.vx = hero.vz = 0;
      ride.kin = ride.along = true;
      bar.bv = 5;
      L.emit('boing', { x: bar.x, y: 35.9, z: hero.z, power: 0.6 });
    }
  };

  const ride = k.thing({
    view: 'raft',
    at: { x: 0, y: TOP, z: -56 },
    always: true,
    solid: raft,
    bars,
    s: AWAY, // metres along the way, and speed
    v: 0,
    idle: 9, // seconds without him
    seen: 0, // seconds since he has reached the island
    full: false,
    kin: false,
    along: false,
    dip: 0,
    dv: 0,
    before(_, dt) {
      const { hero } = L.s;
      const on = hero.state !== 'air' && (hero.floor === raft || hero.floor === motor.solid);
      const air = !on && hypot(hero.x - raft.x, hero.z - raft.z) < 4.6 && hero.state === 'air';
      const was = { x: raft.x, top: raft.top, z: raft.z };
      this.idle = on || air ? 0 : this.idle + dt;
      carryJumper(hero, on);
      if (isle.rung) this.seen += dt;
      eye.x = raft.x;
      eye.z = raft.z;
      eye.r = (on || this.along) && this.s > 1.5 ? 99 : -999;
      drive(on, dt);
      const [dirX, dirZ] = follow(on, dt);
      k.moved(raft, was.x, was.top, was.z, dt);
      if (this.along) {
        hero.x += raft.x - was.x;
        hero.z += raft.z - was.z;
        if (this.v > 2.5) {
          hero.x = max(raft.x - 2.1, min(raft.x + 2, hero.x));
          hero.z = max(raft.z - 1.8, min(raft.z + 1.8, hero.z));
        }
      }
      drinkOnBoard(on, dt);
      for (const bar of bars) passBar(bar, hero, on, air, dt);
      wake.x = motor.x - dirX * 5;
      wake.z = motor.z - dirZ * 5;
    },
  });
  k.on('land', (e) => {
    if (L.s.hero.floor === raft) ride.dv -= min(1.4, e.power * 0.09);
  });
  for (const x of BARS)
    bars.push(Object.assign(k.solid('bar', [x, 35.85, BAR_Z], k.rect(0.7, 5.6), 0.7, { d: 5.6 }), { bend: 0, bv: 0 }));
  for (const [x, z, look] of [
    [-19, -59, -0.5],
    [-9, -54.5, -0.62],
    [3, -54, -0.62],
    [13, -57.5, -0.62],
  ])
    k.zone([x, 35, z], 5, { look: k.N + look, pitch: 0.36, dist: 14.5, lift: 1 });
  k.gem(-10.6, 36.6, BAR_Z);
  k.gem(8, 36.6, BAR_Z);
  k.trail([-6.4, 35.2, -53.2], [3, 35.2, -52.8], 4);
  k.trail([12, 35.2, -56.2], [16, 35.2, -60], 3, 0.8);
  return { raft, motor, ride };
}
