// Runs in the page of lineup.cjs: he as he stands there, his outline, and how big he is.
export function portrait([yaw, H, PX, FOOT, pitch]) {
  const { go } = window,
    { T, me, camera, scene, renderer, room } = go;
  go.run(1.5);
  const FAR = 40,
    fov = (Math.atan(H / PX / 2 / FAR) * 360) / Math.PI,
    mid = (H / 2 - FOOT) / PX;
  camera.fov = fov;
  camera.near = 5;
  camera.far = 200;
  camera.updateProjectionMatrix();
  camera.position.set(
    Math.sin(yaw) * Math.cos(pitch) * FAR,
    mid + Math.sin(pitch) * FAR,
    Math.cos(yaw) * Math.cos(pitch) * FAR,
  );
  camera.lookAt(0, mid, 0);
  camera.updateMatrixWorld();
  go.fx.tick(0, camera);
  room.span(4, 90);
  room.follow(0, 0, 0, 0.7);
  const shot = () => (renderer.render(scene, camera), renderer.domElement.toDataURL('image/png')),
    color = shot();
  // The outline: everything that is his, black on white. His own meshes only, no floor, no effects; glass counts.
  const kept = [],
    black = new T.MeshBasicMaterial({ color: 0 }),
    sky = scene.background,
    hidden = [];
  const his = new Set();
  me.root.traverse((o) => his.add(o));
  scene.traverse((o) => {
    if (o === scene) return;
    if ((o.isMesh || o.isPoints || o.isSprite || o.isLine) && !his.has(o) && o.visible) {
      hidden.push(o);
      o.visible = false;
    }
  });
  const box = new T.Box3(),
    v = new T.Vector3(),
    Mi = new T.Matrix4();
  me.root.updateMatrixWorld(true);
  me.root.traverse((o) => {
    if (!o.isMesh) return;
    const m = [o.material].flat()[0];
    if (!m || m.visible === false || m.blending === T.AdditiveBlending || (m.transparent && m.opacity < 0.02)) {
      if (o.visible) {
        hidden.push(o);
        o.visible = false;
      }
      return;
    }
    for (let a = o; a; a = a.parent) if (!a.visible) return;
    const P = o.geometry.attributes.position,
      n = o.isInstancedMesh ? o.count : 1;
    for (let k = 0; k < n; k++) {
      if (o.isInstancedMesh) {
        o.getMatrixAt(k, Mi);
        if (Mi.getMaxScaleOnAxis() < 0.01) continue;
      }
      for (let i = 0; i < P.count; i += 3) {
        o.getVertexPosition(i, v);
        if (o.isInstancedMesh) v.applyMatrix4(Mi);
        v.applyMatrix4(o.matrixWorld);
        if (Number.isFinite(v.y)) box.expandByPoint(v);
      }
    }
    kept.push([o, o.material]);
    o.material = black;
  });
  const fog = scene.fog,
    env = scene.environment;
  scene.fog = null;
  scene.background = new T.Color(1, 1, 1);
  const outline = shot();
  for (const [o, m] of kept) o.material = m;
  for (const o of hidden) o.visible = true;
  scene.background = sky;
  scene.fog = fog;
  scene.environment = env;
  return {
    color,
    outline,
    high: box.max.y,
    wide: box.max.x - box.min.x,
    deep: box.max.z - box.min.z,
    stats: go.me.stats,
  };
}
