// The one door through which bullies come into a level, and go. The goo level, the arena and the game all use this and nothing else.
//   const cast = makeStage(renderer, scene, { crew: { cobra: module, ... }, lists: { cobra: lists }, camera, fx, floor, land, size: 1024, budget: 160 });
//     module = his { makeModel, makeActing, CARD }       lists = far/lists/<name>.js (or a function that loads it). Without one he has no far version: working it out in the middle of a level would stop the picture
//     floor, land, gravity ... go to burst.js       budget: MB of paint on the graphics card       slice: ms of work per picture (4)       fine: 0..2, how much live grain
//   await cast.ready                       all programs are built. Do it behind the loading picture; without it the first one of all makes the page wait
//   await cast.expect('cobra', { n: 2, paint: true })      they stand ready in the wings with sheet, far version and falls, calling them costs nothing then; with `paint` painted too (unless the budget is full of bullies in sight: after 5 s it stops waiting). Behind the loading picture, or a room ahead (tick() has to go on)
//   const b = cast.call('cobra', { at: [x, y, z], yaw, near, boss })      there he is, in plain paint, and he can act
//     near: he is painted before all others (you are about to meet him)       boss: his blows are drawn finer
//     b.me  b.act  b.state  b.burst  b.fx     as from makeModel + dress, makeActing, makeBurst. They are the SAME objects as long as he lives: his paint changes, he does not. So nothing jumps, and nobody has to be told.
//     b.me.root is his place: move and turn that       b.me.damage.hit(), fight.js, open.js, touch.js work from the first moment on; what hits him before he is painted is on him afterwards
//     b.d (metres to the camera)  b.seen  b.asleep  b.look: 'plain' -> 'cut' (sheet laid out) -> 'painted'       b.far (or null)  b.far.on       b.awake = true: never let him sleep       b.hidden = true: not on stage just now
//     b.leave()        off the stage. His body waits in the wings for the next one of his kind
//   cast.tick(dt)      each picture, after you have set root and state (or `b.play` = (b, dt) => ...; it is called for you): poses, falls, far or near, sleep, and a little painting. Do not call b.act yourself
//   cast.report()      { bodies, awake, painted, megabytes, waiting, dropped, broken }       cast.dispose()
// Order of work: the nearest first. Plain paint at once; then his parts are laid out on a sheet; then, if he is far away, the far version, else his paint. Who is far away gets no paint at all before somebody comes within COME metres.
// Two of a kind share geometry, sheet and paint. Out of sight and more than CLOSE metres off he sleeps: not posed, not drawn. Is the budget used up, the paint of a kind goes that has not been looked at for the longest time.
import * as T from 'three';
import { baking, skySheet, freeBake } from '../../bullies-v2/skin/bake.js';
import { SCALE, coat, frame, hang, hangOwn, plainly, shadowOf, sorted, tailoring } from '../../bullies-v2/rig.js';
import { makePlain } from '../../bullies-v2/skin/plain.js';
import { makeBurst } from './burst.js';
import { TEARS } from './fight.js';
import { far as farOf } from '../far/far.js';
const { min, max, hypot } = Math,
  MB = 1048576,
  COME = 30,
  CLOSE = 9,
  NAP = 0.5,
  KEEP = 24,
  SPARE = 3,
  now = () => performance.now();
export const weigh = (size) => size * size * 4 * (4 / 3) * 3 + 2 * MB; // paint of one kind, and one who has been hit
// Which kinds give up their paint so that `need` more bytes fit: those nobody looks at, the longest unseen first. null = it cannot be done now. `kinds`: [{ bytes, seen (is somebody looking), last (when) }]
export function whoGoes(kinds, need, budget) {
  let held = kinds.reduce((s, k) => s + k.bytes, 0);
  const out = [];
  if (held + need <= budget) return out;
  for (const k of kinds.filter((k) => k.bytes && !k.seen).sort((a, b) => a.last - b.last)) {
    out.push(k);
    held -= k.bytes;
    if (held + need <= budget) return out;
  }
  return null;
}
// What is to be done next for him. '' = nothing.
export function nextStep(b, { come = COME } = {}) {
  const near = b.near || b.d < 22;
  if (!b.kind.cut) return 'lay out';
  if (b.look === 'plain') return 'put on';
  const far = b.lists && !b.far && !b.kind.stale,
    paint = b.look !== 'painted' && (b.near || (b.seen && (b.d < come || !b.far)));
  if (near && paint) return 'paint';
  if (far) return 'far';
  if (paint) return 'paint';
  return b.warmed ? '' : 'burst';
}
const urgent = (b) => (b.near ? 0 : b.d) + (b.seen || b.near ? 0 : 40);
const real = { layOut: tailoring, paint: baking, coat, far: farOf, burst: makeBurst };

