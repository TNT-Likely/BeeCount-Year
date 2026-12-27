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
  const browser = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ['--disable-webgl', '--autoplay-policy=no-user-gesture-required'],
  });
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
      if (source === 'app')
        await page.addInitScript(() => {
          window.YearPoster = {
            postMessage(message) {
              if (message !== 'ready') return;
              window.readyScene = document.getElementById('universe').dataset.act;
              window.setAnnualActive(true);
            },
          };
        });
      for (const invited of source === 'demo' ? [false] : [false, true]) {
        // Navigate between documents so the player's top-level declarations are fresh.
        await page.goto('about:blank');
        const payload = Buffer.from(JSON.stringify({ ...story, source, invited })).toString('base64');
        const html = template
          .replaceAll('@YEAR@', story.year)
          .replaceAll('@LABEL@', source)
          .replace('@DATA@', payload);
        await page.setContent(source === 'demo' ? demo : html);
        await page.locator('#universe[data-act="' + (invited ? 1 : 0) + '"]').waitFor();
        const publicPage = source === 'demo';
        assert.equal(await page.locator('#top .logo').isVisible(), publicPage);
        assert.equal(await page.locator('#github').isVisible(), publicPage);
        if (!publicPage) {
          assert.equal(await page.locator('#top .demo').isVisible(), false);
          if (source === 'app') {
            await page.waitForFunction(
              () => !music.paused && music.currentTime > 0 && !$('#sound').classList.contains('muted'),
            );
            assert.equal(await page.evaluate(() => window.readyScene), invited ? '1' : '0');
            await page.evaluate(() => window.setAnnualActive(false));
            assert.equal(await page.evaluate(() => music.paused), true);
            await page.evaluate(() => window.setAnnualActive(true));
            await page.waitForFunction(() => !music.paused);
            await page.locator('#sound').click();
            await page.evaluate(() => {
              window.setAnnualActive(false);
              window.setAnnualActive(true);
            });
            await page.locator('#next').click();
            assert.equal(
              await page.evaluate(() => music.paused && $('#sound').classList.contains('muted')),
              true,
            );
          } else {
            assert.equal(await page.locator('#music').evaluate((audio) => audio.paused), true);
          }
          await page.locator('#mapBtn').click();
          assert.doesNotMatch(
            await page.locator('#mapTitle').evaluate((title) => title.parentNode.innerText),
            /beecount/i,
          );
          await page.keyboard.press('Escape');
        }
        assert.deepEqual(errors, []);
      }
      await page.close();
    }
    await checkFirstPaint(browser);
    await checkShortReports(browser);
    await checkBlockedPlayback(browser);
  } finally {
    await browser.close();
  }
  console.log('Embedded and public headers, audio defaults and chapter entry passed.');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

