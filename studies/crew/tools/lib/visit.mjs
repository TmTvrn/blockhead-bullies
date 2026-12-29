// Tries the showroom in a browser without a window, for showroom.mjs --check. First bully by bully: dress him, play every clip, fight him both ways
// (disarmed until he gives up and helps, then on the face until he bursts) and watch the memory. Then as a visitor, with the clock running, at two widths.
import { launch, openPage, urlOf } from '../../../tools/browser.mjs';

/** True when nothing is wrong. What is wrong goes to the console. */
export async function visit(file, loops) {
  const problems = [];
  const browser = await launch();
  const { ids, broken } = await tryEverybody(browser, file, loops, problems);
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ])
    await visitAt(browser, file, { width, height, ids, broken, problems });
  await browser.close();
  console.log(problems.length ? 'PROBLEMS\n' + [...new Set(problems)].join('\n') : 'No errors.');
  return !problems.length;
}

const column = (text = '') => text.padEnd(14);

async function tryEverybody(browser, file, loops, problems) {
  const page = await openPage(browser, urlOf(file, '?still&size=512'), {
    width: 480,
    height: 480,
    tell: (text) => problems.push(text),
    kinds: ['error'],
    ready: 'window.go?.ready',
  });
  const ids = await page.evaluate(() => go.ids);
  for (const id of ids) await tryOne(page, id, problems);
  for (let i = 0; i < loops; i++) {
    const id = ids[i % ids.length];
    const memory = await page.evaluate(async (id) => {
      await go.show(id);
      go.draw();
      return go.memory();
    }, id);
    if (i % 5 === 4 || i < ids.length) console.log(column(`switch ${i + 1}`), id.padEnd(10), memory);
  }
  const broken = await page.evaluate(() => [...go.broken]);
  for (const [id, why] of broken) problems.push(`${id}: ${why}`);
  await page.close();
  return { ids, broken };
}

async function tryOne(page, id, problems) {
  const seen = await page.evaluate((id) => go.test(id), id);
  const facts = `${seen.clips} clips, ${seen.triangles} triangles, ${seen.draws} draws, dressed in ${seen.ms} ms`;
  console.log(column(id), seen.error ? `BROKEN ${seen.error}` : facts, seen.memory);
  if (seen.error) {
    problems.push(`${id}: ${seen.error}`);
    return;
  }
  const fight = await page.evaluate((id) => go.brawl(id).catch((e) => ({ error: e.message })), id);
  if (fight.error) {
    console.log(column(), `FIGHT BROKEN ${fight.error}`);
    problems.push(`${id}, fight: ${fight.error}`);
    return;
  }
  console.log(column(), `fought both ways, ${fight.open} of ${fight.mounts} mounts were open to a tap`);
  if (fight.open < fight.mounts) console.log(column(), 'some mount never came within reach of the camera');
}

// The same page with its clock running, as a visitor gets it: arrival, camera, line-up, and turning the phone on the last page.
async function visitAt(browser, file, { width, height, ids, broken, problems }) {
  const phone = width < 500;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 0.5,
    isMobile: phone,
    hasTouch: phone,
  });
  const page = await context.newPage();
  const must = (ok, what) => ok || problems.push(`${width} wide: ${what}`);
  const comes = (test, timeout, otherwise) =>
    page.waitForFunction(test, null, { timeout }).catch(() => must(false, otherwise));
  const settled = () =>
    page.waitForFunction(() => !document.getElementById('busy').textContent && go.stage.length, null, {
      timeout: 40000,
    });
  const look = () =>
    page.evaluate(() => ({
      want: go.want,
      bodies: go.stage.length,
      count: document.getElementById('count').textContent,
      far: go.view.far,
      aim: go.aim.far,
      frame: go.info.render.frame,
    }));
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  await page.addInitScript(() => {
    const timer = setInterval(() => {
      if (!window.go?.stage[0]) return;
      if (go.stage[0].painted) clearInterval(timer);
      else window.early = go.info.render.frame;
    }, 5);
  });

  // ---- arrival
  await page.goto(urlOf(file, '?size=256&quality=low#bomb'));
  await page.waitForFunction('window.go?.ready', null, { timeout: 55000, polling: 20 });
  const arrival = await look();
  must(arrival.far > 0 && arrival.far < arrival.aim * 3, `camera at ${arrival.far}, not ${arrival.aim}`);
  must(await page.evaluate(() => window.early > 0), 'nothing to see while he is painted');
  await comes(() => go.stage[0].player.name, 6000, 'no attack at arrival');

  // ---- the line-up, turned and turned back
  await page.keyboard.press('l');
  await settled();
  await page.click('#prev');
  await settled();
  const before = await look();
  await page.setViewportSize({ width: height, height: width });
  await page.waitForTimeout(300);
  await settled();
  const turned = await look();
  const fit = Math.min(8, Math.max(3, Math.floor(height / 118)));
  const most = Math.min(fit, ids.length - +turned.want.slice(4) * fit);
  must(
    turned.bodies <= most && turned.bodies >= most - broken.length,
    `line-up not laid out again: ${turned.bodies} on ${turned.count}`,
  );
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(300);
  await settled();
  const after = await look();
  must(after.count === before.count, `another page after turning back: ${before.count}, ${after.count}`);
  await page.keyboard.press('l');
  await comes(() => go.stage[0]?.id === 'bomb', 20000, 'the line-up forgot who was here');
  await comes(() => go.stage[0]?.painted, 60000, 'he is still not painted after a minute');
  const { frame } = await look();
  await page.waitForTimeout(500);
  must((await look()).frame > frame, 'the picture froze');

  // ---- the fight by hand: F, a tap on a mount, buttons large enough and beside each other, F again
  await page.keyboard.press('f');
  await comes(() => go.bout.on, 5000, 'F starts no fight');
  const state = () => page.evaluate(() => go.bout.state);
  for (let i = 0; i < 12 && (await state()) !== 'surrendered'; i++) {
    const [x, y] = await page.evaluate((mount) => go.bout.where(mount), 0);
    await (phone ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
    await page.waitForTimeout(700);
  }
  must((await state()) === 'surrendered', 'taps on the mount do not disarm him');
  await page
    .waitForSelector('#choice button', { timeout: 9000 })
    .catch(() => must(false, 'no choice after the surrender'));
  for (const complaint of await page.evaluate(crowdedButtons)) must(false, complaint);
  await page.keyboard.press('f');
  must(!(await page.evaluate(() => go.bout.on)), 'F does not end the fight');
  console.log(column(`live at ${width}`), `line-up ${before.count}, turned and back: ${after.count}`);
  await context.close();
}

// Runs in the page: which buttons a thumb cannot hit.
function crowdedButtons() {
  const buttons = [...document.querySelectorAll('button')]
    .filter((button) => button.checkVisibility())
    .map((button) => ({ name: button.textContent || button.title, box: button.getBoundingClientRect() }));
  const cutOff = ({ box }) =>
    box.width < 43.5 ||
    box.height < 43.5 ||
    box.left < 0 ||
    box.right > innerWidth + 0.5 ||
    box.bottom > innerHeight + 0.5;
  const overlap = (a, b) =>
    a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  return [
    ...buttons.filter(cutOff).map(({ name }) => `${name} is too small or cut off`),
    ...buttons.flatMap(({ name, box }, i) =>
      buttons
        .slice(i + 1)
        .filter((other) => overlap(box, other.box))
        .map((other) => `${name} lies on ${other.name}`),
    ),
  ];
}
