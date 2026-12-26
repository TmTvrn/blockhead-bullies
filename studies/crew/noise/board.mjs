// The noises measured, because nobody here can listen. Called by `node tools/noise.mjs --board`. Everything goes through the same desk as on the page, into an OfflineAudioContext.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
// What the real thing should have. middle: of the spectrum in Hz. long: ms until it is 30 dB down. rise: ms until it has half its full strength, at most. crooked: share of its partials that would fit one harmonic row, at most (a tune fits, tin does not).
const T = (what, middle, long, rise = 30, crooked = 0.9) => ({ what, middle, long, rise, crooked }),
  any = 3000;
export const WANT = {
  tin: T('thin sheet metal', [1000, 4500], [80, 400], 10),
  lid: T('small tin lid', [1000, 4500], [60, 300], 10),
  clink: T('steel on steel', [1500, 6000], [60, 350], 10),
  nick: T('a screw', [1700, 7000], [10, 150], 10),
  slab: T('thick plate', [500, 2500], [40, 300], 10),
  clatter: T('loose parts', [600, 3500], [250, 600], any),
  rattle: T('loose tin', [1000, 5000], [250, 600], any),
  settle: T('a lid spins to rest', [700, 4000], [900, 1700], any),
  brass: T('brass, struck: yes', [1500, 5000], [300, 1200], 10),
  no: T('shut armour: no', [200, 700], [30, 180], 10),
  face: T('dent in tin', [400, 3000], [200, 700], 40),
  clap: T('two hard gloves', [500, 3000], [15, 200], 12),
  rip: T('rivets, tear, spring', [700, 3500], [500, 1700], any),
  last: T('he comes apart', [400, 3000], [1000, 2400], any),
  knock: T('hollow plastic', [300, 1200], [20, 200], 10),
  thud: T('something heavy, soft', [150, 900], [40, 250], 12),
  rubber: T('rubber sole', [150, 700], [40, 220], 12),
  step: T('small tin foot', [450, 2500], [20, 200], 10),
  wetstep: T('wet sole', [400, 2500], [100, 350], any),
  glass: T('glass marble', [2000, 7000], [50, 350], 8),
  stamp: T('steel on the floor', [350, 2000], [120, 500], 15),
  slam: T('all of him on the floor', [300, 1800], [250, 1000], 15),
  blast: T('bang and scrap', [500, 4500], [700, 1700], 60),
  chips: T('crumbs', [700, 3500], [250, 600], any),
  tick: T('small ratchet', [1500, 6000], [3, 120], 8),
  tock: T('big ratchet', [600, 3000], [10, 150], 10),
  wind: T('winding up', [900, 5000], [400, 700], any),
  crank: T('crank without oil', [500, 3000], [500, 900], any),
  grit: T('chain, treads', [700, 3500], [200, 450], any),
  unlatch: T('latch', [900, 4500], [60, 250], any),
  free: T('latch springs free: open', [1500, 6000], [60, 250], 45),
  shut: T('dull clunk: shut', [200, 700], [20, 150], 10),
  tink: T('dead metal: wrong moment', [1200, 4500], [15, 90], 8),
  boing: T('spring', [250, 1500], [250, 900], 60, 1),
  sproing: T('big spring', [300, 1800], [350, 1200], 60, 1),
  ping: T('small spring', [500, 3000], [100, 400], 40, 1),
  creak: T('dry hinge', [500, 2500], [200, 500], any),
  creakup: T('dry hinge, fast', [500, 2500], [200, 500], any),
  creakdown: T('hinge gives up', [500, 2500], [600, 1300], any),
  squeak: T('dry pin', [900, 4500], [60, 250], any, 1),
  honk: T('rubber bulb', [250, 1500], [150, 400], any, 1),
  flap: T('air through loose tin', [200, 1500], [350, 800], any, 1),
  scrape: T('metal on floor', [1000, 5000], [200, 500], any),
  squelch: T('wet sponge', [300, 1800], [250, 500], any),
  splat: T('slime lands', [400, 2800], [250, 650], 60),
  drip: T('drop', [600, 2000], [40, 200], 40, 1),
  glug: T('air under water', [180, 1200], [120, 400], any, 1),
  spray: T('slime jet', [1500, 5000], [300, 700], any),
  pop: T('cork', [350, 2200], [20, 180], 15, 1),
  puff: T('soft dust', [500, 3000], [100, 350], any),
  steam: T('steam', [3000, 9000], [250, 700], 120),
  cough: T('exhaust', [250, 1600], [100, 400], any),
  whoosh: T('air past an arm', [800, 4500], [150, 400], any),
  suck: T('breath in', [900, 4500], [300, 700], any),
  wheeze: T('leaky bellows', [900, 4000], [120, 400], any),
  spark: T('sparks', [3000, 9000], [60, 300], any),
  launch: T('rocket leaves', [700, 4500], [400, 1000], any),
  hiss: T('steam, steady', [3000, 9000], null, any),
  rocket: T('flame', [700, 5000], null, any),
  sizzle: T('fuse', [3000, 10000], null, any),
  grind: T('steel on stone', [1000, 5000], null, any),
  whir: T('blades in air', [800, 4500], null, any),
  rush: T('wind of his run', [800, 4500], null, any),
  rubble: T('crumbling floor', [500, 3000], null, any),
  marbles: T('many glass balls', [1800, 7000], null, any),
  slosh: T('slime in a pail', [400, 2500], null, any),
  unwind: T('coil runs out: dizzy', [600, 4500], null, any),
};
const GROUP = [
  ['Hero', 'brass no face clap rip last free shut tink'],
  ['Tin and steel', 'tin lid clink nick slab clatter rattle settle step stamp slam blast'],
  ['Clockwork and springs', 'tick tock wind crank grit unlatch boing sproing ping unwind'],
  ['Joints', 'creak creakup creakdown squeak honk flap scrape'],
  ['Plastic, rubber, glass', 'knock thud rubber glass chips'],
  ['Sponge and slime', 'squelch splat wetstep drip glug spray pop slosh'],
  ['Air and fire', 'puff steam cough whoosh suck wheeze spark launch hiss rocket sizzle rush whir'],
  ['Beds of crumbs', 'grind rubble marbles'],
];

