// Runs in the page of damage.cjs: gives him the blows and takes the pictures.
export function beatUp([yaw, H, last, cost]) {
  const { go, REEL, makeFight, makeBurst } = window,
    { T, me, camera, scene, renderer, room, state, fx } = go,
    V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
    log = [],
    shots = [],
    FAR = 40;
  const mounts = me.mounts ?? [],
    { core } = me,
    fight = makeFight({ joints: me.joints, mounts, core }),
    burst = makeBurst(me, { floor: 0, seed: 7 }),
    body = [...me.meshes, ...(me.own ?? [])];
  const time = (s, each) => {
      for (let t = 0; t < s; t += 1 / 60) {
        go.run(1 / 60, each && (() => each(t)));
        fight.tick(1 / 60);
        burst.tick(1 / 60);
      }
    },
    rest = (s) => {
      Object.assign(state, { phase: 'idle', p: 0, move: 0, mode: '', flash: 0, extra: {} });
      time(s);
    };
  const clip = (re) => {
    const n = Object.keys(REEL).find((k) => re.test(k));
    if (!n) return log.push('no ' + re);
    for (const [phase, secs, o = {}] of REEL[n]) {
      time(secs, (t) => ({
        phase,
        p: Math.min(1, t / secs),
        move: o.move ?? 0,
        mode: o.mode ?? '',
        extra: { from: 0.6, ...o.extra },
      }));
    }
    const s = REEL[n].at(-1);
    Object.assign(state, { phase: s[0], p: 1, move: 0, mode: '', extra: { calm: false, from: 0.6, ...s[2]?.extra } });
  };
  rest(1.5);
  scene.updateMatrixWorld(true);
  const box = new T.Box3(),
    v = V();
  for (const m of me.meshes) {
    const P = m.geometry.attributes.position;
    for (let i = 0; i < P.count; i += 3) {
      m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld);
      if (Number.isFinite(v.y)) box.expandByPoint(v);
    }
  }
  const high = box.max.y,
    wide = Math.max(box.max.x - box.min.x, 1),
    px = Math.min(480 / high, 500 / wide),
    mid = (H / 2 - 70) / px;
  camera.fov = (Math.atan(H / px / 2 / FAR) * 360) / Math.PI;
  camera.near = 5;
  camera.far = 200;
  camera.updateProjectionMatrix();
  const cam = (a, pitch, x, y, z) => {
      camera.position.set(
        x + Math.sin(a) * Math.cos(pitch) * FAR,
        y + Math.sin(pitch) * FAR,
        z + Math.cos(a) * Math.cos(pitch) * FAR,
      );
      camera.lookAt(x, y, z);
      camera.updateMatrixWorld();
    },
    look = () => cam(yaw, 0.12, 0, mid, 0);
  const shot = () => {
    look();
    fx.tick(0, camera);
    room.span(5, 90);
    room.follow(0, 0, 0, 0.7);
    renderer.render(scene, camera);
    shots.push(renderer.domElement.toDataURL('image/png'));
  };
  const ray = new T.Raycaster(),
    lit = (o) => {
      for (; o; o = o.parent) if (!o.visible) return false;
      return true;
    },
    solid = (m) =>
      m.isMesh &&
      !m.isInstancedMesh &&
      !m.userData.stays &&
      lit(m.parent) &&
      m.matrixWorld.getMaxScaleOnAxis() > 0.01 &&
      me.meshes.includes(m);
  const cast = (from, dir) => {
    ray.set(from, dir);
    return ray.intersectObjects(body.filter(solid), false)[0];
  };
  // As in bench/fight-mode.js: the dent where the fist was; on the face two blows wide, with scratches running out.
  function mark(hit, k) {
    const t = hit.object.userData.toy;
    if (t === undefined || !me.damage) return log.push('no skin');
    fight.scar(me.damage, t, hit.object.worldToLocal(hit.point.clone()), k);
  }
  let press = 0;
  const c = V(),
    n = V(),
    joint = me.joints[core.node],
    half = core.half ?? [core.r * 0.92, core.r * 0.92];
  // A blow on the plate, `x`, `y` in -1..1 of it, straight at it: his arms before it do not count, as he shows it by then.
  function face(x, y) {
    scene.updateMatrixWorld(true);
    c.set(core.at[0] + x * half[0], core.at[1] + y * half[1], core.at[2]);
    joint.localToWorld(c);
    n.set(0, 0, 1).transformDirection(joint.matrixWorld);
    const dir = n.clone().negate(),
      said = fight.hit({ point: c, dir, fresh: true, press: ++press }),
      k = said.find((e) => e.type === 'crack');
    ray.set(c.clone().addScaledVector(n, 0.3), dir);
    ray.far = 0.8;
    const h = ray
      .intersectObjects(
        body.filter((m) => solid(m)),
        false,
      )
      .sort((a, b) => a.point.distanceTo(c) - b.point.distanceTo(c))
      .find((e) => e.object.userData.toy !== undefined && e.point.distanceTo(c) < 0.35);
    ray.far = Infinity;
    if (k && h) mark(h, k);
    log.push(k ? `crack ${k.level}` + (h ? '' : ' no plate') : said.map((e) => e.type + (e.why ?? '')).join());
    time(0.4);
    return k;
  }
  shot();
  const FACE = [
    [0.62, 0.55],
    [-0.6, -0.5],
    [-0.66, 0.62],
    [0.55, -0.62],
    [0.05, 0.72],
    [0.0, -0.1],
  ];
  let f = 0;
  // Two blows on what is neither mount nor face, far from each other, as seen by the player.
  {
    look();
    scene.updateMatrixWorld(true);
    const list = [];
    for (let i = 3; i < 38; i++)
      for (let j = 3; j < 38; j++) {
        v.set(i / 20 - 1, 1 - j / 20, -1).unproject(camera);
        const d = v.clone().sub(camera.position).normalize(),
          h = cast(camera.position, d);
        if (!h || !h.face) continue;
        const nn = h.face.normal.clone().transformDirection(h.object.matrixWorld);
        if (-nn.dot(d) < 0.55) continue;
        const e = makeFight({ joints: me.joints, mounts, core }).hit({ point: h.point, dir: d, fresh: true })[0];
        if (e.type === 'none') list.push(h);
      }
    fight.where('core', c);
    const far = (h) => h.point.distanceTo(c);
    const near = [...list].sort((a, b) => far(a) - far(b));
    const one = near[Math.floor(near.length * 0.3)],
      two = list.reduce(
        (a, h) => (one && (!a || h.point.distanceTo(one.point) > a.point.distanceTo(one.point)) ? h : a),
        null,
      );
    for (const h of [one, two])
      if (h) {
        mark(h);
        log.push(`body ${h.object.parent?.name ?? ''}`);
      } else log.push('no body');
  }
  face(...FACE[f++]);
  rest(1.2);
  shot();
  for (let i = 0; i < mounts.length; i++) {
    if (!(fight.record.mounts[i] > 0)) continue;
    for (let k = 0; k < 9 && fight.record.mounts[i] > 0; k++) {
      scene.updateMatrixWorld(true);
      fight.where(i, c);
      const me0 = V();
      me.root.getWorldPosition(me0);
      const d = V(0, 0, -1),
        h = cast(c.clone().add(V(0, 0, 3)), d),
        said = fight.hit({ point: c, dir: d, fresh: true, press: ++press, kind: 'rocket' });
      if (h && h.point.distanceTo(c) < 0.35) mark(h);
      const off = said.find((e) => e.type === 'toolOff');
      if (off) {
        log.push('off ' + [off.tool].flat().join('+'));
        burst.toolOff(off.tool, { dir: [c.x < me0.x - 0.05 ? -1 : 1, 0, -0.1] });
      }
    }
    if (shots.length === 2) {
      rest(2);
      shot();
      if (fight.state === 'surrendered') log.push('(only one tool)');
    } else rest(0.3);
  }
  if (shots.length === 2) shot();
  clip(/surrender/i);
  time(1);
  shot();
  for (let k = 0; k < 9 && fight.record.core > 1; k++) if (!face(...FACE[f++ % FACE.length])) break;
  shot();
  // The last face from the front, whatever he holds before it.
  scene.updateMatrixWorld(true);
  c.set(...core.at);
  joint.localToWorld(c);
  n.set(0, 0, 1).transformDirection(joint.matrixWorld);
  fight.where('core', v);
  const s = joint.matrixWorld.getMaxScaleOnAxis() * Math.max(...half) * 2.7;
  camera.fov = (Math.atan(s / 2 / 3) * 360) / Math.PI;
  camera.near = 0.3;
  camera.updateProjectionMatrix();
  camera.position
    .copy(c)
    .addScaledVector(n, 3)
    .add(V(0.5, 0.35, 0));
  camera.lookAt(c);
  camera.updateMatrixWorld();
  room.span(3, 40);
  const under = (m, j) => {
    for (let o = m; o; o = o.parent) if (o === j) return true;
    return false;
  };
  let plate = joint;
  while (plate.parent && !body.some((m) => under(m, plate))) plate = plate.parent;
  const cover = [];
  for (const m of body) {
    const on = under(m, plate);
    if (!on && m.visible) {
      cover.push(m);
      m.visible = false;
    }
  }
  renderer.render(scene, camera);
  shots.push(renderer.domElement.toDataURL('image/png'));
  for (const m of cover) m.visible = true;
  // COST=1: milliseconds a picture of this face takes, with its damage and without (uHurt 0). A few rounds in turn, the quickest counts.
  if (cost) {
    const gl = renderer.getContext(),
      px4 = new Uint8Array(4),
      one = () => {
        const t = performance.now();
        for (let i = 0; i < 2; i++) renderer.render(scene, camera);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px4);
        return (performance.now() - t) / 2;
      },
      u = me.paint.shared.uHurt,
      was = u?.value,
      best = [1e9, 1e9];
    for (let k = 0; k < 6; k++)
      for (const i of [0, 1]) {
        if (u) u.value = i ? 0 : was;
        best[i] = Math.min(best[i], one());
      }
    if (u) u.value = was;
    log.push(`face ${best[0].toFixed(1)} ms${u ? `, without damage ${best[1].toFixed(1)}` : ''}`);
  }
  // Where his tools were, close: each broken place of kit/broken.js, seen from outside and a little above.
  const mids = [...me.nodes]
    .reverse()
    .filter((o) => o.after && me.joints[o.after].userData.off)
    .map((o) => {
      const j = me.joints[o.name],
        b = new T.Box3(),
        q = j.getWorldQuaternion(new T.Quaternion());
      for (const g of j.children)
        if (g.geometry) {
          g.geometry.computeBoundingBox();
          b.union(g.geometry.boundingBox.clone().applyMatrix4(g.matrixWorld));
        }
      return { b, out: V(0, 1, 0).applyQuaternion(q) };
    })
    .filter((o) => !o.b.isEmpty());
  for (const { b, out } of mids.slice(0, 3)) {
    b.getCenter(c);
    const s = Math.max(0.5, b.getSize(v).length() * 1.7);
    out.y = Math.max(0.25, out.y * 0.4);
    v.set(c.x, 0, c.z);
    out
      .add(V(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(c.z < -0.25 ? 0 : 0.9))
      .add(v.multiplyScalar(1.6 / Math.max(0.6, v.length())))
      .setY(out.y)
      .normalize();
    camera.fov = (Math.atan(s / 2 / 3) * 360) / Math.PI;
    camera.updateProjectionMatrix();
    camera.position.copy(c).addScaledVector(out, 3);
    camera.lookAt(c);
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
    shots.push(renderer.domElement.toDataURL('image/png'));
  }
  // BURST=1: the last blow, and .6 s later.
  if (last) {
    for (let k = 0; k < 9 && fight.record.core > 0 && !log.at(-1).includes('burst'); k++)
      face(...FACE[f++ % FACE.length]);
    burst.burst({ dir: [0.4, 0, -1], stay: Infinity });
    for (let i = 0; i < 36; i++) {
      burst.tick(1 / 60);
      fx.tick(1 / 60, camera);
    }
    camera.fov = (Math.atan(H / px / 2 / FAR) * 360) / Math.PI;
    camera.near = 5;
    camera.far = 200;
    camera.updateProjectionMatrix();
    shot();
  }
  return { shots, px, log };
}
