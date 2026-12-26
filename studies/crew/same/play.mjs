// One of them, in a process of his own: raised, dressed and played without a page. same.mjs starts it with a file { id, name, now, was?, print?, eps }: the bundled code, and the fingerprint to compare with.
//   Out comes one line: { print } or, with `was`, { differs: [...], dress: [...] }. Only if a checksum differs (or none is given) old and new are played side by side to say what and by how much.
// Everything that is random or a clock is the same each time. He thinks he is in a page (so he is welded, as in the game); graphics card and canvases only write down what is asked of them.
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { Sum, quiet, sumOf } from './sum.mjs';
registerHooks({
  load(url, context, next) {
    const r = next(url, context);
    return /three\.core\.js$/.test(url) ? { ...r, source: quiet(String(r.source)) } : r;
  },
});
const node = globalThis.process,
  { id, name, now, was, print, eps = 0 } = JSON.parse(readFileSync(node.argv[2], 'utf8')),
  { abs, max, round } = Math,
  DT = 1 / 60;
const say = (o) => node.stdout.write(JSON.stringify(o) + '\n', () => node.exit(0)),
  three = /from "(file:[^"]*three\.module\.js)"/.exec(readFileSync(now, 'utf8'))[1],
  T = await import(three);

// ---- dice and clocks. The effects have dice of their own, so that one spark more does not change how he moves.
const dice = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
let rolling = dice(1);
Math.random = () => rolling();
performance.now = () => 0;
Date.now = () => 0;

// ---- a page that is not there
const wrote = new WeakMap(),
  NUM = (x) =>
    typeof x === 'number'
      ? x
      : typeof x === 'string'
        ? sumOf(x)
        : typeof x === 'boolean'
          ? +x
          : ArrayBuffer.isView(x)
            ? sumOf(x)
            : 0;
function canvas() {
  const log = new Sum(),
    c = {
      style: {},
      width: 1,
      height: 1,
      dataset: {},
      append() {},
      remove() {},
      addEventListener() {},
      removeEventListener() {},
      setAttribute() {},
      toDataURL: () => '',
    },
    empty = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(max(4, w * h * 4)) });
  const pen = new Proxy(
    { canvas: c, createImageData: empty, getImageData: (x, y, w, h) => empty(w, h), measureText: () => ({ width: 1 }) },
    {
      get: (t, k) =>
        t[k] ??
        ((...a) => {
          log.text(String(k));
          for (const x of a) log.number(NUM(x));
          return pen;
        }),
      set: (t, k, v) => {
        log.text(String(k)).number(NUM(v));
        return true;
      },
    },
  );
  c.getContext = (kind) => (kind === '2d' ? pen : null);
  wrote.set(c, log);
  return c;
}
globalThis.location = { search: '', hash: '', href: '' };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.devicePixelRatio = 1;
globalThis.addEventListener ??= () => {};
globalThis.document = {
  createElement: canvas,
  createElementNS: canvas,
  body: canvas(),
  addEventListener() {},
  getElementById: () => null,
};

// ---- anything as plain data: numbers, words, lists. Functions, names of files and running numbers are left out.
const SKIP = /^(uuid|id|version|_.*|isMaterial|onBeforeCompile|customProgramCacheKey|needsUpdate)$/,
  list = (a) => `${a.constructor.name}(${a.length}) ${sumOf(a)}`;
