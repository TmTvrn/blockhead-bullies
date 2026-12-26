// node studies/crew/tools/check.mjs <name...|all>   plays a bully without a browser and says what is broken. FAIL = must be fixed, warn = look at it.
//   all = every folder of cast/ with a model.js. The originals of saw, bomb and walker work by path (../bullies-v2/saw): they are the measure, their missing contract pieces are only named.
//   A folder may also be given as a path (its model.js and acting.js are read). VERBOSE=1 prints every find, not only the worst of each kind. LIMIT=30 gives up after 30 seconds instead of 120.
// Lengths are rig units (1 = .43 m). Every line names the clip of REEL and its second: `MOMENTS=2.6,2.65 ROUGH=1 node sheet.cjs <name> /some/where.jpg` shows seconds of the first clip.
//   FAIL: contract pieces, over budget (the most that is ever drawn at once: hidden joints and empty pools are free), more than .06 under the floor (only slime, drops, stones and the like of his own meshes just warn),
//         numbers that are not finite, unknown effects, a required clip that looks like standing still, a clip that leaves joints out of place for the next pose,
//         springs, tubes and pools that explode at steps of 0 to 0.1 s, anything thrown, two minutes without an end.
//         Something is meant to dig in? CARD.digs = ['ram ring'] lists such parts by name; then it only warns.
//   warn: .03 to .06 under the floor, soles that slide, parts that jump in one picture, metal scaled by more than 6 %, floating, reach over 3.4 m, not 4 to 9 units tall.
//         Only CARD.giant = true allows more height, reach and triangles.
//   Not judged: 'held', 'thrown' and 'edge' (the game carries him there), jumps on the first picture of a clip or a blow, the way back to idle after Disarmed, Surrender, Helps and Knocked out
//         (in the game there is none), slides of a snake and in the first .15 s of a move.
//         With numbers that are not finite it says which line of his took the root of a negative number. One bad picture that stays in his springs for ever is a warn.
// To see: how full a liquid is, who hangs in the air, what cuts through what, whether it is funny. Look at pictures for that.
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const { abs, max, min, hypot, round } = Math,
  CREW = fileURLToPath(new URL('..', import.meta.url)),
  game = join(CREW, '../../game'),
  THREE_OLD = ['saw', 'bomb', 'walker'];
const TRIANGLES = 25000,
  GIANT = 40000,
  OLD = { saw: 25000, bomb: 25000, walker: 40000 },
  DRAWS = 45,
  FLOOR = 0.03,
  DEEP = 0.06,
  TOUCH = 0.02,
  SLIDE = 0.18,
  JUMP = 0.6,
  SCALED = 0.06,
  LEFT = 0.6,
  ROUND = 3.4,
  FADE = 0.15,
  LOW = 3.9,
  HIGH = 9.1,
  FPS = 60;
const BLOWS = new Set(['strike', 'held', 'thrown', 'ouch', 'stun', 'die', 'buckle']); // a blow may land on its first frame
const folder = (name) => (/[\\/]/.test(name) ? resolve(name) : join(CREW, 'cast', name));
const f2 = (x) => x.toFixed(2),
  n0 = (x) => round(x).toLocaleString('en');

const asked = process.argv.slice(2),
  names = asked.includes('all')
    ? readdirSync(join(CREW, 'cast')).filter((n) => !n.startsWith('_') && existsSync(join(CREW, 'cast', n, 'model.js')))
    : asked;
if (!names.length) {
  console.log(asked.length ? 'nobody in cast/ yet' : 'node studies/crew/tools/check.mjs <name...|all>');
  process.exit(asked.length ? 0 : 1);
}
const noteTo = process.env.CREW_CHECK_NOTE; // set for the process that does the work: it writes down there which clip it is at
if (!noteTo) {
  // each in a process of his own: one that hangs or dies takes nobody with him
  let bad = 0;
  const box = mkdtempSync(join(tmpdir(), 'crew-check-')),
    note = join(box, 'at');
  for (const n of names) {
    writeFileSync(note, 'loading');
    const { status, error, signal } = spawnSync(process.execPath, [fileURLToPath(import.meta.url), n], {
      stdio: 'inherit',
      timeout: 1000 * (process.env.LIMIT ?? 120),
      killSignal: 'SIGKILL',
      env: { ...process.env, CREW_CHECK_NOTE: note },
    });
    if (error || signal)
      console.log(
        `${basename(n)}: FAIL  ${error?.code === 'ETIMEDOUT' ? `still running after ${process.env.LIMIT ?? 120} seconds: an endless loop?` : `died (${signal ?? error.message})`} Last seen at: ${readFileSync(note, 'utf8')}`,
      );
    bad += status !== 0;
  }
  rmSync(box, { recursive: true, force: true });
  if (names.length > 1) console.log(`\n${names.length - bad} of ${names.length} pass`);
  process.exit(bad ? 1 : 0);
}
const at = (where) => writeFileSync(noteTo, where);

// ---- what was found: one line for each kind of problem on each part, the worst, then the other clips that have it
let now = 'at rest',
  X = null,
  canvas;
const name = basename(folder(names[0])),
  dir = folder(names[0]),
  old = THREE_OLD.includes(name) && dir === join(CREW, '../bullies-v2', name),
  finds = new Map(),
  notes = [];
const say = (level, key, size, text) => {
  if (process.env.VERBOSE) key += finds.size;
  const f = finds.get(key);
  const clip = Object.keys(X?.REELS[name] ?? {}).find((c) => now.startsWith(c + ' '));
  if (!f) finds.set(key, { level, size, text, clips: new Set([clip]), clip });
  else {
    f.clips.add(clip);
    if (size > f.size) Object.assign(f, { level, size, text, clip });
  }
};
// Where the first number that is none came from: the roots, powers and arcs of his own files, asked for something they do not have (hop(p) ** 0.8 a hair before p = 0). Only while `sums.on`.
const sums = { on: false, poison: false, first: '', all: new Map() },
  origin = () => {
    const t = sums.first;
    sums.first = '';
    return t ? `. The first one: ${t}` : '';
  };
for (const n of ['pow', 'sqrt', 'acos', 'asin', 'log']) {
  const is = Math[n];
  Math[n] = (a, b) => {
    const x = is(a, b);
    if (x !== x && sums.on && Number.isFinite(a) && (b === undefined || Number.isFinite(b))) {
      const l = (
        new Error().stack
          .split('\n')
          .slice(2)
          .find((l) => !/__pow|x\.mjs/.test(l)) ?? ''
      ).match(/((?:cast|kit|bullies-v2|src)\/[^():]*:\d+)/)?.[1];
      if (l) {
        const t = `${l} takes ${n}(${[a, b]
          .filter((v) => v !== undefined)
          .map((v) => +v.toPrecision(2))
          .join(', ')})`;
        sums.first ||= t;
        if (!sums.all.has(t.split(' ')[0])) sums.all.set(t.split(' ')[0], `${now}: ${t}`);
      }
    }
    return x;
  };
}
const fail = (key, text, size = 0) => say('FAIL', key, size, /^(nan|tick)/.test(key) ? text + origin() : text),
  warn = (key, text, size = 0) => say('warn', key, size, text),
  contract = (text) => (old ? notes.push(text) : fail('contract ' + text, 'contract: ' + text));
