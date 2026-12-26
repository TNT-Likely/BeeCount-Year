// README assets can only come from the generated public demo on disk.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');
const file = pathToFileURL(path.resolve(__dirname, '../site/index.html')).href;
const out = path.resolve(__dirname, '../docs/demo');
const frames = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'year-frames-'));
async function openDemo(browser, width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    offline: true,
    deviceScaleFactor: 1,
    reducedMotion: width < 600 ? 'reduce' : 'no-preference',
  });
  await page.goto(file);
  await page.locator('#start').waitFor();
  assert.ok(await page.evaluate(() => R.source === 'demo' && locale === 'en' && secret));
  return page;
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
  });
  try {
    const mobile = await openDemo(browser, 390, 844);
    for (const [index, name] of [
      [1, 'ticket'],
      [4, 'gravity'],
      [9, 'home'],
    ]) {
      await mobile.click('#mapBtn');
      await mobile.locator('#routeList button').nth(index).click();
      await mobile.waitForFunction((n) => slide === n && !txn, index);
      await mobile.screenshot({ path: path.join(out, name + '.jpg'), quality: 92 });
    }
    await mobile.close();
    const page = await openDemo(browser, 960, 576);
    let count = 0;
    for (const index of [0, 1, 4, 7, 9]) {
      if (index) await page.locator('.track button').nth(index).click();
      const start = Date.now();
      let still = 0;
      while (still < 14) {
        const tick = Date.now();
        if (await page.evaluate((n) => slide === n && !txn, index)) still++;
        if (tick - start > 18000) throw new Error('Scene timeout');
        await page.screenshot({
          path: path.join(frames, String(count++).padStart(4, '0') + '.png'),
        });
        await page.waitForTimeout(Math.max(0, 95 - (Date.now() - tick)));
      }
    }
    const files=fs.readdirSync(frames).sort().map(name=>path.join(frames,name));
    execFileSync('img2webp',['-loop','0','-d','100','-lossy','-q','65','-m','4',...files,'-o',path.join(out,'orbit.webp')]);
    console.log(count, 'frames captured from the synthetic demo');
  } finally {
    await browser.close();
    fs.rmSync(frames, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
