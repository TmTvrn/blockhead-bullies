// node studies/hero-v2/shot.cjs <name|hero> out.png [w] [h] ['code']     one picture of a page in dist/. `code` runs in the page first; what it returns is printed.
const path = require('path');
const { launch, openPage, run, savePicture, urlOf } = require('../tools/browser.mjs');

run(async () => {
  const [name, out, width = 900, height = 900, code] = process.argv.slice(2);
  const browser = await launch();
  const page = await openPage(browser, urlOf(path.join(__dirname, 'dist', `${name}.html`), '?still'), {
    width: +width,
    height: +height,
    kinds: ['error', 'warning', 'log'],
  });
  if (code) console.log((await page.evaluate(code)) ?? '');
  const picture = await page.evaluate(() => window.go?.shot?.());
  if (picture) savePicture(out, picture);
  else await page.screenshot({ path: out });
  await browser.close();
});