const also = ({ clips, clip }) => {
  const l = [...clips].filter((c) => c && c !== clip);
  return l.length
    ? `; less of it in ${l.slice(0, 5).join(', ')}${l.length > 5 ? ` and ${l.length - 5} more` : ''}`
    : '';
};
function report(line = '') {
  // What goes through the floor or slides in one clip becomes one line.
  const sunk = Map.groupBy(
    [...finds].filter(([k]) => /^(floor|slide) /.test(k)),
    ([k, f]) => k.slice(0, 5) + f.level + f.clip,
  );
  for (const l of sunk.values())
    if (l.length > 1) {
      l.sort((a, b) => b[1].size - a[1].size);
      const [, f] = l[0];
      f.text += `. Also ${l
        .slice(1, 6)
        .map(([k, g]) => `${k.slice(6)} ${f2(g.size)}`)
        .join(', ')}${l.length > 6 ? ` and ${l.length - 6} more` : ''}`;
      for (const [k, g] of l.slice(1)) {
        g.clips.forEach((c) => f.clips.add(c));
        finds.delete(k);
      }
    }
  const all = [...finds.values()].sort((a, b) => (a.level === 'FAIL' ? 0 : 1) - (b.level === 'FAIL' ? 0 : 1)),
    bad = all.filter((f) => f.level === 'FAIL').length;
  console.log(
    `${name}: ${bad ? 'FAIL' : 'PASS'}  ${[line, bad && `${bad} to fix`, all.length > bad && `${all.length - bad} to look at`].filter(Boolean).join(', ')}`,
  );
  for (const f of all) console.log(`  ${f.level}  ${f.text}${also(f)}`);
  if (notes.length) console.log(`  older than the crew's contract, not counted: ${notes.join('; ')}`);
  process.exit(bad ? 1 : 0);
}
// The game lifts or carries him there, so on the bench the floor is not where he thinks. The three old ones also leap, march and die that way.
const carried = (s) =>
  ['edge', 'held', 'thrown'].includes(s.phase) ||
  (old && (s.phase === 'die' || s.mode === 'leap' || s.extra?.act === 'march'));
const SOFT =
  /\b(slime|goo|acid|jet|stream|spray|lava|drop|blob|pour|splat|splash|puddle|pool|wave|drip|sand|grain|rubble|stone|rock|crumb)(s|es)?\b/i; // whole words, and only meshes of his own: painted metal is never soft
const spot = (e) =>
    (e?.stack ?? '')
      .split('\n')
      .slice(1)
      .map((l) => /at (?:new )?([\w.$]+) /.exec(l)?.[1])
      .filter(Boolean)
      .slice(0, 3)
      .join(' < '),
  why = (e) => `${e?.message ?? e}${spot(e) ? ` (in ${spot(e)})` : ''}`;

// ---- bundle him with the bench's own rig and reel. Pictures and canvases are stubs: nothing here looks at pixels.
if (!existsSync(join(dir, 'model.js'))) {
  fail('model', `no ${join(dir, 'model.js')} yet`);
  report();
}
const hasActing = existsSync(join(dir, 'acting.js')),
  { build } = createRequire(join(game, 'package.json'))('esbuild'),
  path = (p) => JSON.stringify(p),
  tmp = mkdtempSync(join(tmpdir(), 'crew-check-'));
