// A browser without a window for the tools that take pictures or measure a page. It draws in software, so a picture is the same on every machine.
// Needs playwright, installed globally (NODE_PATH).
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const SOFTWARE = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
// These two come from drawing in software and say nothing about the page.
const NOT_A_COMPLAINT = /GPU stall|SwiftShader/;

export function launch(...moreFlags) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  return chromium.launch({ args: [...SOFTWARE, ...moreFlags] });
}

/**
 * Opens `url` and comes back when the page is ready.
 *   tell(text, kind)   hears every error of the page (kind 'ERR') and what it writes to its console, as far as `kinds` names it
 *   setup(page)        is called before the page loads        ready   an expression, true when the page can be used; null: do not wait
 *   wait               milliseconds, for loading and for everything that is waited for on this page later
 */
export async function openPage(
  browser,
  url,
  { width, height, tell = print, kinds = ['error', 'warning'], setup, ready = BODY_READY, wait = 120000 },
) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.setDefaultTimeout(wait);
  page.on('pageerror', (e) => tell(e.message.slice(0, 900), 'ERR'));
  page.on('console', (m) => {
    if (kinds.includes(m.type()) && !NOT_A_COMPLAINT.test(m.text())) tell(m.text().slice(0, 900), m.type());
  });
  await setup?.(page);
  await page.goto(url);
  if (ready) await page.waitForFunction(ready);
  return page;
}
const BODY_READY = `document.body?.classList.contains('ready')`;
const print = (text, kind) => console.log(kind, text);

export const urlOf = (file, query = '') => pathToFileURL(file).href + query;

/** The query of a bench that stands still until the tool moves it. ROUGH=1: plain paint, quick. SIZE: his paint sheet in pixels. */
export function stillQuery(size) {
  const { ROUGH, SIZE = size } = process.env;
  return `?still${ROUGH ? '&rough' : ''}${SIZE ? `&size=${SIZE}` : ''}`;
}

/** Saves a picture that came out of a page as a data URL. */
export const savePicture = (file, dataUrl) => writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));

/** Runs a tool; if it throws, says why in a few lines instead of a long trace. */
export const run = (tool) =>
  tool().catch((e) => {
    console.log(e.message.slice(0, 900));
    process.exit(1);
  });
