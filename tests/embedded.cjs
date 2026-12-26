// Build with "python bundle.py && python demo.py". Use only the public fixture.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const load = (file) => readFileSync(path.resolve(__dirname, '..', file), 'utf8');
const template = load('dist/player.html');
const demo = load('site/index.html');
const data = demo.match(/id="story">([^<]+)<\/script>/)[1];
const story = JSON.parse(Buffer.from(data, 'base64').toString('utf8'));
assert.equal(story.source, 'demo');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--disable-webgl'] });
  try {
    for (const source of ['app', 'web', 'demo']) {
      const page = await browser.newPage({
        offline: true,
        viewport: { width: source === 'web' ? 1240 : 360, height: 780 },
        reducedMotion: 'reduce',
      });
      page.setDefaultTimeout(8000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.name));
      for (const invited of source === 'demo' ? [false] : [false, true]) {
        // Navigate between documents so the player's top-level declarations are fresh.
        await page.goto('about:blank');
        const payload = Buffer.from(JSON.stringify({ ...story, source, invited })).toString('base64');
        const html = template.replaceAll('@YEAR@', story.year).replaceAll('@LABEL@', source).replace('@DATA@', payload);
        await page.setContent(source === 'demo' ? demo : html);
        await page.locator('#universe[data-act="' + (invited ? 1 : 0) + '"]').waitFor();
        const publicPage = source === 'demo';
        assert.equal(await page.locator('#top .logo').isVisible(), publicPage);
        assert.equal(await page.locator('#github').isVisible(), publicPage);
        if (!publicPage) {
          assert.equal(await page.locator('#top .demo').isVisible(), false);
          assert.equal(await page.locator('#music').evaluate((audio) => audio.paused), true);
          await page.locator('#mapBtn').click();
          assert.doesNotMatch(await page.locator('#mapTitle').evaluate((title) => title.parentNode.innerText), /beecount/i);
          await page.keyboard.press('Escape');
        }
        assert.deepEqual(errors, []);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
  console.log('Embedded and public headers, audio defaults and chapter entry passed.');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