const source = `export * as T from 'three'; export { rough, SCALE } from ${path(join(CREW, '../bullies-v2/rig.js'))}; export { METALS, KINDS } from ${path(join(CREW, '../bullies-v2/skin/fields.js'))}; export { REEL as REELS, player } from ${path(join(CREW, '../bullies-v2/reel.js'))}; export * as M from ${path(join(dir, 'model.js'))}; ${hasActing ? `export * as A from ${path(join(dir, 'acting.js'))};` : 'export const A = {};'}`;
try {
  const paint = new Proxy(function () {}, {
      get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : paint),
      apply: () => paint,
      set: () => true,
    }),
    node = () => ({
      style: {},
      width: 1,
      height: 1,
      getContext: () => paint,
      append() {},
      addEventListener() {},
      setAttribute() {},
    });
  globalThis.location ??= { search: '' };
  globalThis.matchMedia ??= () => ({ matches: false });
  globalThis.devicePixelRatio ??= 1;
  canvas = (on) =>
    on
      ? (globalThis.document = { createElement: node, createElementNS: node, body: node(), addEventListener() {} })
      : delete globalThis.document;
  const { outputFiles } = await build({
    stdin: { contents: source, resolveDir: CREW },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'neutral',
    mainFields: ['module', 'main'],
    target: 'es2022',
    supported: { 'exponent-operator': false },
    sourcemap: 'inline',
    outfile: join(tmp, 'x.mjs'),
    logLevel: 'silent',
    nodePaths: [join(game, 'node_modules')],
    plugins: [
      {
        name: 'no-pictures',
        setup(b) {
          b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
          b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
        },
      },
    ],
  });
  process.setSourceMapsEnabled?.(true);
  writeFileSync(join(tmp, 'x.mjs'), outputFiles[0].text);
  X = await import(pathToFileURL(join(tmp, 'x.mjs')));
} catch (e) {
  const l = e.errors?.[0];
  fail(
    'build',
    l ? `does not build: ${l.text} (${l.location?.file}:${l.location?.line})` : `throws while loading: ${why(e)}`,
  );
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
if (!X) report();
const { T, M, A, SCALE, METALS, KINDS } = X,
  CARD = A.CARD,
  REEL = old ? X.REELS[name] : A.REEL;
if (REEL) X.REELS[name] = REEL;

// ---- one bully, ready to play. `emit` only listens: names and numbers of the effects are checked too.
const EFFECTS = new Set(['slash', 'sparks', 'blast', 'puff', 'slam', 'clink', 'chips', 'oil', 'rocket']),
  LASTING = new Set(['swish', 'dash', 'grind', 'fuse', 'lamp', 'beam', 'steam', 'stars', 'rocket']),
  numbers = (o) =>
    Object.values(o ?? {})
      .flat()
      .filter((x) => typeof x === 'number');
function raise() {
  const model = M.makeModel();
  for (const p of model.parts)
    if (!p.mesh && KINDS.indexOf(p.kind) < 0) throw new Error(`part ${p.name}: unknown kind ${p.kind}`);
  const rig = X.rough(name, model.nodes, model.parts),
    me = Object.assign({}, model, rig);
  me.live ??= {};
  me.fx = {
    emit(n, o) {
      if (!EFFECTS.has(n)) fail('fx ' + n, `${now}: asks for an effect that does not exist: ${n}`);
      if (!sums.poison && !numbers(o).every(Number.isFinite))
        fail('fxnan ' + n, `${now}: effect ${n} gets a number that is not finite`);
    },
    attach: () => ({ free() {}, turn: () => 0 }),
  };
  const solid = new Set(
      model.parts
        .filter((p) => !p.mesh && !['ink', 'dark'].includes(p.kind))
        .map((p, i) => rig.meshes[model.parts.indexOf(p)]),
    ),
    rest = new Map();
  rig.root.traverse((o) => rest.set(o, o.scale.clone()));
  const painted = new Map(model.parts.flatMap((p, i) => (p.mesh ? [] : [[rig.meshes[i], i]]))),
    act = A.makeActing?.(me),
    loose = [];
  rig.root.traverse((o) => {
    if (o.isMesh && !o.isSkinnedMesh && !painted.has(o) && o.geometry?.attributes.position) loose.push(o);
  });
  return { me, solid, rest, act, painted, loose };
}
const fresh = () => ({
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
  }),
  camera = new T.PerspectiveCamera(24, 1, 0.05, 100);
camera.position.set(3.4, 1.8, 6.1);
camera.lookAt(0, 1, 0);
camera.updateMatrixWorld();

// ---- contract
const size3 = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
sums.on = true;
let him;
try {
  him = raise();
} catch (e) {
  if (/document/.test(e.message))
    try {
      canvas(true);
      canvas = () => {};
      him = raise();
    } catch {}
  if (!him) {
    fail('make', `makeModel or makeActing throws: ${why(e)}`);
    report();
  }
}
let twin = null;
{
  const node = globalThis.process;
  canvas(true);
  globalThis.process = undefined;
  try {
    twin = raise();
  } catch {}
  globalThis.process = node;
  canvas(false);
} // once more as if in a page: some weld their joints into one skinned mesh there. That one is counted, not looked at
const { me } = him,
  joint = (n) => me.joints[n],
  clips = Object.entries(REEL ?? {});
if (!hasActing) fail('acting', 'no acting.js yet');
else if (!A.makeActing) contract('acting.js does not export makeActing');
if (!CARD) contract('no CARD');
else {
  for (const k of ['name', 'line', 'weapon', 'tool', 'helps'])
    if (typeof CARD[k] !== 'string' || !CARD[k].trim()) contract(`CARD.${k} is missing`);
  if (!size3(CARD.size) || min(...CARD.size) <= 0) contract('CARD.size must be [half width, height, far] in metres');
}
if (!me.face?.express) contract('makeModel() returns no face');
if (!Array.isArray(me.mounts) || !me.mounts.length) contract('no mounts');
if (!me.core) contract('no core');
for (const [what, m] of [
  ...(Array.isArray(me.mounts) ? me.mounts : []).map((m, i) => [`mounts[${i}]`, m]),
  ...(me.core ? [['core', me.core]] : []),
])
  if (!joint(m.node)) contract(`${what}: there is no node ${m.node}`);
  else if (!size3(m.at) || !(m.r > 0)) contract(`${what} needs at: [x, y, z] and r`);
for (const s of me.sockets ?? [])
  if (!joint(s.node)) fail('socket ' + s.node, `sockets: there is no node ${s.node} for ${s.fx}`);
  else if (!LASTING.has(s.fx)) fail('socket ' + s.fx, `sockets: there is no lasting effect ${s.fx}`);
const steps = (l) => l.map(([phase, , o = {}]) => ({ phase, act: o.extra?.act, move: o.move })),
  has = (test) => clips.some(([n, l]) => test(n, steps(l)));
if (!REEL) contract('no REEL');
else {
  for (const [n, l] of clips)
    if (!Array.isArray(l) || !l.length || l.some((s) => typeof s[0] !== 'string' || !(s[1] > 0)))
      fail('reel ' + n, `REEL: ${n} is not a list of [phase, seconds, {...}]`);
  for (const [what, test] of [
    ['Walk (a clip with move)', (n, s) => s.some((x) => x.phase === 'idle' && x.move > 0)],
    ['Fidget', (n) => /fidget/i.test(n)],
    [
      'for a second attack or trick',
      (n, s) =>
        n !== clips[0][0] &&
        s.some(
          (x) =>
            ['wind', 'strike'].includes(x.phase) ||
            (x.phase === 'act' && !['disarmed', 'surrender', 'helps'].includes(x.act)),
        ),
    ],
    ['Laugh', (n, s) => /laugh/i.test(n) || s.some((x) => x.phase === 'laugh')],
    ['Gasp or Panic', (n) => /gasp|panic/i.test(n)],
    ['Punched', (n, s) => s.some((x) => x.phase === 'ouch')],
    ['Dizzy', (n, s) => s.some((x) => x.phase === 'stun')],
    ['Disarmed', (n, s) => s.some((x) => x.act === 'disarmed')],
    ['Surrender', (n, s) => s.some((x) => x.act === 'surrender')],
    ['Helps', (n, s) => s.some((x) => x.act === 'helps')],
    ['Knocked out', (n, s) => s.some((x) => x.phase === 'die')],
  ])
    if (!has(test)) contract(`no clip ${what}`);
  if (!old && clips.length && !clips[0][1].some?.(([p]) => p === 'strike'))
    warn('first', `REEL: the first clip, ${clips[0][0]}, has no strike. It should be the main attack`);
}

// ---- budget: what is drawn at once, counted the way rig.js dress() will draw him: painted parts of a joint in one mesh, bare metal in another
const shown = (o) => {
    for (; o; o = o.parent) if (!o.visible) return false;
    return true;
  },
  corners = (g) => min(g.drawRange.count, g.index?.count ?? g.attributes.position.count),
  kindOf = me.parts.map((p) => METALS.has(p.kind));
const cost = me.parts.map((p) => {
  // triangles of a painted part
  if (p.mesh) return 0;
  const g = p.geometry,
    P = g.attributes.position,
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  let t = 0;
  if (!g.index) {
    fail('index ' + p.name, `part ${p.name} on ${p.node} has no index: dress() cannot unfold it`);
    return P.count / 3;
  }
  const I = g.index.array;
  for (let k = 0; k < I.length; k += 3) {
    if (p.covered && [I[k], I[k + 1], I[k + 2]].every((v) => p.covered(P.getX(v), P.getY(v), P.getZ(v)))) continue;
    a.fromBufferAttribute(P, I[k]);
    b.fromBufferAttribute(P, I[k + 1]).sub(a);
    c.fromBufferAttribute(P, I[k + 2]).sub(a);
    if (b.cross(c).lengthSq() > 1e-16) t++;
  }
  return t;
});
function drawn(b) {
  // painted triangles and draws, those of his other meshes, and whether all paint is one skinned mesh
  const l = { t: 0, sets: new Set(), T: 0, D: 0, welded: false };
  (function walk(o) {
    if (!o.visible) return;
    const i = b.painted.get(o);
    if (i !== undefined) {
      l.t += cost[i];
      l.sets.add(me.parts[i].node + kindOf[i]);
    } else if (o.isSkinnedMesh) l.welded = true;
    else if ((o.isMesh || o.isLine || o.isPoints || o.isSprite) && o.geometry) {
      const n = o.isInstancedMesh ? o.count : 1,
        m = [o.material].flat().filter((m) => m?.visible !== false).length;
      if (n && m && corners(o.geometry)) {
        if (o.isMesh) l.T += (n * corners(o.geometry)) / 3;
        l.D += Array.isArray(o.material) ? max(1, o.geometry.groups.length) : 1;
      }
    }
    for (const c of o.children) walk(c);
  })(b.me.root);
  return l;
}
const most = { t: 0, d: 0, tAt: '', dAt: '' },
  page = twin && drawn(twin),
  bare = drawn(him),
  more = page ? { t: max(0, page.T - bare.T), d: max(0, page.D - bare.D) } : { t: 0, d: 0 }; // `more`: what he only makes in a page
const paint = page?.welded && {
  t: cost.reduce((a, c) => a + c, 0),
  d: new Set(kindOf.filter((_, i) => !me.parts[i].mesh)).size,
};
function weigh(b) {
  const l = drawn(b),
    t = round((paint ? paint.t : l.t) + l.T + more.t),
    d = (paint ? paint.d : l.sets.size) + l.D + more.d;
  if (t > most.t) Object.assign(most, { t, tAt: now });
  if (d > most.d) Object.assign(most, { d, dAt: now });
}

// ---- looking at a frame: every visible mesh, its lowest points, what touches the floor
const boxes = new WeakMap(),
  Mx = new T.Matrix4(),
  Mi = new T.Matrix4(),
  v = new T.Vector3();
function shape(g) {
  // its own box and its different corners; made again when a tube or a belt has moved
  const P = g.attributes.position;
  let b = boxes.get(g);
  if (b?.version === P.version) return b;
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9],
    seen = new Set(),
    pts = [];
  let bad = false;
  const live = b !== undefined; // a second look means it moves: no time for finding doubles
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i);
    if (!Number.isFinite(x + y + z)) {
      bad = true;
      continue;
    }
    if (!live) {
      const k = `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`;
      if (seen.has(k)) continue;
      seen.add(k);
    }
    pts.push(x, y, z);
    if (x < lo[0]) lo[0] = x;
    if (y < lo[1]) lo[1] = y;
    if (z < lo[2]) lo[2] = z;
    if (x > hi[0]) hi[0] = x;
    if (y > hi[1]) hi[1] = y;
    if (z > hi[2]) hi[2] = z;
  }
  b = { version: P.version, lo, hi, pts, bad, live };
  boxes.set(g, b);
  return b;
}
const hidden = (m) =>
    !m || m.visible === false || (m.transparent && m.opacity < 0.02) || m.blending === T.AdditiveBlending,
  owner = (o) => {
    while (o && !me.joints[o.name]) o = o.parent;
    return o?.name ?? 'root';
  };
