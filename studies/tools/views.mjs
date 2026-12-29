// Several views from one page in one picture. The body of the three views.cjs (hero-v2, bullies-v2, crew):
//   SIZE=1024 ROUGH=1 node views.cjs <dist name> out.png w h 'code1' 'code2' ...     each code runs in the page, then a picture is taken
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STUDIES, tempFolder } from './bundle.mjs';
import { launch, openPage, run, savePicture, stillQuery, urlOf } from './browser.mjs';

export const views = (study) =>
  run(async () => {
    const [name, out, width, height, ...codes] = process.argv.slice(2);
    const browser = await launch();
    const page = await openPage(browser, urlOf(join(STUDIES, study, 'dist', `${name}.html`), stillQuery()), {
      width: +width,
      height: +height,
      kinds: ['error', 'warning', 'log'],
    });
    const folder = tempFolder('views');
    const pictures = [];
    for (const code of codes) {
      await page.evaluate(code);
      const file = join(folder, `${pictures.length}.png`);
      savePicture(file, await page.evaluate(() => window.go.shot()));
      pictures.push(file);
    }
    await browser.close();
    execFileSync('python3', [fileURLToPath(new URL('grid.py', import.meta.url)), out, ...pictures]);
  });
