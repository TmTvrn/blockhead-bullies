// The family line-up: every finished bully beside saw, bomb and walker, at rest, at TRUE relative scale: one light, one camera, one picture each, pasted together.
//   node studies/crew/tools/lineup.cjs shoot <name> ...    one picture per bully -> $SHOTS (default: <tmp>/crew-lineup)/<name>.png + .json. One browser. SIZE=512 paint sheet, YAW=.55, PITCH=.1 (.47 = from as high as the play camera), ROUGH=1 plain paint
//   node studies/crew/tools/lineup.cjs paste               -> reviews/lineup-1.jpg ... (8 a row, names and height), lineup-black.jpg (outlines), lineup-small.jpg (as big as in the game)
//   ORDER=a,b,c node ... paste                       in this order; without it: saw, bomb, walker, then by name. LATE=d,e: those check.mjs does not pass yet go on a board of their own, lineup-not-passing.jpg, and last on the other two
//   ONLY=lineup-high.jpg node ... paste              only the small board, under that name (for SHOTS made with PITCH=.47: what the play camera sees)
// The camera is square on and far away with a long lens, so that a bully at the edge is as big as one in the middle. Nothing of anybody else is touched.
const path = require('path'),
  CREW = path.join(__dirname, '..'),
  fs = require('fs'),
  os = require('os'),
  { execFileSync } = require('child_process'),
  game = path.join(CREW, '../../game');
const OLD = ['saw', 'bomb', 'walker'],
  SHOTS = process.env.SHOTS ?? path.join(os.tmpdir(), 'crew-lineup'),
  W = 780,
  H = 720,
  PX = 110,
  FOOT = 90; // PX = pixels for a metre; FOOT = where the floor is, from below
const [job, ...names] = process.argv.slice(2),
  q = (p) => JSON.stringify(p);
fs.mkdirSync(SHOTS, { recursive: true });