function look(root, f) {
  // f(mesh, its matrix in rig units, its shape, number of the instance)
  root.updateMatrixWorld(true);
  const inv = Mi.copy(root.matrixWorld).invert().clone();
  (function walk(o) {
    if (!o.visible) return;
    if (o.isSkinnedMesh) {
      // every so many corners, where their bones carry them
      const P = o.geometry.attributes.position,
        s = { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], pts: [], bad: false };
      for (let k = 0, n = Math.ceil(P.count / 3000); k < P.count; k += n) {
        o.getVertexPosition(k, v);
        v.toArray(s.pts, s.pts.length);
        ['x', 'y', 'z'].forEach((a, i) => {
          s.lo[i] = min(s.lo[i], v[a]);
          s.hi[i] = max(s.hi[i], v[a]);
        });
      }
      s.bad = !s.pts.every(Number.isFinite);
      f(o, new T.Matrix4().multiplyMatrices(inv, o.matrixWorld), s, 0);
    } else if (
      o.isMesh &&
      o.geometry?.attributes.position &&
      !hidden(Array.isArray(o.material) ? o.material[0] : o.material) &&
      o.geometry.drawRange.count
    ) {
      const s = shape(o.geometry),
        W = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      if (o.isInstancedMesh)
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, Mx);
          if (Mx.getMaxScaleOnAxis() > 0.01) f(o, Mx.premultiply(W), s, i);
        }
      else if (W.getMaxScaleOnAxis() > 0.01) f(o, W, s, 0);
    }
    for (const c of o.children) walk(c);
  })(root);
}
const reach = { r: 0, at: '', who: '' }; // the farthest he ever gets from his middle
function frame({ me: { root }, painted }, points, tall) {
  // `tall`: measure his height too, without bubbles and drops
  let low = 0,
    near = 9,
    wide = 0,
    high = 0,
    bad = '',
    out = '';
  const touch = new Map(),
    sunk = new Map();
  look(root, (o, W, s, i) => {
    const e = W.elements;
    if (s.bad || !e.every(Number.isFinite)) {
      bad ||= o.name || owner(o);
      return;
    }
    if (!s.pts.length) return; // lowest corner of its box first: most meshes are nowhere near the floor
    const at = (r, far) => {
      let y = e[12 + r];
      for (let k = 0; k < 3; k++) {
        const c = e[k * 4 + r];
        y += far > 0 ? max(c * s.lo[k], c * s.hi[k]) : min(c * s.lo[k], c * s.hi[k]);
      }
      return y;
    };
    const p = s.pts;
    if (tall && !o.isInstancedMesh && at(1, 1) > high)
      for (let k = 0; k < p.length; k += 3) high = max(high, e[1] * p[k] + e[5] * p[k + 1] + e[9] * p[k + 2] + e[13]);
    if (hypot(max(at(0, 1), -at(0, -1)), max(at(2, 1), -at(2, -1))) > max(wide, reach.r))
      for (let k = 0; k < p.length; k += 3) {
        const far = hypot(
          e[0] * p[k] + e[4] * p[k + 1] + e[8] * p[k + 2] + e[12],
          e[2] * p[k] + e[6] * p[k + 1] + e[10] * p[k + 2] + e[14],
        );
        if (far > wide) {
          wide = far;
          out = o.name || owner(o);
        }
      }
    near = min(near, at(1, -1));
    if (at(1, -1) > TOUCH) return;
    let least = 0;
    for (let k = 0; k < p.length; k += 3) {
      const y = e[1] * p[k] + e[5] * p[k + 1] + e[9] * p[k + 2] + e[13];
      if (y < least) least = y;
      if (points && y < TOUCH) {
        const n = owner(o);
        if (!touch.has(n)) touch.set(n, new Map());
        touch
          .get(n)
          .set(o.id * 1e8 + i * 1e5 + k / 3, [
            e[0] * p[k] + e[4] * p[k + 1] + e[8] * p[k + 2] + e[12],
            e[2] * p[k] + e[6] * p[k + 1] + e[10] * p[k + 2] + e[14],
          ]);
      }
    }
    low = min(low, least);
    if (least < -FLOOR) {
      const n = o.name || owner(o);
      if (!(sunk.get(n)?.y < least)) sunk.set(n, { y: least, soft: !painted.has(o) && SOFT.test(n) });
    }
  });
  return { low, near, wide, out, high, bad, sunk, touch };
}
// The middle of what hangs on each joint: that is what jumps, not the joint.
const middle = {};
me.root.updateMatrixWorld(true);
for (const n in me.joints) {
  const b = new T.Box3();
  let any = false;
  for (const c of me.joints[n].children)
    if (c.isMesh && !me.joints[c.name]) {
      const s = shape(c.geometry);
      if (s.pts.length) {
        c.updateMatrix();
        b.union(new T.Box3(new T.Vector3(...s.lo), new T.Vector3(...s.hi)).applyMatrix4(c.matrix));
        any = true;
      }
    }
  if (any) middle[n] = b.getCenter(new T.Vector3());
}
const places = (b) => {
  const inv = Mi.copy(b.me.root.matrixWorld).invert(),
    l = {};
  for (const n in middle) {
    const j = b.me.joints[n];
    l[n] =
      shown(j) && j.matrixWorld.getMaxScaleOnAxis() > 0.01 * SCALE
        ? v.copy(middle[n]).applyMatrix4(j.matrixWorld).applyMatrix4(inv).toArray()
        : null;
  }
  return l;
};
// Where every joint stands that shows something; null while nothing of it is to be seen.
const matrices = (b) => {
    b.me.root.updateMatrixWorld(true);
    return Object.fromEntries(
      Object.keys(middle).map((n) => {
        const j = b.me.joints[n];
        return [
          n,
          j.matrixWorld.getMaxScaleOnAxis() > 0.01 * SCALE && j.children.some((c) => c.isMesh && shown(c))
            ? j.matrixWorld.toArray()
            : null,
        ];
      }),
    );
  },
  broken = (b) => {
    b.me.root.updateMatrixWorld(true);
    for (const n in b.me.joints) if (!b.me.joints[n].matrixWorld.elements.every(Number.isFinite)) return n;
    return '';
  };
