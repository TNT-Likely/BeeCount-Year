const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path');
const live = process.argv.includes('--live');
const record = process.argv.includes('--readme');
assert.ok(!(record && live), 'README images must come from the local sample.');
const file = path.resolve(__dirname, '../public-site/index.html');
const origin = 'https://year.beejz.com/';
async function check(browser, width, lang) {
  const p = await browser.newPage({
    viewport: { width, height: width < 600 ? 760 : 800 },
    hasTouch: width < 600,
    isMobile: width < 600,
    reducedMotion: 'reduce',
    acceptDownloads: true,
  });
  const errors = [],
    out = [];
  p.setDefaultTimeout(live ? 25000 : 8000);
  p.on('pageerror', (e) => errors.push(e.name + ' ' + e.message.slice(0, 90)));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 140));
  });
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) out.push(r.url());
  });
  if (!live)
    await p.route('**/*', (r) =>
      r.request().url().split('#')[0] === origin
        ? r.fulfill({ path: file, contentType: 'text/html' })
        : r.abort(),
    );
  const shot = async (name) => {
    if (record && ['choose', 'review', 'map'].includes(name))
      await p.screenshot({
        path: path.resolve(__dirname, '../docs/demo/', name + '-' + lang + '.jpg'),
        quality: 94,
      });
    if (process.env.SHOTS)
      await p.screenshot({ path: path.join(process.env.SHOTS, name + '-' + width + '.jpg'), quality: 88 });
  };
  try {
    const response = await p.goto(origin + '#join');
    assert.equal(response.status(), 200);
    assert.equal(await p.locator('link[rel="canonical"]').getAttribute('href'), origin);
    assert.equal(await p.locator('meta[property="og:image"]').getAttribute('content'), origin + 'cover.jpg');
    assert.equal(await p.locator('meta[property="og:url"]').getAttribute('content'), origin);
    if (live) {
      const headers = response.headers();
      assert.match(headers['content-security-policy'], /connect-src 'none'/);
      assert.match(headers['content-security-policy'], /frame-ancestors 'none'/);
      assert.match(headers['cache-control'], /\bno-transform\b/i);
      assert.equal(await p.locator('script[src]').count(), 0);
      assert.equal(headers['referrer-policy'], 'no-referrer');
      assert.equal(headers['x-frame-options'], 'DENY');
    }
    await p.locator('#import').waitFor();
    await p.click('#try');
    await p.selectOption('#lang', lang);
    const child = p.frameLocator('iframe');
    await child.locator('#start').waitFor();
    await shot('intro');
    await child.locator('#toggleTop').click();
    await p.locator('header').waitFor({ state: 'hidden' });
    await child.locator('#top').waitFor({ state: 'hidden' });
    await child
      .locator('#toggleTop')
      .evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
      );
    assert.equal(await child.locator('#toggleTop').getAttribute('aria-expanded'), 'false');
    assert.equal(await child.locator('#footer').isVisible(), true);
    await shot('folded');
    await child.locator('#toggleTop').click();
    await p.locator('header').waitFor();
    await child.locator('#top').waitFor();
    await p.click('#openImport');
    await shot('choose');
    const down = p.waitForEvent('download');
    await p.click('#example');
    const example = await down;
    const input = p.locator('#file');
    await input.setInputFiles({ name: 'broken.csv', mimeType: 'text/csv', buffer: Buffer.from('broken') });
    await p.locator('#error').waitFor();
    await input.setInputFiles({
      name: example.suggestedFilename(),
      mimeType: 'text/csv',
      buffer: fs.readFileSync(await example.path()),
    });
    await p.locator('#options').waitFor();
    await p.selectOption('#year', '2025');
    await p.selectOption('#cycle', '10');
    await shot('review');
    await p.click('#create');
    await child.locator('#start').waitFor();
    const frame = async () => (await p.locator('iframe').elementHandle()).contentFrame();
    assert.deepEqual(await (await frame()).evaluate(() => [R.source, R.year, R.firstDay, locale, secret]), [
      'csv',
      2025,
      10,
      lang,
      true,
    ]);
    await p.click('#quiz');
    await p.locator('#profileName').waitFor();
    const name = { en: 'Joyful Black Hole', 'zh-CN': '快乐黑洞', 'zh-TW': '快樂黑洞' }[lang];
    assert.equal(await p.innerText('#profileName'), name);
    assert.equal(await p.locator('#social [data-answer]').count(), 0);
    assert.equal(await p.locator('#retrySocial').isVisible(), false);
    await p.click('#social .close');
    await child.locator('#overview').click();
    await child.locator('#makeCard').click();
    await child.locator('#art').evaluate((el) => el.decode());
    await shot('map');
    const png = p.waitForEvent('download');
    await child.locator('#save').click();
    const saved = await png;
    assert.equal(await saved.failure(), null);
    if (process.env.SHOTS) await saved.saveAs(path.join(process.env.SHOTS, 'public-' + width + '.png'));
    await child.locator('#keepsake>div button').last().click();
    await p.locator('#invitation').waitFor();
    assert.equal(await p.inputValue('#link'), origin + '?lang=' + lang + '#play');
    await p.click('#invitation .close');
    await p.click('#openImport');
    await child.locator('#start').waitFor();
    assert.equal(await (await frame()).evaluate(() => R.source), 'sample');
    await p.click('#quiz');
    await p.locator('#social [data-answer="0"]').waitFor();
    assert.equal(await p.getAttribute('#saveSocial', 'href'), null);
    await p.click('#social .close');
    await p.click('#openImport');
    const synthetic =
      '类型,分类,金额,币种,备注,时间\n支出,</script><img>,81.90,USD,PRIVATE,2024-01-15 13:00:00\n收入,Food,9,CNY,PRIVATE,2024-03-01 14:01:00';
    await input.setInputFiles({ name: 'PRIVATE.csv', mimeType: 'text/csv', buffer: Buffer.from(synthetic) });
    await p.locator('#options').waitFor();
    await p.selectOption('#currency', 'USD');
    await p.click('#create');
    await child.locator('#start').waitFor();
    assert.deepEqual(await (await frame()).evaluate(() => [R.entries, R.totals, route.length]), [
      1,
      ['0', '8190'],
      5,
    ]);
    await p.click('#quiz');
    assert.equal(await p.innerText('#profileName'), lang === 'en' ? 'New Planet' : '新生行星');
    await p.click('#inviteSocial');
    await p.click('#invitation [data-wish="2"]');
    assert.equal(await p.inputValue('#link'), origin + '?lang=' + lang + '#pair=2');
    await p.click('#invitation .close');
    await p.click('#social .close');
    await child.locator('#start').click();
    await child.locator('#chooseMemory').click();
    await child.locator('#longest').click();
    assert.ok(!(await p.evaluate(() => document.documentElement.outerHTML.includes('PRIVATE'))));
    assert.deepEqual(await p.evaluate(() => [localStorage.length, sessionStorage.length, location.href]), [
      0,
      0,
      origin + '#join',
    ]);
    assert.deepEqual(out, [origin]);
    await p.reload();
    await p.locator('#import').waitFor();
    await p.click('#try');
    await child.locator('#start').waitFor();
    assert.equal(await (await frame()).evaluate(() => R.source), 'sample');
    assert.deepEqual(errors, []);
    console.log(
      lang,
      width,
      'sample, import, cutoff, currency, sandbox, PNG, invite and clear passed, no outgoing requests',
    );
  } finally {
    if (errors.length) console.log(errors.slice(0, 3));
    await p.close();
  }
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--disable-background-networking', '--disable-webgl'],
  });
  try {
    const cases = record
      ? [
          [390, 'en'],
          [390, 'zh-CN'],
        ]
      : [
          [1280, 'en'],
          [390, 'zh-CN'],
          [320, 'zh-TW'],
        ];
    for (const [w, l] of cases) await check(browser, w, l);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message.slice(0, 390), e.stack?.match(/campaign\.cjs:\d+/g));
  process.exitCode = 1;
});
