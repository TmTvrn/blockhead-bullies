// The light of the hall: a cool key that follows him, haze in the distance, and the nearest few lamps of the level burning for real.
export default function (ctx) {
  const { T, scene, room, L, lamps } = ctx, N = 5, pool = Array.from({ length: N }, () => { const l = new T.PointLight('#fff', 0, 14, 1.7); scene.add(l); return l; });
  scene.background = new T.Color('#23273a'); scene.fog = new T.FogExp2('#343b58', 0.0095); scene.environmentIntensity = 0.42; room.floor.visible = false; room.key.color.set('#e6ebff');
  for (const p of L.pools) ctx.light(p.partId, '#b4ff14', 26, [p.x, p.y + 1, p.z], 16).pool = p;
  return { tick() { const h = L.me, all = lamps.map((l) => { if (l.pool) { const p = l.pool, w = (p.r ?? p.w / 2) * 0.8, d = (p.r ?? p.d / 2) * 0.8; l.at.set(p.x + Math.max(-w, Math.min(w, h.x - p.x)), p.y + 1, p.z + Math.max(-d, Math.min(d, h.z - p.z))); } return [l, l.at.distanceTo(h)]; }).sort((a, b) => a[1] - b[1]); pool.forEach((o, i) => { const e = all[i]; if (!e) return; const [l, d] = e; o.position.copy(l.at); o.color.copy(l.color); o.distance = l.far; o.intensity = l.power * l.on * Math.max(0, 1 - d / 45); }); } };
}
