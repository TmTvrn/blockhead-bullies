// Where the props of the hall stand (view/props/index.js): [part, name, x, y, z, yaw, more]. At the edges of decks, never on the way.
// The joke tells itself: the station with bins and the Queen's poster by the wringer hall, and the very same poster above the intake where all of it goes.
export const PLACES = [
  ['p1', 'packs', -1.6, 27.4, 11.2, 0.3],
  ['p1', 'wrapper', -0.2, 27.4, 11.9, 1],
  ['p2', 'cans', -2.4, 35.6, -21.2, 0.3],
  ['p2', 'lunch', 22.4, 35.4, -72.6, -0.9],
  ['p3', 'station', -3.4, 43, -87.4, 0.1],
  ['p3', 'packs', 5.9, 43, -87.6, -0.4],
  ['p3', 'sign', 27.2, 43, -74.4, -1.3],
  ['p3', 'wrapper', 46.2, 43, -86.8, 2],
  ['p4', 'intake', 69.4, 43, -88.6, 0.12],
  ['p4', 'barrier', 68.4, 43, -78.4, 2.9],
  ['p4', 'vending', 73.4, 55, -93.8, 0.9, { size: 0.8 }],
  ['p4', 'wrapper', 74.5, 55, -92.2, 1],
  ['p4', 'cone', 80.6, 55, -87.4, 0],
  ['p6', 'lunch', 11.4, 62, -130.6, 0.6],
  ['p6', 'packs', 13.5, 62, -130.2, -0.4],
];
export default function (ctx) {
  const p = ctx.props,
    q = new URLSearchParams(location.search),
    { PI } = Math;
  if (!p.pack) return;
  // The intake: a wide steel mouth in a housing, a fat pipe up and away, wrappers on the lip, and above it the poster everybody knows by now.
  const intake = (id, o) => {
    p.custom(id, ctx.shape.at(...o.at, 0, o.yaw), (m) => {
      const base = m.m.clone(),
        go = (x, y, z, rx = 0) => m.at(base.clone().multiply(ctx.shape.at(x, y, z, rx)));
      m.ink('#5d2a78').box(0, 0.9, 0, 3, 1.8, 1, 0.08).box(0, 3.6, -0.42, 2.8, 3.8, 0.16, 0.05);
      m.ink('#77758c')
        .box(0, 1.62, 0.56, 2.5, 0.12, 0.5, 0.03)
        .box(0, 0.42, 0.62, 2.5, 0.14, 0.7, 0.04)
        .box(-1.2, 1, 0.56, 0.12, 1.3, 0.5, 0.03)
        .box(1.2, 1, 0.56, 0.12, 1.3, 0.5, 0.03);
      m.ink('#120a18').box(0, 1.02, 0.46, 2.3, 1.1, 0.12);
      m.ink('#77758c');
      for (let i = -2; i < 3; i++) m.box(i * 0.42, 1.02, 0.6, 0.07, 1.1, 0.07);
      m.ink('#ffc021');
      for (const x of [-1.32, 1.32])
        for (const y of [0.25, 1.55]) {
          go(x, y, 0.5, PI / 2);
          m.drum(
            [
              [0.08, 0],
              [0.08, 0.05],
              [0, 0.07],
            ],
            12,
          );
        }
      go(0, 0, 0);
    });
    const c = Math.cos(o.yaw),
      s = Math.sin(o.yaw),
      w = (x, y, z) => [o.at[0] + x * c + z * s, o.at[1] + y, o.at[2] - x * s + z * c];
    p.poster(id, { at: w(0, 3.65, -0.3), yaw: o.yaw });
    p.wrapper(id, { at: w(-0.6, 0.5, 0.75), yaw: 1, size: 0.8 });
    p.pack(id, { at: w(0.55, 0.49, 0.78), yaw: 0.4, size: 0.62 });
    p.can(id, { at: w(1.5, 0, 1.2), yaw: 1, down: true });
  };
  for (const [id, name, x, y, z, yaw, more] of PLACES) {
    const o = { at: [x, y, z], yaw, ...more };
    name === 'intake' ? intake(id, o) : p[name](id, o);
  }
  if (q.has('props')) {
    const names = Object.keys(p).filter(
      (n) => typeof p[n] === 'function' && n !== 'custom' && n !== 'poster' && n !== 'mark',
    );
    names.forEach((n, i) => p[n]('p1', { at: [-10.5 + (i % 8) * 3, 60, 4 - ((i / 8) | 0) * 4.5], yaw: 0 }));
    p.custom('p1', ctx.shape.at(0, 60, 0), (m) => m.ink('#8a7a94').box(0, -0.1, -4, 26, 0.2, 22));
  }
}
