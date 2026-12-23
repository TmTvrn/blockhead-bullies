// The machine that pulls a lift up. It only makes itself heard.
const { sign } = Math;
// So many seconds before the end it says that it stops.
const EARLY = 0.36;

export function winch(stage, data) {
  const lift = stage.movers.filter((m) => m.role === data.role)[data.index || 0];
  const o = { x: lift.x, y: lift.top, z: lift.z, always: true, hum: '', way: 0, lift };
  const say = (type) => stage.emit({ type, x: lift.x, y: lift.top, z: lift.z, power: 2 });
  let was = lift.ride ?? 0;
  let told = true;
  // Once its owner is awake it stays up. Nobody falls down a shaft in a fight.
  const owner = data.until && stage.foes.find((f) => f.kind === data.until);
  o.tick = () => {
    if (owner?.awake) lift.idle = 0;
    const now = lift.ride ?? 0;
    const way = sign(now - was);
    if (way && way !== o.way) {
      told = false;
      say('liftGo');
    }
    if (way && !told && (way > 0 ? 1 - now : now) * lift.period <= EARLY) {
      told = true;
      say('liftStop');
    }
    o.way = way;
    o.hum = way && !told ? 'winch' : '';
    o.x = lift.x;
    o.y = lift.top;
    o.z = lift.z;
    was = now;
  };
  return o;
}
