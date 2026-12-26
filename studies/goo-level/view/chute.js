// The way home. Gray version: a violet trough that is there once the slime has gone.
export default function (ctx) {
  const { L, shape: K } = ctx, { line, wide } = L.chute, w = wide / 2 + 0.25, at = (u) => { const f = u * (line.length - 1), i = Math.min(line.length - 2, Math.floor(f)), k = f - i, a = line[i], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, (b[2] - a[2]) / l, -(b[0] - a[0]) / l]; };
  const trough = K.skin('violet', 'chute', (u, v) => { const [x, y, z, sx, sz] = at(u), o = (v * 2 - 1) * (w + 0.35), e = Math.max(0, Math.abs(o) - w + 0.5) / 0.85; return [x + sx * o, y + e * e * 1.5, z + sz * o]; }, line.length * 3, 24), under = K.skin('violet', 'under', (u, v) => { const [x, y, z, sx, sz] = at(u), o = (1 - v * 2) * (w + 0.5); return [x + sx * o, y - 0.5 + Math.max(0, Math.abs(o) - w + 0.5) ** 2 * 2.6, z + sz * o]; }, line.length * 3, 12), g = ctx.moving('slide', [trough, under]);
  return { tick(dt) { g.visible = !!L.flags.chute; void dt; } };
}