async function shoot() {
  const { chromium } = require('playwright'),
    { build } = require(require.resolve('esbuild', { paths: [game] })),
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const name of names) {
      const t0 = Date.now(),
        dir = path.join(CREW, 'cast', name),
        page = path.join(SHOTS, name + '.html'),
        v2 = (p) => q(path.join(CREW, '../bullies-v2', p));
      const source = `import { stage } from ${v2('bench/stage.js')}; import { makeModel } from ${q(path.join(dir, 'model.js'))}; import { makeActing } from ${q(path.join(dir, 'acting.js'))}; stage({ name: '${name}', makeModel, makeActing });`;
      const { outputFiles } = await build({
        stdin: { contents: source, resolveDir: CREW },
        bundle: true,
        minify: true,
        write: false,
        target: 'es2022',
        logLevel: 'error',
        nodePaths: [path.join(game, 'node_modules')],
        plugins: [
          {
            name: 'no-pictures',
            setup(p) {
              p.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
              p.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
            },
          },
        ],
      });
      fs.writeFileSync(
        page,
        `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden}canvas{display:block}</style><body><script>${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`,
      );
      const p = await b.newPage({ viewport: { width: W, height: H } });
      p.on('pageerror', (e) => console.log(name, 'ERR', e.message.slice(0, 200)));
      try {
        await p.goto(`file://${page}?still${process.env.ROUGH ? '&rough' : ''}&size=${process.env.SIZE ?? 512}`);
        await p.waitForSelector('body.ready', { timeout: 90000, state: 'attached' });
        const r = await p.evaluate(
          ([yaw, H, PX, FOOT, lift]) => {
            const { go } = window,
              { T, me, camera, scene, renderer, room } = go;
            go.run(1.5);
            const pitch = lift,
              FAR = 40,
              fov = (Math.atan(H / PX / 2 / FAR) * 360) / Math.PI,
              mid = (H / 2 - FOOT) / PX;
            camera.fov = fov;
            camera.near = 5;
            camera.far = 200;
            camera.updateProjectionMatrix();
            camera.position.set(
              Math.sin(yaw) * Math.cos(pitch) * FAR,
              mid + Math.sin(pitch) * FAR,
              Math.cos(yaw) * Math.cos(pitch) * FAR,
            );
            camera.lookAt(0, mid, 0);
            camera.updateMatrixWorld();
            go.fx.tick(0, camera);
            room.span(4, 90);
            room.follow(0, 0, 0, 0.7);
            const shot = () => (renderer.render(scene, camera), renderer.domElement.toDataURL('image/png')),
              color = shot();
            // The outline: everything that is his, black on white. His own meshes only, no floor, no effects; glass counts.
            const kept = [],
              black = new T.MeshBasicMaterial({ color: 0 }),
              sky = scene.background,
              hidden = [];
            const his = new Set();
            me.root.traverse((o) => his.add(o));
            scene.traverse((o) => {
              if (o === scene) return;
              if ((o.isMesh || o.isPoints || o.isSprite || o.isLine) && !his.has(o) && o.visible) {
                hidden.push(o);
                o.visible = false;
              }
            });
            const box = new T.Box3(),
              v = new T.Vector3(),
              Mi = new T.Matrix4();
            me.root.updateMatrixWorld(true);
            me.root.traverse((o) => {
              if (!o.isMesh) return;
              const m = [o.material].flat()[0];
              if (
                !m ||
                m.visible === false ||
                m.blending === T.AdditiveBlending ||
                (m.transparent && m.opacity < 0.02)
              ) {
                if (o.visible) {
                  hidden.push(o);
                  o.visible = false;
                }
                return;
              }
              for (let a = o; a; a = a.parent) if (!a.visible) return;
              const P = o.geometry.attributes.position,
                n = o.isInstancedMesh ? o.count : 1;
              for (let k = 0; k < n; k++) {
                if (o.isInstancedMesh) {
                  o.getMatrixAt(k, Mi);
                  if (Mi.getMaxScaleOnAxis() < 0.01) continue;
                }
                for (let i = 0; i < P.count; i += 3) {
                  o.getVertexPosition(i, v);
                  if (o.isInstancedMesh) v.applyMatrix4(Mi);
                  v.applyMatrix4(o.matrixWorld);
                  if (Number.isFinite(v.y)) box.expandByPoint(v);
                }
              }
              kept.push([o, o.material]);
              o.material = black;
            });
            const fog = scene.fog,
              env = scene.environment;
            scene.fog = null;
            scene.background = new T.Color(1, 1, 1);
            const outline = shot();
            for (const [o, m] of kept) o.material = m;
            for (const o of hidden) o.visible = true;
            scene.background = sky;
            scene.fog = fog;
            scene.environment = env;
            return {
              color,
              outline,
              high: box.max.y,
              wide: box.max.x - box.min.x,
              deep: box.max.z - box.min.z,
              stats: go.me.stats,
            };
          },
          [+(process.env.YAW ?? 0.55), H, PX, FOOT, +(process.env.PITCH ?? 0.1)],
        );
        for (const k of ['color', 'outline'])
          fs.writeFileSync(
            path.join(SHOTS, `${name}${k === 'color' ? '' : '-black'}.png`),
            Buffer.from(r[k].split(',')[1], 'base64'),
          );
        fs.writeFileSync(
          path.join(SHOTS, name + '.json'),
          JSON.stringify({ high: r.high, wide: r.wide, deep: r.deep }),
        );
        console.log(
          name,
          r.high.toFixed(2),
          'm high',
          r.wide.toFixed(2),
          'wide',
          Math.round((Date.now() - t0) / 1000),
          's',
        );
      } catch (e) {
        console.log(name, 'no picture:', e.message.slice(0, 200));
      } finally {
        await p.close();
        fs.rmSync(page, { force: true });
      }
    }
  } finally {
    await b.close();
  }
}