const deep = (f, s) => {
  if (!carried(s))
    for (const [n, { y, soft }] of f.sunk)
      (y < -DEEP && !soft && !CARD?.digs?.includes(n) ? fail : warn)(
        'floor ' + n,
        `${now}: ${n} reaches ${f2(-y)} under the floor`,
        -y,
      );
}; // up to .06 = 2.5 cm a tooth may bite, and a puddle may lie as deep as it likes: only a warning
// Tubes, belts, pools of drops: how far their own corners or pieces get from their own middle. NaN if one number is not finite, 0 while out of sight.
const farthest = new WeakMap(),
  extent = (a, n = a.array.length) => {
    const f = farthest.get(a);
    if (f?.version === a.version && f.n === n) return f.most;
    let most = 0;
    const l = a.array;
    for (let i = 0; i < n; i++) {
      const x = abs(l[i]);
      if (!(x <= most)) most = x;
      if (x !== x) break;
    }
    farthest.set(a, { version: a.version, n, most });
    return most;
  };
const spread = (b) =>
    b.loose.map((o) =>
      shown(o)
        ? max(extent(o.geometry.attributes.position), o.isInstancedMesh ? extent(o.instanceMatrix, o.count * 16) : 0)
        : 0,
    ),
  widest = [];
const lost = (me) =>
  Object.keys(me.live).find((k) => [me.live[k]].flat().some((x) => typeof x === 'number' && !Number.isFinite(x)));

// ---- every clip at 60 pictures a second
// One picture out of line: from b to c joints go far more than in the picture before and the one after.
const far = (a, c) => (a && c ? hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) : 0),
  leap = (a, b, c, d) => {
    let most = 0,
      who = '',
      n = 0;
    for (const k in middle) {
      const x = far(b[k], c[k]);
      if (x < JUMP || x <= 4 * max(far(a?.[k], b[k]), far(c[k], d?.[k]))) continue;
      n++;
      if (x > most) {
        most = x;
        who = k;
      }
    }
    return { most, who, n };
  };
const radius = {},
  stretched = {};
let seconds = 0,
  low = 0;
