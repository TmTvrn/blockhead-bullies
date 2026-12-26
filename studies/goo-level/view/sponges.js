// Sponges: a soft block that is squeezed, swells and leans. Gray version.
export default function (ctx) {
  const { L, shape: K } = ctx, all = L.sponges.map((s) => { const r = s.r, box = s.size.length > 1 ? s.size : null, k = 0.35, h = s.dry; const p = K.soft('foam', 'sponge', (x, y, z) => (box ? K.brick(x, y, z, 0, h / 2, 0, box[0], h, box[1], k) : Math.max(Math.hypot(x, z) - r, Math.abs(y - h / 2) - h / 2) + 0.06 * K.noise(x * 2 + s.x, y * 2, z * 2)), [[-r - 0.1, -0.05, -r - 0.1], [r + 0.1, h + 0.1, r + 0.1]], 0.12); const g = ctx.moving(s.partId, [p]); return { s, g }; });
  return { tick() { for (const { s, g } of all) { g.visible = s.solid.on; const top = s.solid.top, y = s.kind === 'float' ? top - s.h * (1 - 0.55 * s.press) : s.y, fat = 1 + 0.18 * s.w + 0.25 * Math.max(0, s.press); g.position.set(s.x, y, s.z); g.scale.set(fat, Math.max(0.1, (top - y) / s.dry), fat); g.rotation.set(s.wobble.z * 0.1, 0, -s.wobble.x * 0.1); } } };
}
