// Where the props of the hall stand (view/props/index.js).
export default function (ctx) { const p = ctx.props, q = new URLSearchParams(location.search); if (!p.pack) return;
  if (q.has('props')) { const names = Object.keys(p).filter((n) => typeof p[n] === 'function' && n !== 'custom' && n !== 'poster' && n !== 'mark'); names.forEach((n, i) => p[n]('p1', { at: [-10.5 + (i % 8) * 3, 60, 4 - ((i / 8) | 0) * 4.5], yaw: 0 })); p.custom('p1', ctx.shape.at(0, 60, 0), (m) => m.ink('#8a7a94').box(0, -0.1, -4, 26, 0.2, 22)); }
}
