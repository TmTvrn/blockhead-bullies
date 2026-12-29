// node studies/crew/tools/still.mjs <name...|all> [table.md]     finds the freezes: per clip every span over .25 s in which nothing on him visibly moves. One line per bully, worst first; with table.md also as a table.
//   Measured are the box corners of every part, and every corner of what bends (slime, belts, tubes) or comes in swarms, 60 times a second. So turns and shivers count, not only joints that travel.
//   Still = no such point gets more than LIMIT (.06 units = 2.6 cm) away from where it was when the span began. LIMIT=.04 node ... looks closer.
//   *  after a span: his expression changes in it. The body is still all the same. Effects (sparks, smoke, stars) are not counted: a freeze behind stars is a freeze.
//   Left out: the rest after a burst (Knocked out, once all lies there). A round thing that spins counts as moving, even if one cannot see it.
//   A find is a place to look at with film.cjs, not a verdict: .3 s of holding a joke is right.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { importBundle } from '../../tools/bundle.mjs';
import { standInWindow, withDocumentIfAsked } from '../../tools/stand-in.mjs';
import { benchCamera, CREW, everybody, noEffects, standing } from './lib/crew.mjs';

const { max } = Math,
  FPS = 60,
  SHORT = 0.25,
  FAR = +(process.env.LIMIT ?? 0.06),
  args = process.argv.slice(2);

if (!process.env.STILL_CHILD) {
  // each in a process of his own: one that breaks takes nobody with him
  const table = args.find((a) => a.endsWith('.md')),
    asked = args.filter((a) => a !== table),
    names = asked.includes('all') ? everybody() : asked;
  if (!names.length) {
    console.log('node studies/crew/tools/still.mjs <name...|all> [table.md]');
    process.exit(1);
  }
  const found = names.map((n) => {
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), n], {
        encoding: 'utf8',
        timeout: 120000,
        killSignal: 'SIGKILL',
        maxBuffer: 1 << 26,
        env: { ...process.env, STILL_CHILD: '1' },
      }),
      l = r.stdout?.split('\n').find((x) => x.startsWith('{"name"'));
    return l
      ? JSON.parse(l)
      : {
          name: n,
          error: r.error?.code ?? (r.stderr ?? '').split('\n').find((x) => /Error/.test(x)) ?? 'no answer',
          spans: [],
        };
  });
  for (const f of found) {
    f.worst = max(0, ...f.spans.map((s) => s.b - s.a));
    f.sum = f.spans.reduce((t, s) => t + s.b - s.a, 0);
  }
  found.sort((a, b) => !!b.error - !!a.error || b.worst - a.worst || b.sum - a.sum);
  const clips = (f, sep) => {
    const m = Map.groupBy(
      [...f.spans].sort((x, y) => y.b - y.a - x.b + x.a),
      (s) => s.clip,
    );
    return [...m]
      .map(
        ([c, l]) =>
          `${c} ${l
            .sort((x, y) => x.a - y.a)
            .map((s) => `${s.a.toFixed(2)}-${s.b.toFixed(2)}${s.face ? '*' : ''}`)
            .join(', ')}`,
      )
      .join(sep);
  };
  for (const f of found)
    console.log(
      f.error
        ? `${f.name}: BROKEN  ${f.error}`
        : f.spans.length
          ? `${f.name}: longest ${f.worst.toFixed(2)} s, ${f.sum.toFixed(1)} of ${f.seconds.toFixed(0)} s still  |  ${clips(f, ' · ')}`
          : `${f.name}: never still`,
    );
  if (table)
    writeFileSync(
      table,
      `# Stillness\n\nMade by \`node studies/crew/tools/still.mjs all studies/crew/reviews/still.md\`; run it again instead of editing it. Every span over ${SHORT} s in which no point of him moves more than ${FAR} units (${Math.round(FAR * 430) / 10} cm), worst bully first, his worst clip first. Seconds count from the start of the clip. \`*\` = the expression changes in it, the body does not. The rest after a burst is left out.\nA find is a place to look at, not a verdict: about .3 s of holding a joke is right, and in Fidget he may breathe.\n\n| bully | longest | still in all | where |\n|---|---|---|---|\n${found.map((f) => (f.error ? `| ${f.name} | broken | | ${f.error} |` : `| ${f.name} | ${f.worst ? f.worst.toFixed(2) + ' s' : '-'} | ${f.sum.toFixed(1)} of ${f.seconds.toFixed(0)} s | ${clips(f, '<br>')} |`)).join('\n')}\n`,
    );
  process.exit(found.some((f) => f.error) ? 1 : 0);
}

// ---- one bully, bundled as check.mjs does it
const [name] = args;
standInWindow();
const contents = `export * as T from 'three'; export { rough, SCALE } from '../bullies-v2/rig.js'; export { player } from '../bullies-v2/reel.js'; export * as M from './cast/${name}/model.js'; export * as A from './cast/${name}/acting.js';`;
const X = await importBundle({ contents, resolveDir: CREW }, { logLevel: 'silent' });
const { T, M, A } = X;
const REEL = A.REEL;
const camera = benchCamera(T);
function raise() {
  const model = M.makeModel(),
    rig = X.rough(name, model.nodes, model.parts),
    me = Object.assign({}, model, rig);
  me.live ??= {};
  me.fx = noEffects();
  const act = A.makeActing(me);
  const face = { mood: '' };
  if (me.face?.express) {
    const { express } = me.face;
    me.face.express = function (mood, ...rest) {
      face.mood = String(mood);
      return express.call(this, mood, ...rest);
    };
  }
  return { me, act, face };
}
const first = withDocumentIfAsked(raise);

