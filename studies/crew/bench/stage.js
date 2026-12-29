// Eight bullies arrive one after another through kit/stage.js. Opened by tools/stage.cjs.
//   go.arrive({ every, ready })    one more every so many pictures; ready = they stood in the wings before. Milliseconds: `work` = the longest the page itself worked on one picture (arrival, poses, painting), `wait` = the longest it stood still for the graphics chip, `gap` = the longest from picture to picture
//   go.look(name)  go.same(name)   his picture, and the difference to one who was dressed the old way, all at once
import * as T from 'three';
import { count, holds, now } from './dress.js';
import { makeRoom } from '../../hero-v2/room.js';
export function bench({ crew, lists, makeStage, dress, makeFx, size, budget, slice }) {
  const renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(50, 1.6, 0.05, 200),
    gl = renderer.getContext();
  renderer.setSize(480, 300);
  document.body.append(renderer.domElement);
  const room = makeRoom(renderer, scene);
  room.set('studio');
  room.span(12, 60);
  const fx = makeFx(scene),
    names = Object.keys(crew);
  camera.position.set(0, 3, 10);
  camera.lookAt(0, 1.5, -6);
  const dot = new Uint8Array(4),
    settle = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
  renderer.render(scene, camera);
  settle();
  let cast = null,
    time = 0,
    longest = null;
  const frame = () => new Promise((go) => setTimeout(go));
  const step = (dt = 1 / 60) => {
    time += dt;
    const t = now(),
      w = count.wait;
    for (const b of cast.bodies) {
      b.state.time = time;
    }
    cast.tick(dt);
    fx.tick(dt, camera);
    renderer.render(scene, camera);
    return { work: now() - t - (count.wait - w), wait: count.wait - w };
  };
  const place = (i) => {
    const l = i % 2,
      d = [4, 7, 12, 18, 26, 32, 40, 50][i];
    return [(l ? 1 : -1) * (0.8 + d * 0.28), 0, 10 - d];
  };
  window.go = {
    T,
    renderer,
    scene,
    camera,
    get cast() {
      return cast;
    },
    names,
    async start() {
      const w = count.wait,
        t = now();
      cast = makeStage(renderer, scene, { crew, lists, camera, fx, size, budget, slice });
      await cast.ready;
      return { ms: now() - t, wait: count.wait - w };
    },
    async arrive({ every = 20, ready = false, most = 6000 } = {}) {
      const before = holds();
      if (ready) {
        const all = names.map((n) => cast.expect(n, { paint: ready === 'paint' }));
        let on = true;
        Promise.all(all).then(() => (on = false));
        for (let i = 0; on && i < most; i++) {
          step();
          await frame();
        }
      }
      const r = { work: 0, wait: 0, gap: 0, frames: 0, who: '', each: {}, stages: [] };
      let last = now(),
        i = 0,
        done = false;
      for (const k in cast.times) delete cast.times[k];
      const t0 = now();
      for (let n = 0; n < most && !done; n++) {
        const looks = cast.bodies.map((b) => b.look + !!b.far).join();
        let c = 0,
          called = '';
        if (n % every === 0 && i < names.length) {
          const t = now(),
            w = count.wait;
          called = names[i];
          cast.call(called, { at: place(i), yaw: 0.3 * (i % 2 ? -1 : 1) });
          i++;
          c = now() - t - (count.wait - w);
          r.each[called] = Math.round(c);
        }
        const s = step(),
          work = c + s.work,
          t = now();
        if (work > r.work) {
          r.work = work;
          const changed = cast.bodies
            .filter((b, k) => b.look + !!b.far !== looks.split(',')[k])
            .map((b) => `${b.name} ${b.look}${b.far ? ' far' : ''}`);
          r.who = called ? `${called} arrives` : changed.join() || 'other work';
        }
        r.stages.push(Math.round(work));
        r.wait = Math.max(r.wait, s.wait);
        await frame();
        r.gap = Math.max(r.gap, now() - last);
        last = now();
        r.frames++;
        void t;
        done =
          i === names.length &&
          cast.bodies.every(
            (b) =>
              (b.far || !b.lists || b.kind.stale) && b.warmed && (b.d > 29 || b.look === 'painted' || b.kind.wait > 0),
          );
      }
      const l = r.stages.sort((a, b) => b - a);
      settle();
      const mem = holds();
      return {
        ...r,
        stages: l.slice(0, 12),
        over16: l.filter((x) => x > 16).length,
        seconds: (now() - t0) / 1000,
        report: cast.report(),
        times: Object.entries(cast.times)
          .map(([k, v]) => `${k} ${Math.round(v)}`)
          .join('  '),
        textures: mem.textures - before.textures,
        corners: mem.corners - before.corners,
        looks: cast.bodies.map(
          (b) => `${b.name} ${b.d.toFixed(0)} m ${b.look}${b.far?.on ? ' far' : ''} ${b.far?.stats.from ?? ''}`,
        ),
      };
    },
    // One bully from plain to painted, close up, in one and the same pose. Before he has any paint he is hit three times, loses a tool, and the metal round his first mount gleams.
    async strip(name, tool, hits = 3, shine = true) {
      for (const b of [...cast.bodies]) b.leave();
      const c = makeStage(renderer, scene, { crew, lists, camera, fx, size, budget, slice }),
        was = cast,
        u = [];
      cast = c;
      await c.ready;
      const b = c.call(name, { at: [0, 0, 5], yaw: 0.4, near: true });
      b.state.time = 3;
      camera.position.set(0, 2.2, 11);
      camera.lookAt(0, 1.6, 5);
      camera.updateMatrixWorld();
      b.me.root.updateMatrixWorld(true);
      const ray = new T.Raycaster(),
        solid = b.me.meshes.filter((m) => m.name.endsWith('-shell'));
      for (let i = 0, k = 0; i < 40 && k < hits; i++) {
        ray.setFromCamera({ x: -0.32 + (i % 8) * 0.06, y: 0.3 - Math.floor(i / 8) * 0.14 }, camera);
        const h = ray.intersectObjects(solid, false)[0];
        if (h && i % 3 === 0) {
          b.me.damage.hit(h.object.userData.toy, h.object.worldToLocal(h.point.clone()), {
            r: 0.6,
            along: new T.Vector3(1, 0, 0),
          });
          k++;
        }
      }
      if (tool) b.burst.toolOff(tool, { power: 0, stay: 0.02 });
      const m = b.me.mounts?.[0],
        p = new T.Vector3(),
        s = b.me.paint.shared;
      if (m && shine) {
        const j = b.me.joints[m.joint ?? m.node ?? m.at?.[0]] ?? b.me.root;
        j.getWorldPosition(p);
        s.uMount.value[0].set(p.x, p.y, p.z, 0.8);
        s.uGleam.value[0].set(1, 9, 0, 1);
      }
      const see = (what) => {
        renderer.render(scene, camera);
        u.push([what, renderer.domElement.toDataURL('image/png')]);
      };
      let look = '';
      for (let i = 0; i < 3000 && look !== 'painted'; i++) {
        c.tick(0);
        if (b.look !== look) see((look = b.look));
        await frame();
      }
      b.far?.set(true);
      c.tick(0);
      b.far?.set(true);
      see('far');
      c.dispose();
      cast = was;
      return u;
    },
    shot() {
      step();
      return renderer.domElement.toDataURL('image/png');
    },
    // The same bully from the old way and from here, alone, in the same pose and place. -> [mean difference 0..255, share of pixels over 8]
    same(name, hits = 0) {
      const b = cast.bodies.find((x) => x.name === name),
        c = crew[name],
        m = c.makeModel(),
        rig = dress(renderer, name, m.nodes, m.parts, {
          size,
          rays: 48,
          anisotropy: 4,
          scars: b.kind.scars,
          tears: true,
        }),
        me = Object.assign({}, m, rig);
      me.live ??= {};
      for (const o of rig.own)
        if (o.material?.isMeshStandardMaterial && !o.material.transparent) o.castShadow = o.receiveShadow = true;
      fx.wire(me);
      const far = b.far?.on;
      b.far?.set(false);
      const cam = new T.PerspectiveCamera(30, 1.6, 0.05, 100),
        old = cast.bodies.map((x) => x.me.root.visible),
        pix = (root) => {
          const at = root.position.clone(),
            yaw = root.rotation.y;
          root.position.set(0, 0, 0);
          root.rotation.y = 0.4;
          root.visible = true;
          root.updateMatrixWorld(true);
          cam.position.set(0, 2, 6);
          cam.lookAt(0, 1.2, 0);
          cam.updateMatrixWorld();
          fx.root.visible = false;
          renderer.render(scene, cam);
          const o = new Uint8Array(480 * 300 * 4);
          gl.readPixels(0, 0, 480, 300, gl.RGBA, gl.UNSIGNED_BYTE, o);
          const url = renderer.domElement.toDataURL('image/png');
          fx.root.visible = true;
          root.visible = false;
          root.position.copy(at);
          root.rotation.y = yaw;
          return [o, url];
        };
      for (const x of cast.bodies) x.me.root.visible = false;
      for (let i = 0; i < hits; i++)
        for (const d of [me.damage, b.me.damage])
          d.hit(1 + i, { x: 0, y: 0.3, z: 0.4 }, { r: 0.4, along: new T.Vector3(1, 0, 0) });
      scene.add(me.root);
      for (const [k, j] of Object.entries(b.me.joints)) {
        const o = me.joints[k];
        o.position.copy(j.position);
        o.quaternion.copy(j.quaternion);
        o.scale.copy(j.scale);
        o.visible = j.visible;
      }
      const hide = [me, b.me].flatMap((x) => x.own),
        sight = hide.map((o) => o.visible);
      for (const o of hide) o.visible = false;
      const [p, u1] = pix(me.root),
        [q, u2] = pix(b.me.root);
      hide.forEach((o, i) => (o.visible = sight[i]));
      me.root.removeFromParent();
      cast.bodies.forEach((x, i) => (x.me.root.visible = old[i]));
      if (far) b.far.set(true);
      let sum = 0,
        over = 0,
        most = 0,
        n = 0;
      for (let i = 0; i < p.length; i += 4) {
        const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2]));
        sum += d;
        n++;
        if (d > 8) over++;
        most = Math.max(most, d);
      }
      me.maps.dispose();
      return { mean: sum / n, over: over / n, most, u1, u2 };
    },
  };
}
