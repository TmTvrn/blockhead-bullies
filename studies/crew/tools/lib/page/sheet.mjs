// Runs in the page of sheet.cjs: puts `window.sheet` there, which finds the camera, the moments worth a picture and what lies under the floor.
export function helpers() {
  const {
      go,
      CAST: { REEL, player, digs },
    } = window,
    { T, me, state, camera, scene, renderer, room } = go,
    v = new T.Vector3(),
    Mi = new T.Matrix4();
  const seen = (o) => {
      for (; o; o = o.parent) if (!o.visible) return false;
      return true;
    },
    solid = (m) => {
      m = Array.isArray(m) ? m[0] : m;
      return m && m.visible !== false && m.blending !== T.AdditiveBlending && !(m.transparent && m.opacity < 0.02);
    };
  // What a joint has shrunk away or hidden counts for nothing, wherever it is parked: guests wait far off at no size. In a welded mesh every corner has to ask its own joint.
  const small = (o) => o.matrixWorld.getMaxScaleOnAxis() < 0.01,
    shut = (o) =>
      !o.isSkinnedMesh
        ? () => small(o)
        : (
            (off, I) => (k) =>
              off[I.getX(k)]
          )(
            o.skeleton.bones.map((j) => small(j) || !seen(j)),
            o.geometry.attributes.skinIndex,
          );
  // Points of everything one can see of him, in metres. A few hundred of each mesh are enough for a frame; its box is not: too big when turned.
  function cloud() {
    const l = [],
      sunk = new Map();
    me.root.updateMatrixWorld(true);
    me.root.traverse((o) => {
      if (!o.isMesh || !o.geometry.attributes.position || !seen(o) || !solid(o.material)) return;
      const P = o.geometry.attributes.position,
        n = o.isInstancedMesh ? o.count : 1,
        step = Math.max(1, Math.floor((P.count * n) / 1500));
      if (!o.geometry.drawRange.count) return;
      const off = shut(o);
      for (let i = 0; i < n; i++) {
        if (o.isInstancedMesh) {
          o.getMatrixAt(i, Mi);
          if (Mi.getMaxScaleOnAxis() < 0.01) continue;
        }
        for (let k = i % step; k < P.count; k += step) {
          if (off(k)) continue;
          o.getVertexPosition(k, v);
          if (o.isInstancedMesh) v.applyMatrix4(Mi);
          v.applyMatrix4(o.matrixWorld);
          if (!Number.isFinite(v.x + v.y + v.z)) continue;
          if (v.y > -6) l.push(v.x, v.y, v.z);
          if (v.y < -0.3) {
            const n = o.name || o.parent.name;
            if (!digs.includes(n) && !(sunk.get(n) < v.y)) sunk.set(n, v.y);
          }
        }
      }
    });
    const deep = [...sunk].sort((a, b) => a[1] - b[1]),
      note = deep.length
        ? `${deep
            .slice(0, 2)
            .map(([n]) => n)
            .join(
              ', ',
            )}${deep.length > 2 ? ` and ${deep.length - 2} more` : ''} up to ${(-deep[0][1]).toFixed(1)} m UNDER THE FLOOR`
        : '';
    return { l: l.length ? l : [0, 0, 0, 0, 2, 0], note };
  }
  // The nearest camera from that side that has all points in its picture, with a little air.
  function fit(points, yaw, pitch, air = 0.88) {
    const back = new T.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)),
      right = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)),
      up = new T.Vector3().crossVectors(back, right),
      k = Math.tan((camera.fov * Math.PI) / 360) * air;
    let a = -1e9,
      b = -1e9,
      c = -1e9,
      d = -1e9;
    for (let i = 0; i < points.length; i += 3) {
      v.set(points[i], points[i + 1], points[i + 2]);
      const x = v.dot(right),
        y = v.dot(up),
        z = v.dot(back) * k;
      a = Math.max(a, x + z);
      b = Math.max(b, z - x);
      c = Math.max(c, y + z);
      d = Math.max(d, z - y);
    } // |x - cx| <= (far - z) k, the same for y
    const cx = (a - b) / 2,
      cy = (c - d) / 2,
      far = Math.max((a + b) / 2, (c + d) / 2) / k;
    return {
      at: new T.Vector3().addScaledVector(right, cx).addScaledVector(up, cy).addScaledVector(back, far).toArray(),
      look: new T.Vector3().addScaledVector(right, cx).addScaledVector(up, cy).toArray(),
      far,
    };
  }
  function aim(f) {
    camera.position.fromArray(f.at);
    camera.lookAt(...f.look);
    camera.updateMatrixWorld();
    go.fx.tick(0, camera);
    const wide = Math.max(2.6, Math.hypot(f.look[0], f.look[2]) + f.far * 0.24);
    room.span(wide, 20 + wide);
    room.follow(0, 0, 0, 0.7);
  }
  const shot = (f) => (aim(f), renderer.render(scene, camera), renderer.domElement.toDataURL('image/png'));
  // Effects are clouds of flat pictures drawn by shaders: only a photo tells how big they are. One with and one without them from farther away; the box round what differs joins his points,
  // as four corners beside him. Single specks do not count, nor what is farther out than AROUND times his own picture.
  const AROUND = 1.45,
    gl = renderer.getContext(),
    photo = () => {
      renderer.render(scene, camera);
      const w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight,
        a = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a);
      return { a, w, h };
    };
  function effects(l, yaw, pitch) {
    const f = fit(l, yaw, pitch),
      look = new T.Vector3(...f.look),
      far = f.far * AROUND,
      dir = new T.Vector3(...f.at).sub(look).normalize();
    aim({ look: f.look, far, at: look.clone().addScaledVector(dir, far).toArray() });
    const on = photo();
    go.fx.root.visible = false;
    const off = photo();
    go.fx.root.visible = true;
    const { w, h } = on,
      C = 12,
      W = Math.ceil(w / C),
      cells = new Uint16Array(W * Math.ceil(h / C));
    for (let i = 0; i < w * h; i++)
      if (
        Math.abs(on.a[i * 4] - off.a[i * 4]) +
          Math.abs(on.a[i * 4 + 1] - off.a[i * 4 + 1]) +
          Math.abs(on.a[i * 4 + 2] - off.a[i * 4 + 2]) >
        36
      )
        cells[Math.floor(i / w / C) * W + Math.floor((i % w) / C)]++;
    let x0 = 9,
      x1 = -9,
      y0 = 9,
      y1 = -9;
    cells.forEach((n, i) => {
      if (n < 20) return;
      const x = ((i % W) * C * 2) / w - 1,
        y = (Math.floor(i / W) * C * 2) / h - 1;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x + (2 * C) / w);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y + (2 * C) / h);
    });
    if (x1 < x0) return l;
    const k = Math.tan((camera.fov * Math.PI) / 360) * camera.position.distanceTo(look),
      X = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0),
      Y = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    return l.concat(
      [
        [x0, y0],
        [x1, y0],
        [x0, y1],
        [x1, y1],
      ].flatMap(([x, y]) =>
        look
          .clone()
          .addScaledVector(X, x * k)
          .addScaledVector(Y, y * k)
          .toArray(),
      ),
    );
  }
  const play = REEL && player(REEL, state),
    length = (clip) => REEL[clip].reduce((s, x) => s + x[1], 0),
    calm = () => {
      play?.stop();
      state.flash = 0;
      state.extra = {};
      go.run(1.2);
    };
  // Plays a clip from standing; `each(seconds, frame)` after every picture of 1/60 s.
  function run(clip, each) {
    calm();
    play.play(clip);
    const n = Math.round(length(clip) * 60);
    for (let i = 0; i <= n; i++) {
      let over = false;
      go.run(1 / 60, () => {
        state.flash = Math.max(0, state.flash - 7 / 60);
        if (i) over = !!play.tick(1 / 60);
        return {};
      });
      if (over) break;
      each(i / 60, i);
    }
  }
  const joints = Object.values(me.joints),
    spots = joints.map((j) => {
      const b = new T.Box3();
      for (const c of j.children)
        if (c.isMesh && c.geometry.attributes.position) {
          c.geometry.computeBoundingBox();
          b.union(c.geometry.boundingBox);
        }
      return b.isEmpty() ? null : b.getCenter(new T.Vector3());
    });
  const pose = () => {
      me.root.updateMatrixWorld(true);
      return joints.flatMap((j, i) => (spots[i] ? v.copy(spots[i]).applyMatrix4(j.matrixWorld).toArray() : []));
    },
    apart = (a, b) => {
      let s = 0;
      for (let i = 0; i < a.length; i += 3) s += Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]) || 0;
      return s;
    };
  // Five moments: the wildest one of the strike, one each of the wind-up, the recovery and what other phases there are, then always the one least like those there are, never closer than an eighth of a second.
  function moments(clip, n = 5) {
    calm();
    const still = pose(),
      l = [];
    run(clip, (t, i) => i % 2 || l.push({ t, p: pose(), phase: state.phase }));
    const from = (x) => apart(x.p, still),
      there = new Set(l.map((x) => x.phase)),
      must = [...new Set(['strike', 'wind', 'recover', ...there])].filter((p) => there.has(p) && p !== 'notice'),
      got = [];
    while (got.length < n) {
      const phase = must.shift();
      let best = null,
        most = -1;
      for (const x of l) {
        if (phase && x.phase !== phase) continue;
        const gap = Math.min(9, ...got.map((g) => Math.abs(g.t - x.t)));
        if (gap < 0.12) continue;
        const d = Math.min(from(x) * 1.2, ...got.map((g) => apart(g.p, x.p))) * Math.min(1, 0.4 + gap);
        if (d > most) {
          most = d;
          best = x;
        }
      }
      if (best) got.push(best);
      else if (!phase) break;
    }
    return got.map((x) => x.t).sort((a, b) => a - b);
  }
  const phase = (clip, t) => {
    for (const [p, s, o = {}] of REEL[clip]) {
      if (t < s + 1e-6) return o.extra?.act ?? p;
      t -= s;
    }
    return '';
  };
  // Pictures at some seconds of a clip. All in one frame if that shows him big enough, else each in its own.
  function film(clip, times, yaw, pitch) {
    const want = new Set(times.map((t) => Math.round(t * 60))),
      clouds = [],
      notes = [],
      shots = [];
    run(clip, (t, i) => {
      if (!want.has(i)) return;
      const { l, note } = cloud();
      clouds.push(effects(l, yaw, pitch));
      notes.push(note);
    });
    const all = fit(clouds.flat(), yaw, pitch),
      own = clouds.map((c) => fit(c, yaw, pitch)),
      near = own.map((f) => f.far).sort((a, b) => a - b)[own.length >> 1],
      same = all.far < near * 1.25;
    let k = 0;
    run(clip, (t, i) => {
      if (want.has(i))
        (shots.push({
          text: `${clip} ${phase(clip, t)} ${t.toFixed(2)} s`,
          note: notes[k],
          url: shot(same ? all : own[k]),
        }),
          k++);
    });
    return shots;
  }
  window.sheet = {
    still(yaw, pitch, text) {
      calm();
      const { l, note } = cloud();
      return { text, note, url: shot(fit(l, yaw, pitch)) };
    },
    film,
    moments,
    clips: Object.keys(REEL ?? {}),
    length,
  };
}
