// A place that has to be won. Over when nobody who lives there is left, or
// when `on` happens. Whoever wants to know asks `stage.won[name]`.
const { hypot, abs } = Math;

export function trial(stage, data) {
  const { name, r = 10, on } = data;
  stage.won ||= {};
  stage.won[name] = false;
  const o = { x: data.x, y: data.y, z: data.z, always: true, met: false, done: false, age: 0 };
  const win = () => {
    if (o.done) return;
    o.done = stage.won[name] = true;
    stage.emit({ type: 'trialWon', name, x: o.x, y: o.y, z: o.z, power: 1 });
  };
  o.event = (e) => {
    if (on && e.type === on) win();
  };
  o.tick = (s, dt) => {
    if (o.done || on) return;
    const h = s.hero;
    if (!o.met) o.met = hypot(h.x - o.x, h.z - o.z) < r && abs(h.y - o.y) < 3;
    const left = s.foes.some((f) => !f.dead && !f.numb && hypot(f.home.x - o.x, f.home.z - o.z) < r);
    o.age = left ? 0 : o.age + dt;
    if (o.met && o.age > 0.35) win();
  };
  return o;
}
