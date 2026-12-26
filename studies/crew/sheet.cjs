// SIZE=1024 ROUGH=1 node studies/crew/sheet.cjs <name> [out.jpg]   the picture for the board: cast/<name>/sheet.jpg, 1400 wide, under 400 KB.
//   Front, side, back · five moments of the first clip of REEL · Surrender. He is measured before every picture, so nothing is cut off.
//   The moments are the poses that differ most from each other, at least one of them in the strike; MOMENTS=.3,1.1,1.5,1.9,2.4 names the seconds yourself.
//   SIZE = paint sheet (1024 here unless you say more), ROUGH = plain paint, quick. saw, bomb and walker work too: dist/sheet-<name>.jpg.
// Builds its own page from the files as they are now, so nobody's dist/ is touched.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const game = path.join(__dirname, '../../game'), { build } = require(require.resolve('esbuild', { paths: [game] })), CELL = 466, name = process.argv[2], old = ['saw', 'bomb', 'walker'].includes(name);
if (!name) { console.log('node studies/crew/sheet.cjs <name> [out.jpg]'); process.exit(1); }
const dir = old ? path.join(__dirname, '../bullies-v2', name) : /[\\/]/.test(name) ? path.resolve(name) : path.join(__dirname, 'cast', name), id = path.basename(dir), out = path.resolve(process.argv[3] ?? (old ? path.join(__dirname, 'dist', `sheet-${id}.jpg`) : path.join(dir, 'sheet.jpg'))), has = (f) => fs.existsSync(path.join(dir, f)), q = (p) => JSON.stringify(p), v2 = (p) => q(path.join(__dirname, '../bullies-v2', p));
if (!has('model.js')) { console.log(`no ${path.join(dir, 'model.js')} yet`); process.exit(1); }

