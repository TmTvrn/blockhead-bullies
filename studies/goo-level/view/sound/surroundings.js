// What goes on by itself: the hall, the nearest roller, mill and jet, slime, the wind on the chute, and the motor of whatever carries him.
const { min, max, hypot, abs, floor, sin, random } = Math;
const SILENT = new Set(['mat', 'chute', 'roller', 'cork', 'sponge']); // these carry him without a motor
// The scale of the tune, before the drain and after it, in half tones.
export const DARK = [0, 3, 5, 7, 10, 12, 15, 17, 19];
export const LIGHT = [0, 2, 4, 7, 9, 12, 14, 16, 19];

const makeBeds = (D) => ({
  hall: D.bed(D.fx, 'lowpass', 110),
  roll: D.bed(D.fx, 'bandpass', 210, 2.5),
  wind: D.bed(D.fx, 'bandpass', 700, 0.6),
  slime: D.bed(D.fx, 'bandpass', 330, 1.4),
  jet: D.bed(D.fx, 'bandpass', 2300, 0.8),
  mill: D.bed(D.fx, 'bandpass', 170, 3),
});
// Two strings behind a filter.
const makeMotor = (D) => {
  const g = D.gain(0, D.fx),
    q = D.ac.createBiquadFilter(),
    a = D.ac.createOscillator(),
    b = D.ac.createOscillator(),
    h = D.gain(0.35, q);
  q.type = 'lowpass';
  q.frequency.value = 900;
  q.connect(g);
  a.type = 'triangle';
  b.type = 'sawtooth';
  a.connect(q);
  b.connect(h);
  a.start();
  b.start();
  return { g: g.gain, a: a.frequency, b: b.frequency };
};

export function makeSurroundings(L, play) {
  const H = L.me,
    seenAs = (...views) => L.things.filter((t) => views.includes(t.view)),
    rollers = seenAs('wringer', 'gatewringer'),
    jets = seenAs('jet'),
    mills = seenAs('wheel', 'stirrer');
  let beds = null,
    motor = null,
    rode = null,
    climb = 0,
    way = 0,
    bubble = 1;

  // One tooth of the ratchet every 0.8 m, up the scale of the tune.
  function ratchet(up, v, dt) {
    climb = max(-9, min(16, climb + up * dt));
    way += (abs(up) + (v - abs(up)) * 0.5) * dt;
    if (way <= 0.8) return;
    way = 0;
    const scale = L.flags.chute ? LIGHT : DARK,
      q = floor(climb / 0.8),
      n = ((q % 5) + 5) % 5;
    play('tooth', undefined, 0, 0, abs(up) > 0.3 ? 0.9 : 0.4, 2 ** ((scale[n] + 12 * floor(q / 5)) / 12));
  }
  // What carries him: louder the faster it goes, higher the further up.
  function carry(dt, t, now, menu) {
    const f = L.s.hero.floor,
      moves = f?.move && !SILENT.has(f.skin) && f.on !== false && !menu,
      v = moves ? hypot(f.vx ?? 0, f.vy ?? 0, f.vz ?? 0) : 0,
      up = moves ? (f.vy ?? 0) : 0,
      runs = v > 0.12 && v < 20;
    if (f !== rode) {
      rode = f;
      climb = 0;
      way = 0;
    }
    if (runs) ratchet(up, v, dt);
    motor.g.setTargetAtTime(runs ? min(1, 0.35 + v / 4) * (abs(up) > 0.3 ? 0.11 : 0.06) : 0, now, runs ? 0.12 : 0.18);
    const p = 73.4 * 2 ** ((climb * 1.5) / 12) * (1 + 0.012 * sin(t * 31));
    motor.a.setTargetAtTime(p * 2, now, 0.05);
    motor.b.setTargetAtTime(p * 1.005, now, 0.05);
  }
  // 1 beside it, 0 as far away as `reach`.
  const closeness = (p, reach) => {
    const d = hypot(p.x - H.x, ((p.y ?? H.y) - H.y) * 1.4, p.z - H.z);
    return max(0, 1 - d / reach) ** 2;
  };
  const nearest = (things, reach) => {
    let best = 0;
    for (const t of things) if (t.view !== 'jet' || t.on) best = max(best, closeness(t.at, reach));
    return best;
  };
  const slimeNear = () => {
    let s = 0;
    for (const p of L.pools) {
      const dx = max(0, abs(H.x - p.x) - (p.r ?? p.w / 2)),
        dz = max(0, abs(H.z - p.z) - (p.r ?? p.d / 2));
      s = max(s, max(0, 1 - hypot(dx, dz, H.y - p.y) / 15));
    }
    return s;
  };
  const windNow = () => (L.s.hero.floor?.skin === 'chute' || H.y - H.groundY > 6 ? min(1, H.speed / 15 + 0.2) : 0);

  function hum(t, now, menu, slime) {
    const set = (b, v) => b.v.setTargetAtTime(v, now, 0.15),
      roll = menu ? 0 : nearest(rollers, 17),
      mill = menu ? 0 : nearest(mills, 20),
      jet = menu ? 0 : nearest(jets, 15),
      wind = menu ? 0 : windNow();
    set(beds.hall, menu ? 0.1 : 0.26);
    set(beds.roll, roll * 0.55);
    beds.roll.f.setTargetAtTime(200 + 40 * sin(t * 9), now, 0.05);
    set(beds.wind, wind * 0.35);
    beds.wind.f.setTargetAtTime(450 + 60 * min(20, H.speed) + 120 * sin(t * 2.3), now, 0.1);
    set(beds.slime, slime * 0.07);
    set(beds.jet, jet * 0.32);
    set(beds.mill, mill * 0.42 * (0.45 + 0.55 * max(0, sin(t * 3.7)) ** 2));
  }
  function bubbles(dt, slime) {
    bubble -= dt * (0.4 + slime * 4);
    if (bubble >= 0) return;
    bubble = 0.5 + random();
    if (slime <= 0.05) return;
    const x = H.x + 12 * (random() - 0.5),
      z = H.z + 12 * (random() - 0.5);
    play('bubble', x, H.y, z, 0.12 + 0.35 * slime, 0.5 + 0.9 * random());
  }
  return {
    start(D) {
      beds = makeBeds(D);
      motor = makeMotor(D);
    },
    tick(dt, t, now, menu) {
      const slime = menu ? 0 : slimeNear();
      carry(dt, t, now, menu);
      hum(t, now, menu, slime);
      bubbles(dt, slime);
    },
  };
}
