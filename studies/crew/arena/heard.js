// What one sees and reads when something happens in the fight: effects, broken crates, words.
//   hear({ A, F, fx, say, tip, helped })      helped(id)   that one is a friend now
const { sin, cos, max, PI } = Math;
export function hear({ A, F, fx, say, tip, helped }) {
  const P = (e) => ({ at: [e.x, e.y, e.z] }),
    on = A.on;
  on('crate', (e) => {
    F.break(e.x, max(0.2, e.y - 0.3), e.z, e.yaw ?? 0);
    fx.emit('puff', { ...P(e), dir: [0, 1, 0], kind: 'dust', n: 6, r: 0.4, speed: 2 });
  });
  on(
    'hit',
    (e) =>
      e.foe &&
      fx.emit('clink', { ...P(e), dir: [-sin(e.yaw ?? 0), 0.2, -cos(e.yaw ?? 0)], r: e.part === 'mount' ? 0.75 : 0.6 }),
  );
  on('clink', (e) => fx.emit('clink', { ...P(e), dir: [-sin(e.yaw ?? 0), 0.4, -cos(e.yaw ?? 0)], r: 0.4 }));
  on('boom', (e) => fx.emit('blast', { ...P(e), r: e.kind === 'rocket' ? 0.9 : 1.6 }));
  on('stun', () => say('Caught!', 0.9));
  on('loose', () => tip('It sits loose. Hands, now!', 2.4));
  on('toolOff', (e) => e.left && say('One less!', 1.2));
  on('surrender', () => {
    say('He gives up.', 2.2);
  });
  on('up', () => {
    document.body.classList.add('over');
    tip('Up again. He is still waiting for you.', 3);
  });
  on('helps', (e) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI,
        r = e.foe.r + 0.5;
      fx.emit('puff', {
        at: [e.x + sin(a) * r, 0.4 + (i % 3) * 0.6, e.z + cos(a) * r],
        dir: [sin(a), 0.6, cos(a)],
        kind: 'dust',
        n: 5,
        r: 0.5,
        speed: 1.6,
      });
    }
    if (A.foes.every((f) => f.dead || f.ghost)) {
      helped(e.foe.id);
      tip(e.foe.body.CARD.helps, 9);
    }
  });
  on('ko', (e) => {
    fx.emit('blast', { at: [e.x, e.h * 0.55, e.z], r: 1.1, colors: ['red', 'yellow', 'blue'] });
    say('In pieces.', 1.8);
  });
  on('over', () => document.body.classList.add('over'));
  let plates = 0;
  on('plate', () => {
    if (++plates % 3 === 1) tip('His face? Then jump, and hit it out of the air.', 4);
  });
  let shuts = 0;
  on('shut', () => {
    if (++shuts % 6 === 3) tip('He is shut now. Let him strike first, then he stands open.', 4);
  });
}
