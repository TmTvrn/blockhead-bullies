// Opens the built file in a headless Chromium and goes into every mode: a few
// seconds of play, pause, restart, a few seconds more. Any page error, console
// error, yellow box or request to the network fails it. Then it breaks the game
// on purpose and looks for the box and its reload button.
//   npm run smoke [-- path/to/index.html]
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/* global document, requestAnimationFrame, HTMLCanvasElement, WebGL2RenderingContext */

// Playwright is not a dependency: it is large and only this needs it. It is
// taken from here or from the machine. CI says which version, in ci.yml.
function playwright() {
  try {
    return createRequire(import.meta.url)('playwright');
  } catch {
    console.error('Playwright is missing. npm install --no-save playwright && npx playwright install chromium');
    process.exit(1);
  }
}

const file = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL('../dist/index.html', import.meta.url));
if (!existsSync(file)) {
  console.error(`${file} is not there. Run npm run build first.`);
  process.exit(1);
}
const url = pathToFileURL(file).href;
// GitHub's machines take several times as long as a desk to draw a page.
const WAIT = process.env.CI ? 120_000 : 30_000;
// Long enough to get going, short enough to do them all.
const PLAY = 1500;
// Without a graphics card the processor draws, so only so many at a time.
const AT_ONCE = Math.max(1, Math.min(2, availableParallelism() - 1));
const MODES = [
  // The first goes in from the title, the way a person does.
  ['valley', ''], ['isles', '?isles'], ['city', '?city'], ['arcade', '?arcade'], ['practice', '?practice'],
  ['trailer', '?trailer'], ['full run', '?watch'],
];

// Without a graphics card a frame takes a tenth of a second to draw, and nobody
// looks at these. Every line of the game still runs, one frame in thirty is drawn.
function thin() {
  let frame = 0;
  const count = () => {
    frame++;
    requestAnimationFrame(count);
  };
  requestAnimationFrame(count);
  const context = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, options) {
    return context.call(this, kind, kind === 'webgl2' ? { ...options, antialias: false } : options);
  };
  for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const draw = WebGL2RenderingContext.prototype[name];
    WebGL2RenderingContext.prototype[name] = function (...args) {
      if (frame % 30 === 0) draw.apply(this, args);
    };
  }
}

const { chromium } = playwright();
// A picture without a graphics card, so it runs the same on a build machine.
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const faults = [];

