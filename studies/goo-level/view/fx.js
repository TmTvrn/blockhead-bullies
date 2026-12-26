// What the level itself throws into the air: splashes, squirts, drips. fx = the bullies' effects (bullies-v2/fx/README.md).
export default function (ctx) {
  const { fx, L } = ctx, P = (e) => ({ x: e.x, y: e.y, z: e.z });
  ctx.on('boom', (e) => fx.emit('blast', { ...P(e), r: e.power ?? 2 })); ctx.on('ko', (e) => fx.emit('blast', { x: e.x, y: e.y + 0.9, z: e.z, r: 1.3, colors: ['red', 'yellow', 'blue'] }));
  ctx.on('clink', (e) => fx.emit('clink', { ...P(e), dir: [-Math.sin(L.me.turn), 0, -Math.cos(L.me.turn)] })); ctx.on('fall', (e) => fx.emit('puff', { ...P(e), kind: 'steam', n: 6 }));
  return { tick() {} };
}
