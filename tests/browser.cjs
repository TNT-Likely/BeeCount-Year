// Local checks do not print report values or capture private screenshots.
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url'),
  path = require('node:path');
const assert = require('node:assert/strict'),
  fs = require('node:fs');
const dir = path.join(process.env.HOME, 'Library/Application Support/BeeCount/YearLocal');
const demo = !process.argv.includes('--private') && !process.argv.includes('--fixture');
const sample = demo || process.argv.includes('--fixture'),
  gpu = process.argv.includes('--webgl');
const fullMotion = process.argv.includes('--motion');
let step = 'launch';
const check = (ok) => {
  if (!ok) throw new Error('Failed ' + step);
};
async function verify(browser, width, height) {
  const p = await browser.newPage({
    offline: true,
    deviceScaleFactor: 1,
    viewport: { width, height },
    hasTouch: width < 600,
    isMobile: width < 600,
    acceptDownloads: true,
    reducedMotion: fullMotion ? 'no-preference' : 'reduce',
  });
  const file = demo
    ? path.resolve(__dirname, '../site/index.html')
    : sample
      ? 'checks/fixture.html'
      : 'BeeCount-2026.html';
  const errors = [],
    external = [];
  p.setDefaultTimeout(6500);
  p.on('pageerror', (e) => errors.push(e.name + ' at ' + (e.stack.match(/:\d+:\d+/g) || []).join(',')));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push('console error');
  });
  p.on('request', (r) => {
    if (!/^(file|data|blob):/.test(r.url())) external.push(r.resourceType());
  });
  p.on('websocket', () => external.push('websocket'));
  const click = async (sel) => {
    step = width + ' ' + sel;
    await p.locator(sel).click();
    check(!errors.length);
  };
  const state = async (n) => {
    step = width + ' scene ' + n;
    await p.waitForFunction((n) => idx === n && slide === n && !txn && +root.dataset.act === n, n);
    check(!errors.length);
  };
  const shot = async (name) => {
    if (!sample || demo || width < 360) return;
    check(await p.evaluate(() => R.source === 'test'));
    await p.screenshot({
      path: path.join(dir, 'checks', String(width) + '-' + name + '.jpg'),
      quality: 82,
    });
  };
  try {
    await p.goto(
      pathToFileURL(path.resolve(dir, file)).href + (demo ? '?lang=' + (process.env.STORY_LANG || 'en') : ''),
    );
    await p.locator('#start').waitFor();
    await state(0);
    if (demo)
      check(
        await p.evaluate(
          (lang) => R.source === 'demo' && locale === lang && $('#language').value === lang,
          process.env.STORY_LANG || 'en',
        ),
      );
    check(
      await p.evaluate(() => {
        const source = demo
          ? L('Sample data', '示例账本', '範例帳本')
          : R.source === 'test'
            ? 'Test data'
            : L('Local report', '本机年报', '本機年報');
        const shown = getComputedStyle(document.querySelector('.logo'), '::after').content;
        return (
          document.querySelector('.demo').textContent === source &&
          (innerWidth > 750 || shown.includes(source)) &&
          (demo || !document.body.innerText.includes('示例账本'))
        );
      }),
    );
    check(
      await p.evaluate(
        () =>
          secret &&
          route.length === 14 &&
          R.entries === R.days.reduce((a, b) => a + b, 0) &&
          tracks.length === orbitDays.reduce((a, b) => a + b.particles, 0),
      ),
    );
    if (gpu) check(await p.evaluate(() => !!gl));
    await shot('home');
    await click('#method');
    check(await p.locator('#infoPanel').isVisible());
    await p.keyboard.press('Escape');
    await click('#start');
    await state(1);
    await click('#more');
    await shot('ticket');
    await click('#chooseMemory');
    await state(2);
    check(await p.evaluate(() => trail.day === storyDay[1]));
    await click('#longest');
    check(await p.evaluate(() => lastDay === trail.day));
    await shot('days');
    await click('#next');
    await state(10);
    await click('#opt0');
    check(
      await p.evaluate(() => {
        const { goal, index } = markers[trail.milestone];
        const before = R.days.slice(0, index).reduce((a, b) => a + b, 0);
        return before < goal && before + R.days[index] >= goal;
      }),
    );
    await shot('milestone');
    await click('#revisitDay');
    await state(2);
    check(await p.evaluate(() => trail.day === markers[0].index));
    await click('#next');
    await state(10);
    await click('#next');
    await state(11);
    await click('#opt5');
    check(
      await p.evaluate(
        () =>
          trail.weekday === 5 &&
          week.reduce((n, w) => n + w.count, 0) === R.entries &&
          week.reduce((n, w) => n + w.active, 0) === R.active,
      ),
    );
    await shot('week');
    await click('#next');
    await state(3);
    await click('#opt2');
    check(await p.evaluate(() => trail.guess === 2));
    await shot('clock');
    await click('#next');
    await state(4);
    await click('#more');
    check(await p.evaluate(() => $('#copy .metric').textContent === '••••'));
    await click('#hide');
    check(await p.evaluate(() => !secret && $('#copy .metric').textContent === amount(cats[category].price)));
    await shot('cats');
    await click('#next');
    await state(5);
    await click('#opt1');
    await click('#more');
    await shot('months');
    check(await p.evaluate(() => trail.layer === 1 && $('#copy .metric').textContent === amount(wages[mon])));
    await click('#next');
    await state(12);
    await p.locator('#dial').fill('0');
    check(
      await p.evaluate(
        () => trail.ridge === 0 && $('#ridgeValue').textContent.includes(amount(wages[0] - spend[0])),
      ),
    );
    await click('#hide');
    check(
      await p.evaluate(
        () =>
          $('#ridgeValue').textContent.includes('••••') &&
          $('#dial').getAttribute('aria-valuetext').includes('••••'),
      ),
    );
    await shot('ridge');
    await click('#hide');
    await click('#next');
    await state(6);
    await click('#opt0');
    await click('#opt2');
    await shot('compare');
    check(await p.evaluate(() => trail.compare === 2 && Number.isFinite(comparison(2).old)));
    await click('#next');
    await state(7);
    for (let i = 0; i < 5; i++) await click('#lightDoor');
    check(await p.evaluate(() => trail.collected === 7));
    await shot('hall');
    await click('#lightDoor');
    await state(13);
    await click('#opt1');
    check(
      await p.evaluate(() => trail.letter === 1 && letters.reduce((n, l) => n + l.count, 0) === R.entries),
    );
    await shot('letter');
    await click('#next');
    await state(8);
    await click('#opt2');
    await p.locator('#dial').evaluate((d) => {
      d.value = 13;
      d.dispatchEvent(new Event('input'));
    });
    check(
      await p.evaluate(
        () => trail.deposits === 13 && $('#wishAmount').textContent === amount(13 * 5 * 52 * unit),
      ),
    );
    await shot('wish');
    await click('#returnHome');
    await state(9);
    await shot('end');
    check(
      await p.evaluate(() =>
        [...document.querySelectorAll('.totals b')]
          .map((b) => b.textContent)
          .every((v, i) => v === amount([totals[0], totals[1], totals[0] - totals[1]][i])),
      ),
    );
    await click('#hide');
    check(
      await p.evaluate(() =>
        [...document.querySelectorAll('.totals b')].every((b) => b.textContent === '••••'),
      ),
    );
    await click('#makeCard');
    await p.locator('#art').evaluate((img) => img.decode());
    check(await p.evaluate(() => $('#art').naturalWidth === 1440 && $('#art').naturalHeight === 1920));
    const down = p.waitForEvent('download');
    await click('#save');
    const png = await down;
    check(!(await png.failure()));
    await png.delete();
    await click('#close');
    await click('#mapBtn');
    check(await p.locator('#routePanel').isVisible());
    await shot('map');
    await click('#resetJourney');
    await state(0);
    await click('#overview');
    await state(9);
    check(await p.evaluate(() => secret && localStorage.length === 0 && sessionStorage.length === 0));
    check(!external.length && !errors.length);
    console.log(
      width,
      'x',
      height,
      gpu ? 'WebGL' : 'software',
      fullMotion ? 'animated' : 'reduced motion',
      '14 scenes, privacy, poster, keyboard and no network OK',
    );
  } finally {
    if (errors.length) console.log('Browser issues', errors.slice(0, 3));
    await p.close();
  }
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: [
      '--disable-background-networking',
      '--disable-sync',
      gpu ? '--enable-unsafe-swiftshader' : '--disable-webgl',
    ],
  });
  try {
    for (const [w, h] of fullMotion
      ? [[1280, 800]]
      : gpu
        ? [
            [1280, 800],
            [390, 844],
          ]
        : [
            [1366, 850],
            [390, 844],
            [320, 640],
            [768, 980],
          ])
      await verify(browser, w, h);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error('Error during', step, e.name, e.stack?.match(/browser\.cjs:\d+/g));
  process.exitCode = 1;
});