async function open(name, query, { more, before } = {}) {
  const context = await browser.newContext({ viewport: { width: 320, height: 180 }, deviceScaleFactor: 0.5, ...more });
  const page = await context.newPage();
  page.setDefaultTimeout(WAIT);
  const seen = [];
  page.on('pageerror', (e) => seen.push(`page error: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && seen.push(`console: ${m.text()}`));
  page.on('request', (r) => /^(file|data|blob):/.test(r.url()) || faults.push(`${name}: asked the network for ${r.url()}`));
  // Nothing may go out. What is asked for is noted below and stopped here.
  await context.route(/^(https?|wss?):/, (route) => route.abort());
  await page.addInitScript(thin);
  if (before) await page.addInitScript(before);
  await page.goto(url + query);
  return { context, page, seen };
}

// Fails as soon as the yellow box shows, not when the waiting runs out.
async function until(page, ready) {
  await page.waitForFunction(`(${ready})() || !document.querySelector('#error').hidden`);
  const box = await page.evaluate(() => (document.querySelector('#error').hidden ? '' : document.querySelector('#error').textContent));
  if (box) throw new Error(`the error box says: ${box}`);
}
// The game is up and nothing covers it.
const playing = () => document.querySelector('.hud')?.hidden === false && document.querySelector('.pages').hidden;
const paused = () => document.querySelector('.pages')?.hidden === false;
async function run(page) {
  await until(page, playing);
  await page.waitForTimeout(PLAY);
  await until(page, () => true);
}

async function tour([name, query]) {
  const at = Date.now();
  const mark = (w) => process.env.SMOKE_TIMES && console.log(name, w, Date.now() - at);
  const { context, page, seen } = await open(name, query);
  try {
    if (!query) {
      await page.locator('.mode.on').waitFor();
      await page.waitForTimeout(500);
      await page.keyboard.press('Enter');
    }
    mark('open');
    await run(page);
    mark('ran');
    await page.keyboard.press('Escape');
    await until(page, paused);
    // A thumb still jumping as the page lands is ignored, so wait for it.
    await page.waitForTimeout(500);
    const restart = page.locator('.pages button[aria-label$="Restart"]');
    await restart.dispatchEvent('click');
    // With a run to lose it asks first.
    if (await page.locator('.pages button[aria-label="Sure? Restart"]').count()) {
      await page.waitForTimeout(500);
      await restart.dispatchEvent('click');
    }
    mark('paused and restarted');
    await run(page);
    mark('ran again');
  } catch (err) {
    seen.push(err.message.split('\n')[0]);
  }
  faults.push(...seen.map((text) => `${name}: ${text}`));
  await context.close();
}

// Three ways to break it, each with another way of pressing Reload.
const FAULTS = [
  {
    name: 'fault in a frame', query: '?valley',
    go: (page) => page.evaluate(() => {
      WebGL2RenderingContext.prototype.drawElements = () => { throw new Error('forced'); };
    }),
    press: (page, button) => button.click(),
  },
  {
    name: 'fault outside the loop', query: '',
    go: (page) => page.evaluate(() => void setTimeout(() => { throw new Error('forced'); })),
    press: (page) => page.keyboard.press('Enter'),
  },
  {
    name: 'broken promise', query: '', more: { hasTouch: true, isMobile: true },
    go: (page) => page.evaluate(() => void Promise.reject(new Error('forced'))),
    press: (page, button) => button.tap(),
  },
];

async function breakIt({ name, query, more, go, press }) {
  const { context, page, seen } = await open(name, query, { more, before: () => localStorage.setItem('bb.kept', 'safe') });
  const want = (ok, what) => {
    if (!ok) faults.push(`${name}: ${what}`);
  };
  try {
    if (query) await run(page);
    else await page.locator('.mode.on').waitFor();
    await go(page);
    const button = page.locator('#error button');
    await button.waitFor();
    await page.waitForTimeout(800);
    const reports = seen.filter((s) => s.startsWith('console:')).length;
    want(reports === 1, `reported ${reports} times`);
    want(/Version \S+/.test(await page.locator('#error').textContent()), 'the box does not say which version');
    // Menu keys and clicks must not reach the stopped game.
    await page.keyboard.press('KeyM');
    await page.keyboard.press('Escape');
    want(await button.isVisible(), 'a key took the box away');
    await Promise.all([page.waitForEvent('load'), press(page, button)]);
    await until(page, () => document.querySelector('.mode.on') || document.querySelector('.hud')?.hidden === false);
    want(await page.evaluate(() => localStorage.getItem('bb.kept')) === 'safe', 'what was saved is gone');
  } catch (err) {
    want(false, err.message.split('\n')[0]);
  }
  await context.close();
}

const started = Date.now();
try {
  const jobs = [...MODES.map((mode) => () => tour(mode)), ...FAULTS.map((fault) => () => breakIt(fault))];
  const hand = async () => {
    while (jobs.length) {
      // A page that does not even open is a fault like any other.
      await jobs.shift()().catch((err) => faults.push(err.message.split('\n').join(' ')));
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, hand));
} finally {
  await browser.close();
}
const took = `${Math.round((Date.now() - started) / 1000)} s`;
if (faults.length) {
  console.error(`Smoke check failed after ${took}:\n  ${faults.join('\n  ')}`);
  process.exit(1);
}
console.log(`Smoke check passed: ${MODES.length} modes and ${FAULTS.length} forced faults in ${took}.`);