export async function board(here, args) {
  const need = createRequire(join(here, '../../game/package.json')),
    { build } = need('esbuild');
  let chromium;
  try {
    ({ chromium } = createRequire(import.meta.url)('playwright'));
  } catch {
    ({ chromium } = createRequire('/opt/node-tools/node_modules/')('playwright'));
  }
  const js = (
    await build({
      stdin: {
        contents: `export { makeNoise, MIX } from './noise/ear.js'; export { bakery } from './noise/bake.js';`,
        resolveDir: here,
      },
      bundle: true,
      write: false,
      format: 'iife',
      globalName: 'K',
      logLevel: 'silent',
    })
  ).outputFiles[0].text;
  const b = await chromium.launch({
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--autoplay-policy=no-user-gesture-required',
      ],
    }),
    p = await b.newPage({ viewport: { width: 1560, height: 1000 } });
  p.on('pageerror', (e) => console.log('page: ' + e.message));
  await p.setContent('<body style="margin:0;background:#fcfcfb"></body>');
  await p.addScriptTag({ content: js });
  const known = await p.evaluate(() => Object.keys(K.MIX)),
    miss = known.filter((n) => !WANT[n]);
  if (miss.length) throw new Error('board.mjs does not know: ' + miss);
  const seen = GROUP.flatMap((g) => g[1].split(' ')),
    lost = known.filter((n) => !seen.includes(n));
  if (lost.length) throw new Error('not on the board: ' + lost);
  const rows = await p.evaluate(
    async ({ WANT, GROUP }) => {
      const R = 44100,
        ear = K.bakery(R).loudness,
        db = (x) => 20 * Math.log10(Math.max(1e-6, x)),
        N = 2048,
        win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)),
        rows = [],
        pictures = {};
      const fft = (re, im) => {
        const n = re.length;
        for (let i = 1, j = 0; i < n; i++) {
          let q = n >> 1;
          for (; j & q; q >>= 1) j ^= q;
          j ^= q;
          if (i < j) {
            [re[i], re[j]] = [re[j], re[i]];
            [im[i], im[j]] = [im[j], im[i]];
          }
        }
        for (let l = 2; l <= n; l <<= 1)
          for (let k = 0; k < l / 2; k++) {
            const a = (-2 * Math.PI * k) / l,
              c = Math.cos(a),
              s = Math.sin(a);
            for (let i = k; i < n; i += l) {
              const j = i + l / 2,
                x = re[j] * c - im[j] * s,
                y = re[j] * s + im[j] * c;
              re[j] = re[i] - x;
              im[j] = im[i] - y;
              re[i] += x;
              im[i] += y;
            }
          }
      };
      for (const name of Object.keys(K.MIX)) {
        const w = WANT[name],
          beds = !w.long,
          long = beds ? 2.8 : 3.4,
          ac = new OfflineAudioContext(1, R * long, R),
          n = K.makeNoise({ on: false });
        n.open(ac, [name]);
        n.toggle(true);
        const keep = Math.random;
        Math.random = () => 0.5;
        if (beds) n.bed({ beds: new Map(), p: 1 }, name, 1, 0, 0, 0);
        else n.play(name, 0, 0, 0, 1, 1, /* the lid of a fresh desk is pressed down for half a second */ 0.8);
        Math.random = keep;
        const x = (await ac.startRendering()).getChannelData(0);
        let peak = 0,
          bad = 0;
        for (let i = 0; i < x.length; i++) {
          const a = Math.abs(x[i]);
          if (!(a <= 1)) bad++;
          if (a > peak) peak = a;
        }
        let begin = beds ? Math.floor(0.8 * R) : 0;
        while (begin < x.length && Math.abs(x[begin]) < peak * 0.03) begin++;
        const H = 220,
          env = [];
        for (let i = begin; i + H < x.length; i += H) {
          let e = 0;
          for (let k = 0; k < H; k++) e += x[i + k] ** 2;
          env.push(Math.sqrt(e / H));
        }
        const top = Math.max(...env);
        let end = env.length - 1;
        while (end > 0 && env[end] < top * 0.0316) end--;
        let rise = 0;
        {
          let e = 0,
            best = 0;
          const M = 66,
            q = new Float64Array(x.length);
          for (let i = begin; i < x.length; i++) {
            e += x[i] ** 2 - (i - M >= 0 ? x[i - M] ** 2 : 0);
            q[i] = e;
            best = Math.max(best, e);
          }
          for (let i = begin; i < x.length; i++)
            if (q[i] >= best * 0.25) {
              rise = ((i - begin) / R) * 1000;
              break;
            }
        }
        const spec = [],
          sum = new Float64Array(N / 2);
        for (let i = begin - 256; i < begin + (beds ? 1.5 : Math.min(2.2, (end * H) / R + 0.05)) * R; i += 512) {
          const re = new Float64Array(N),
            im = new Float64Array(N);
          for (let k = 0; k < N; k++) re[k] = (x[i + k] ?? 0) * win[k];
          fft(re, im);
          const s = new Float32Array(N / 2);
          for (let k = 0; k < N / 2; k++) {
            const v = re[k] ** 2 + im[k] ** 2;
            s[k] = v;
            sum[k] += v;
          }
          spec.push(s);
        }
        let a = 0,
          c = 0;
        for (let k = 3; k < N / 2; k++) {
          a += sum[k];
          c += sum[k] * k;
        }
        const middle = ((c / a) * R) / N;
        // Its strongest partials; how many of them would fit one row of harmonics?
        const big = 1 << 15,
          re = new Float64Array(big),
          im = new Float64Array(big);
        for (let k = 0; k < big; k++) re[k] = (x[begin + k] ?? 0) * (0.5 + 0.5 * Math.cos((Math.PI * k) / big));
        fft(re, im);
        const s = Float64Array.from({ length: big / 2 }, (_, k) => Math.hypot(re[k], im[k])),
          peaks = [];
        for (let k = 60; k < big / 2 - 12; k++) {
          let m = true;
          for (let q = 1; q < 12 && m; q++) m = s[k] > s[k - q] && s[k] >= s[k + q];
          if (m) peaks.push([(k * R) / big, s[k]]);
        }
        peaks.sort((u, v) => v[1] - u[1]);
        const P = peaks.slice(0, 9).filter((u) => u[1] > peaks[0][1] * 0.08);
        let fit = 0;
        if (P.length > 4)
          for (let f = Math.min(...P.map((u) => u[0])) * 0.49; f < 2500; f *= 1.003) {
            let hit = 0;
            for (const [q] of P)
              if (Math.abs(q / f - Math.round(q / f)) < 0.02 * Math.min(3, Math.round(q / f)) && q > f * 0.9) hit++;
            fit = Math.max(fit, hit / P.length);
          }
        rows.push({
          name,
          peak: db(peak),
          loud: db(ear(x)),
          long: beds ? null : (end * H * 1000) / R,
          rise,
          middle,
          fit: P.length > 4 ? fit : null,
          partials: P.length,
          bad,
        });
        pictures[name] = spec;
      }
      // The board: small multiples, one hue, the same axes for all: 1.5 s across, 100 Hz to 16 kHz upward.
      const c = document.createElement('canvas'),
        W = 176,
        G = 92,
        X0 = 44,
        per = 8,
        g = c.getContext('2d'),
        lay = [];
      let y = 92;
      for (const [title, list] of GROUP) {
        const l = list.split(' ');
        lay.push([title, l, y]);
        y += 30 + Math.ceil(l.length / per) * (G + 46);
      }
      c.width = 1560;
      c.height = y + 10;
      document.body.append(c);
      g.fillStyle = '#fcfcfb';
      g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = '#0b0b0b';
      g.font = '600 22px system-ui';
      g.fillText('Noises of the crew: what sounds when, and how high', X0, 34);
      g.font = '14px system-ui';
      g.fillStyle = '#52514e';
      g.fillText(
        'Each picture: 1.5 seconds across, 100 Hz to 16 kHz upward (lines at 1 and 4 kHz). Dark = strong, 60 dB down to paper. Under it: middle of the spectrum, length to -30 dB. A cross = outside what the real thing has.',
        X0,
        58,
      );
      const ramp = [
          [252, 252, 251],
          [205, 226, 251],
          [134, 182, 239],
          [57, 135, 229],
          [24, 79, 149],
          [13, 54, 107],
        ],
        shade = (u) => {
          const v = Math.max(0, Math.min(0.999, u)) * 5,
            i = Math.floor(v),
            f = v - i;
          return ramp[i].map((q, k) => Math.round(q + (ramp[i + 1][k] - q) * f));
        };
      for (const [title, list, top] of lay) {
        g.fillStyle = '#0b0b0b';
        g.font = '600 15px system-ui';
        g.fillText(title, X0, top + 12);
        list.forEach((name, i) => {
          const x = X0 + (i % per) * (W + 12),
            yy = top + 26 + Math.floor(i / per) * (G + 46),
            spec = pictures[name],
            r = rows.find((q) => q.name === name),
            w = WANT[name],
            img = g.createImageData(W, G);
          let most = 0;
          for (const s of spec) for (const v of s) most = Math.max(most, v);
          for (let q = 0; q < W; q++) {
            const s = spec[Math.floor(((q / W) * 1.5 * R) / 512)];
            for (let k = 0; k < G; k++) {
              const lo = 100 * 160 ** (1 - (k + 1) / G),
                hi = 100 * 160 ** (1 - k / G);
              let v = 0;
              if (s)
                for (let f = Math.floor((lo * N) / R); f <= Math.ceil((hi * N) / R); f++) v = Math.max(v, s[f] ?? 0);
              const [a, b, d] = shade(1 + (10 * Math.log10(v / most + 1e-12)) / 60),
                o = (k * W + q) * 4;
              img.data.set([a, b, d, 255], o);
            }
          }
          g.putImageData(img, x, yy);
          g.strokeStyle = '#e1e0d9';
          g.lineWidth = 1;
          g.strokeRect(x - 0.5, yy - 0.5, W + 1, G + 1);
          g.globalAlpha = 0.5;
          for (const f of [1000, 4000]) {
            const h = yy + G * (1 - Math.log(f / 100) / Math.log(160));
            g.beginPath();
            g.moveTo(x, h);
            g.lineTo(x + W, h);
            g.stroke();
          }
          g.globalAlpha = 1;
          if (i % per === 0) {
            g.fillStyle = '#898781';
            g.font = '11px system-ui';
            g.fillText('4k', x - 20, yy + G * (1 - Math.log(40) / Math.log(160)) + 4);
            g.fillText('1k', x - 20, yy + G * (1 - Math.log(10) / Math.log(160)) + 4);
          }
          const ok =
            r.middle >= w.middle[0] &&
            r.middle <= w.middle[1] &&
            (!w.long || (r.long >= w.long[0] && r.long <= w.long[1])) &&
            r.rise <= w.rise &&
            (r.fit === null || r.fit <= w.crooked) &&
            !r.bad;
          r.ok = ok;
          g.fillStyle = '#0b0b0b';
          g.font = '600 13px system-ui';
          g.fillText(name + (ok ? '' : '  ✕'), x, yy + G + 15);
          g.fillStyle = '#52514e';
          g.font = '11.5px system-ui';
          g.fillText(`${w.what}`, x, yy + G + 29);
          const t = `${(r.middle / 1000).toFixed(1)} kHz${r.long ? `  ${Math.round(r.long)} ms` : '  bed'}`;
          g.fillText(t, x + W - g.measureText(t).width, yy + G + 15);
        });
      }
      return rows;
    },
    { WANT, GROUP },
  );
  const file = args.find((a) => /\.(jpg|png)$/.test(a)) ?? join(here, 'reviews/noise.jpg');
  await p
    .locator('canvas')
    .screenshot({
      path: file,
      type: file.endsWith('png') ? 'png' : 'jpeg',
      ...(file.endsWith('png') ? {} : { quality: 86 }),
    });
  await p.close();
  for (const r of rows)
    if (!r.ok || args.includes('--all')) {
      const w = WANT[r.name];
      console.log(
        `${r.ok ? 'ok ' : 'NO '} ${r.name.padEnd(10)} middle ${r.middle.toFixed(0)} (${w.middle})  long ${r.long?.toFixed(0) ?? 'bed'} (${w.long})  rise ${r.rise.toFixed(1)} (${w.rise})  row ${r.fit?.toFixed(2) ?? '-'} (${w.crooked})  peak ${r.peak.toFixed(1)}  loud ${r.loud.toFixed(1)} dB`,
      );
    }
  const stage = await fights(b, here, args);
  await b.close();
  console.log(file);
  return { rows, stage };
}

