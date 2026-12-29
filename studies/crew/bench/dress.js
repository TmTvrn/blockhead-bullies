// What it costs to dress a bully, part by part. Opened by tools/dress.cjs, which hands in window.CREW = { name: () => { makeModel, makeActing } } and the kit under test.
//   go.one(name, { slice, like })   dresses him and draws him once. Milliseconds: model (makeModel with its marks) · unfold, paint (inside dress) · acting (makeActing, welding) · first (first picture)
//     `own` = the page's own work in all of these, `wait` = standing still for the graphics chip (asking it anything makes the page wait until it has done all before), `chip` = after that until the last map is really painted
//     With slice, `paint` is the time from start to end, pauses and the chip's work included, and `own` means nothing.
//     links = programs built, longest = the longest time the page got no turn (only with slice)
//   go.look(name)                  numbers that change if one pixel of his maps or of two pictures of him changes
import * as T from 'three';
import { makeRoom } from '../../hero-v2/room.js';
export const now = () => performance.now(),
  count = { wait: 0, links: 0, draws: 0, sheets: 0 };
const G = WebGL2RenderingContext.prototype;
for (const k of [
  'getProgramParameter',
  'getShaderParameter',
  'getProgramInfoLog',
  'getShaderInfoLog',
  'getUniformLocation',
  'getActiveUniform',
  'getActiveAttrib',
  'getAttribLocation',
  'getUniformBlockIndex',
  'getError',
  'checkFramebufferStatus',
  'readPixels',
  'finish',
  'getParameter',
  'clientWaitSync',
]) {
  const f = G[k];
  G[k] = function (...a) {
    const t = now(),
      r = f.apply(this, a);
    count.wait += now() - t;
    return r;
  };
}
for (const [k, n] of [
  ['linkProgram', 'links'],
  ['drawElements', 'draws'],
  ['drawArrays', 'draws'],
  ['texStorage2D', 'sheets'],
]) {
  const f = G[k];
  G[k] = function (...a) {
    count[n]++;
    return f.apply(this, a);
  };
}
// What the card holds right now, counted where it is ordered: bytes of all textures (with their mips), of the sheets for depth, and of the corner lists.
const held = new Map(),
  at = {},
  gone = (o) => held.delete(o),
  SIZE = (gl) => ({
    [gl.RGBA8]: 4,
    [gl.SRGB8_ALPHA8]: 4,
    [gl.RGBA16F]: 8,
    [gl.RGBA32F]: 16,
    [gl.R8]: 1,
    [gl.RG8]: 2,
    [gl.R16F]: 2,
    [gl.RG16F]: 4,
    [gl.R32F]: 4,
    [gl.R11F_G11F_B10F]: 4,
    [gl.DEPTH_COMPONENT16]: 2,
    [gl.DEPTH_COMPONENT24]: 4,
    [gl.DEPTH_COMPONENT32F]: 4,
    [gl.DEPTH24_STENCIL8]: 4,
  });
let sizes;
const chain = (l, w, h, d = 1) => {
    let n = 0;
    for (let i = 0; i < l; i++) n += Math.max(1, w >> i) * Math.max(1, h >> i) * d;
    return n;
  },
  wrap = (k, f) => {
    const g = G[k];
    G[k] = function (...a) {
      sizes ??= SIZE(this);
      f(this, a);
      return g.apply(this, a);
    };
  };