him.high = frame(him, false, true).high;
if (!him.act || !clips.length) weigh(him);
if (broken(him)) fail('nan rest', `as he is made, ${broken(him)} has numbers that are not finite`);
else if (him.act)
  for (const [clip, list] of clips) {
    at(clip);
    let b;
    try {
      b = raise();
    } catch {
      break;
    }
    const state = fresh(),
      play = X.player(name, state),
      loops = /help/i.test(clip) ? 2 : 1,
      dt = 1 / FPS,
      track = [],
      cuts = new Set(),
      sums = {},
      slides = [],
      soles = {};
    let t = 0,
      began = 0,
      end = null;
    const run = () => {
      state.flash = max(0, state.flash - dt * 7);
      state.time += dt;
      b.act.pose(state);
      b.act.tick?.(dt, camera);
    };
    try {
      now = `${clip} (standing before it)`;
      for (let i = 0; i < 60; i++) run();
      const stand = frame(b, true, true);
      him.high = stand.high;
      for (const [k, m] of stand.touch) soles[k] = m.size;
      if (stand.near > 0.05) warn('floats', `standing still he floats ${f2(stand.near)} over the floor`, stand.near); // springs at rest; what he stands on
      for (let l = 0; l < loops; l++) {
        play.play(clip);
        began = t;
        let step = play.step,
          i = 0;
        end = null;
        const longest = list.reduce((s, x) => s + x[1], 0) + 1;
        if (l === 0 || BLOWS.has(state.phase)) cuts.add(track.length);
        for (; t < longest * (l + 1); i++) {
          now = `${clip} ${f2(t)} s`;
          state.time += dt;
          state.flash = max(0, state.flash - dt * 7);
          if (i) {
            end = play.tick(dt);
            if (end) break;
          }
          if (play.step !== step) {
            step = play.step;
            began = t;
            if (BLOWS.has(state.phase) || (old && state.mode)) cuts.add(track.length);
          }
          b.act.pose(state);
          b.act.tick?.(dt, camera);
          const f = frame(b, true),
            n = f.bad || broken(b) || lost(b.me);
          if (n) {
            fail('nan ' + n, `${now}: ${n} has numbers that are not finite`);
            t = 1e9;
            break;
          }
          weigh(b);
          spread(b).forEach((x, i) => (widest[i] = max(widest[i] ?? 0, x)));
          deep(f, state);
          if (!carried(state)) low = min(low, f.low);
          if (f.wide > reach.r && state.phase !== 'die' && !carried(state))
            Object.assign(reach, { r: f.wide, at: now, who: f.out });
          track.push({
            t,
            p: places(b),
            touch: f.touch,
            phase: state.phase,
            move: state.move,
            off: carried(state),
            age: t - began,
            step,
          });
          for (const [k, m] of Object.entries(b.me.joints)) {
            v.setFromMatrixPosition(m.matrixWorld);
            radius[k] = max(radius[k] ?? 0, v.length() / SCALE);
          }
          // Metal that is stretched. Said for the joint that does it, not for all that hangs on it.
          b.me.root.traverse((o) => {
            const r = b.rest.get(o);
            if (!r || o === b.me.root || !shown(o)) return;
            const k = max(
              ...['x', 'y', 'z'].map((a) => (abs(o.scale[a]) < 0.02 || !r[a] ? 0 : abs(o.scale[a] / r[a] - 1))),
            );
            if (k > SCALED && (b.solid.has(o) || o.children.some((c) => b.solid.has(c)))) {
              const w = o.name || owner(o);
              if (k > (stretched[w]?.k ?? 0)) stretched[w] = { k, now };
            }
          });
          t += dt;
        }
      }
      // The two pictures after the clip: does he snap back? What has come off or given up does not come back in the game.
      if (
        end === 'done' &&
        track.length > 1 &&
        !track.at(-1).off &&
        !list.some(([, , o]) => ['disarmed', 'surrender', 'helps'].includes(o?.extra?.act))
      ) {
        const l = [track.at(-2).p, track.at(-1).p];
        for (let i = 0; i < 2; i++) {
          if (i) run();
          else {
            b.act.pose(state);
            b.act.tick?.(dt, camera);
          }
          b.me.root.updateMatrixWorld(true);
          l.push(places(b));
        }
        const j = leap(...l);
        if (j.n)
          warn(
            'end',
            `${clip}, the first picture after its end: ${j.who} jumps ${f2(j.most)} units${j.n > 1 ? ` and ${j.n - 1} more with it` : ''}, back to standing still`,
            j.most,
          );
      }
    } catch (e) {
      fail('throws ' + clip + why(e), `${now}: throws ${why(e)}`);
      continue;
    }
    seconds += track.length * dt;
    now = `${clip} `;
    for (let i = 1; i < track.length; i++) {
      if (cuts.has(i) || track[i].phase === 'die' || track[i].off) continue;
      const { n, who, most: worst } = leap(track[i - 2]?.p, track[i - 1].p, track[i].p, track[i + 1]?.p);
      if (n)
        warn(
          'jump ' + who,
          `${clip} ${f2(track[i].t)} s: ${who} jumps ${f2(worst)} units in one picture${n > 1 ? ` and ${n - 1} more with it` : ''}`,
          worst,
        );
    }
    // Soles: what he stands on at rest. Of the points that touch the floor in two pictures the stillest one tells whether it slides; a toe that only drags does not count,
    // nor does the short fade from one move into the next.
    // Walking on the spot the floor itself goes back at his speed: the middle one of all soles in that step.
    for (let i = 1; i < track.length; i++)
      for (const [k, m] of track[i].touch) {
        const was = track[i - 1].touch.get(k);
        if (
          !was ||
          track[i].off ||
          track[i].phase === 'die' ||
          track[i].age < FADE ||
          min(m.size, was.size) < 0.5 * soles[k] ||
          !soles[k]
        )
          continue;
        const l = [];
        for (const [id, q] of m) {
          const o = was.get(id);
          if (o) l.push([q[0] - o[0], q[1] - o[1]]);
        }
        if (l.length) slides.push({ i, k, l, step: track[i].step });
      }
    if (Object.keys(soles).length > 6) slides.length = 0; // a snake: sliding is how he goes
    const paces = new Map();
    for (const step of list) {
      const z = slides
        .filter((s) => s.step === step && track[s.i].move > 0 && track[s.i].t > 0.3)
        .map((s) => s.l.map((d) => d[1]).sort((a, c) => a - c)[s.l.length >> 1])
        .sort((a, c) => a - c);
      if (z.length) {
        paces.set(step, z[z.length >> 1]);
        if (step[0] === 'idle') him.pace = -z[z.length >> 1] * FPS * SCALE;
      }
    }
    const told = (k, s) => {
      if (s?.sum > SLIDE)
        warn(
          `slide ${k}`,
          `${clip} ${f2(s.from)} to ${f2(s.to)} s: ${k} slides ${f2(s.sum)} units on the floor`,
          s.sum,
        );
    };
    for (const { i, k, l, step } of slides) {
      const { move, phase, t } = track[i],
        pace = paces.get(step) ?? 0;
      if (move > 0 && t < 0.3) continue;
      const [x, z] = l.reduce((a, c) => (hypot(c[0], c[1] - pace) < hypot(a[0], a[1] - pace) ? c : a)),
        d = hypot(x, z - pace),
        s = sums[k]?.i === i - 1 ? sums[k] : (told(k, sums[k]), (sums[k] = { sum: 0, from: t }));
      s.i = i;
      s.to = t;
      if (phase === 'strike' && z < 0 && abs(x) < -0.15 * z) continue; // he storms ahead, the game moves him
      if (d * FPS > 0.4) s.sum += d;
    }
    for (const k in sums) told(k, sums[k]);
  }

{
  const l = Object.entries(stretched).sort((a, b) => b[1].k - a[1].k);
  if (l.length)
    warn(
      'scale',
      `metal scaled by more than 6 percent: ${l
        .slice(0, 4)
        .map(([n, { k, now }]) => `${n} ${round(k * 100)} % (${now})`)
        .join(', ')}${l.length > 4 ? ` and ${l.length - 4} more` : ''}`,
    );
}