// The real page: a fight blow by blow, his attack, a line-up; the ear, the voices and the desk as the visitor has them, only the loudspeaker is an OfflineAudioContext.
async function fights(b, here, args) {
  const page = join(here, 'dist/showroom.html');
  if (!existsSync(page)) {
    console.log('no dist/showroom.html: run tools/showroom.mjs first');
    return [];
  }
  const out = [],
    names = args.includes('--quick')
      ? ['walker']
      : ['walker', 'cobra', 'striker', 'beetle', 'thunderloop', 'bubbler', 'tuba', 'boxer', 'siphon', 'snapper'];
  const p = await b.newPage({ viewport: { width: 390, height: 390 } });
  p.on('pageerror', (e) => console.log('page: ' + e.message));
  await p.goto(`file://${page}?still&size=256#${names[0]}`);
  await p.waitForFunction('window.go?.ready', null, { timeout: 120000 });
  for (const what of [
    ...names.flatMap((n) => [
      [n, 'attack'],
      [n, 'fight'],
    ]),
    ['row:1', 'line-up, all attack'],
  ]) {
    const r = await p.evaluate(async ([id, how]) => {
      const go = window.go,
        n = go.noise,
        R = 44100;
      await go.show(id);
      const log = {},
        long = how === 'fight' ? 24 : 12,
        ac = new OfflineAudioContext(2, R * long, R);
      n.shift = 0;
      n.open(ac, window.BAKED ? [] : true);
      let t = 0,
        most = 0,
        starts = 0;
      const events = [];
      n.log = (name) => {
        log[name] = (log[name] ?? 0) + 1;
        starts++;
      };
      n.toggle(true);
      const before = n.dropped,
        run = (s) => {
          for (let i = 0; i < s * 60; i++) {
            go.step(1 / 60);
            t += 1 / 60;
            n.shift = t;
            most = Math.max(most, n.voices);
          }
        };
      if (how === 'fight') {
        go.bout.start(go.stage[0]);
        run(1);
        for (let i = 0; i < go.bout.count; i++)
          for (let k = 0; k < 4 && go.bout.record.mounts[i] > 0; k++) {
            events.push([t, go.bout.strike(i)]);
            run(1.1);
          }
        run(3);
        go.bout.again();
        run(0.5);
        for (let k = 0, last = ''; k < 9 && last !== 'burst'; k++) {
          last = go.bout.strike('core');
          events.push([t, last]);
          run(0.8);
        }
        run(Math.max(0, Math.min(6, long - t - 0.5)));
        go.bout.stop();
      } else {
        go.play(Object.keys(go.stage[0].c.REEL)[0]);
        if (how.startsWith('line')) for (const s of go.stage) s.player.play(Object.keys(s.c.REEL)[0]);
        run(long - 0.5);
      }
      n.log = null;
      const x = await ac.startRendering(),
        L = x.getChannelData(0),
        Q = x.getChannelData(1);
      let peak = 0,
        sum = 0,
        loud = 0,
        bad = 0;
      for (let i = 0; i < L.length; i++) {
        const a = Math.max(Math.abs(L[i]), Math.abs(Q[i]));
        if (!(a <= 1)) bad++;
        peak = Math.max(peak, a);
        sum += L[i] ** 2;
      }
      const W = R * 0.4;
      for (let i = 0; i + W < L.length; i += W / 2) {
        let e = 0;
        for (let k = 0; k < W; k++) e += L[i + k] ** 2 + Q[i + k] ** 2;
        loud = Math.max(loud, e / W / 2);
      }
      const db = (v) => 20 * Math.log10(Math.max(1e-6, v));
      return {
        id,
        how,
        peak,
        mean: db(Math.sqrt(sum / L.length)),
        loud: db(Math.sqrt(loud)),
        bad,
        most,
        starts,
        dropped: n.dropped - before,
        kinds: Object.keys(log).length,
        events: events.map(([t, w]) => `${t.toFixed(1)} ${w}`).join(', '),
      };
    }, what);
    out.push(r);
    console.log(
      `${r.id.padEnd(12)} ${r.how.padEnd(20)} peak ${r.peak.toFixed(2)}  loudest .4 s ${r.loud.toFixed(1)} dB  mean ${r.mean.toFixed(1)} dB  over 1: ${r.bad}  most voices ${r.most}  noises ${r.starts} of ${r.kinds} kinds, stopped for others ${r.dropped}`,
    );
  }
  await p.close();
  return out;
}