// ---- runs in the page
function helpers() {
  const { go, CAST: { name, REEL, REELS, player } } = window, { T, me, state, camera, scene, renderer, room } = go, v = new T.Vector3(), Mi = new T.Matrix4(); if (REEL) REELS[name] = REEL;
  const seen = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, solid = (m) => { m = Array.isArray(m) ? m[0] : m; return m && m.visible !== false && m.blending !== T.AdditiveBlending && !(m.transparent && m.opacity < 0.02); };
  // Points of everything one can see of him, in metres. A few hundred of each mesh are enough for a frame; its box is not: too big when turned.
  function cloud() {
    const l = []; me.root.updateMatrixWorld(true);
    me.root.traverse((o) => { if (!o.isMesh || !o.geometry.attributes.position || !seen(o) || !solid(o.material)) return; const P = o.geometry.attributes.position, n = o.isInstancedMesh ? o.count : 1, step = Math.max(1, Math.floor((P.count * n) / 1500)); if (!o.geometry.drawRange.count) return;
      for (let i = 0; i < n; i++) { if (o.isInstancedMesh) { o.getMatrixAt(i, Mi); if (Mi.getMaxScaleOnAxis() < 0.01) continue; } for (let k = i % step; k < P.count; k += step) { v.fromBufferAttribute(P, k); if (o.isInstancedMesh) v.applyMatrix4(Mi); v.applyMatrix4(o.matrixWorld); if (v.y > -0.3 && Number.isFinite(v.x + v.y + v.z)) l.push(v.x, v.y, v.z); } } });
    return l;
  }
  // The nearest camera from that side that has all points in its picture, with a little air.
  function fit(points, yaw, pitch, air = 0.88) {
    const back = new T.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), right = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), up = new T.Vector3().crossVectors(back, right), k = Math.tan((camera.fov * Math.PI) / 360) * air; let a = -1e9, b = -1e9, c = -1e9, d = -1e9;
    for (let i = 0; i < points.length; i += 3) { v.set(points[i], points[i + 1], points[i + 2]); const x = v.dot(right), y = v.dot(up), z = v.dot(back) * k; a = Math.max(a, x + z); b = Math.max(b, z - x); c = Math.max(c, y + z); d = Math.max(d, z - y); } // |x - cx| <= (far - z) k, the same for y
    const cx = (a - b) / 2, cy = (c - d) / 2, far = Math.max((a + b) / 2, (c + d) / 2) / k; return { at: new T.Vector3().addScaledVector(right, cx).addScaledVector(up, cy).addScaledVector(back, far).toArray(), look: new T.Vector3().addScaledVector(right, cx).addScaledVector(up, cy).toArray(), far };
  }
  function shot(f) { camera.position.fromArray(f.at); camera.position.y = Math.max(0.05, camera.position.y); camera.lookAt(...f.look); camera.updateMatrixWorld(); const wide = Math.max(2.6, Math.hypot(f.look[0], f.look[2]) + f.far * 0.24); room.span(wide, 20 + wide); room.follow(0, 0, 0, 0.7); renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png'); }
  const play = REEL && player(name, state), length = (clip) => REEL[clip].reduce((s, x) => s + x[1], 0), calm = () => { play?.stop(); state.flash = 0; state.extra = {}; go.run(1.2); };
  // Plays a clip from standing; `each(seconds, frame)` after every picture of 1/60 s.
  function run(clip, each) { calm(); play.play(clip); const n = Math.round(length(clip) * 60); for (let i = 0; i <= n; i++) { let over = false; go.run(1 / 60, () => { state.flash = Math.max(0, state.flash - 7 / 60); if (i) over = !!play.tick(1 / 60); return {}; }); if (over) break; each(i / 60, i); } }
  const joints = Object.values(me.joints), spots = joints.map((j) => { const b = new T.Box3(); for (const c of j.children) if (c.isMesh && c.geometry.attributes.position) { c.geometry.computeBoundingBox(); b.union(c.geometry.boundingBox); } return b.isEmpty() ? null : b.getCenter(new T.Vector3()); });
  const pose = () => { me.root.updateMatrixWorld(true); return joints.flatMap((j, i) => (spots[i] ? v.copy(spots[i]).applyMatrix4(j.matrixWorld).toArray() : [])); }, apart = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 3) s += Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]) || 0; return s; };
  // Five moments: the wildest one of the strike, then always the one least like those there are, never closer than an eighth of a second.
  function moments(clip, n = 5) {
    calm(); const still = pose(), l = []; run(clip, (t, i) => i % 2 || l.push({ t, p: pose(), hit: state.phase === 'strike' })); const from = (x) => apart(x.p, still), hits = l.filter((x) => x.hit), got = [(hits.length ? hits : l).reduce((a, b) => (from(b) > from(a) ? b : a))];
    while (got.length < n) { let best = null, most = -1; for (const x of l) { const gap = Math.min(...got.map((g) => Math.abs(g.t - x.t))); if (gap < 0.12) continue; const d = Math.min(from(x) * 1.2, ...got.map((g) => apart(g.p, x.p))) * Math.min(1, 0.4 + gap); if (d > most) { most = d; best = x; } } if (!best) break; got.push(best); }
    return got.map((x) => x.t).sort((a, b) => a - b);
  }
  const phase = (clip, t) => { for (const [p, s, o = {}] of REEL[clip]) { if (t < s + 1e-6) return o.extra?.act ?? p; t -= s; } return ''; };
  // Pictures at some seconds of a clip. All in one frame if that shows him big enough, else each in its own.
  function film(clip, times, yaw, pitch) {
    const want = new Set(times.map((t) => Math.round(t * 60))), clouds = [], shots = []; run(clip, (t, i) => want.has(i) && clouds.push(cloud())); const all = fit(clouds.flat(), yaw, pitch), own = clouds.map((c) => fit(c, yaw, pitch)), near = own.map((f) => f.far).sort((a, b) => a - b)[own.length >> 1], same = all.far < near * 1.45; let k = 0;
    run(clip, (t, i) => want.has(i) && shots.push({ text: `${clip} ${phase(clip, t)} ${t.toFixed(2)} s`, url: shot(same ? all : own[k++]) })); return shots;
  }
  window.sheet = { still(yaw, pitch, text) { calm(); return { text, url: shot(fit(cloud(), yaw, pitch)) }; }, film, moments, clips: Object.keys(REEL ?? {}), length };
}