// ---- does he do anything in the clips the design stands on?
// How far two poses are apart: places in units (`place`), turns as the way of a tip one unit out, sizes count less. `d` is the most of all three.
const apart = (a, c, free = {}) => {
  let most = 0,
    who = '',
    place = 0,
    where = '';
  for (const n in a) {
    const p = a[n],
      q = c[n];
    if (!p || !q) {
      if (p !== q && most < 0.5) {
        most = 0.5;
        who = n + ' (shown or not)';
      }
      continue;
    }
    let d = hypot(p[12] - q[12], p[13] - q[13], p[14] - q[14]) / SCALE;
    const far = d;
    for (const i of [0, 4, 8]) {
      const k = hypot(p[i], p[i + 1], p[i + 2]) || 1e-9,
        l = hypot(q[i], q[i + 1], q[i + 2]) || 1e-9;
      d = max(
        d,
        hypot(p[i] / k - q[i] / l, p[i + 1] / k - q[i + 1] / l, p[i + 2] / k - q[i + 2] / l),
        (0.3 * abs(k - l)) / SCALE,
      );
    }
    if (d <= 1.5 * (free[n] ?? 0)) continue;
    if (far > place) {
      place = far;
      where = n;
    }
    if (d > most) {
      most = d;
      who = n;
    }
  }
  return { d: most, who, place, where };
};
const pick = (list, r) => list[Math.floor(r() * list.length)],
  dice = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const stateOf = ([phase, , o = {}], p, time, more) => ({
  ...fresh(),
  time,
  phase,
  p: p * (o.to ?? 1),
  move: o.move ?? 0,
  mode: o.mode ?? '',
  flash: (o.hit ?? 0) * (1 - p),
  extra: {
    calm: !!o.calm,
    from: 0.6,
    ...(o.fuse ? { fuse: o.fuse[0] + (o.fuse[1] - o.fuse[0]) * p } : {}),
    ...o.extra,
  },
  ...more,
});
if (him.act && clips.length)
  try {
    at('single poses');
    const b = raise(),
      still = raise();
    let time = 50;
    for (const [clip, list] of clips) {
      let most = 0;
      for (const s of list)
        for (const p of [0.15, 0.3, 0.5, 0.7, 0.9]) {
          if (!['act', 'die', 'stun', 'laugh', 'ouch', 'strike'].includes(s[0]) || most > 0.1) {
            most = 9;
            break;
          }
          time += 7.3;
          now = `${clip} (${s[0]} at p ${p})`;
          b.act.pose(stateOf(s, p, time));
          still.act.pose({ ...fresh(), time, extra: {} });
          most = max(most, apart(matrices(b), matrices(still)).d);
        }
      if (most < 0.02)
        fail(
          'same ' + clip,
          `${clip}: looks exactly like standing still. Does acting.js know this phase or extra.act?`,
        );
    }
    // ---- does a clip leave something behind that shows in the next pose? Six states before and after each clip; whoever spoils them is named, and a new bully takes his place.
    const steps = clips.flatMap(([n, l]) => l.map((s) => [n, s])),
      r = dice(7),
      probes = steps
        .filter((_, i) => i % Math.ceil(steps.length / 6) === 0)
        .map(([n, s], i) => ({ n, state: stateOf(s, 0.4, 20 + i * 5) }));
    const probe = (b) => probes.map(({ state }) => (b.act.pose(structuredClone(state)), matrices(b)));
    let c = raise(),
      before = (probe(c), probe(c)),
      spoiled = 0;
    // Wheels and engines run on by themselves: how far standing about for a while brings each joint, that much is his right.
    const free = {};
    {
      const w = raise();
      for (const n of [7, 13, 22, 31, 46, 64, 90, 17]) {
        const s = { ...fresh(), time: 400 + n };
        for (let i = 0; i < n; i++) {
          s.time += 1 / FPS;
          w.act.pose(s);
          w.act.tick?.(1 / FPS, camera);
        }
        probe(w).forEach((m, j) => {
          for (const k in m) free[k] = max(free[k] ?? 0, apart({ [k]: before[j][k] }, { [k]: m[k] }).d);
        });
      }
    }
    steps.forEach(([n, s], i) => {
      now = `${n} (${s[0]})`;
      for (const p of [0.03, 0.35, 0.65, 1]) c.act.pose(stateOf(s, p, 100 + i * 9 + p * 5));
      const after = probe(c);
      let worst = { d: 0 };
      after.forEach((m, j) => {
        const w = apart(before[j], m, free);
        if (w.d + w.place > worst.d + (worst.place ?? 0)) worst = { ...w, n: probes[j].n };
      });
      if (worst.place > LEFT) {
        fail(
          `order ${worst.where}`,
          `${n} (${s[0]}) leaves something behind: after it ${worst.where} is ${f2(worst.place)} units elsewhere in ${worst.n}. pose() must set every joint every time`,
          worst.place,
        );
        spoiled++;
      } else if (worst.d > 0.05)
        warn(
          'order turns',
          `${n} (${s[0]}) changes later poses: after it ${worst.who} is ${f2(worst.d)} elsewhere or turned in ${worst.n}. pose() forgets to set it, or something runs on`,
          worst.d,
        );
      if (worst.d > 0.05) {
        c = raise();
        before = (probe(c), probe(c));
      }
    });
    // ---- any state at any time, in any order: finite, above the floor, twice the same picture
    // Every step a hair before its start and after its end: a list read at entry -1 gives NaN, a spring keeps it, and he is gone for good.
    // So each step runs from a hair before to a hair after with his springs on, 44 places.
    {
      let e = raise(),
        time = 40;
      for (const [n, st] of steps)
        for (let i = 0; i < 44; i++) {
          const p = [-1e-9, 0, 1e-9, ...Array(38), 1 - 1e-9, 1, 1 + 1e-9][i] ?? (i - 2) / 39;
          now = `${n} (${st[0]} at p ${p < 0 ? 'a hair before 0' : p > 1 ? 'a hair after 1' : f2(p)})`;
          try {
            e.act.pose(stateOf(st, p, (time += 1 / FPS)));
            e.act.tick?.(1 / FPS, camera);
          } catch (x) {
            fail('pose throws' + why(x), `${now}: pose() throws ${why(x)}`);
            e = raise();
            continue;
          }
          const bad = broken(e) || lost(e.me);
          if (bad) {
            fail('nan edge ' + n, `${now}: ${bad} has numbers that are not finite`);
            e = raise();
          }
        }
    }
    // One bad number, once. What he adds up from picture to picture (springs, wheels, a filter) must not keep it: he would be gone for good.
    {
      let e = raise(),
        time = 90;
      sums.on = false;
      sums.poison = true;
      const tame = (b) => {
        const { express } = b.me.face ?? {};
        if (express) b.me.face.express = (m, k = 1, snap) => express(m, Number.isFinite(k) ? k : 1, snap);
        return b;
      };
      tame(e); // the face alone would never come back from it: pair() in bullies-v2/kit/face.js turns for ever
      for (const [n, st] of steps) {
        now = `${n} (${st[0]})`;
        const go = (p) => {
          try {
            e.act.pose(stateOf(st, p, (time += 1 / FPS)));
            e.act.tick?.(1 / FPS, camera);
          } catch {
            /* what throws at once is found at once */
          }
        };
        for (let i = 0; i < 3; i++) go(0.2 + i / 50);
        go(NaN);
        for (let i = 0; i < 12; i++) go(0.3 + i / 50);
        const bad = broken(e) || lost(e.me);
        if (bad) {
          warn(
            'nan kept',
            `${now}: one picture with a bad number and ${bad} never comes back. Where he adds up from picture to picture: not finite? then the value of rest`,
          );
          e = tame(raise());
        }
      }
      sums.on = true;
      sums.poison = false;
    }
    const some = Array.from({ length: 160 }, (_, i) => {
        const [n, s] = steps[i % steps.length],
          p = i % 11 === 0 ? pick([0, 1], r) : r();
        return {
          n,
          s,
          p,
          state: stateOf(s, p, 5 + ((i * 37) % 160) * 1.7 + r(), {
            yaw: r() * 6 - 3,
            reduce: r() < 0.2,
            enraged: r() < 0.2,
            locked: r() < 0.2,
          }),
        };
      }),
      one = new Map();
    c = raise();
    c.act.pose(some[0].state);
    for (const x of [...some].sort(() => r() - 0.5)) {
      now = `${x.n} (one pose, ${x.s[0]} at p ${f2(x.p)})`;
      c.act.pose(structuredClone(x.state));
      const f = frame(c),
        n = f.bad || broken(c);
      if (n) {
        fail('nan ' + n, `${now}: ${n} has numbers that are not finite`);
        continue;
      }
      if (!spoiled) deep(f, x.state);
      one.set(x, matrices(c));
    }
    for (const x of [...one.keys()].sort(() => r() - 0.5)) {
      now = `${x.n} (${x.s[0]} at p ${f2(x.p)}, time ${f2(x.state.time)})`;
      c.act.pose(structuredClone(x.state));
      const w = apart(one.get(x), matrices(c), free);
      if (spoiled) continue;
      if (w.place > LEFT)
        fail(
          'order any',
          `${now}: pose() depends on what was shown before: ${w.where} is ${f2(w.place)} units elsewhere the second time`,
          w.place,
        );
      else if (w.d > 0.05 && !finds.has('order turns'))
        warn(
          'order any',
          `${now}: pose() depends a little on what was shown before: ${w.who} is ${f2(w.d)} elsewhere or turned the second time`,
          w.d,
        );
    }
  } catch (e) {
    if (![...finds.keys()].some((k) => k.startsWith('throws')))
      fail('pose throws' + why(e), `${now}: pose() throws ${why(e)}`);
  }