export function makeStage(
  renderer,
  scene,
  {
    crew,
    lists = {},
    camera,
    fx = null,
    into = scene,
    floor = 0,
    land,
    size = 1024,
    budget = 160,
    slice = 4,
    rays = 48,
    anisotropy = 4,
    fine = 2,
    tears = TEARS,
    come = COME,
    tools = {},
    ...fall
  } = {},
) {
  const work = { ...real, ...tools },
    kinds = new Map(),
    bodies = [],
    wings = new Map(),
    asked = [],
    pending = [],
    broken = [],
    warm = new Set(),
    gl = renderer?.getContext?.();
  let clock = 0,
    dropped = 0,
    fence = null,
    gone = false,
    doing = '';
  const times = {},
    stale = new Set();
  const kindOf = (name) => {
    if (!crew[name]) throw new Error(`nobody called ${name} is in this crew`);
    let k = kinds.get(name);
    if (!k)
      kinds.set(
        name,
        (k = { name, cut: null, maps: null, sky: null, plain: null, bytes: 0, last: 0, seen: false, wait: 0 }),
      );
    return k;
  };
  const wearers = (k) => [...bodies, ...[...wings.values()].flat()].filter((b) => b.kind === k);

  // ---- a body in plain paint
  function build(name) {
    const c = crew[name],
      kind = kindOf(name),
      m = c.makeModel(),
      { root, joints } = frame(name, m.nodes),
      own = hangOwn(name, joints, m.parts),
      paint = makePlain();
    kind.scars ??= m.marks ?? [];
    kind.nodes ??= m.nodes;
    if (!kind.sets) {
      kind.sets = sorted(name, m.nodes, m.parts);
      kind.plain = kind.sets.map(plainly);
    }
    const toys = kind.cut?.toys ?? kind.plain,
      me = Object.assign({}, m, {
        root,
        joints,
        own,
        meshes: hang(joints, toys, paint),
        paint,
        stats: {},
        live: {},
        ...(kind.cut && { maps: { size, sky: kind.sky?.texture } }),
      }),
      b = {
        name,
        kind,
        me,
        lists: null,
        near: false,
        boss: false,
        hidden: false,
        awake: false,
        seen: true,
        asleep: false,
        d: 0,
        idle: 0,
        age: 0,
        look: kind.cut ? 'cut' : 'plain',
        far: null,
        warmed: false,
        wires: null,
        plain: paint,
        blows: null,
        play: null,
        card: c.CARD,
        act: null,
        state: {
          time: 0,
          phase: 'idle',
          p: 0,
          move: 0,
          flash: 0,
          mode: '',
          yaw: 0,
          enraged: false,
          locked: false,
          reduce: false,
          extra: { calm: true },
        },
      };
    // Blows go through here. Until he has his sheet they are only remembered.
    const D = (me.damage = {
      tears,
      hits: 0,
      blows: [],
      get texture() {
        return b.blows?.texture ?? null;
      },
      hit(toy, at, o = {}) {
        if (D.still) return;
        if (!o.along) o = { ...o, along: new T.Vector3().randomDirection() };
        D.blows.push({ toy, at: { x: at.x, y: at.y, z: at.z }, o });
        if (D.blows.length > KEEP) D.blows.shift();
        D.hits++;
        b.blows?.hit(toy, at, o);
      },
      clear() {
        D.blows.length = 0;
        b.blows?.clear();
      },
    });
    for (const o of own)
      if (o.material?.isMeshStandardMaterial && !o.material.transparent) o.castShadow = o.receiveShadow = true;
    root.scale.setScalar(SCALE);
    paint.shared.uFine.value = fine;
    me.live ??= {};
    b.fx = fx;
    if (fx) me.fx = fx;
    b.act = c.makeActing(me);
    const l = lists[name];
    if (typeof l === 'function')
      Promise.resolve(l()).then(
        (x) => (b.lists = x?.default ?? x),
        () => {},
      );
    else b.lists = l ?? null;
    // How he is before he has moved at all: ropes and springs bend, and then his far lists would not fit any more (far.js knows him by his corners). See atRest().
    if (lists[name]) {
      b.act.pose({ ...b.state, time: 3 });
      b.rest = [];
      root.traverse((o) => {
        const p = own.includes(o) && o.geometry?.attributes.position;
        b.rest.push({
          o,
          visible: o.visible,
          g: p ? o.geometry : null,
          p: p && !p.isInterleavedBufferAttribute ? p.array.slice() : null,
        });
      });
    }
    let fallen = null;
    Object.defineProperty(b, 'burst', {
      get: () => {
        if (fallen) return fallen;
        const f = (fallen = work.burst(me, { into, floor, land, ...fall })),
          { burst, reset } = f; // in pieces he is not posed any more
        f.burst = (o) => {
          b.down = true;
          hush(me);
          return burst.call(f, o);
        };
        f.reset = () => {
          b.down = false;
          reset.call(f);
        };
        return f;
      },
    });
    b.fallen = () => fallen;
    const s = c.CARD?.size ?? [2, 3],
      w = max(0.5, s[0]),
      h = max(0.6, s[1]);
    b.half = h / 2;
    b.reach = hypot(w, h / 2) * 1.15 + 0.6;
    b.leave = () => leave(b);
    return b;
  }
  function enter(b, { at = [0, 0, 0], yaw = 0, near = false, boss = false } = {}) {
    Object.assign(b, {
      near,
      boss,
      ahead: false,
      hidden: false,
      awake: false,
      seen: true,
      asleep: false,
      idle: 0,
      age: 0,
      play: null,
      d: camera ? camera.position.distanceTo(T3.set(...at)) : 0,
    });
    const r = b.me.root;
    r.position.set(...at);
    r.rotation.set(0, yaw, 0);
    r.visible = true;
    into.add(r);
    if (fx) b.wires = fx.wire(b.me);
    b.act.pose(b.state);
    b.act.tick?.(1 / 60, camera ?? null);
    r.updateMatrixWorld(true);
    bodies.push(b);
    return b;
  }
  function leave(b) {
    const i = bodies.indexOf(b);
    if (i < 0) return;
    bodies.splice(i, 1);
    b.fallen()?.reset();
    b.me.damage.clear();
    b.far?.set(false);
    b.wires?.free();
    b.wires = null;
    hush(b.me);
    b.me.root.removeFromParent();
    b.near = b.seen = false;
    b.d = 99;
    Object.assign(b.state, { time: 0, phase: 'idle', p: 0, move: 0, flash: 0, mode: '', extra: { calm: true } });
    b.plain.shared.uFlash.value = 0;
    b.plain.shared.uGleam.value[0].w = 0;
    const l = wings.get(b.name) ?? [];
    wings.set(b.name, l);
    if (l.length < SPARE) l.push(b);
    else drop(b);
  }
  function drop(b) {
    b.far?.dispose();
    b.blows?.texture?.dispose();
    b.me.root.traverse((o) => {
      if (o.name === 'welded') {
        o.skeleton?.dispose();
        o.material.dispose();
      } else if (b.me.own.includes(o)) {
        o.geometry?.dispose();
        for (const m of [o.material].flat()) m?.dispose?.();
      }
    });
    b.plain.shell.dispose();
    b.plain.metal.dispose();
    b.paint?.shell.dispose();
    b.paint?.metal.dispose();
  }
  const hush = (me) => {
    for (const k in me.live) {
      const l = me.live[k];
      if (typeof l === 'number') me.live[k] = 0;
      else if (Array.isArray(l)) l.fill(0);
    }
  };

  // ---- the same body in other clothes. Every mesh stays the mesh it was.
  function putOn(b) {
    const { toys } = b.kind.cut;
    b.me.meshes.forEach((m, i) => {
      m.geometry = toys[i].geometry;
      const c = m.castShadow;
      shadowOf(m, toys[i].s.shady);
      m.castShadow = c;
    });
    b.me.maps ??= { size, sky: b.kind.sky?.texture };
    b.me.resew?.();
    b.look = 'cut';
  }
  function wear(b, p) {
    for (const m of b.me.meshes) m.material = m.name.endsWith('-metal') ? p.metal : p.shell;
    b.me.paint = p;
    b.me.resew?.(true);
  }
  function dressUp(b) {
    const k = b.kind,
      { damage, paint } = work.coat(renderer, k.cut.toys, k.maps, {
        tears,
        blows: b.boss ? 768 : 512,
        shared: b.plain.shared,
        damage: b.blows ?? undefined,
      });
    b.paint = paint;
    if (!b.blows) {
      b.blows = damage;
      for (const h of b.me.damage.blows) damage.hit(h.toy, h.at, h.o);
    }
    wear(b, paint);
    b.look = 'painted';
  }
  function undress(k) {
    for (const b of wearers(k))
      if (b.look === 'painted') {
        wear(b, b.plain);
        b.paint.shell.dispose();
        b.paint.metal.dispose();
        b.paint = null;
        b.look = 'cut';
      }
    k.maps.dispose();
    k.maps = null;
    k.bytes = 0;
    dropped++;
  }
  const atRest = (b, f) => {
    const back = [];
    for (const { o, visible, g, p } of b.rest ?? []) {
      const was = o.visible,
        now = p && o.geometry === g && g.attributes.position.array.length === p.length ? g.attributes.position : null,
        a = now?.array.slice();
      if (o.name !== 'welded') o.visible = visible;
      if (now) now.array.set(p);
      back.push(() => {
        if (o.name !== 'welded') o.visible = was;
        if (a) {
          now.array.set(a);
          now.needsUpdate = true;
        }
      });
    }
    try {
      return f();
    } finally {
      for (const f of back) f();
      b.rest = null;
    }
  };
  function goFar(b) {
    const D = b.me.damage;
    b.far = atRest(b, () => work.far(b.me, { lists: b.lists }));
    D.still = true;
    for (const h of D.blows) D.hit(h.toy, h.at, h.o);
    D.still = false;
    b.act.pose(b.state);
    b.me.root.updateMatrixWorld(true); // far() has posed him once, and wants to hear of old blows
  }

  // ---- programs, built while nobody waits for them: each kind of paint once, on a body welded and in single parts
  const settle = async (o) => {
    if (renderer?.compileAsync) await renderer.compileAsync(o, camera ?? new T.PerspectiveCamera(), scene);
  };
  async function programs() {
    if (!renderer?.compileAsync) return;
    const g = new T.BufferGeometry(),
      root = new T.Group(),
      dot = new T.DataTexture(new Uint8Array(4), 1, 1),
      made = [];
    for (const [k, n] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
    ])
      g.setAttribute(k, new T.BufferAttribute(new Float32Array(3 * n), n));
    dot.needsUpdate = true;
    const { weld } = await import('./weld.js'),
      joint = new T.Group(),
      plain = makePlain(),
      maps = {
        color: dot,
        normal: dot,
        orm: dot,
        sky: dot,
        brush: null,
        relief: null,
        whole: false,
        size,
        texels: 100,
      },
      baked = coat(renderer, [], maps, { tears, shared: plain.shared }).paint;
    joint.name = 'j';
    root.add(joint);
    const me = {
      root,
      joints: { j: joint },
      nodes: [{ name: 'j' }],
      own: [],
      meshes: [plain.shell, plain.metal, baked.shell, baked.metal].map((mat) => {
        const m = new T.Mesh(g.clone(), mat);
        m.name = 'probe';
        m.castShadow = m.receiveShadow = true;
        joint.add(m);
        made.push(mat);
        return m;
      }),
    };
    weld(me);
    await settle(root);
    // The programs that paint, too: one small box is painted for nothing.
    const box = new T.BoxGeometry();
    for (const [k, n] of [
      ['kind', 1],
      ['node', 1],
      ['edge', 1],
      ['axisdir', 3],
    ])
      box.setAttribute(k, new T.BufferAttribute(new Float32Array(24 * n), n));
    const toy = { geometry: box, rest: new T.Matrix4(), group: 'j', metal: false, s: { joint: 'j', metal: false } };
    for (const w = work.paint(renderer, [toy], { size, texels: 100, rays: 1, anisotropy }); ;) {
      const { done, value } = w.next();
      if (done) {
        value.dispose();
        break;
      }
      if (value?.then) await value;
      else await new Promise((go) => setTimeout(go));
    }
    box.dispose(); // they are pinned by now (keep() in material.js)
    await new Promise((go) => setTimeout(go, 30));
    for (const m of made) m.dispose();
    root.traverse((o) => {
      if (o.name === 'welded') {
        o.skeleton.dispose();
        o.material.dispose();
      }
    });
    dot.dispose();
  }
  const ready = programs();
  let built = false;
  ready.then(
    () => (built = true),
    (e) => {
      built = true;
      broken.push(['programs', e.message]);
    },
  );

  // ---- the work, in bits. 'whole' = that was a big one, the rest of this picture is for others; a promise = go on when it is kept
  function* chores() {
    for (;;) {
      if (!built) {
        yield ready.catch(() => {});
        continue;
      }
      if (asked.length) {
        const a = asked[0];
        doing = 'build';
        let b;
        try {
          b = build(a.name);
        } catch (e) {
          broken.push([a.name, `build: ${e.message}`]);
          asked.shift();
          a.n = 0;
          yield 'whole';
          continue;
        }
        b.d = 0;
        b.near = a.paint;
        b.ahead = true;
        b.seen = false;
        (wings.get(a.name) ?? wings.set(a.name, []).get(a.name)).push(b);
        a.bodies.push(b);
        if (!--a.n) asked.shift();
        yield 'whole';
        continue;
      }
      let b = null,
        step = '';
      for (const x of [...bodies.filter((x) => !x.hidden), ...[...wings.values()].flat()].sort(
        (p, q) => urgent(p) - urgent(q),
      )) {
        if (x.broken || (!bodies.includes(x) && !x.near && !x.ahead)) continue;
        const s = nextStep(x, { come });
        if (s && !(s === 'paint' && !x.kind.maps && x.kind.wait > clock)) {
          b = x;
          step = s;
          break;
        }
      }
      if (!b) {
        yield 'idle';
        continue;
      }
      doing = step;
      try {
        yield* does(b, step);
      } catch (e) {
        b.broken = e.message;
        broken.push([b.name, `${step}: ${e.message}`]);
        yield 'whole';
      }
    }
  }
  function* does(b, step) {
    const k = b.kind;
    if (step === 'lay out') {
      const cut = yield* work.layOut(k.name, k.nodes, k.sets, size);
      if (renderer) k.sky = skySheet(size, renderer);
      k.cut = cut;
      yield 'whole';
    } else if (step === 'put on') {
      putOn(b);
      yield 'whole';
    } else if (step === 'far') {
      goFar(b);
      if (b.far.stats?.from === 'worked out' && !stale.has(k.name)) {
        stale.add(k.name);
        k.stale = true; // the next of his kind do without: once is enough
        console.warn(
          `stage: the far lists of ${k.name} are out of date, he had to work them out himself. Run node studies/crew/far/lists.mjs ${k.name}`,
        );
      }
      if (!warm.has('far') && renderer?.compileAsync) {
        warm.add('far');
        yield settle(b.far.mesh);
      }
      yield 'whole';
    } else if (step === 'burst') {
      b.warmed = true;
      void b.burst;
      yield 'whole';
    } else if (step === 'paint') {
      if (!k.maps) {
        const list = [...kinds.values()],
          need = weigh(size);
        for (const x of list) {
          x.seen = wearers(x).some((o) => (o.seen && !o.hidden && !o.far?.on) || o.near);
        }
        const out = whoGoes(
          list.filter((x) => x !== k),
          need,
          budget * MB,
        );
        if (!out) {
          k.wait = clock + 1;
          k.refused = (k.refused ?? 0) + 1;
          return;
        }
        k.refused = 0;
        for (const x of out) undress(x);
        const maps = yield* work.paint(renderer, k.cut.toys, {
          size,
          texels: k.cut.texels,
          scars: k.scars,
          rays,
          anisotropy,
          sky: k.sky,
        });
        k.maps = maps;
        k.bytes = need;
        k.last = clock;
        yield 'whole';
      }
      dressUp(b);
      yield 'whole';
    }
  }
  let job = chores(),
    held = null;
  function labour() {
    if (held || gone) return; // three things to wait for: a promise, the chip, the next picture
    if (fence) {
      if (!gl.isContextLost() && gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) return;
      gl.deleteSync(fence);
      fence = null;
    }
    const t = now();
    for (;;) {
      const { value } = job.next();
      if (value?.then) {
        held = value;
        const on = () => (held = null);
        value.then(on, on);
        break;
      }
      if (value === 'idle') return;
      if (value === 'whole' || now() - t >= slice) break;
    }
    times[doing] = max(times[doing] ?? 0, now() - t);
    if (gl?.fenceSync) {
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    }
  }

  const T3 = new T.Vector3(),
    view = new T.Matrix4(),
    eye = new T.Frustum(),
    ball = new T.Sphere();
  return {
    ready,
    bodies,
    get kinds() {
      return kinds;
    },
    times, // the longest bit of each kind of work, ms
    set camera(c) {
      camera = c;
    },
    set fine(n) {
      fine = n;
      for (const b of [...bodies, ...[...wings.values()].flat()]) b.plain.shared.uFine.value = n;
    },
    call(name, o) {
      const l = wings.get(name);
      let b = l?.find((x) => x.look === 'painted') ?? l?.[0];
      if (b) l.splice(l.indexOf(b), 1);
      else b = build(name);
      return enter(b, o);
    },
    // Resolves when they are there and, with `paint`, painted. tick() has to go on meanwhile.
    expect(name, { n = 1, paint = false } = {}) {
      kindOf(name);
      const a = { name, n, paint, bodies: [] };
      asked.push(a);
      return new Promise((go) => {
        a.done = () => {
          const all =
            !a.n &&
            a.bodies.every((b) => b.broken || bodies.includes(b) || !nextStep(b, { come }) || b.kind.refused >= 5);
          if (all) {
            for (const b of a.bodies) if (!bodies.includes(b)) b.near = false;
            go(a.bodies);
          }
          return all;
        };
        pending.push(a);
      });
    },
    tick(dt) {
      if (gone) return;
      clock += dt;
      if (camera) {
        camera.updateMatrixWorld();
        eye.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      }
      for (const b of [...bodies]) {
        b.play?.(b, dt);
        const r = b.me.root,
          p = r.position;
        b.age += dt;
        b.d = camera ? camera.position.distanceTo(T3.set(p.x, p.y + b.half, p.z)) : 0;
        ball.center.set(p.x, p.y + b.half, p.z);
        ball.radius = b.reach * (r.scale.x / SCALE);
        b.seen = !b.hidden && (!camera || eye.intersectsSphere(ball));
        b.idle = b.seen ? 0 : b.idle + dt;
        const sleeps = b.hidden || (!b.awake && !b.seen && b.idle > NAP && b.d > CLOSE && !b.falling);
        if (sleeps !== b.asleep) {
          b.asleep = sleeps;
          r.visible = !sleeps;
          if (sleeps) hush(b.me);
        }
        if (b.seen && !b.far?.on) b.kind.last = clock;
        if (!sleeps && !b.down) {
          b.act.pose(b.state);
          b.act.tick?.(dt, camera ?? null);
        }
        b.falling = b.fallen()?.tick(dt) ?? false;
        if (b.far && !(b.far.on && b.look !== 'painted')) b.far.at(b.d); // without paint the far one is the better sight: he stays till it is there
      }
      labour();
      for (let i = pending.length; i--;) if (pending[i].done()) pending.splice(i, 1);
    },
    report() {
      const list = [...bodies, ...[...wings.values()].flat()],
        hurt = list.reduce(
          (s, b) => s + (b.blows && b.me.damage.blows.length ? (b.boss ? 768 : 512) ** 2 * 8 * (4 / 3) : 0),
          0,
        );
      return {
        bodies: bodies.length,
        waiting: list.length - bodies.length,
        awake: bodies.filter((b) => !b.asleep).length,
        painted: bodies.filter((b) => b.look === 'painted').length,
        far: bodies.filter((b) => b.far?.on).length,
        megabytes:
          ([...kinds.values()].reduce(
            (s, k) => s + (k.maps?.bytes ?? 0) + (k.sky ? k.sky.width ** 2 * 4 * (4 / 3) : 0),
            0,
          ) +
            hurt) /
          MB,
        dropped,
        broken,
        stale: [...stale],
      };
    },
    dispose() {
      gone = true;
      for (const b of [...bodies]) leave(b);
      for (const l of wings.values()) for (const b of l) drop(b);
      wings.clear();
      for (const k of kinds.values()) {
        k.maps?.dispose();
        k.sky?.dispose();
        for (const t of [...(k.plain ?? []), ...(k.cut?.toys ?? [])]) t.geometry.dispose();
      }
      kinds.clear();
      if (fence) gl.deleteSync(fence);
      if (renderer) freeBake(renderer);
    },
  };
}