function paste() {
  const have = fs
      .readdirSync(SHOTS)
      .filter((f) => f.endsWith('.json'))
      .map((f) => f.slice(0, -5)),
    order = process.env.ORDER?.split(',') ?? [...OLD, ...have.filter((n) => !OLD.includes(n)).sort()],
    out = path.join(CREW, 'reviews');
  fs.mkdirSync(out, { recursive: true });
  console.log(
    execFileSync('python3', [
      '-c',
      `
from PIL import Image, ImageDraw, ImageFont
import sys, json, os, math
shots, out, order, PX, FOOT = sys.argv[1], sys.argv[2], sys.argv[3].split(','), int(sys.argv[4]), int(sys.argv[5]); order = [n for n in order if os.path.exists(f'{shots}/{n}.json')]
old = {'saw', 'bomb', 'walker'}; font = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') else ImageFont.load_default()
info = {n: json.load(open(f'{shots}/{n}.json')) for n in order}; pic = lambda n, black=False: Image.open(f"{shots}/{n}{'-black' if black else ''}.png").convert('RGB')
def box(n): # where he is in his picture, from the outline
    b = pic(n, True).convert('L').point(lambda v: 255 if v < 128 else 0).getbbox(); return b
boxes = {n: box(n) for n in order}
H0 = pic(order[0]).height
def board(rowlist, k, name, black=False, bg=None, gap=26, quality=84, text=22, limit=700000):
    lines = []
    for r in rowlist:
        cells = []; low = max([H0 - FOOT + 60] + [boxes[n][3] + 8 for n in r])
        for n in r:
            x0, y0, x1, y1 = boxes[n]; im = pic(n, black); W, H = im.size; pad = 24; c = im.crop((max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, low))); cells.append((n, c.resize((max(1, round(c.width * k)), max(1, round(c.height * k))), Image.LANCZOS)))
        lines.append(cells)
    wide = max(sum(max(c.width, 14 * text // 2) + gap for _, c in r) for r in lines) + gap; high = sum(max(c.height for _, c in r) + text * 3 for r in lines) + 10
    tone = bg or ((255, 255, 255) if black else pic(order[0]).getpixel((6, 6))); g = Image.new('RGB', (wide, high), tone); d = ImageDraw.Draw(g); y = 8
    for r in lines:
        top = max(c.height for _, c in r); free = wide - sum(max(c.width, 14 * text // 2) for _, c in r); s = min(free / (len(r) + 1), gap * 3); x = (wide - (sum(max(c.width, 14 * text // 2) for _, c in r) + s * (len(r) - 1))) / 2
        for n, c in r:
            w = max(c.width, 14 * text // 2); g.paste(c, (round(x + (w - c.width) / 2), y + top - c.height)); t = f"{n}  {info[n]['high']:.1f} m"; f = font(text); tw = d.textlength(t, font=f); d.text((x + w / 2 - tw / 2, y + top + 4), t, (150, 20, 15) if n in old else (25, 25, 25), font=f); x += w + s
        y += top + text * 3
    for q in range(quality, 30, -5):
        g.save(f'{out}/{name}', quality=q, optimize=True, progressive=True)
        if os.path.getsize(f'{out}/{name}') < limit: break
    print(name, g.size, os.path.getsize(f'{out}/{name}') // 1024, 'KB')
only = os.environ.get('ONLY')
for f in os.listdir(out):
    if not only and f.startswith('lineup-') and f != 'lineup-high.jpg': os.remove(f'{out}/{f}')
late = [n for n in sys.argv[6].split(',') if n in info]; seq = [n for n in ('saw', 'bomb', 'walker') if n in info] + [n for n in order if n not in old and n not in late]; cut = lambda l, n: [l[i:i + n] for i in range(0, len(l), n)]
if only: board(cut(seq + late, 12), 40 / PX, only, text=12, gap=14, limit=400000, quality=92); sys.exit()
for i, r in enumerate(cut(cut(seq, 8), 2)): board(r, 0.85, f'lineup-{i + 1}.jpg', limit=480000)
if late: board(cut(late, 6), 0.85, 'lineup-not-passing.jpg', limit=480000)
board(cut(seq + late, 12), 0.3, 'lineup-black.jpg', black=True, text=12, gap=14, limit=330000)
board(cut(seq + late, 12), 40 / PX, 'lineup-small.jpg', text=12, gap=14, limit=400000, quality=92) # 40 pixels for a metre: the play camera (46 degrees, 13 m behind Pip, 4 to 5 m more with a bully) in a window 600 to 700 high`,
      SHOTS,
      out,
      order.join(','),
      String(PX),
      String(FOOT),
      process.env.LATE ?? '',
    ])
      .toString()
      .trim(),
  );
}
if (job === 'shoot') shoot().catch((e) => (console.log(e.message.slice(0, 500)), process.exit(1)));
else if (job === 'paste') paste();
else console.log('node studies/crew/tools/lineup.cjs shoot <name> ... | paste');