// ---- slow machines and stopped clocks
if (him.act && ![...finds.keys()].some((k) => /^(nan|throws|pose throws)/.test(k)))
  for (const [what, beat] of [
    ['steps of 0.1 s', () => 0.1],
    ['steps of 0', (i) => (i % 2 ? 1 / FPS : 0)],
    ['uneven steps', (i, r) => r() * 0.1],
    ['steps of 1/60, every clip twice', () => 1 / FPS],
    ['steps of 1/75, every clip twice', () => 1 / 75],
    ['steps of 1/144, every clip twice', () => 1 / 144],
  ]) {
    try {
      const b = raise(),
        state = fresh(),
        play = X.player(name, state),
        r = dice(11);
      let i = 0,
        stop = false;
      for (const [clip] of what.endsWith('twice') ? clips.flatMap((c) => [c, c]) : clips) {
        if (stop) break;
        at(`${clip} in ${what}`);
        play.play(clip);
        for (let t = 0; t < 30 && !stop;) {
          const dt = beat(i++, r);
          now = `${clip} ${f2(t)} s`;
          state.time += dt;
          state.flash = max(0, state.flash - dt * 7);
          if (play.tick(dt)) break;
          b.act.pose(state);
          b.act.tick?.(dt, camera);
          t += dt;
          const wide = spread(b),
            n = broken(b) || lost(b.me) || b.loose[wide.findIndex((x) => !Number.isFinite(x))]?.name;
          if (n) {
            fail('tick ' + what, `${now} in ${what}: ${n} has numbers that are not finite`);
            stop = true;
            break;
          }
          const w = wide.findIndex((x, i) => x > 2 * (widest[i] ?? 0) + 3);
          if (w >= 0) {
            fail(
              'tick ' + what,
              `${now} in ${what}: ${b.loose[w].name || owner(b.loose[w])} flies apart, ${f2(wide[w])} units wide (never over ${f2(widest[w] ?? 0)} at 60 a second)`,
            );
            stop = true;
            break;
          }
          for (const k in b.me.joints) {
            v.setFromMatrixPosition(b.me.joints[k].matrixWorld);
            const d = v.length() / SCALE;
            if (d > 2 * (radius[k] ?? 0) + 3) {
              fail(
                'tick ' + what,
                `${now} in ${what}: ${k} flies off, ${f2(d)} units from his middle (never over ${f2(radius[k] ?? 0)} at 60 a second)`,
                d,
              );
              stop = true;
              break;
            }
          }
        }
      }
    } catch (e) {
      fail('tick throws ' + what, `${now} in ${what}: throws ${why(e)}`);
    }
  }

for (const [, t] of sums.all)
  if (![...finds.values()].some((f) => f.text.includes(t.split(': ').at(-1))))
    warn('root ' + t, `${t}, which is no number. It does not show yet`);
// ---- the sum
const giant = !!CARD?.giant,
  allowed = OLD[old ? name : ''] ?? (giant ? GIANT : TRIANGLES);
if (most.t > allowed)
  fail(
    'triangles',
    `${n0(most.t)} triangles at once (${most.tAt}), ${n0(allowed)} allowed${giant || old ? '' : ` (${n0(GIANT)} for a giant: CARD.giant = true if the brief says so)`}`,
  );
if (most.d >= DRAWS) fail('draws', `${most.d} draws at once (${most.dAt}), under ${DRAWS} allowed`);
if (!old && (him.high < LOW || (him.high > HIGH && !giant)))
  warn(
    'height',
    `${f2(him.high)} units tall, 4 to 9 asked${him.high > HIGH ? ' (CARD.giant = true if the brief says so)' : ''}`,
  );
if (!old && !giant && reach.r * SCALE > ROUND)
  warn(
    'reach',
    `${reach.at}: ${reach.who} reaches ${f2(reach.r * SCALE)} m from his middle, the round floor has ${ROUND}`,
  );
report(
  `${n0(most.t)} triangles, ${most.d} draws, ${f2(him.high)} units tall${seconds ? `, reach ${f2(reach.r * SCALE)} m, ${clips.length} clips of ${round(seconds)} s` : ''}${him.pace ? `, walks ${f2(him.pace)} m/s` : ''}${seconds ? `, lowest ${f2(low)}` : ''}`,
);
