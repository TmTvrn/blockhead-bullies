// Beads to pick up and little sponge fellows to free. Gray version.
export default function (ctx) {
  const { T, L, scene } = ctx, n = L.gems.length, g = new T.SphereGeometry(0.2, 20, 14), m = new T.InstancedMesh(g, new T.MeshPhysicalMaterial({ color: '#8fe7ff', roughness: 0.1, clearcoat: 1, emissive: '#1b6f8c', emissiveIntensity: 0.6 }), n), M = new T.Matrix4(); m.frustumCulled = false; scene.add(m);
  const folk = L.friends.map((f) => { const o = new T.Mesh(new T.SphereGeometry(0.4, 24, 16), new T.MeshPhysicalMaterial({ color: '#ff9434', roughness: 0.6 })); ctx.group(f.partId).add(o); return [f, o]; });
  return { tick(dt, t) { L.gems.forEach((b, i) => { const s = b.taken || (b.late && !L.flags.chute) ? 0 : 1; M.makeScale(s, s, s).setPosition(b.x, b.y + 0.08 * Math.sin(t * 3 + i), b.z); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; for (const [f, o] of folk) { o.position.set(f.x, f.y + 0.4 + (f.free ? Math.abs(Math.sin(t * 6)) * 0.6 : 0), f.z); } } };
}