(async () => {
  const t0 = Date.now(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'crew-sheet-')), page = path.join(tmp, 'x.html'); let b;
  try {
    const source = `import { stage } from ${v2('bench/stage.js')}; import { REEL as REELS, player } from ${v2('reel.js')}; import { makeModel } from ${q(path.join(dir, 'model.js'))}; ${has('acting.js') ? `import * as A from ${q(path.join(dir, 'acting.js'))};` : 'const A = {};'} stage({ name: '${id}', makeModel, makeActing: A.makeActing }); window.CAST = { name: '${id}', REELS, player, REEL: ${old ? `REELS['${id}']` : 'A.REEL'} };`;
    const { outputFiles } = await build({ stdin: { contents: source, resolveDir: __dirname }, bundle: true, minify: true, write: false, target: 'es2022', logLevel: 'error', nodePaths: [path.join(game, 'node_modules')], plugins: [{ name: 'no-pictures', setup(p) { p.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' })); p.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' })); } }] });
    fs.writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden}canvas{display:block}</style><body><script>${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`);
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: CELL, height: CELL } }); let broken = null;
    p.on('pageerror', (e) => { broken ??= e.message; console.log('ERR', e.message.slice(0, 300)); }); p.on('console', (m) => ['error', 'warning', 'log'].includes(m.type()) && !/GPU stall/.test(m.text()) && console.log(m.type(), m.text().slice(0, 300)));
    await p.goto(`file://${page}?still${process.env.ROUGH ? '&rough' : ''}&size=${process.env.SIZE ?? 1024}`); for (let i = 0; !(await p.$('body.ready')); i++) { if (broken || i > 400) throw new Error(broken ? 'the page broke' : 'not ready after 100 seconds'); await new Promise((r) => setTimeout(r, 250)); }
    await p.evaluate(`(${helpers})()`);
    const pics = await p.evaluate((asked) => {
      const { sheet: s } = window, l = [s.still(0, 0.08, 'front'), s.still(Math.PI / 2, 0.08, 'side'), s.still(Math.PI + 0.65, 0.2, 'back')], main = s.clips[0], sorry = s.clips.find((c) => /surrender/i.test(c));
      if (main) l.push(...s.film(main, asked ?? s.moments(main), 0.62, 0.12)); if (sorry) l.push(...s.film(sorry, [s.length(sorry) * 0.3], 0.35, 0.08)); return l;
    }, process.env.MOMENTS?.split(',').map(Number) ?? null);
    pics.forEach((x, i) => fs.writeFileSync(path.join(tmp, `${i}.png`), Buffer.from(x.url.split(',')[1], 'base64'))); fs.mkdirSync(path.dirname(out), { recursive: true });
    console.log(execFileSync('python3', ['-c', `
from PIL import Image, ImageDraw, ImageFont
import sys, json, os
tmp, out, cell, words = sys.argv[1], sys.argv[2], int(sys.argv[3]), json.loads(sys.argv[4]); rows = (len(words) + 2) // 3
g = Image.new('RGB', (cell * 3 + 2, cell * rows + 2 * (rows - 1)), (40, 40, 40)); d = ImageDraw.Draw(g)
try: f = ImageFont.truetype('DejaVuSans.ttf', 15)
except OSError: f = ImageFont.load_default()
for i, w in enumerate(words):
    x, y = i % 3 * (cell + 1), i // 3 * (cell + 2); g.paste(Image.open(f'{tmp}/{i}.png').convert('RGB'), (x, y)); d.text((x + 9, y + cell - 25), w, (20, 20, 20), font=f); d.text((x + 8, y + cell - 26), w, (245, 245, 245), font=f)
for k in range(90, 30, -4):
    g.save(out, quality=k, optimize=True, progressive=True)
    if os.path.getsize(out) < 395000: break
print(out, g.size[0], 'x', g.size[1], os.path.getsize(out) // 1024, 'KB')`, tmp, out, String(CELL), JSON.stringify(pics.map((x) => x.text))]).toString().trim(), `${Math.round((Date.now() - t0) / 1000)} s`);
    if (pics.length < 9) console.log(`only ${pics.length} of 9 pictures: ${has('acting.js') ? 'REEL has no clips or no Surrender' : 'no acting.js yet'}`);
  } finally { await b?.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch((e) => (console.log(e.message.slice(0, 600)), process.exit(1)));
