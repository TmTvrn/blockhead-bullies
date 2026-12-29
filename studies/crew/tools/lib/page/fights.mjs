// Runs in the page of fights.cjs: how open he is, then the fight that ends well, then the one that does not.
export function fightTwice() {
  const {
      go,
      CAST: { name, REEL, CARD, player, makeFight, fallTimes, makeBurst },
    } = window,
    { T, me, state, scene, renderer, fx } = go,
    V = (...a) => new T.Vector3(...a),
    cells = [],
    bad = [],
    notes = [],
    U = 0.43;
  const [w, h] = CARD.size ?? [1.2, 2.6],
    near = (Math.max(h * 0.56, w * 0.85) / 0.2126) * 1.12,
    say = (s) => bad.push(s),
    reel = player(REEL, state),
    length = (c) => REEL[c].reduce((s, x) => s + x[1], 0),
    clips = Object.keys(REEL);
  const frame = (k = 1, yaw = 0.45) => go.set({ yaw, pitch: 0.12, far: near * k, y: h * 0.47, x: 0 }),
    shot = (text, k = 1) => {
      frame(k);
      cells.push({ text, url: go.shot() });
    };
  const hush = () => {
    for (const k in me.live) {
      const l = me.live[k];
      if (typeof l === 'number') me.live[k] = 0;
      else l?.fill?.(0);
    }
  };
  const stand = (s = 3) => {
    reel.stop();
    Object.assign(state, { time: 0, phase: 'idle', p: 0, move: 0, flash: 0, mode: '', extra: {} });
    go.run(s);
  };
  const px = () => {
    frame();
    fx.root.visible = false;
    go.draw();
    const gl = renderer.getContext(),
      W = gl.drawingBufferWidth,
      H = gl.drawingBufferHeight,
      a = new Uint8Array(W * H * 4);
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a);
    fx.root.visible = true;
    return a;
  };
  const diff = (a, b) => {
    let n = 0;
    for (let i = 0; i < a.length; i += 4)
      if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) n++;
    return (n / a.length) * 400;
  };
  const body = [...me.meshes, ...(me.own ?? [])],
    home = body.map((m) => [m.parent, m.visible]),
    tris = (m) => {
      let n = 0;
      m.traverse((o) => {
        const g = o.geometry;
        if (g) n += (g.index?.count ?? g.attributes.position.count) / 3;
      });
      return n;
    },
    whole = me.meshes.reduce((s, m) => s + tris(m), 0);
  const lit = (o) => {
      for (; o; o = o.parent) if (!o.visible) return false;
      return true;
    },
    big = (o) => o.matrixWorld.getMaxScaleOnAxis() > 0.01;
  function clip(c, until, each) {
    reel.stop();
    state.flash = 0;
    reel.play(c);
    for (let t = 0; t < until; t += 1 / 60) {
      let over = false;
      go.run(1 / 60, () => {
        state.flash = Math.max(0, state.flash - 7 / 60);
        if (t) over = !!reel.tick(1 / 60);
        return {};
      });
      each?.(t);
      if (over) break;
    }
  }

  // ---- can a fist get at the mounts at all?
  const mounts = (me.mounts ?? []).flatMap((m, i) => {
      const t = (window.TRY ?? {})[i];
      return t === null ? [] : [{ ...m, ...t }];
    }),
    core = me.core,
    reach = mounts.map(() => ({ all: 0, front: 0, side: 0, low: 9, high: 0, what: {}, wall: {}, run: 0, open: 0 })),
    ray = new T.Raycaster();
  let moments = 0,
    still = 0;
  const calmOpen = mounts.map(() => 0),
    WAYS = [0, 0.8, -0.8, 1.57, -1.57];
  function probe(what, calm, after) {
    scene.updateMatrixWorld(true);
    const f = makeFight({ joints: me.joints, mounts, core }),
      c = V(),
      d = V(),
      up = V(),
      o = V(),
      y0 = 0.8 * U,
      y1 = 5 * U;
    moments++;
    if (calm) still++;
    const walls = body.filter((m) => {
      const a = Array.isArray(m.material) ? m.material[0] : m.material;
      return (
        m.isMesh &&
        lit(m.parent) &&
        big(m) &&
        !m.userData.stays &&
        !m.isInstancedMesh &&
        a.blending !== T.AdditiveBlending &&
        (me.meshes.includes(m) || (m.visible && !a.transparent))
      );
    });
    mounts.forEach((m, i) => {
      const r = f.where(i, c),
        R = reach[i];
      if (!r) return;
      R.low = Math.min(R.low, c.y / U);
      R.high = Math.max(R.high, c.y / U);
      let front = false,
        side = false;
      for (const a of WAYS) {
        if (a ? (Math.abs(a) > 1 ? side : front) : front) continue;
        for (const [s, u] of [
          [0, 0],
          [0.55, 0],
          [-0.55, 0],
          [0, 0.55],
          [0, -0.55],
        ]) {
          d.set(-Math.sin(a), 0, -Math.cos(a));
          up.set(Math.cos(a), 0, -Math.sin(a));
          o.copy(c).addScaledVector(up, s * r);
          o.y = Math.max(y0, Math.min(y1, c.y + u * r));
          const by = 12;
          o.addScaledVector(d, -by);
          ray.set(o, d);
          ray.far = by + r;
          const hit = ray.intersectObjects(walls, false)[0],
            t = Math.min(hit?.distance ?? 1e9, by);
          const p = o.clone().addScaledVector(d, t),
            e = makeFight({ joints: me.joints, mounts, core }).hit({ point: p, dir: d, fresh: true })[0];
          if (e.type === 'mount' && e.mount === i) {
            if (Math.abs(a) > 1) side = true;
            else front = true;
            break;
          }
          const n = e.type === 'crack' ? 'the face' : hit?.object.name || hit?.object.parent.name || 'air';
          R.wall[n] = (R.wall[n] ?? 0) + 1;
        }
      }
      if (after) {
        R.run = front || side ? R.run + 0.25 : 0;
        R.open = Math.max(R.open, R.run);
      }
      if (front) R.front++;
      if (side) R.side++;
      if (front || side) {
        R.all++;
        R.what[what] = (R.what[what] ?? 0) + 1;
        if (calm) calmOpen[i]++;
      }
    });
  }
  stand();
  for (let i = 0; i < 12; i++) {
    probe('standing', true);
    go.run(0.25);
  }
  for (const c of clips.slice(0, 2)) {
    let n = 0,
      struck = false;
    clip(c, 14, () => {
      if (state.phase === 'strike') struck = true;
      if (n++ % 15 === 0)
        probe(
          `${c} ${state.phase}`,
          false,
          c === clips[0] && struck && !['strike', 'wind', 'idle'].includes(state.phase),
        );
    });
  }

  // ---- the fight that ends well
  // What he looks like when he only stands there. Some things turn or flow on for ever, so there are eight pictures, taken with and without a clip in between, and later the most similar one counts.
  const calm = [(stand(), px()), (stand(), px()), (clip(clips[0], 14), stand(), px())];
  for (let i = 0; i < 5; i++) {
    stand(1.3 + i * 0.7);
    calm.push((stand(), px()));
  }
  const like = (x, l = calm) => Math.min(...l.map((c) => diff(c, x))),
    noise = Math.max(
      ...calm.map((x, i) =>
        like(
          x,
          calm.filter((_, j) => j !== i),
        ),
      ),
    ),
    again = () => {
      let d = Infinity;
      for (let i = 0; i < 4 && d > Math.max(0.35, noise); i++) {
        if (i) stand(1 + i * 0.9);
        d = Math.min(d, (stand(), like(px())));
      }
      return d;
    };
  // And every mesh and joint by itself: parent, place on it, seen or not, nothing marked as lost.
  const sum = () =>
      [...body, ...Object.values(me.joints)].map((o) => ({
        o,
        flags: [
          o.parent?.name ?? '',
          o.visible ? 'seen' : 'hidden',
          o.matrixAutoUpdate ? '' : 'fixed',
          o.userData.off ? 'lost' : '',
          !o.isMesh && o.scale.x < 0.01 ? 'shrunk' : '',
        ]
          .join(' ')
          .trim(),
        at: o.isMesh && o.visible ? [o.position, o.quaternion, o.scale].flatMap((v) => v.toArray()) : [],
      })),
    was = (stand(), sum());
  const same = (when) =>
    sum().forEach(({ o, flags, at }, i) => {
      const w = was[i],
        far = at.length && w.at.length ? Math.max(...at.map((x, k) => Math.abs(x - w.at[k]))) : 0;
      if (flags !== w.flags || far > 0.1)
        say(`${when}: "${o.name}" is not as before: ${w.flags} -> ${flags}, moved ${far.toFixed(2)}`);
    });
  stand();
  shot('1 as he stands');
  const burst = makeBurst(me, { floor: 0, seed: 7 }),
    fall = Object.entries(REEL)
      .find(([c]) => /disarm/i.test(c))?.[1]
      .find((s) => s[2]?.extra?.act === 'disarmed'),
    falls = mounts.length > 1 && fall ? fallTimes(me, go.acting, mounts, fall[1]) : undefined,
    fight = (stand(), makeFight({ id: name, joints: me.joints, mounts, core, falls })),
    at = V(),
    tick = (s, pose = true) => {
      for (let i = 0; i < Math.round(s * 60); i++) {
        state.flash = Math.max(0, state.flash - 7 / 60);
        if (pose) go.run(1 / 60);
        else fx.tick(1 / 60, go.camera);
        fight.tick(1 / 60);
        burst.tick(1 / 60);
      }
    };
  const act = (o) => Object.assign(state, { p: 0, mode: '', move: 0, extra: {} }, o),
    over = (s, f) => {
      const n = Math.round(s * 60);
      for (let i = 0; i < n; i++) {
        state.p = i / n;
        tick(1 / 60);
        f?.(i / n);
      }
    };
  if (!core) say('no core: his face cannot be hit');
  for (const l of fight.lost) say(`mount or face on a joint that does not exist: ${l}`);
  let sorry = false;
  const find = (r) => clips.find((c) => r.test(c));
  for (const i of [...mounts.keys()].sort((a, b) => (b === window.FIRST) - (a === window.FIRST))) {
    if (sorry) continue;
    const m = mounts[i],
      tool = m.tool ?? m.node;
    let list = [];
    for (let n = 0; n < 4 && !list.some((e) => e.type === 'toolOff' || e.type === 'loose'); n++) {
      scene.updateMatrixWorld(true);
      fight.where(i, at);
      list = fight.hit({ point: at.clone(), dir: [0, 0, -1], fresh: true });
      state.flash = 1;
      if (n === 0 && i === 0) {
        act({ phase: 'ouch' });
        over(0.12);
        shot('2 the first blow');
      }
      if (!list.some((e) => e.type === 'mount')) {
        say(`mount ${i} (${m.node}): a blow on its middle counts as ${list[0].type} ${list[0].why ?? ''}`);
        break;
      }
    }
    let e = list.find((x) => x.type === 'toolOff' || x.type === 'loose');
    if (!e) {
      list = fight.state !== 'surrendered' ? fight.disarm(i) : [];
      e = list[0];
    }
    const hangs = e?.type === 'loose';
    if (hangs) notes.push(`mount ${i} (${m.node}): "${tool}" hangs on the next mount`);
    const from = burst.pieces.length,
      p = hangs ? null : burst.toolOff(tool, { dir: [i % 2 ? -1 : 1, 0, 0.6] });
    if (!hangs && !p) say(`mount ${i} (${m.node}): nothing flies off, "${tool}" is empty or gone already`);
    if (p) {
      const off = burst.pieces.slice(from).flatMap((x) => x.g.children),
        share = off.reduce((s, x) => s + tris(x), 0) / whole;
      notes.push(`${tool}: ${off.map((x) => x.name).join(', ')} (${(share * 100).toFixed(0)} %)`);
      if (off.some((x) => x.name.startsWith('face')) || off.some((x) => x.parent && x.material?.name === 'face'))
        say(`mount ${i} (${m.node}): his face flies off with "${tool}"`);
      if (share > 0.55) say(`mount ${i} (${m.node}): "${tool}" is ${(share * 100).toFixed(0)} % of him`);
    }
    act({ phase: 'ouch' });
    over(0.45);
    shot(`3 ${tool} ${hangs ? 'loose' : 'flies'}`, 1.2);
    sorry = list.some((x) => x.type === 'surrender') || fight.state === 'surrendered';
    if (!sorry) {
      const D = find(/disarm/i),
        g = list.find((x) => x.type === 'tough');
      notes.push(`tough: ${g.play} ${g.until.toFixed(2)} s`);
      if (g.play === 'gasp') {
        act({ phase: 'gasp' });
        over(0.5);
      } else if (D)
        clip(D, g.until - 1 / 60, () => {
          fight.tick(1 / 60);
          burst.tick(1 / 60);
        });
      shot(`  tough: ${g.play}`, 1.2);
      reel.stop();
      reel.play(clips[0]);
      let done = false;
      for (let t = 0; t < length(clips[0]) && !done; t += 1 / 60) {
        if (state.phase === 'strike' && state.p > 0.45) done = true;
        else {
          go.run(1 / 60, () => (reel.tick(1 / 60), {}));
          fight.tick(1 / 60);
          burst.tick(1 / 60);
        }
      }
      shot('4 attacks with what is left', 1.2);
      reel.stop();
    }
    if (p && (p.state === 'gone' || !Number.isFinite(p.p.x))) say(`"${tool}" is lost under the floor`);
    if (p && Math.hypot(p.p.x, p.p.z) > 4.5) say(`"${tool}" lies ${Math.hypot(p.p.x, p.p.z).toFixed(1)} m away`);
  }
  if (mounts.length && !sorry) say('all mounts hit and he does not give up');
  const S = find(/surrender/i),
    H = find(/help/i);
  if (S) {
    const L = length(S);
    clip(S, L * 0.45, () => {
      fight.tick(1 / 60);
      burst.tick(1 / 60);
    });
    shot('5 Surrender', 1.2);
    if (!fight.visible) say('his cover never shows');
  } else say('no Surrender');
  if (fight.mayAttack) say('may still attack');
  burst.reset();
  body.forEach((m, i) => {
    if (m.parent !== home[i][0]) say(`${m.name}: not back on ${home[i][0].name}`);
  });
  if (H) {
    clip(H, length(H) * 0.4);
    shot('6 Helps, after reset', 1.1);
  }
  stand();
  same('after the first fight');
  const back = again();
  shot('7 back again');

  // ---- and the one that does not
  const f2 = makeFight({ id: name + 2, joints: me.joints, mounts, core });
  let n = 0,
    end = null;
  while (n++ < 9 && !end) {
    scene.updateMatrixWorld(true);
    f2.where('core', at);
    const l = f2.hit({ point: at.clone(), dir: [0, 0, -1], fresh: true });
    if (l[0].type === 'none' || l[0].type === 'mount') {
      say(`a blow on the middle of the face counts as ${l[0].type} ${l[0].why ?? ''}`);
      break;
    }
    state.flash = 1;
    if (!l.some((e) => e.type === 'burst')) {
      act({ phase: 'ouch' });
      over(0.3);
    } else end = l;
    if (n === 5) {
      shot('8 five blows on the face');
    }
  }
  if (end && n - 1 !== 6) say(`he takes ${n - 1} blows on the face, not 6`);
  hush();
  state.flash = 0;
  burst.burst({ dir: [0, 0, -1] });
  const names = burst.pieces.map((p) => p.name);
  if (burst.pieces.length < 4) say(`only ${burst.pieces.length} pieces`);
  const inside = burst.pieces
    .filter((p) => {
      const b = new T.Box3().setFromObject(p.g);
      return b.min.y < -0.6 && p.p.y < 0;
    })
    .map((p) => p.name);
  tick(0.1, false);
  shot('9 bursts, .1 s', 1.35);
  tick(0.35, false);
  shot('10  .45 s', 1.5);
  tick(1.0, false);
  shot('11  1.45 s', 1.5);
  const left = [];
  me.root.traverse((o) => {
    if ((o.isMesh || o.isPoints) && lit(o)) left.push(o.name || o.type);
  });
  if (left.length) say(`still standing there: ${left.join(', ')}`);
  let t = 1.45;
  while (t < 15 && burst.tick(1 / 60)) t += 1 / 60;
  if (t >= 15) say('pieces still move after 15 s');
  burst.reset();
  body.forEach((m, i) => {
    if (m.parent !== home[i][0]) say(`${m.name}: not back on ${home[i][0].name}`);
  });
  stand();
  same('after the burst');
  const last = again();
  shot('12 reset');
  for (const [k, d] of [
    ['after the first fight', back],
    ['after the burst', last],
  ])
    if (d > Math.max(0.35, noise * 1.5))
      say(`${k}: ${d.toFixed(2)} % of the picture is not as before (noise ${noise.toFixed(2)})`);
  return {
    cells,
    bad: [...new Set(bad)],
    notes,
    noise,
    back,
    last,
    pieces: names,
    inside,
    moments,
    still,
    reach: reach.map((r, i) => ({
      mount: mounts[i].node,
      tool: mounts[i].tool,
      r: mounts[i].r,
      y: [+r.low.toFixed(1), +r.high.toFixed(1)],
      open: r.open,
      ok: r.all / moments >= 0.3 || r.open >= 1.5,
      standing: calmOpen[i] / still,
      any: r.all / moments,
      front: r.front / moments,
      side: r.side / moments,
      when: r.what,
      wall: Object.entries(r.wall)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3),
    })),
  };
}