wrap('bindTexture', (gl, a) => {
  at[a[0]] = a[1];
});
wrap('texStorage2D', (gl, a) =>
  held.set(at[a[0]], ['textures', chain(a[1], a[3], a[4], a[0] === gl.TEXTURE_CUBE_MAP ? 6 : 1) * (sizes[a[2]] ?? 4)]),
);
wrap('texStorage3D', (gl, a) => held.set(at[a[0]], ['textures', chain(a[1], a[3], a[4], a[5]) * (sizes[a[2]] ?? 4)]));
wrap('deleteTexture', (gl, a) => gone(a[0]));
wrap('texImage2D', (gl, a) => {
  if (a.length === 9 && a[0] === gl.TEXTURE_2D && !a[1])
    held.set(at[a[0]], ['textures', a[3] * a[4] * (sizes[a[2]] ?? 4), true]);
});
wrap('generateMipmap', (gl, a) => {
  const h = held.get(at[a[0]]);
  if (h?.[2]) ((h[1] *= 4 / 3), (h[2] = false));
});
wrap('bindBuffer', (gl, a) => {
  at[a[0]] = a[1];
});
wrap('bufferData', (gl, a) => held.set(at[a[0]], ['corners', a[1]?.byteLength ?? a[1]]));
wrap('deleteBuffer', (gl, a) => gone(a[0]));
export const holds = () => {
  const r = { textures: 0, corners: 0 };
  for (const [k, n] of held.values()) r[k] += n / 1048576;
  return r;
};
export function bench({ crew, dress, rough, makeFx, size, rays, freeBake, whole, tears }) {
  let seed = 1;
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(24, 1, 0.05, 100),
    gl = renderer.getContext();
  renderer.setSize(400, 400);
  document.body.append(renderer.domElement);
  const room = makeRoom(renderer, scene);
  room.set('studio');
  const fx = makeFx(scene),
    all = {};
  room.span(2.6, 20);
  room.follow(0, 0, 0, 0.7);
  const draw = (yaw = 0.5) => {
      camera.position.set(Math.sin(yaw) * 9, 2.2, Math.cos(yaw) * 9);
      camera.lookAt(0, 1.3, 0);
      camera.updateMatrixWorld();
      renderer.render(scene, camera);
    },
    dot = new Uint8Array(4),
    settle = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
  const show = (me) => {
      for (const k in all) all[k].root.visible = all[k] === me;
    },
    still = { time: 3, phase: 'idle', p: 0, move: 0, flash: 0, mode: '', extra: {} };
  draw();
  settle();
  window.go = {
    T,
    renderer,
    scene,
    all,
    rough,
    whole,
    tears,
    names: Object.keys(crew),
    async one(name, { slice, like, as = name } = {}) {
      const c = crew[name],
        times = {},
        lap = (k, f) => {
          const t = now(),
            w = count.wait,
            r = f();
          times[k] = now() - t - (count.wait - w);
          times.wait = (times.wait ?? 0) + count.wait - w;
          return r;
        },
        was = { ...count };
      seed = 7;
      const before = holds(),
        m = lap('model', () => c.makeModel()),
        o = {
          size,
          rays,
          anisotropy: 4,
          scars: m.marks ?? [],
          like: like && all[like],
          tears: go.tears,
          whole: go.whole,
        };
      let rig,
        longest = 0;
      if (slice) {
        let last = now(),
          on = true;
        const beat = () => {
          const t = now();
          longest = Math.max(longest, t - last);
          last = t;
          if (on) setTimeout(beat);
        };
        setTimeout(beat);
        const w = count.wait,
          t = now();
        rig = await dress(renderer, name, m.nodes, m.parts, { ...o, slice });
        on = false;
        times.unfold = 0;
        times.paint = now() - t - (count.wait - w);
        times.wait += count.wait - w;
      } else {
        rig = lap('paint', () => dress(renderer, name, m.nodes, m.parts, o));
        times.unfold = Math.min(rig.stats.unfold, times.paint);
        times.paint -= times.unfold;
      }
      let t = now();
      const w0 = count.wait;
      settle();
      times.chip = now() - t;
      count.wait = w0;
      const me = Object.assign({}, m, rig);
      me.live ??= {};
      all[as] = me;
      scene.add(me.root);
      show(me);
      const act = lap('acting', () => {
        const a = c.makeActing(me);
        fx.wire(me);
        a.pose({ ...still });
        a.tick?.(1 / 60, camera);
        return a;
      });
      me.act = act;
      lap('first', () => draw());
      t = now();
      settle();
      times.chip += now() - t;
      times.own = times.model + times.unfold + times.paint + times.acting + times.first;
      freeBake?.(renderer);
      const after = holds();
      go.blows(as, 3);
      const hurt = holds();
      me.damage.clear();
      return {
        name: as,
        ...times,
        links: count.links - was.links,
        draws: count.draws - was.draws,
        sheets: count.sheets - was.sheets,
        longest,
        programs: renderer.info.programs.length,
        megabytes: after.textures - before.textures,
        hurt: hurt.textures - before.textures,
        corners: after.corners - before.corners,
      };
    },
    // All of them at once, in slices, while the page goes on drawing whoever is ready and dresses the last one in one go in between: the hardest case. Then look() at each.
    async busy(names, slice) {
      let on = true,
        frames = 0,
        longest = 0,
        last = now();
      const made = names.map((name) => {
          seed = 7;
          return [name, crew[name].makeModel()];
        }),
        o = (m) => ({ size, rays, anisotropy: 4, scars: m.marks ?? [] }),
        took = (name, m, rig) => {
          const me = Object.assign({}, m, rig);
          me.live ??= {};
          me.act = crew[name].makeActing(me);
          fx.wire(me);
          me.act.pose({ ...still });
          me.act.tick?.(1 / 60, camera);
          all[name] = me;
          scene.add(me.root);
        };
      const beat = () => {
        const t = now();
        longest = Math.max(longest, t - last);
        last = t;
        frames++;
        draw();
        if (on) requestAnimationFrame(beat);
      };
      requestAnimationFrame(beat);
      const end = made.at(-1),
        work = made
          .slice(0, -1)
          .map(async ([name, m]) => took(name, m, await dress(renderer, name, m.nodes, m.parts, { ...o(m), slice })));
      await new Promise((go) => setTimeout(go, 700));
      took(...end, dress(renderer, end[0], end[1].nodes, end[1].parts, o(end[1])));
      await Promise.all(work);
      on = false;
      return { frames, longest };
    },
    look(as) {
      const me = all[as],
        sum = (a) => {
          let h = 2166136261;
          for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i], 16777619);
          return (h >>> 0).toString(16);
        },
        out = {},
        M = me.maps;
      show(me);
      fx.root.visible = false;
      M.targets.forEach((rt, k) =>
        rt.textures.forEach((x, i) => {
          const half = x.type === T.HalfFloatType,
            a = new (half ? Uint16Array : Uint8Array)(rt.width * rt.height * 4);
          renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, a, undefined, i);
          out[['paint', 'relief', 'sky'][k] + i] = sum(a);
        }),
      );
      for (const [k, yaw] of [
        ['front', 0.5],
        ['back', 3.6],
      ]) {
        draw(yaw);
        const a = new Uint8Array(400 * 400 * 4);
        gl.readPixels(0, 0, 400, 400, gl.RGBA, gl.UNSIGNED_BYTE, a);
        out[k] = sum(a);
      }
      fx.root.visible = true;
      return out;
    },
    // The same blows on everybody, for pictures: where a straight line from the front meets him, at chest, face, side and leg.
    blows(as, n = 6) {
      const me = all[as],
        ray = new T.Raycaster(),
        from = new T.Vector3(3, 2, 6);
      seed = 99;
      me.root.updateMatrixWorld(true);
      for (const [x, y] of [
        [0.1, 0.9],
        [0.25, 1.75],
        [0.55, 1.1],
        [-0.4, 0.8],
        [0, 0.6],
        [-0.2, 1.5],
      ].slice(0, n)) {
        ray.set(from, new T.Vector3(x, y, 0).sub(from).normalize());
        const h = ray.intersectObjects(me.meshes, false)[0];
        if (!h) continue;
        me.sore ??= { at: h.point.clone(), to: from.clone().sub(h.point).normalize() };
        me.damage.hit(h.object.userData.toy, h.object.worldToLocal(h.point.clone()), {
          r: go.tears ? 0.4 : 0.26,
          soot: go.tears ? 0.7 : 0,
        });
      }
    },
    // A picture of him: far = as in play, near = his face fills it.
    shot(as, { yaw = 0.5, far = 9, high = 1.3, lens = 24, size = 700, map = 0, sore = 0 } = {}) {
      const me = all[as];
      show(me);
      fx.root.visible = false;
      camera.fov = lens;
      camera.updateProjectionMatrix();
      renderer.setSize(size, size);
      me.paint.shared.uShow.value = map;
      camera.position.set(Math.sin(yaw) * far, high + far * 0.12, Math.cos(yaw) * far);
      camera.lookAt(0, high, 0);
      if (sore && me.sore) {
        camera.position.copy(me.sore.at).addScaledVector(me.sore.to, sore);
        camera.lookAt(me.sore.at);
      }
      camera.updateMatrixWorld();
      renderer.render(scene, camera);
      me.paint.shared.uShow.value = 0;
      fx.root.visible = true;
      const url = renderer.domElement.toDataURL('image/png');
      renderer.setSize(400, 400);
      return url;
    },
    drop(as) {
      const me = all[as];
      if (!me) return;
      scene.remove(me.root);
      me.root.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material].flat()) m?.dispose?.();
      });
      me.maps.dispose();
      me.damage.clear();
      me.damage.texture.dispose();
      delete all[as];
    },
  };
}