const picture = (t) => {
  const i = t.image;
  return {
    picture: wrote.has(i) ? wrote.get(i).value : i?.data ? list(i.data) : null,
    size: [i?.width ?? 0, i?.height ?? 0, i?.depth ?? 1],
    how: [
      t.format,
      t.type,
      t.colorSpace,
      t.minFilter,
      t.magFilter,
      t.wrapS,
      t.wrapT,
      t.anisotropy,
      t.mapping,
      +t.generateMipmaps,
      ...t.repeat.toArray(),
      ...t.offset.toArray(),
    ],
  };
};
function plain(x, deep = 7, seen = new Set()) {
  if (typeof x === 'number') return x === 0 ? 0 : Number.isFinite(x) ? x : String(x);
  if (x === null || typeof x === 'string' || typeof x === 'boolean') return x;
  if (typeof x !== 'object') return undefined;
  if (ArrayBuffer.isView(x)) return list(x);
  if (x.isTexture) return picture(x);
  if (x.isObject3D) return `<${x.name || x.type}>`;
  if (x.isBufferGeometry) return '<corners>';
  if (x.isMaterial) return '<material>';
  if (Array.isArray(x)) return deep > 0 ? x.map((y) => plain(y, deep - 1, seen) ?? null) : '...';
  if (typeof x.toArray === 'function' && !x.isBufferAttribute)
    return x.toArray().map((y) => (typeof y === 'number' ? plain(y) : y));
  if (seen.has(x) || deep <= 0) return '...';
  seen.add(x);
  const o = {};
  for (const k of (x instanceof Map ? [...x.keys()] : Object.keys(x)).filter((k) => !SKIP.test(k)).sort()) {
    const y = plain(x instanceof Map ? x.get(k) : x[k], deep - 1, seen);
    if (y !== undefined) o[k] = y;
  }
  seen.delete(x);
  return o;
}
// The words of a shader without remarks and blanks, which nobody sees.
const shader = (s) =>
  s
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
const LIB = {
  MeshPhysicalMaterial: 'physical',
  MeshStandardMaterial: 'physical',
  MeshBasicMaterial: 'basic',
  MeshLambertMaterial: 'lambert',
  MeshPhongMaterial: 'phong',
  MeshToonMaterial: 'toon',
  MeshMatcapMaterial: 'matcap',
  MeshNormalMaterial: 'normal',
  PointsMaterial: 'points',
  LineBasicMaterial: 'basic',
  SpriteMaterial: 'sprite',
  ShadowMaterial: 'shadow',
};
function material(m, card) {
  const { uniforms, vertexShader, fragmentShader, ...rest } = m,
    o = { values: plain({ ...rest, userData: undefined, type: m.type }, 4) },
    lib = T.ShaderLib[LIB[m.type]],
    s =
      lib && !m.isShaderMaterial
        ? {
            uniforms: T.UniformsUtils.clone(lib.uniforms),
            vertexShader: lib.vertexShader,
            fragmentShader: lib.fragmentShader,
          }
        : { uniforms, vertexShader, fragmentShader };
  const known = new Set(lib && !m.isShaderMaterial ? Object.keys(s.uniforms) : []);
  if (Object.hasOwn(m, 'onBeforeCompile')) m.onBeforeCompile(s, card);
  if (m.isShaderMaterial || Object.hasOwn(m, 'onBeforeCompile')) {
    o.uniforms = plain(
      Object.fromEntries(
        Object.entries(s.uniforms ?? {})
          .filter(([k]) => !known.has(k))
          .map(([k, u]) => [k, u.value]),
      ),
      4,
    );
    o.vertex = shader(s.vertexShader);
    o.fragment = shader(s.fragmentShader);
  }
  return o;
}
// The corners of a geometry as they are now; summed up again only after somebody has touched them.
const sums = new WeakMap(),
  EDGES = ['x', 'y', 'z'];
const corners = (o) => {
  const g = o.geometry,
    most = g.isInstancedBufferGeometry ? g.instanceCount : Infinity,
    l = Object.keys(g.attributes)
      .sort()
      .map((k) => [k, g.attributes[k]]);
  if (g.index) l.push(['index', g.index]);
  if (o.isInstancedMesh) {
    l.push(['places', o.instanceMatrix]);
    if (o.instanceColor) l.push(['colours', o.instanceColor]);
  }
  for (const k in g.morphAttributes) g.morphAttributes[k].forEach((a, i) => l.push([`${k} bent ${i}`, a]));
  return l.map(([k, a]) => [
    k,
    a,
    a.isInstancedBufferAttribute && !a.isInterleavedBufferAttribute
      ? Math.min(a.array.length, (o.isInstancedMesh ? o.count : most) * a.itemSize)
      : (a.array ?? a.data.array).length,
  ]);
};
const shapeOf = (o) => {
  let h = 0;
  for (const [k, a, n] of corners(o)) {
    let s = sums.get(a);
    const v = a.version ?? a.data?.version ?? 0;
    if (!s || s.v !== v || s.n !== n) {
      const x = new Sum();
      x.list(a.array ?? a.data.array, n);
      sums.set(a, (s = { v, n, value: x.value }));
    }
    h = (h * 31 + s.value + k.length) % 9007199254740881;
  }
  return h;
};

