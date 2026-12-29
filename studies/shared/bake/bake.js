// Paints every map of a toy on the graphics card while the page loads, from the formulas of its skin/fields.js.
//   sky     how open each spot lies (a) and which way the open air is (rgb), from 64 directions
//   color   colour, and in a how much clear lacquer lies on it
//   normal  relief, and in a how dull that lacquer is
//   orm     r what it is made of, g roughness, b metal, a how open the spot lies
//   brush   which way the metal was brushed (rg) and how strongly (b)
//   relief  heights, only used on the way and by the map viewer
// That is how `whole: true` keeps them (the hero always). Otherwise the same is packed tight, 17 MB instead of 38 at size 1024 (see bend() in programs.js, and PACKED in bullies-v2/skin/material.js):
//   color   as above        orm   as above        sky   which way the open air is, small
//   normal  relief (rg; b follows from them), how dull the lacquer is (b), and in a on metal how strongly it was brushed, on paint how far inside a chip (WORN in enamel.js, -.30 to .27)
//   const { warm, baking, bakeMaps } = makeBaker({ FIELDS, KINDS, SCARS })      what a skin/fields.js says
//   bakeMaps(renderer, toys, o)   all at once        baking(renderer, toys, o)   the same as a generator: it stops every few milliseconds of work, with the renderer as it was
//   warm(renderer, whole)   optional, long before: the card makes the programs while the page does something else
// The programs for this are made once per renderer and kept. The sheets needed only on the way are kept too, for the next one, and let go 4 s after the last (freeBake(renderer) does it at once).
import * as T from 'three';
import { makePrograms } from './programs.js';
import { EYE, makeSun } from './sun.js';
const { max, min, abs, sqrt, sin, cos } = Math;
const LINGER = 4000, // ms the sheets wait for the next toy
  BIT = 4; // ms of sky before the page may have its turn
const halfOf = (size) => min(1536, size * 0.75);
const target = (size, o = {}) =>
  new T.WebGLRenderTarget(size, size, {
    depthBuffer: false,
    generateMipmaps: false,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    ...o,
  });

// ---- sheets needed on the way. Two that are painted at the same time get two sets.
function makeSheets(size) {
  const half = halfOf(size),
    depth = new T.DepthTexture(EYE, EYE, T.UnsignedIntType),
    soft = { type: T.HalfFloatType },
    dots = { minFilter: T.NearestFilter, magFilter: T.NearestFilter };
  depth.minFilter = depth.magFilter = T.NearestFilter;
  const s = {
    size,
    busy: false,
    depth,
    eye: target(EYE, { depthBuffer: true, depthTexture: depth }),
    sky0: target(half, soft),
    sky1: target(half, soft),
    maskHalf: target(half),
    mask: target(size),
    hops: [half, half, size, size].map((n) => target(n, dots)),
    raw: target(size, { count: 4, ...dots }),
    raw2: target(size, { count: 2 }),
    high: target(size, soft),
  };
  s.raw.textures[0].type = s.raw.textures[2].type = T.HalfFloatType;
  s.free = () =>
    [s.eye, depth, s.sky0, s.sky1, s.maskHalf, s.mask, ...s.hops, s.raw, s.raw2, s.high].forEach((x) => x.dispose());
  return s;
}
// ---- the programs and sheets of each renderer
const kits = new WeakMap();
function kitOf(renderer) {
  const known = kits.get(renderer);
  if (known) return known;
  const kit = { ...makePrograms(), sun: null, sheets: [], timer: 0 };
  kits.set(renderer, kit);
  renderer.domElement.addEventListener(
    'webglcontextrestored',
    () => {
      clearTimeout(kit.timer);
      kits.delete(renderer);
    },
    { once: true },
  );
  return kit;
}
function sheetsFor(renderer, kit, size) {
  clearTimeout(kit.timer);
  let sheets = kit.sheets.find((s) => !s.busy && s.size === size);
  if (!sheets) {
    freeBake(renderer);
    kit.sheets.push((sheets = makeSheets(size)));
  }
  sheets.busy = true;
  return sheets;
}
export function freeBake(renderer) {
  const kit = kits.get(renderer);
  if (!kit) return;
  clearTimeout(kit.timer);
  kit.timer = 0;
  kit.sheets = kit.sheets.filter((s) => s.busy || s.free());
}

