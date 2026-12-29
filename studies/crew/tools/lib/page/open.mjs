// Runs in the page of open.cjs: every bully in his longest opening, shut beside open, and how many points of the picture change.
export function shutAndOpen([names, facts, far, cut, zoom, size, plan, when]) {
  const { T, makeRoom, dress, player, makeFx, makeFight, makeShut, TEARS, crew } = window.X,
    W = 1920,
    H = 1080,
    renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, W / H, 0.1, 100);
  renderer.setSize(W, H);
  const room = makeRoom(renderer, scene);
  room.set('studio');
  room.span(2.6, 20);
  room.follow(0, 0, 0, 0.7);
  makeFx(scene);
  const cols = plan ? 8 : 4,
    sheet = document.createElement('canvas'),
    c = sheet.getContext('2d'),
    Z = cut * zoom;
  sheet.width = Z * cols;
  sheet.height = Z * names.length;
  c.imageSmoothingEnabled = zoom > 1;
  c.font = 'bold 15px sans-serif';
  const said = [];
  for (const [row, name] of names.entries()) {
    const C = crew[name],
      m = C.makeModel(),
      rig = dress(renderer, name, m.nodes, m.parts, {
        size,
        rays: 16,
        anisotropy: 4,
        scars: m.marks ?? [],
        tears: TEARS,
      }),
      me = Object.assign({}, m, rig);
    me.live ??= {};
    me.fx = { emit() {}, attach: () => ({ free() {}, turn: () => 0 }) };
    scene.add(me.root);
    const act = C.makeActing(me);
    const mounts = me.mounts,
      fight = makeFight({ joints: me.joints, mounts, core: me.core }),
      state = { time: 3, phase: 'idle', p: 0, move: 0, flash: 0, mode: '', yaw: 0, extra: {} },
      play = player(C.REEL, state),
      f = facts[name],
      clip = f.attacks[0].name,
      w = f.mounts[0].best,
      mid = w.from + (w.to - w.from) * when;
    play.play(clip);
    act.pose(state);
    for (let t = 0; t < mid; t += 1 / 60) {
      state.time += 1 / 60;
      play.tick(1 / 60);
      act.pose(state);
      act.tick?.(1 / 60, camera);
    }
    me.root.updateMatrixWorld(true);
    const shut = makeShut(me, { mounts, windows: { on: mounts.map((_, i) => [i, 1, 99]) }, fight: () => fight }),
      P = [0, 0, 0],
      at = [0, 1.4, 0],
      gl = renderer.getContext(),
      A = new Uint8Array(cut * cut * 4),
      B = new Uint8Array(cut * cut * 4);
    const view = (yaw, m) => {
      fight.where(m, P);
      at[1] = Math.max(1.0, (P[1] + 1.4) / 2);
      camera.position.set(
        Math.sin(yaw) * Math.cos(0.25) * far,
        at[1] + Math.sin(0.25) * far,
        Math.cos(yaw) * Math.cos(0.25) * far,
      );
      camera.lookAt(...at);
      camera.updateMatrixWorld();
    };
    // How many points of the picture tell shut from open (a step of 40 of 255 or more), from seven directions; the one picked for the sheet shows the first mount best. Black and white eyes: only the brightness counts.
    const read = (o) => {
        renderer.render(scene, camera);
        gl.readPixels((W - cut) / 2, (H - cut) / 2, cut, cut, gl.RGBA, gl.UNSIGNED_BYTE, o);
      },
      tells = [],
      YAWS = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9];
    let best = [0, 0];
    for (const [m] of mounts.entries()) {
      const l = YAWS.map((yaw) => {
          view(yaw, m);
          const only = (k) => {
            const S2 = me.paint.shared;
            mounts.forEach((_, i) => {
              const w = fight.where(i, P);
              S2.uMount.value[i].set(P[0], P[1], P[2], i === m ? w * 1.15 : 0);
              S2.uGleam.value[i].set(k, 9, 0, 1);
            });
          };
          only(0);
          read(A);
          only(1);
          read(B);
          let n = 0;
          for (let i = 0; i < A.length; i += 4)
            if (Math.abs(0.21 * (A[i] - B[i]) + 0.72 * (A[i + 1] - B[i + 1]) + 0.07 * (A[i + 2] - B[i + 2])) > 40) n++;
          return n;
        }),
        k = l.indexOf(Math.max(...l));
      tells.push(`${mounts[m].node} ${l[0]} from the front, most ${l[k]} at ${YAWS[k]}`);
      if (!m || !best[1]) best = [YAWS[k], l[k], m];
    }
    view(best[0], best[2] ?? 0);
    const frame = (dt, t) => shut.tick(dt, { clip: 'on', t }),
      pic = (col, text) => {
        renderer.render(scene, camera);
        c.drawImage(renderer.domElement, (W - cut) / 2, (H - cut) / 2, cut, cut, col * Z, row * Z, Z, Z);
        c.fillStyle = '#fff';
        c.fillText(text, col * Z + 6, row * Z + 17);
      };
    frame(0, 0);
    if (!plan) pic(0, `${name}: shut`);
    frame(1 / 60, 1);
    frame(1 / 60, 1);
    if (!plan) pic(1, 'opens');
    for (let i = 0; i < 38; i++) frame(1 / 60, 2);
    if (!plan) {
      pic(2, 'open');
      for (let i = 0; i < 21; i++) frame(1 / 60, 2);
      pic(3, 'glint');
    } else
      for (let i = 0; i < 8; i++) {
        for (let k = 0; k < 6; k++) frame(1 / 60, 2);
        pic(i, `${name} ${i}`);
      }
    said.push(`${name}: ${tells.join(' · ')}`);
    me.root.removeFromParent();
  }
  return [sheet.toDataURL('image/png'), said.join('\n')];
}