// ---- a graphics card that only listens: `card.tape` holds, step by step, what it was to draw
function makeCard() {
  const tape = [],
    told = new WeakMap(),
    glTape = new Sum(),
    objects = {};
  let target = null,
    tone = 0;
  const gl = new Proxy(objects, {
    get(t, k) {
      if (typeof k !== 'string') return undefined;
      if (k in t) return t[k];
      if (/^[A-Z][A-Z0-9_]*$/.test(k)) return (t[k] = sumOf(k) % 100003); // constants
      if (/^(create|get|fence)/.test(k))
        return (t[k] = (...a) => {
          glTape.text(k);
          for (const x of a) if (typeof x !== 'object') glTape.number(NUM(x));
          return k === 'getSyncParameter' ? gl.SIGNALED : { k, a: a.filter((x) => typeof x === 'string').join() };
        });
      return (t[k] = (...a) => {
        glTape.text(k);
        for (const x of a)
          glTape.number(
            x && typeof x === 'object' && !ArrayBuffer.isView(x)
              ? Array.isArray(x)
                ? sumOf(x)
                : sumOf(x.a ?? '')
              : k === 'shaderSource' && typeof x === 'string'
                ? sumOf(shader(x))
                : NUM(x),
          );
      });
    },
  });
  const card = {
    tape,
    isWebGLRenderer: true,
    info: { programs: [], render: {} },
    capabilities: { getMaxAnisotropy: () => 16, isWebGL2: true, maxTextureSize: 8192, precision: 'highp' },
    domElement: canvas(),
    shadowMap: { autoUpdate: true, enabled: true },
    toneMapping: 0,
    autoClear: true,
    extensions: { has: () => true, get: () => ({}) },
    properties: { get: () => ({ __webglTexture: {} }) },
    state: { bindTexture() {}, unbindTexture() {}, reset() {} },
    getContext: () => gl,
    getRenderTarget: () => target,
    setRenderTarget(t) {
      target = t;
    },
    getClearColor: (c) => c.setScalar(0),
    getClearAlpha: () => 0,
    setClearColor() {},
    setSize() {},
    setPixelRatio() {},
    resetState() {},
    getPixelRatio: () => 1,
    compile() {},
    dispose() {},
    readRenderTargetPixels() {},
    clear() {
      tape.push(['clear', target ? `${target.width}` : 'page']);
    },
    render(scene, camera) {
      const s = new Sum();
      let words = '';
      scene.updateMatrixWorld();
      s.list(camera.projectionMatrix.elements).list(camera.matrixWorld.elements);
      for (const t of target?.textures ?? []) s.text(JSON.stringify(plain(picture(t))));
      scene.traverseVisible((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        let t = told.get(m);
        if (!t) {
          t = material(m, card);
          told.set(m, (t = { sum: sumOf(JSON.stringify([t.values, t.vertex, t.fragment])), name: m.type }));
        }
        words = `${t.name} ${t.sum.toString(36)}`;
        s.number(t.sum);
        s.number(shapeOf(o));
        s.list(o.matrixWorld.elements);
        s.text(JSON.stringify(plain(m.uniforms ?? {}, 4)));
      });
      tape.push([
        `draw ${words} into ${target ? `${target.width} x ${target.textures?.length ?? 1}` : 'the page'}`,
        s.value,
      ]);
    },
  };
  card.end = () => {
    tape.push(['asked the card directly', glTape.value]);
    return tape;
  };
  return card;
}

// ---- a side: him as this code makes him. facts = what stands still, clips and step() = what moves
async function raise(file) {
  const X = await import(new URL(`file://${file}`)),
    me = { X, facts: new Map(), rolls: dice(5), clock: 0 },
    fact = (k, v) => {
      let key = k,
        n = 2;
      while (me.facts.has(key)) key = `${k} (${n++})`;
      me.facts.set(key, v);
    };
  me.on = (f) => {
    const p = globalThis.process;
    rolling = me.rolls;
    globalThis.process = undefined;
    try {
      return f();
    } finally {
      globalThis.process = p;
      me.rolls = rolling;
    }
  };
  me.fact = fact;
  me.look = (o, where) => {
    if (o.geometry)
      for (const [k, a, n] of corners(o)) fact(`MODEL ${where}: ${k}`, (a.array ?? a.data.array).slice(0, n));
    if (o.material) [o.material].flat().forEach((m) => paint(me, m, where));
  };
  me.card = makeCard();
  if (id !== 'hero-v2') bully(me);
  else hero(me, X.plays ?? (was && (await import(new URL(`file://${was}`))).plays));
  return me;
}
function paint(me, m, where) {
  me.painted ??= new Set();
  if (me.painted.has(m)) return;
  me.painted.add(m);
  const o = material(m, me.card);
  me.fact(`MODEL ${where}: values of its material`, o.values);
  if (o.uniforms) me.fact(`MODEL ${where}: numbers for its shader`, o.uniforms);
  if (o.vertex !== undefined) {
    me.fact(`DRESS ${where}: vertex shader`, o.vertex);
    me.fact(`DRESS ${where}: fragment shader`, o.fragment);
  }
}
const own = (dt, camera, state) => {
  state.time += dt;
  state.flash = max(0, state.flash - dt * 7);
  void camera;
};
const view = () => {
  const c = new T.PerspectiveCamera(24, 1, 0.05, 100);
  c.position.set(3.4, 1.8, 6.1);
  c.lookAt(0, 1, 0);
  c.updateMatrixWorld();
  return c;
};

