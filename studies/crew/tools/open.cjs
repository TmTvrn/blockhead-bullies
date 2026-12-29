// node studies/crew/tools/open.cjs out.png [names...]      shut beside open, as his mounts look in the game: the arena's lens (42 degrees), a 1080 picture, FAR metres away (14). Each row: shut, the flash as it opens, open, the glint half way.
//   It also says for every mount how many points of that picture change by 40 of 255 or more in brightness between shut and open, from the front and from the best of seven sides: under 250 is hard to see.
//   CUT = size of the piece cut out of that picture, in its own pixels (300); ZOOM = how much bigger it is shown (1); SIZE = his paint (1024); AT = where in his longest opening, 0..1 (.5); PLAN=1 pictures of the glint only, eight in a row
const { chromium } = require('playwright'),
  path = require('path'),
  CREW = path.join(__dirname, '..'),
  fs = require('fs'),
  os = require('os'),
  game = path.join(CREW, '../../game'),
  { build } = require(require.resolve('esbuild', { paths: [game] })),
  E = process.env,
  q = JSON.stringify,
  at = (...p) => q(path.join(CREW, ...p));
const out = process.argv[2],
  names = process.argv.slice(3).length ? process.argv.slice(3) : ['saw', 'bomb', 'walker', 'punchy', 'cobra', 'tuba'],
  facts = JSON.parse(fs.readFileSync(path.join(CREW, 'crew.json'), 'utf8')).bullies;
(async () => {
  const source = `import * as T from 'three'; import { makeRoom } from ${at('../hero-v2/room.js')}; import { dress } from ${at('../bullies-v2/rig.js')}; import { player, REEL } from ${at('../bullies-v2/reel.js')}; import { makeFx } from ${at('../bullies-v2/fx/fx.js')}; import { makeFight, TEARS } from ${at('kit/fight.js')}; import { makeShut } from ${at('kit/open.js')};
    ${names.map((n, i) => `import { makeModel as m${i} } from ${at('cast', n, 'model.js')}; import * as a${i} from ${at('cast', n, 'acting.js')};`).join('')}
    window.X = { T, makeRoom, dress, player, REEL, makeFx, makeFight, makeShut, TEARS, crew: { ${names.map((n, i) => `${q(n)}: { makeModel: m${i}, ...a${i} }`).join(',')} } };`;
  const none = {
    name: 'n',
    setup(p) {
      p.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
      p.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
    },
  };
  const js = (
      await build({
        stdin: { contents: source, resolveDir: CREW },
        bundle: true,
        minify: true,
        write: false,
        logLevel: 'error',
        nodePaths: [path.join(game, 'node_modules')],
        plugins: [none],
      })
    ).outputFiles[0].text,
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'open-')),
    page = path.join(tmp, 'p.html');
  fs.writeFileSync(
    page,
    `<!doctype html><meta charset=utf-8><body><script>${js.replaceAll('</script', '<\\/script')}</script>`,
  );
  let b;
  try {
    b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    });
    const p = await b.newPage({ viewport: { width: 400, height: 300 } });
    p.setDefaultTimeout(400000);
    p.on('pageerror', (e) => console.log('ERR', e.message));
    p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 900)));
    await p.goto('file://' + page);
    const u = await p.evaluate(
      async ([names, facts, far, cut, zoom, size, plan, when]) => {
        const { T, makeRoom, dress, player, REEL, makeFx, makeFight, makeShut, TEARS, crew } = window.X,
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
        const fx = makeFx(scene);
        void fx;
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
          REEL[name] = C.REEL ?? REEL[name];
          const mounts = me.mounts,
            fight = makeFight({ joints: me.joints, mounts, core: me.core }),
            state = { time: 3, phase: 'idle', p: 0, move: 0, flash: 0, mode: '', yaw: 0, extra: {} },
            play = player(name, state),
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
            B = new Uint8Array(cut * cut * 4),
            Q = facts[name].mounts.map((x) => x.share);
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
                  if (Math.abs(0.21 * (A[i] - B[i]) + 0.72 * (A[i + 1] - B[i + 1]) + 0.07 * (A[i + 2] - B[i + 2])) > 40)
                    n++;
                return n;
              }),
              k = l.indexOf(Math.max(...l));
            tells.push(`${mounts[m].node} ${l[0]} from the front, most ${l[k]} at ${YAWS[k]}`);
            if (!m || !best[1]) best = [YAWS[k], l[k], m];
          }
          void Q;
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
      },
      [names, facts, +(E.FAR ?? 14), +(E.CUT ?? 300), +(E.ZOOM ?? 1), +(E.SIZE ?? 1024), !!E.PLAN, +(E.AT ?? 0.5)],
    );
    fs.writeFileSync(out, Buffer.from(u[0].split(',')[1], 'base64'));
    console.log(u[1]);
  } finally {
    await b?.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((e) => {
  console.log(e.message.slice(0, 900));
  process.exit(1);
});