// ---- where all his points are now, in rig units: Map of mesh (and instance) -> numbers
const inv = new T.Matrix4(),
  W = new T.Matrix4(),
  I = new T.Matrix4(),
  still = new WeakMap(),
  unseen = (m) => !m || m.visible === false || (m.transparent && m.opacity < 0.02) || m.blending === T.AdditiveBlending;
function cornersOf(g) {
  // the eight corners of its box; of a thing that bends every so many points
  const P = g.attributes.position,
    was = still.get(g);
  if (was && was.version === P.version) return was.pts;
  const pts = [];
  if (was) {
    const n = Math.ceil(P.count / 400);
    for (let i = 0; i < P.count; i += n) pts.push(P.getX(i), P.getY(i), P.getZ(i));
    still.set(g, { version: P.version, pts, bends: true });
    return pts;
  }
  const b = new T.Box3().setFromBufferAttribute(P);
  for (const x of [b.min.x, b.max.x])
    for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(x, y, z);
  still.set(g, { version: P.version, pts });
  return pts;
}
const put = (out, key, m, pts) => {
  const e = m.elements,
    r = new Float32Array(pts.length);
  for (let i = 0; i < pts.length; i += 3)
    for (let a = 0; a < 3; a++) r[i + a] = e[a] * pts[i] + e[4 + a] * pts[i + 1] + e[8 + a] * pts[i + 2] + e[12 + a];
  out.set(key, r);
};
function points(root) {
  const out = new Map();
  root.updateMatrixWorld(true);
  inv.copy(root.matrixWorld).invert();
  (function walk(o) {
    if (!o.visible) return;
    if (o.isMesh && o.geometry?.attributes.position && o.geometry.drawRange.count && !unseen([o.material].flat()[0])) {
      W.multiplyMatrices(inv, o.matrixWorld);
      if (o.isSkinnedMesh) {
        const v = new T.Vector3(),
          P = o.geometry.attributes.position,
          pts = [],
          n = Math.ceil(P.count / 400);
        for (let i = 0; i < P.count; i += n) {
          o.getVertexPosition(i, v);
          pts.push(v.x, v.y, v.z);
        }
        put(out, o.id, W, pts);
      } else if (o.isInstancedMesh)
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, I);
          if (I.getMaxScaleOnAxis() > 0.01) put(out, o.id + '/' + i, I.premultiply(W), cornersOf(o.geometry));
        }
      else if (W.getMaxScaleOnAxis() > 0.01) put(out, o.id, W, cornersOf(o.geometry));
    }
    for (const c of o.children) walk(c);
  })(root);
  return out;
}
const same = (a, b) => {
  if (a.size !== b.size) return false;
  for (const [k, p] of a) {
    const q = b.get(k);
    if (!q || q.length !== p.length) return false;
    for (let i = 0; i < p.length; i += 3)
      if ((p[i] - q[i]) ** 2 + (p[i + 1] - q[i + 1]) ** 2 + (p[i + 2] - q[i + 2]) ** 2 > FAR * FAR) return false;
  }
  return true;
};

const DT = 1 / FPS;

/** Plays a clip from standing and takes down where he is in every picture. */
function record({ me, act, face }, clip) {
  const state = standing();
  const play = X.player(REEL, state);
  const longest = REEL[clip].reduce((sum, step) => sum + step[1], 0) + 0.5;
  const pictures = [];
  const pose = () => {
    act.pose(state);
    act.tick?.(DT, camera);
  };
  for (let i = 0; i < 60; i++) {
    state.time += DT;
    pose();
  }
  play.play(clip);
  for (let i = 0; i / FPS < longest; i++) {
    state.time += DT;
    state.flash = max(0, state.flash - DT * 7);
    if (i && play.tick(DT)) break;
    pose();
    pictures.push({ points: points(me.root), face: face.mood, dying: state.phase === 'die' });
  }
  return pictures;
}

/** Where nothing on him moves for longer than SHORT: from picture, to picture. */
function freezes(pictures) {
  const found = [];
  for (let i = 0; i < pictures.length;) {
    let end = i;
    while (end + 1 < pictures.length && same(pictures[i].points, pictures[end + 1].points)) end++;
    if ((end - i) * DT <= SHORT) {
      i++;
      continue;
    }
    const last = found.at(-1);
    if (last && last.end >= i) last.end = end;
    else found.push({ from: i, end });
    i = end;
  }
  return found;
}

const spans = [];
let seconds = 0;
let bully = first;
for (const clip of Object.keys(REEL)) {
  bully ??= raise(); // a fresh one for every clip
  const pictures = record(bully, clip);
  bully = null;
  seconds += pictures.length * DT;
  for (const { from, end } of freezes(pictures)) {
    const restsAfterBurst = pictures[end].dying && end >= pictures.length - 2;
    if (restsAfterBurst) continue;
    const face = pictures.slice(from, end + 1).some((picture) => picture.face !== pictures[from].face);
    spans.push({ clip, a: from * DT, b: end * DT, face });
  }
}
console.log(JSON.stringify({ name, seconds, spans }));
process.exit(0);