function bully(me) {
  const { X, fact, look } = me,
    { M, A } = X,
    original = id.endsWith('-original'),
    camera = view(),
    scene = new T.Scene(),
    sun = new T.DirectionalLight();
  sun.castShadow = true;
  sun.position.set(3, 6, 4);
  scene.add(sun, sun.target);
  scene.updateMatrixWorld(true);
  const model = me.on(() => M.makeModel()),
    REEL = A.REEL ?? X.REELS[name],
    seen = new Set(['nodes', 'parts']);
  X.REELS[name] = REEL;
  for (const n of model.nodes) fact(`MODEL joint ${n.name}`, plain(n));
  fact(
    'MODEL names of the joints',
    model.nodes.map((n) => n.name),
  );
  for (const p of model.parts) {
    const { mesh, geometry, ...o } = p,
      where = `part "${p.name}" on ${p.node}`;
    fact(`MODEL ${where}`, plain(o));
    if (mesh) look(mesh, where);
    else look({ geometry }, where);
  }
  for (const k of ['mounts', 'core', 'sockets', 'marks', 'wear'])
    if (model[k] !== undefined) {
      seen.add(k);
      fact(`${k === 'marks' || k === 'wear' ? 'DRESS' : 'MODEL'} ${k}`, plain(model[k]));
    }
  fact('MODEL card', plain(A.CARD ?? null));
  fact('MODEL clips', plain(REEL));
  fact('MODEL order of the clips', Object.keys(REEL));
  if (M.SCARS) fact('DRESS scars', plain(M.SCARS));
  // Dressed as the game does it: unfolded for real, painted by the card that listens.
  const rig = me.on(() =>
    X.dress(me.card, name, model.nodes, model.parts, {
      size: 1024,
      rays: 48,
      anisotropy: 4,
      scars: model.marks ?? [],
      tears: !original,
    }),
  );
  for (const m of rig.meshes) {
    for (const [k, a] of corners(m)) fact(`DRESS sheet of ${m.name}: ${k}`, a.array.slice());
    fact(`DRESS shadow of ${m.name}`, [+m.castShadow, +m.receiveShadow, m.userData.shady ?? -1]);
    paint(me, m.material, `paint "${m.material.metalness && m.name.endsWith('metal') ? 'metal' : 'shell'}"`);
  }
  const he = Object.assign({}, model, rig),
    fx = X.makeFx(scene),
    told = (me.told = []),
    sparks = { rolls: dice(9) };
  he.live ??= {};
  scene.add(rig.root);
  const aside =
    (f) =>
    (...a) => {
      const r = rolling;
      rolling = sparks.rolls;
      try {
        return f(...a);
      } finally {
        sparks.rolls = rolling;
        rolling = r;
      }
    };
  // What he asks of the effects is written down, then done.
  he.fx = new Proxy(fx, {
    get: (t, k) =>
      k === 'emit' || k === 'attach'
        ? aside((...a) => {
            told.push([
              k,
              ...a.map((x) =>
                x?.isObject3D ? x.name : x && typeof x === 'object' ? { ...x, ...(x.on && { on: x.on.name }) } : x,
              ),
            ]);
            return t[k](...a);
          })
        : t[k],
  });
  const act = me.on(() => A.makeActing(he)),
    pretend = he.fx;
  me.on(() => aside(() => fx.wire(he))());
  he.fx = pretend;
  rig.root.traverse((o) => {
    if (o.isSkinnedMesh) {
      for (const [k, a] of corners(o)) if (/skin|index/.test(k)) fact(`DRESS welded ${o.name}: ${k}`, a.array.slice());
      paint(me, o.material, `welded paint, metal ${o.material.anisotropy > 0}`);
    }
  });
  fx.root.traverse((o) => o.isMesh && look(o, `effects ${o.name || o.type} ${fx.root.children.indexOf(o)}`));
  fact('DRESS how he is painted, step by step', me.card.end());
  const state = {
      time: 3,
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
    play = X.player(name, state),
    fixed = new Set(Object.values(he.joints));
  const go = (dt) => {
    me.on(() => {
      own(dt, camera, state);
      play.tick(dt);
      act.pose(state);
      act.tick?.(dt, camera);
    });
    me.on(aside(() => fx.tick(dt, camera)));
  };
  Object.assign(me, {
    roots: [
      ['', rig.root],
      ['effects', fx.root],
    ],
    fixed,
    camera,
    extra: () => [
      ['his lamps', he.live],
      ['his paint', he.paint.shared],
      ['his face', { mood: he.face?.mood, look: he.face?.look, brow: he.face?.brow, glow: he.face?.glow }],
    ],
  });
  const clips = (me.clips = new Map([
    ['standing', { long: 8 }],
    ...Object.entries(REEL).map(([k, l]) => [k, { long: l.reduce((s, x) => s + x[1], 0) + 1 / 3 }]),
  ]));
  me.start = (clip) => {
    me.rolls = dice(sumOf(clip) | 0);
    sparks.rolls = dice(sumOf(clip) | 1);
    play.stop();
    Object.assign(state, { flash: 0, time: 3, yaw: 0, reduce: false });
    if (clip !== 'standing') play.play(clip);
  };
  me.step = (i) => {
    go(DT);
    if (i === 40) me.on(() => act.punch?.([0.4, 0, -0.9], 1));
  };
  // Any moment of any step, one after another in any order. Springs are only asked now and then.
  const steps = Object.values(REEL).flat(),
    d = dice(11),
    poses = Array.from({ length: 160 }, () => {
      const s = steps[Math.floor(d() * steps.length)],
        o = s[2] ?? {};
      return {
        time: d() * 40,
        phase: s[0],
        p: d(),
        move: o.move ?? 0,
        mode: o.mode ?? '',
        flash: d() < 0.2 ? d() : 0,
        yaw: d() - 0.5,
        reduce: d() < 0.1,
        enraged: d() < 0.1,
        extra: { calm: !!o.calm, from: d() * 6, ...(o.fuse ? { fuse: d() } : {}), ...o.extra },
      };
    });
  clips.set('random poses', {
    long: poses.length * DT,
    step: (i) =>
      me.on(() => {
        Object.assign(state, structuredClone(poses[i]));
        act.pose(state);
        if (i % 3 === 0) act.tick?.(DT, camera);
      }),
    start: () => {
      me.start('standing');
    },
  });
}

// The hero as his page runs him: the real moves, played by the little plays of his bench, then his idling and the poses he can hold.
function hero(me, plays) {
  const { X, fact, look } = me,
    scene = new T.Scene(),
    camera = view();
  if (!plays) throw new Error('nobody knows the plays any more: see heroPlays in PLACES');
  const h = me.on(() => X.build(me.card, { size: 1024, rays: 24, anisotropy: 4 })),
    { rig, skin } = h,
    place = me.on(() => X.makePlace()),
    moves = me.on(() => X.makeMoves(place)),
    acting = me.on(() => X.makeActing(rig)),
    props = me.on(() => X.makeProps(place)),
    sparks = me.on(() => X.makeSparks(false)),
    S = plays(moves, place),
    told = (me.told = []),
    palms = [rig.nodes.handR, rig.nodes.handL];
  scene.add(sparks.root, rig.nodes.root, props.root, ...h.under);
  sparks.watch(moves.events, camera);
  moves.events.on('*', (e) => told.push([e.type, { ...e }]));
  skin.root.traverse((o) => {
    if (o.isMesh) look(o, `mesh ${o.name} on ${o.parent.name}`);
  });
  for (const [k, r] of [
    ['props', props.root],
    ['sparks', sparks.root],
  ]) {
    let i = 0;
    r.traverse((o) => {
      if (o.isMesh || o.isPoints) look(o, `${k} ${i++}`);
    });
  }
  fact('DRESS how he is painted, step by step', me.card.end());
  fact('MODEL measures', plain(rig.REST));
  const none = {},
    calm = 'standing',
    eye = new T.Vector3();
  let playing = false,
    now = null;
  const go = (want, fake) =>
    me.on(() => {
      let m = moves.me;
      if (playing) {
        moves.tick(DT, want);
        m = moves.me;
        if (fake) m = { ...m, ...fake };
        acting.tick(m, DT);
        acting.pose(m);
        props.tick();
        const c = moves.camera;
        c.eye(eye);
        camera.position.copy(eye);
        camera.lookAt(c.x, c.y, c.z);
        camera.updateMatrixWorld();
      } else acting.idle(DT);
      h.floor = playing ? moves.me.groundY : 0;
      for (let i = 0; i < 2; i++) {
        const v = rig.hands[i].portal.push;
        v.value += ((playing && moves.me.fists[i].away ? 1 : 0) - v.value) * Math.min(1, DT * 12);
      }
      rig.cushion = max(0, acting.cushion - 0.3) * 1.4;
      h.tick(DT, camera);
      sparks.tick(DT, moves.me, palms, rig.nodes.body, playing);
    });
  me.clips = new Map([
    [calm, { long: 14 }],
    ...['sheet', 'sceneA', 'sceneB', 'sceneD'].map((k) => [`pose ${k}`, { long: 1.5, still: k }]),
    ...Object.entries(S).map(([k, o]) => [k, { long: o.b + 1.2, play: o }]),
  ]);
  me.start = (clip) => {
    me.rolls = dice(sumOf(clip) | 0);
    now = me.clips.get(clip);
    playing = !!now.play;
    me.on(() => {
      acting.still(now.still ?? null);
      moves.release.all();
      moves.reset();
      h.horn.reset();
    });
    props.root.visible = playing;
    if (!playing) return;
    const s = moves.stage.hero,
      f = now.play.from?.();
    if (f) {
      Object.assign(s, { x: f.x, z: f.z, y: f.y ?? 0, yaw: f.yaw });
      if (f.y) s.state = 'air';
    }
    for (let i = 0; i < 12; i++) go(none);
    if (f?.y) Object.assign(s, { y: f.y, vy: 0 });
  };
  me.step = (i) => {
    const t = i * DT;
    go(playing ? me.on(() => now.play.each(t)) : none, now.play?.fake?.(t));
  };
  Object.assign(me, {
    roots: [
      ['', rig.nodes.root],
      ['props', props.root],
      ['sparks', sparks.root],
      ...h.under.map((o, i) => [`shade under boot ${i}`, o]),
    ],
    fixed: new Set(Object.values(rig.nodes)),
    camera,
    extra: () => [
      ['what the moves say', Object.fromEntries(Object.entries(moves.me).filter(([, v]) => typeof v !== 'object'))],
      ['his paint', skin.paint.shared],
    ],
  });
}

// ---- one picture of a side: put(key, numbers, how many) for everything that moves, bent(key, mesh) for every surface
const buf = new Float64Array(1 << 16);
let n = 0;
const names = new WeakMap(),
  VALUES = ['opacity', 'roughness', 'metalness', 'emissiveIntensity', 'transmission', 'envMapIntensity', 'clearcoat'];
function pour(x, deep = 4, seen = null) {
  if (typeof x === 'number') buf[n++] = x;
  else if (typeof x === 'boolean') buf[n++] = +x;
  else if (typeof x === 'string') buf[n++] = sumOf(x);
  else if (!x || typeof x !== 'object' || deep <= 0) return;
  else if (Array.isArray(x)) for (const y of x) pour(y, deep - 1, seen);
  else if (ArrayBuffer.isView(x)) buf[n++] = sumOf(x);
  else if (x.isTexture) {
    const i = x.image;
    buf[n++] = wrote.has(i) ? wrote.get(i).value : i?.data?.length ? pictureSum(x) : 0;
  } else if (x.isObject3D || x.isMaterial || x.isBufferGeometry) return;
  else if (x.isVector3 || x.isEuler) {
    buf[n++] = x.x;
    buf[n++] = x.y;
    buf[n++] = x.z;
  } else if (x.isColor) {
    buf[n++] = x.r;
    buf[n++] = x.g;
    buf[n++] = x.b;
  } else if (x.elements) for (const y of x.elements) buf[n++] = y;
  else if (typeof x.toArray === 'function') pour(x.toArray(), 2);
  else if (!seen?.has(x)) {
    (seen ??= new Set()).add(x);
    for (const k in x) if (!SKIP.test(k)) pour(x[k], deep - 1, seen);
  }
}
const pictureSum = (t) => {
  let s = sums.get(t);
  if (!s || s.v !== t.version) sums.set(t, (s = { v: t.version, value: sumOf(t.image.data) }));
  return s.value;
};
function keyOf(o, top) {
  let k = names.get(o);
  if (!k) {
    const p = o.parent,
      like = p ? p.children.filter((c) => c.name === o.name && c.type === o.type) : [o];
    k = `${top ? `${top} ` : ''}${o.name || o.type}${like.length > 1 ? ` ${like.indexOf(o) + 1}` : ''}${p?.name && p.name !== top ? ` on ${p.name}` : ''}`;
    names.set(o, k);
  }
  return k;
}
function frame(me, put, bent) {
  for (const [top, root] of me.roots) {
    root.updateMatrixWorld(true);
    const walk = (o, seen) => {
      const on = seen && o.visible,
        key = keyOf(o, top);
      n = 0;
      buf[n++] = +on;
      if (on || me.fixed.has(o)) for (const x of o.matrixWorld.elements) buf[n++] = x;
      if (on && o.material) {
        if (Object.hasOwn(o, 'onBeforeRender')) {
          o.onBeforeRender(me.card, null, me.camera, o.geometry, o.material);
          for (const [, v] of me.card.tape.splice(0)) buf[n++] = NUM(v);
        }
        for (const m of [o.material].flat()) {
          for (const k of VALUES) if (typeof m[k] === 'number') buf[n++] = m[k];
          buf[n++] = +m.visible;
          if (m.color) pour(m.color);
          if (m.emissive) pour(m.emissive);
          if (m.uniforms) for (const k in m.uniforms) pour(m.uniforms[k].value);
        }
        const g = o.geometry;
        buf[n++] = g.drawRange.count === Infinity ? -1 : g.drawRange.count;
        buf[n++] = o.renderOrder;
        buf[n++] = +o.castShadow;
        for (const x of o.morphTargetInfluences ?? []) buf[n++] = x;
        if (o.isSkinnedMesh) {
          o.skeleton.update();
          for (const x of o.skeleton.boneMatrices) buf[n++] = x;
        }
      }
      put(key, buf, n);
      if (on && o.geometry && !o.isSkinnedMesh) bent(`${key}, its surface`, o);
      if (on || me.fixed.size) for (const c of o.children) walk(c, on);
    };
    walk(root, true);
  }
  for (const [k, x] of me.extra()) {
    n = 0;
    for (const y of Object.values(x ?? {})) pour(y && typeof y === 'object' && 'value' in y ? y.value : y);
    put(k, buf, n);
  }
  n = 0;
  for (const t of me.told) pour(t);
  put('what he asks of the effects', buf, n);
}
const ticks = (c) => round(c.long / DT);
const doing = (me, c, clip) => {
  (c.start ?? (() => me.start(clip)))();
  return c.step ?? me.step;
};

// ---- the fingerprint
const small = (x) => x.toString(36);
function take(me) {
  const still = {},
    motion = {};
  let count = 0,
    pics = 0;
  for (const [k, v] of me.facts)
    still[k] = small(sumOf(ArrayBuffer.isView(v) ? v : typeof v === 'string' ? v : JSON.stringify(v)));
  for (const [clip, c] of me.clips) {
    const by = new Map(),
      sum = (k) => {
        let s = by.get(k);
        if (!s) by.set(k, (s = new Sum()));
        return s;
      },
      step = doing(me, c, clip),
      many = ticks(c);
    me.told.length = 0;
    for (let i = 0; i < many; i++) {
      step(i);
      frame(
        me,
        (k, b, m) => {
          const s = sum(k);
          s.word(i);
          s.list(b, m);
          count += m;
        },
        (k, o) => {
          const s = sum(k);
          s.word(i);
          s.number(shapeOf(o));
        },
      );
      me.told.length = 0;
      pics++;
    }
    motion[clip] = Object.fromEntries([...by].map(([k, s]) => [k, small(s.value)]));
  }
  return {
    print: { still, motion },
    said: `${me.facts.size} facts, ${me.clips.size} clips, ${pics} pictures, ${(count / 1e6).toFixed(1)} million numbers`,
  };
}
const keysOf = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])];
const unlike = (a, b) =>
  keysOf(a.still, b.still).some((k) => a.still[k] !== b.still[k]) ||
  keysOf(a.motion, b.motion).some(
    (c) =>
      !a.motion[c] || !b.motion[c] || keysOf(a.motion[c], b.motion[c]).some((k) => a.motion[c][k] !== b.motion[c][k]),
  );