// `sky`: a sheet from skySheet(size) to paint the open sky on, if somebody has to know it before. It stays his: maps.dispose() leaves it alone.
// With `renderer` it is white from the start: all open.
export function skySheet(size, renderer) {
  const s = target(halfOf(size) / 2, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  if (!renderer) return s;
  const color = renderer.getClearColor(new T.Color()),
    alpha = renderer.getClearAlpha(),
    old = renderer.getRenderTarget(),
    gl = renderer.getContext();
  renderer.setClearColor(0xffffff, 1);
  renderer.setRenderTarget(s);
  renderer.clear();
  renderer.setRenderTarget(old);
  renderer.setClearColor(color, alpha);
  renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(s.texture).__webglTexture);
  gl.generateMipmap(gl.TEXTURE_2D);
  renderer.state.unbindTexture();
  return s;
}

// ---- the renderer as painting needs it, and as it was
function makeTurns(renderer) {
  let old = null;
  const turns = {
    enter() {
      old = {
        target: renderer.getRenderTarget(),
        color: renderer.getClearColor(new T.Color()),
        alpha: renderer.getClearAlpha(),
        tone: renderer.toneMapping,
        shadow: renderer.shadowMap.autoUpdate,
        clear: renderer.autoClear,
      };
      renderer.toneMapping = T.NoToneMapping;
      renderer.shadowMap.autoUpdate = false;
      renderer.autoClear = false;
      renderer.setClearColor(0, 0);
    },
    leave() {
      renderer.shadowMap.autoUpdate = old.shadow;
      renderer.autoClear = old.clear;
      renderer.toneMapping = old.tone;
      renderer.setClearColor(old.color, old.alpha);
      renderer.setRenderTarget(old.target);
    },
    *rest() {
      turns.leave();
      yield;
      turns.enter();
    },
  };
  return turns;
}
// ---- the toys laid flat on their sheet, and a bare plane as large as the sheet
function makeTable(renderer, toys, kit) {
  const camera = new T.Camera(),
    scene = new T.Scene(),
    flat = new T.Scene(),
    plane = new T.Mesh(new T.PlaneGeometry(2, 2));
  plane.frustumCulled = false;
  flat.add(plane);
  const meshes = toys.map((t) => {
    const m = new T.Mesh(t.geometry);
    m.matrixAutoUpdate = false;
    m.matrix.copy(t.rest);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  scene.updateMatrixWorld(true);
  // Skin that stretches is painted as it lies. If three.js saw its other shapes, it would make every program a second time for them.
  const shapes = toys.map((t) => t.geometry.morphAttributes),
    still = shapes.map(() => ({}));
  // Its ball is measured now, around all its shapes: three.js would do it while painting, and keep one around this single shape for ever.
  for (const { geometry: g } of toys) if (!g.boundingSphere) g.computeBoundingSphere();
  const hold = (list) => toys.forEach((t, i) => (t.geometry.morphAttributes = list[i]));
  const table = {
    meshes,
    // `only`: which of the toys are painted
    paint(to, material, { clear = true, only = () => true } = {}) {
      meshes.forEach((m, i) => {
        m.material = material;
        m.visible = only(toys[i]);
      });
      renderer.setRenderTarget(to);
      if (clear) renderer.clear();
      hold(still);
      renderer.render(scene, camera);
      hold(shapes);
    },
    screen(to, material) {
      plane.material = material;
      renderer.setRenderTarget(to);
      renderer.clear();
      renderer.render(flat, camera);
    },
    // From every spot the way to the nearest piece. `a`, `b`: two sheets to work on; one of them is the answer
    nearest(mask, a, b) {
      const { jump } = kit;
      for (const hop of [0, 32, 16, 8, 4, 2, 1]) {
        jump.uniforms.t.value = hop ? a.texture : mask.texture;
        jump.uniforms.hop.value = hop;
        table.screen(b, jump);
        [a, b] = [b, a];
      }
      return a;
    },
    fill(to, from, near) {
      const m = kit.spread(from.length);
      m.uniforms.t.value = [...from, near.texture];
      table.screen(to, m);
      return to;
    },
    // The first pictures of `from` as they are kept: filled up to the borders, with mip levels
    finish(from, near, anisotropy, looks) {
      const end = target(from.width, {
        count: looks.length,
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
      });
      end.textures.forEach((x, i) => {
        x.anisotropy = anisotropy;
        x.colorSpace = looks[i].space ?? T.NoColorSpace;
        x.type = looks[i].type ?? T.UnsignedByteType;
      });
      return table.fill(end, from.textures.slice(0, looks.length), near);
    },
    dispose: () => plane.geometry.dispose(),
  };
  return table;
}

// ---- 1. the open sky, seen from every spot
const see = new T.OrthographicCamera(-4.2, 4.2, 4.2, -4.2, 0.1, 20);
function lookAlong(dir, { center, radius }) {
  see.left = see.bottom = -radius;
  see.right = see.top = radius;
  see.far = radius * 2.2;
  see.updateProjectionMatrix();
  see.position.copy(center).addScaledVector(dir, radius * 1.1);
  const steep = abs(dir.y) > 0.9;
  see.up.set(steep ? 1 : 0, steep ? 0 : 1, 0);
  see.lookAt(center);
  see.updateMatrixWorld();
}
function* sunlight({ renderer, toys, kit, sheets, table, turns, rays }) {
  const groups = [...new Set(toys.map((t) => t.group))];
  renderer.setRenderTarget(sheets.sky0);
  renderer.clear();
  const balls = groups.map((g) => {
    const box = new T.Box3();
    table.meshes.forEach((m, i) => toys[i].group === g && box.expandByObject(m));
    return box.getBoundingSphere(new T.Sphere());
  });
  const sun = (kit.sun ??= makeSun(renderer.getContext())),
    all = sun.load(toys, groups),
    dir = new T.Vector3(),
    toSheet = new T.Matrix4(),
    work = new T.Matrix4();
  let began = performance.now();
  sun.start(renderer, sheets, all);
  for (let i = 0; i < rays; i++) {
    if (performance.now() - began > BIT) {
      sun.stop(renderer);
      yield* turns.rest();
      began = performance.now();
      sun.start(renderer, sheets, all);
    }
    const y = 1 - (2 * i + 1) / rays,
      r = sqrt(max(0, 1 - y * y)),
      a = i * 2.399963;
    dir.set(cos(a) * r, y, sin(a) * r);
    for (let n = 0; n < groups.length; n++) {
      lookAlong(dir, balls[n]);
      toSheet.multiplyMatrices(see.projectionMatrix, see.matrixWorldInverse);
      sun.dark(see.projectionMatrix, all.list[n], see.matrixWorldInverse, work);
      sun.light(toSheet, dir, 4 / rays, all.list[n]);
    }
  }
  sun.stop(renderer);
  sun.drop(all);
  yield* turns.rest();
}
// -> { open: the sky as it is kept whole, near: the way to the nearest piece on the large sheet }
function* openSky(job) {
  yield* sunlight(job);
  const { kit, sheets, table, anisotropy } = job,
    { sky0, sky1, maskHalf, mask, hops } = sheets,
    { calm } = kit;
  table.paint(maskHalf, kit.mask);
  table.paint(mask, kit.mask);
  calm.uniforms.m.value = maskHalf.texture;
  for (const [from, to] of [
    [sky0, sky1],
    [sky1, sky0],
  ]) {
    calm.uniforms.t.value = from.texture;
    table.screen(to, calm);
  }
  const nearHalf = table.nearest(maskHalf, hops[0], hops[1]),
    near = table.nearest(mask, hops[2], hops[3]),
    open = table.finish(sky0, nearHalf, anisotropy, [{ type: T.HalfFloatType }]);
  yield* job.turns.rest();
  return { open, near };
}

// ---- 2. the paint
const setAll = (material, values) => {
  for (const k in values) material.uniforms[k].value = values[k];
};
function* paint({ look, kit, sheets, table, turns, scars, wear, whole, anisotropy }, { open, near }) {
  const { raw } = sheets,
    coat = kit.coat(look),
    four = (f) =>
      Array.from({ length: look.SCARS }, (_, i) => new T.Vector4(...(scars[i] ? f(scars[i]) : [0, 0, 0, -9])));
  setAll(coat, {
    sA: four((s) => [...s.a, s.node]),
    sB: four((s) => [...s.b, s.w]),
    sC: four((s) => [...s.m, s.power]),
    sD: four((s) => [s.kind, s.seed, 0, 0]),
    sN: scars.length,
    uWear: wear,
    tSky: open.texture,
  });
  table.paint(raw, coat);
  yield* turns.rest();
  const looks = [{ space: T.SRGBColorSpace }, {}];
  if (whole) looks.push({ type: T.HalfFloatType });
  return table.finish(raw, near, anisotropy, looks);
}
// The open sky, packed: only its direction, small. How open it is lies in orm.
function packSky({ kit, table, size, sky: given, anisotropy }, open) {
  const sky = given ?? skySheet(size);
  sky.texture.anisotropy = anisotropy;
  kit.small.uniforms.t.value = open.texture;
  table.screen(sky, kit.small);
  open.dispose();
  return sky;
}

// ---- 3. relief into a normal map, in the very frame three.js will read it with
function relief({ kit, sheets, table, size, whole, anisotropy }, high, near) {
  const { bend } = kit,
    { raw, raw2 } = sheets;
  setAll(bend, { h: high, c: raw.textures[3], px: 1 / size, pack: whole ? 0 : 1 });
  if (whole) table.paint(raw2, bend);
  else {
    table.paint(raw2, bend, { only: (t) => !t.metal });
    bend.uniforms.pack.value = 2;
    table.paint(raw2, bend, { clear: false, only: (t) => !!t.metal });
  }
  return table.finish(raw2, near, anisotropy, whole ? [{}, {}] : [{}]);
}
// Every program that painting asks for
const programsOf = (kit, look, whole) => [
  ...[kit.mask, kit.jump, kit.calm, kit.coat(look), kit.bend, kit.spread(1), kit.spread(2)],
  whole ? kit.spread(3) : kit.small,
];
// Gives all of them to the card, which makes them while the page goes on. -> ask(): what has to be known of each before its first use.
// The answer waits for everything the card was given before, so the time to ask is before the next large lot of work goes there.
function warm(look, renderer, whole = false) {
  const kit = kitOf(renderer),
    turns = makeTurns(renderer),
    scene = new T.Scene(),
    plane = new T.PlaneGeometry(2, 2),
    dot = target(1),
    all = programsOf(kit, look, whole);
  for (const m of all) scene.add(new T.Mesh(plane, m));
  kit.sun ??= makeSun(renderer.getContext());
  turns.enter();
  renderer.setRenderTarget(dot); // a program for a sheet is another one than for the screen
  renderer.compile(scene, new T.Camera());
  turns.leave();
  dot.dispose();
  return () => {
    kit.sun.ask();
    renderer.capabilities.getMaxAnisotropy();
    for (const m of all) {
      const program = renderer.properties.get(m).currentProgram;
      program?.getUniforms();
      program?.getAttributes();
    }
  };
}
// The programs outlive this toy: they must not hold on to his pictures.
function letGo({ kit, look, whole }) {
  for (const m of programsOf(kit, look, whole))
    for (const u of Object.values(m.uniforms)) {
      if (Array.isArray(u.value)) u.value = [];
      else if (u.value?.isTexture) u.value = null;
    }
}
function mapsOf({ size, texels, whole, sky: given }, { done, last, high, sky }) {
  const px = size * size * (4 / 3),
    half = halfOf(size),
    targets = [done, last, sky];
  return {
    color: done.textures[0],
    orm: done.textures[1],
    relief: whole ? high : null,
    normal: last.textures[0],
    brush: last.textures[1] ?? null,
    sky: sky.texture,
    whole,
    size,
    texels,
    bytes: whole ? px * (4 * 4 + 8) + half * half * (4 / 3) * 8 : px * 4 * 3 + ((half * half) / 3) * 4,
    targets,
    dispose() {
      targets.forEach((t) => t !== given && t.dispose());
    },
  };
}

// `toys`: [{ geometry (uv, position, normal, kind, node, edge, axisdir?), rest: Matrix4, group, metal }]. Things of one group shade each other.
function* bakeWith(
  look,
  renderer,
  toys,
  { size = 2048, texels, scars = [], wear = 1, rays = 64, anisotropy = 8, whole = false, sky: given },
) {
  const kit = kitOf(renderer),
    sheets = sheetsFor(renderer, kit, size),
    turns = makeTurns(renderer);
  turns.enter();
  const table = makeTable(renderer, toys, kit),
    job = { look, renderer, toys, kit, sheets, turns, table };
  Object.assign(job, { size, texels, scars, wear, rays, anisotropy, whole, sky: given });
  const { open, near } = yield* openSky(job),
    done = yield* paint(job, { open, near }),
    high = whole ? done.textures[2] : table.fill(sheets.high, [sheets.raw.textures[2]], near).texture,
    sky = whole ? open : packSky(job, open),
    last = relief(job, high, near);
  table.dispose();
  letGo(job);
  turns.leave();
  sheets.busy = false;
  clearTimeout(kit.timer);
  kit.timer = setTimeout(() => freeBake(renderer), LINGER);
  return mapsOf(job, { done, last, high, sky });
}
export function makeBaker(look) {
  const baking = (renderer, toys, options) => bakeWith(look, renderer, toys, options);
  return {
    warm: (renderer, whole) => warm(look, renderer, whole),
    baking,
    bakeMaps(renderer, toys, options) {
      const work = baking(renderer, toys, options);
      for (;;) {
        const { done, value } = work.next();
        if (done) return value;
      }
    },
  };
}