// An April 10 start to the second reporting quarter keeps April 9 in Q1.
// Dates are UTC calendar labels, independent of the viewer's local time.
async function checkShortReports(browser) {
  const page = await browser.newPage({
    offline: true,
    timezoneId: 'America/Los_Angeles',
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const open = async (rows, amounts) => {
    await page.goto('about:blank');
    const days = Array(366).fill(0);
    for (const [i, count] of rows) days[i] = count;
    const entries = days.reduce((n, count) => n + count, 0);
    const hours = Array(24).fill(0);
    hours[13] = entries;
    const monthlyDays = Array(12).fill(0);
    monthlyDays[2] = rows.length - 1;
    monthlyDays[3] = 1;
    const months = monthlyDays.map((d) => ['0', String(125 * d)]);
    const summary = {
      ...story,
      source: 'web',
      firstDay: 10,
      year: 2024,
      start: '2024-01-10',
      through: '2024-04-16',
      fullYear: false,
      days,
      hours,
      monthlyDays,
      entries,
      active: rows.length,
      monthCount: 4,
      incomeCount: 0,
      expenseCount: entries,
      previous: null,
      categories: [],
      missing: amounts ? 0 : 1,
      totals: amounts ? ['0', String(125 * rows.length)] : null,
      months: amounts ? months : null,
    };
    await page.setContent(
      template
        .replaceAll('@YEAR@', '2024')
        .replaceAll('@LABEL@', 'web')
        .replace('@DATA@', Buffer.from(JSON.stringify(summary)).toString('base64')),
    );
    await page.waitForFunction(() => document.getElementById('boot').hidden);
    return page.evaluate(() => route);
  };
  assert.deepEqual(
    await open(
      [
        [90, 20],
        [91, 9],
      ],
      false,
    ),
    [0, 1, 2, 8, 9],
  );
  assert.deepEqual(
    await open(
      [
        [90, 25],
        [91, 25],
      ],
      false,
    ),
    [0, 1, 2, 10, 11, 13, 8, 9],
  );
  assert.deepEqual(
    await page.evaluate(() => ({
      milestones: markers.map((m) => [m.goal, orbitDays[m.index].iso]),
      weekdays: week.map((w) => w.count),
      quarters: letters.map((l) => [l.q, l.count]),
    })),
    {
      milestones: [
        [10, '2024-04-09'],
        [25, '2024-04-09'],
        [50, '2024-04-10'],
      ],
      weekdays: [0, 25, 25, 0, 0, 0, 0],
      quarters: [
        [0, 25],
        [1, 25],
      ],
    },
  );
  await page.evaluate(() => go(13, true));
  await page.locator('#opt1').click();
  await page.locator('#revisitDay').click();
  assert.equal(await page.evaluate(() => orbitDays[trail.day].iso), '2024-04-10');
  await open(
    [
      [89, 10],
      [90, 10],
      [91, 10],
    ],
    true,
  );
  await page.evaluate(() => go(12, true));
  assert.equal(await page.locator('#dial').getAttribute('max'), '3');
  assert.equal(await page.evaluate(() => trail.ridge), 3);
  await page.locator('#hide').click();
  assert.equal(await page.evaluate(() => $('#ridgeValue').textContent.includes(amount(-125))), true);
  await page.locator('#dial').fill('0');
  assert.match(await page.locator('#ridgeValue').innerText(), /—/);
  assert.deepEqual(errors, []);
  await page.close();
}

async function checkBlockedPlayback(browser) {
  const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(6000);
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    window.plays = 0;
    HTMLMediaElement.prototype.play = function () {
      if (++window.plays === 1)
        return Promise.reject(new DOMException('Gesture required', 'NotAllowedError'));
      return play.call(this);
    };
  });
  await page.goto('about:blank');
  const payload = Buffer.from(JSON.stringify({ ...story, source: 'app' })).toString('base64');
  await page.setContent(
    template.replaceAll('@YEAR@', story.year).replaceAll('@LABEL@', 'app').replace('@DATA@', payload),
  );
  await page.waitForFunction(() => window.plays === 1 && $('#boot').hidden && music.paused);
  await page.locator('#next').click();
  await page.waitForFunction(() => !music.paused && !$('#sound').classList.contains('muted'));
  await page.locator('#sound').click();
  await page.locator('#next').click();
  assert.equal(await page.evaluate(() => music.paused && window.plays === 2), true);
  await page.close();
}

async function checkFirstPaint(browser) {
  const page = await browser.newPage({ offline: true, viewport: { width: 390, height: 800 } });
  page.setDefaultTimeout(6000);
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode;
    const gate = new Promise((resolve) => {
      window.releaseTextures = resolve;
    });
    HTMLImageElement.prototype.decode = async function () {
      await gate;
      await decode.call(this);
    };
    window.YearPoster = {
      postMessage() {
        window.ready = true;
      },
    };
  });
  await page.goto('about:blank');
  const payload = Buffer.from(JSON.stringify({ ...story, source: 'app', invited: true })).toString('base64');
  await page.setContent(
    template.replaceAll('@YEAR@', story.year).replaceAll('@LABEL@', 'app').replace('@DATA@', payload),
  );
  assert.equal(
    await page.evaluate(
      () =>
        !window.ready &&
        !$('#boot').hidden &&
        root.clientHeight === innerHeight &&
        getComputedStyle(document.documentElement).backgroundColor === 'rgb(2, 5, 12)',
    ),
    true,
  );
  await page.evaluate(() => window.releaseTextures());
  await page.waitForFunction(() => window.ready);
  assert.equal(await page.evaluate(() => $('#boot').hidden && idx === 1 && music.paused), true);
  await page.close();
}