// ---- old beside new, number by number
const num = (x) => (typeof x === 'number' ? +x.toPrecision(7) : JSON.stringify(x)?.slice(0, 70)),
  step = (a, b) =>
    abs(a) > 1e13 || abs(b) > 1e13
      ? 'other contents (a checksum)'
      : num(a) === num(b)
        ? `${a} -> ${b}`
        : `${num(a)} -> ${num(b)}`,
  far = (d) => (d === Infinity ? 'no number on one side' : d > 1e13 ? 'not comparable' : `${d.toExponential(1)} apart`);
const apart = (x, y) => (x === y || (x !== x && y !== y) ? 0 : Number.isNaN(abs(x - y)) ? Infinity : abs(x - y));
function data(a, b, path = '') {
  // the first places where two plain things differ
  if (typeof a === 'number' && typeof b === 'number')
    return apart(a, b) > eps ? [`${path || 'value'} ${num(a)} -> ${num(b)}`] : [];
  if (typeof a !== typeof b || !a || !b || typeof a !== 'object')
    return a === b ? [] : [`${path || 'value'} ${num(a) ?? 'nothing'} -> ${num(b) ?? 'nothing'}`];
  if (Array.isArray(a) && a.length !== b.length) return [`${path || 'list'} has ${a.length} -> ${b.length}`];
  return keysOf(a, b)
    .flatMap((k) => data(a[k], b[k], path ? `${path}.${k}` : k))
    .slice(0, 4);
}
function numbers(a, b, m = a.length, m2 = b.length, word = (i) => `number ${i}`) {
  if (m !== m2) return `${m} numbers -> ${m2}`;
  let d = 0,
    at = 0,
    many = 0;
  for (let i = 0; i < m; i++) {
    const e = apart(a[i], b[i]);
    if (e > eps) many++;
    if (e > d) ((d = e), (at = i));
  }
  return d > eps ? { d, text: `${many} of ${m} numbers differ, ${word(at)}: ${step(a[at], b[at])}, ${far(d)}` } : null;
}
// In the list of a joint or a mesh: is he seen, his matrix in the world, then what his material says.
const ofJoint = (i) =>
  i === 0 ? 'visible' : i < 13 ? 'how it is turned' : i < 16 ? `its place, ${EDGES[i - 13]}` : `value ${i}`;
