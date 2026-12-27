// Exercise the public page through the same import, quiz, film and download actions as visitors.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const origin = 'https://year.beejz.com/';
const file = path.resolve(__dirname, '../public-site/index.html');
const evidence = process.env.SHOTS;

async function download(p, link, name) {
  const [png] = await Promise.all([p.waitForEvent('download'), link.click()]);
  assert.equal(await png.failure(), null);
  const bytes = fs.readFileSync(await png.path());
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1080, 1440]);
  assert.equal(png.suggestedFilename(), name);
  if (evidence) await png.saveAs(path.join(evidence, p.viewportSize().width + '-' + name));
}

async function visit(browser, lang, width, height) {
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 600,
    hasTouch: width < 600,
    reducedMotion: 'reduce',
    acceptDownloads: true,
  });
  const url = origin + '?lang=' + lang;
  const errors = [],
    requests = [],
    downloads = [];
  p.setDefaultTimeout(9000);
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message, e.stack?.slice(0, 250));
  });
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 140));
  });
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  p.on('download', (d) => downloads.push(d.suggestedFilename()));
  await p.route('**/*', (r) =>
    r.request().url() === url && r.request().isNavigationRequest()
      ? r.fulfill({ path: file, contentType: 'text/html' })
      : r.abort(),
  );
  await p.addInitScript(() => {
    if (window !== top) return;
    // Verify the handoff without opening the OS share sheet or sending any file.
    window.mode = 'cancel';
    window.attempts = [];
    Object.defineProperties(navigator, {
      canShare: {
        value: ({ files }) => files.length === 1 && window.mode !== 'fallback',
      },
      share: {
        value: async (payload) => {
          const { files } = payload;
          window.attempts.push([
            Object.keys(payload).sort(),
            files.length,
            files[0].name,
            files[0].type,
            navigator.userActivation.isActive,
          ]);
          if (window.mode === 'cancel') throw new DOMException('Cancelled', 'AbortError');
          if (window.mode === 'delay')
            await new Promise((resolve, reject) => (window.failSend = () => reject(Error('closed'))));
        },
      },
    });
  });
  const shot = async (id) => {
    if (evidence)
      await p.screenshot({
        path: path.join(evidence, width + '-' + id + '.jpg'),
        quality: 92,
        animations: 'disabled',
      });
  };
  const f = p.frameLocator('iframe');
  const press = async (selector) => {
    const control = selector.startsWith('!') ? f.locator(selector.slice(1)) : p.locator(selector);
    await control.waitFor();
    const box = await control.boundingBox();
    assert.ok(box.x >= -1 && box.x + box.width <= width + 1, selector + ' overflows ' + width);
    if (width < 600) await control.tap();
    else await control.click();
  };
  const getFrame = async () => (await p.locator('iframe').elementHandle()).contentFrame();
  const answers = async (desired) => {
    const sequence = await p.evaluate((id) => {
      for (let a = 0; a < 3; a++)
        for (let b = 0; b < 3; b++)
          for (let c = 0; c < 3; c++) {
            if (OrbitPersonality.fromAnswers([a, b, c]) === id) return [a, b, c];
          }
    }, desired);
    for (const a of sequence) await press('#answers [data-answer="' + a + '"]');
  };
  const synthetic = {
    name: 'private.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      'Type,Category,Amount,Currency,Note,Time\n' +
        ['2024-01-05', '2024-01-18', '2024-01-19']
          .flatMap((day) =>
            [0, 1, 2].map((i) => 'Expense,PRIVATE,9876.54,USD,SECRET,' + day + ' 19:00:0' + i),
          )
          .join('\n'),
    ),
  };
  try {
    const response = await p.goto(url);
    assert.equal(response.status(), 200);
    await f.locator('#startFilm').waitFor();
    let frame = await getFrame();
    await shot('entry');
    await press('!#startFilm');
    await p.locator('header').waitFor({ state: 'hidden' });
    await frame.waitForFunction(() => !music.paused && !music.muted);
    assert.equal(await frame.evaluate(() => hold), true);
    await press('!#playFilm');
    await press('!#nextFilm');
    assert.equal(await f.locator('#film').getAttribute('data-scene'), 'streak');
    assert.match(await f.locator('#filmWords').textContent(), /53/);
    assert.equal(await frame.evaluate(() => music.paused), true);
    const slider = f.locator('#filmTime');
    const initial = await slider.inputValue();
    await shot('streak');
    await p.mouse.wheel(0, 140);
    assert.equal(await frame.evaluate(() => idx), 0);
    assert.equal(await slider.inputValue(), initial);
    await press('!#nextFilm');
    assert.match(await f.locator('#filmWords').textContent(), /22:00.*73/);
    await press('!#prevFilm');
    assert.equal(await slider.inputValue(), '6');
    await slider.press('ArrowRight');
    assert.equal(await slider.inputValue(), '6.1');
    const track = await slider.boundingBox();
    const scrub = async (x) => {
      await p.mouse.move(track.x + track.width * 0.4, track.y + track.height / 2);
      await p.mouse.down();
      await p.mouse.move(track.x + track.width * x, track.y + track.height / 2, { steps: 4 });
      await p.mouse.up();
    };
    await scrub(0.53);
    assert.equal(await f.locator('#film').getAttribute('data-scene'), 'peak');
    assert.equal(await frame.evaluate(() => music.paused), true);
    await press('!#playFilm');
    await frame.waitForFunction(() => !music.paused);
    await scrub(0.82);
    await frame.waitForFunction(() => !music.paused && $('#film').dataset.scene === 'letter');
    await press('!#sound');
    await p.waitForFunction(() => !playMusic);
    await press('!#playFilm');
    await press('!#playFilm');
    assert.equal(await frame.evaluate(() => music.paused), true);
    await press('!#sound');
    await frame.waitForFunction(() => !music.paused);
    await frame.evaluate(() => {
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        value: true,
      });
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const paused = await slider.inputValue();
    await frame.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    );
    assert.equal(await frame.evaluate(() => music.paused), true);
    assert.equal(await slider.inputValue(), paused);
    await slider.fill('55');
    await press('!#playFilm');
    await frame.waitForFunction(() => !music.paused && music.volume > 0 && music.volume < 0.4);
    assert.equal(await f.locator('#film').getAttribute('data-scene'), 'home');
    await press('!#skipFilm');
    assert.equal(await frame.evaluate(() => music.paused), true);
    await shot('end');
    assert.match(await f.locator('#filmWords').innerText(), /2027/);
    await press('!#makeMovie');
    await f.locator('#movie #saveMovie[href]').waitFor();
    await f.locator('#movieArt').evaluate((img) => img.decode());
    await shot('movie');
    await download(p, f.locator('#saveMovie'), 'BeeCount-2026-movie.png');
    await press('!#closeMovie');
    await press('!#replayFilm');
    await frame.waitForFunction(
      () => !music.paused && music.volume === 0.4 && $('#film').dataset.scene === 'intro',
    );
    await press('!#exitFilm');
    await p.locator('header').waitFor();
    const fold = f.locator('#toggleTop');
    assert.equal(await fold.getAttribute('aria-expanded'), 'true');
    await press('!#toggleTop');
    await p.locator('header').waitFor({ state: 'hidden' });
    await press('!#startFilm');
    await press('!#skipFilm');
    await press('!#exploreFilm');
    await f.locator('#chooseMemory').waitFor();
    assert.equal(await fold.getAttribute('aria-expanded'), 'false');
    assert.equal(await p.locator('header').isVisible(), false);
    await press('!#toggleTop');
    await p.locator('header').waitFor();
    await press('#quiz');
    await answers(3);
    await p.locator('#saveSocial[href]').waitFor();
    await shot('motto');
    assert.ok((await p.innerText('#motto')).length > 6);
    await download(p, p.locator('#saveSocial'), 'BeeCount-2026-profile.png');
    await press('#importSocial');
    await press('#try');
    await p.locator('#profileName').waitFor();
    assert.equal(await p.locator('#import').isVisible(), false);
    await press('#importSocial');
    await p.setInputFiles('#file', synthetic);
    await press('#replace');
    await p.setInputFiles('#file', synthetic);
    await press('#create');
    await p.locator('#compareTitle').waitFor();
    await p.locator('#saveSocial[href]').waitFor();
    const names = await p.locator('#compareNames b').allTextContents();
    assert.equal(names.length, 2);
    assert.notEqual(names[0], names[1]);
    assert.match(await p.innerText('#activity'), /2024/);
    assert.doesNotMatch(await p.innerText('#result'), /PRIVATE|SECRET|9876|2024-01/);
    await shot('compare');
    await download(p, p.locator('#saveSocial'), 'BeeCount-2024-compare.png');
    await press('#inviteSocial');
    assert.equal(await p.inputValue('#link'), url + '#play');
    await press('#invitation .close');
    await press('#importSocial');
    await f.locator('#startFilm').waitFor();
    await press('#quiz');
    await press('#quizSocial');
    await answers(5);
    await p.locator('#saveSocial[href]').waitFor();
    const matched = await p.locator('#compareNames b').allTextContents();
    assert.deepEqual(matched, [names[1], names[1]]);
    assert.match(await p.innerText('#line'), /猜中了|Called it/);
    await shot('same');
    await press('#social .close');
    await press('!#startFilm');
    await press('!#nextFilm');
    await press('!#playFilm');
    frame = await getFrame();
    assert.equal(await f.locator('#film').getAttribute('data-scene'), 'return');
    assert.equal(await frame.evaluate(() => orbitDays[trail.day].iso), '2024-01-18');
    await shot('return');
    await press('!#skipFilm');
    assert.match(await f.locator('#filmWords').innerText(), /2025/);
    await press('!#exitFilm');
    await press('#openImport');
    await f.locator('#startFilm').waitFor();
    assert.equal(await (await getFrame()).evaluate(() => R.source), 'sample');
    await press('!#startFilm');
    frame = await getFrame();
    await frame.waitForFunction(() => !music.paused);
    await p.evaluate(() => (location.hash = 'pair=0'));
    await frame.waitForFunction(() => music.paused);
    await press('#answers [data-wish="1"]');
    await p.locator('#sendSocial:enabled').waitFor();
    await shot('pair');
    const before = downloads.length;
    await press('#sendSocial');
    await p.locator('#sendSocial:enabled').waitFor();
    assert.equal(await p.locator('#sendNotice').isVisible(), false);
    assert.equal(downloads.length, before);
    await p.evaluate(() => (window.mode = 'share'));
    await press('#sendSocial');
    await p.locator('#sendNotice').waitFor();
    assert.equal(downloads.length, before);
    const payload = [['files', 'title'], 1, 'BeeCount-2027-pair.png', 'image/png', true];
    assert.deepEqual(await p.evaluate(() => window.attempts), [payload, payload]);
    await p.evaluate(() => (window.mode = 'fallback'));
    await download(p, p.locator('#sendSocial'), 'BeeCount-2027-pair.png');
    await shot('fallback');
    await press('#inviteSocial');
    assert.equal(await p.inputValue('#link'), url + '#pair=1');
    await press('#invitation .close');
    await p.evaluate(() => (window.mode = 'delay'));
    await press('#sendSocial');
    await press('#social .close');
    await p.evaluate(() => window.failSend());
    await press('!#exitFilm');
    await p.locator('header').waitFor();
    await press('#quiz');
    await p.locator('#prompt').waitFor();
    assert.equal(downloads.length, before + 1);
    assert.equal(await p.getAttribute('#saveSocial', 'href'), null);
    assert.deepEqual(await p.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    assert.deepEqual(requests, [url]);
    assert.deepEqual(errors, []);
    console.log(
      lang,
      width,
      'film, audio, seek, return, compare, QR invitation, file share, cancellation and fallback passed',
    );
  } catch (err) {
    await shot('failure');
    throw err;
  } finally {
    await p.close();
  }
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: [
      '--disable-background-networking',
      '--disable-webgl',
      '--autoplay-policy=document-user-activation-required',
    ],
  });
  try {
    for (const [lang, width, height] of [
      ['zh-CN', 390, 800],
      ['en', 320, 568],
      ['zh-TW', 1024, 768],
    ])
      await visit(browser, lang, width, height);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message.slice(0, 380), e.stack?.match(/cut\.cjs:\d+/g));
  process.exitCode = 1;
});