function text(a, b) {
  const x = a.split('\n'),
    y = b.split('\n'),
    i = x.findIndex((l, k) => l !== y[k]),
    l = i < 0 ? x.length : i,
    p = x[l] ?? '',
    r = y[l] ?? '';
  let c = 0;
  while (c < p.length && p[c] === r[c]) c++;
  return `line ${l + 1}: ...${p.slice(max(0, c - 30), c + 50)}... -> ...${r.slice(max(0, c - 30), c + 50)}...`;
}
function steps(a, b) {
  if (a.length !== b.length) return `${a.length} steps -> ${b.length}`;
  const l = a.flatMap((x, i) => (x[0] === b[i][0] && x[1] === b[i][1] ? [] : [i]));
  return l.length
    ? `${l.length} of ${a.length} steps differ, first step ${l[0]}, ${a[l[0]][0] === b[l[0]][0] ? `${a[l[0]][0]}: other corners or numbers` : `${a[l[0]][0]} -> ${b[l[0]][0]}`}`
    : null;
}
function beside(a, b) {
  const differs = [],
    dress = [],
    moved = new Map();
  for (const k of new Set([...a.facts.keys(), ...b.facts.keys()])) {
    const x = a.facts.get(k),
      y = b.facts.get(k);
    let what = null;
    if (Array.isArray(x) && Array.isArray(y) && /step by step/.test(k)) what = steps(x, y);
    else if (x === undefined) what = 'is new';
    else if (y === undefined) what = 'is gone';
    else if (ArrayBuffer.isView(x) && ArrayBuffer.isView(y))
      what = numbers(x, y)?.text ?? (typeof numbers(x, y) === 'string' ? numbers(x, y) : null);
    else if (typeof x === 'string') what = x === y ? null : text(x, y);
    else what = data(x, y).join(', ') || null;
    if (what) (k.startsWith('DRESS') ? dress : differs).push(`${k.replace(' ', '  ')}: ${what}`);
  }
  for (const [clip, c] of a.clips) {
    const z = b.clips.get(clip);
    if (!z) continue;
    const sa = doing(a, c, clip),
      sb = doing(b, z, clip),
      many = Math.min(ticks(c), ticks(z));
    a.told.length = b.told.length = 0;
    for (let i = 0; i < many; i++) {
      const A = new Map(),
        B = new Map(),
        hold = (m) => [(k, l, q) => m.set(k, l.slice(0, q)), (k, o) => m.set(k, { sum: shapeOf(o), o })];
      sa(i);
      frame(a, ...hold(A));
      sb(i);
      frame(b, ...hold(B));
      for (const k of new Set([...A.keys(), ...B.keys()])) {
        const x = A.get(k),
          y = B.get(k);
        let r = null;
        if (!x || !y) r = { d: Infinity, text: x ? 'is gone' : 'is new' };
        else if (x.o) {
          if (x.sum !== y.sum) {
            const p = corners(x.o),
              s = corners(y.o);
            if (p.length !== s.length) r = { d: Infinity, text: 'other lists of corners' };
            else
              p.forEach(([name_, l, m], j) => {
                const e = numbers(l.array ?? l.data.array, s[j][1].array ?? s[j][1].data.array, m, s[j][2]),
                  f = typeof e === 'string' ? { d: Infinity, text: e } : e;
                if (f && !(r?.d >= f.d)) r = { d: f.d, text: `${name_}: ${f.text}` };
              });
          }
        } else {
          r = numbers(x, y, x.length, y.length, /^(his|what) /.test(k) ? undefined : ofJoint);
          if (typeof r === 'string') r = { d: Infinity, text: r };
        }
        if (!r) continue;
        const f = moved.get(k);
        if (!f)
          moved.set(k, {
            first: `${clip}${clip === 'random poses' ? ` ${i}` : ` ${(i * DT).toFixed(2)} s`}`,
            text: r.text,
            d: r.d,
            clips: new Set([clip]),
          });
        else {
          f.clips.add(clip);
          f.d = max(f.d, r.d);
        }
      }
      a.told.length = b.told.length = 0;
    }
  }
  // A joint takes along everything that hangs on it. What went first is told first.
  const l = [...moved];
  for (const [k, f] of l.slice(0, 8))
    differs.push(
      `MOTION ${k}: first in ${f.first}, ${f.text}${f.d > 1e13 ? '' : `; at most ${f.d.toExponential(1)}`}${f.clips.size > 1 ? `; in ${f.clips.size} of ${a.clips.size} clips` : ''}`,
    );
  if (l.length > 8) differs.push(`MOTION and ${l.length - 8} more`);
  const brief = (l, most, what) =>
      l.length > most ? [...l.slice(0, most), `${what}  and ${l.length - most} more`] : l,
    sorts = ['MODEL', 'MOTION'].flatMap((w) =>
      brief(
        differs.filter((x) => x.startsWith(w)),
        9,
        w,
      ),
    );
  return {
    differs: sorts,
    dress: brief(
      dress.sort((x, y) => /shader|step by step/.test(y) - /shader|step by step/.test(x)),
      8,
      'DRESS',
    ),
  };
}

try {
  if (!was) say(take(await raise(now)));
  else {
    let said = '',
      like = false;
    if (print) {
      const t = take(await raise(now));
      said = t.said;
      like = !unlike(print, t.print);
    }
    if (like) say({ differs: [], dress: [], said });
    else {
      const a = await fresh(was),
        b = await fresh(now),
        r = beside(a, b);
      if (print && !eps && !r.differs.length && !r.dress.length)
        r.differs.push(
          'the checksum differs, but played side by side nothing does: his code keeps something from one life to the next, or uses a clock',
        );
      say({ ...r, said: said || 'side by side' });
    }
  }
} catch (e) {
  node.stderr.write(
    `Error: ${e?.message ?? e} ${(e?.stack ?? '')
      .split('\n')
      .slice(1, 4)
      .map((l) => l.trim().replace(/file:\S*\//, ''))
      .join(' < ')}\n`,
    () => node.exit(1),
  );
}
// The same code once more from the beginning, not as it was left after the first play.
async function fresh(file) {
  return raise(`${file}?again`);
}
