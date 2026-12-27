const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const live = process.argv.includes('--live');
const file = path.resolve(__dirname, '../public-site/index.html');
const origin = 'https://year.beejz.com/';

// Each visitor has a new browser context. Only the URL can carry state between friends.
async function visit(browser, width, url, check) {
  const page = await browser.newPage({
    viewport: { width, height: width < 600 ? 700 : 800 },
    isMobile: width < 600,
    hasTouch: width < 600,
    reducedMotion: 'reduce',
    acceptDownloads: true,
  });
  page.setDefaultTimeout(live ? 25000 : 8000);
  const documentURL = url.split('#')[0];
  const requests = [];
  const errors = [];
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 120));
  });
  try {
    if (!live)
      await page.route('**/*', (r) =>
        r.request().url() === documentURL && r.request().isNavigationRequest()
          ? r.fulfill({ path: file, contentType: 'text/html' })
          : r.abort(),
      );
    // Inspect outgoing payloads without touching the system clipboard or opening a share sheet.
    await page.addInitScript(() => {
      if (window !== top) return;
      Object.defineProperties(navigator, {
        clipboard: {
          value: {
            async writeText(text) {
              window.copied = text;
            },
          },
        },
        share: {
          value: async (payload) => {
            window.shared = payload;
          },
        },
      });
    });
    const response = await page.goto(url);
    assert.equal(response.status(), 200);
    const result = await check(page);
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    assert.deepEqual(requests, [documentURL]);
    assert.deepEqual(errors, []);
    return result;
  } finally {
    await page.close();
  }
}

async function press(page, selector) {
  const control = page.locator(selector);
  await control.waitFor();
  const rect = await control.boundingBox();
  const { width } = page.viewportSize();
  assert.ok(rect.x >= -1 && rect.x + rect.width <= width + 1, selector + ' overflows at ' + width);
  if (width < 600) await control.tap();
  else await control.click();
}

async function savePoster(page) {
  const [download] = await Promise.all([page.waitForEvent('download'), press(page, '#saveSocial[href]')]);
  assert.equal(await download.failure(), null);
  assert.match(download.suggestedFilename(), /\.png$/i);
  const bytes = fs.readFileSync(await download.path());
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1080, 1440]);
}

async function invitation(page, lang, fragment) {
  const link = await page.inputValue('#link');
  assert.equal(link, origin + '?lang=' + lang + '#' + fragment);
  const filename = lang + '-' + fragment.replace('=', '') + '.png';
  const png = fs.readFileSync(path.resolve(__dirname, '../campaign/qr', filename));
  const code = await page.locator('#qr').evaluate(async (image) => {
    await image.decode();
    return image.currentSrc;
  });
  assert.ok(code === 'data:image/png;base64,' + png.toString('base64'), 'Wrong QR for ' + link);
  return link;
}

async function inviteFriends(page, lang, firstChoice, profile) {
  if (lang === 'en') await press(page, '#quiz');
  const answer = '#social [data-answer="0"]';
  await press(page, answer);
  await press(page, '#social .close');
  await press(page, '#quiz');
  assert.ok((await page.innerText(answer)).includes(firstChoice));
  for (let i = 0; i < 3; i++) await press(page, answer);
  await page.locator('#profileName').waitFor();
  assert.equal(await page.innerText('#profileName'), profile);
  await savePoster(page);
  await press(page, '#inviteSocial');
  await page.locator('#invitation').waitFor();
  await invitation(page, lang, 'play');
  const links = [];
  for (const wish of [0, 1, 2]) {
    await press(page, '#invitation [data-wish="' + wish + '"]');
    const link = await invitation(page, lang, 'pair=' + wish);
    links.push(link);
    await press(page, '#copyLink');
    await press(page, '#shareLink');
    const { copied, shared } = await page.evaluate(() => ({ copied: window.copied, shared: window.shared }));
    assert.equal(copied, link);
    assert.equal(shared.url, link);
    assert.ok(!shared.files && !JSON.stringify(shared).includes(profile));
  }
  await press(page, '#invitation [data-wish="2"]');
  await invitation(page, lang, 'play');
  await press(page, '#invitation .close');
  await press(page, '#retrySocial');
  assert.equal(await page.innerText(answer), firstChoice);
  assert.equal(await page.getAttribute('#saveSocial', 'href'), null);
  return links;
}

const pairs = {
  en: [[0, 1, 'Hot pot by the sea?']],
  'zh-CN': [
    [0, 0, '一起去看海吧。'],
    [0, 1, '去海边吃顿火锅吧。'],
    [0, 2, '去海边听场演出吧。'],
    [1, 0, '去海边吃顿火锅吧。'],
    [1, 1, '这顿火锅，约定了。'],
    [1, 2, '散场以后，去吃火锅吧。'],
    [2, 0, '去海边听场演出吧。'],
    [2, 1, '散场以后，去吃火锅吧。'],
    [2, 2, '一起去听现场吧。'],
  ],
  'zh-TW': [[0, 1, '去海邊吃頓火鍋吧。']],
};

async function check(browser, width, lang, firstChoice, profile) {
  const start = lang === 'en' ? origin : origin + '?lang=' + lang + '#play';
  const links = await visit(browser, width, start, (page) => inviteFriends(page, lang, firstChoice, profile));
  for (const [sender, guest, title] of pairs[lang]) {
    await visit(browser, width, links[sender], async (page) => {
      assert.equal(await page.inputValue('#lang'), lang);
      await press(page, '#social [data-wish="' + guest + '"]');
      await page.locator('#pairTitle').waitFor();
      assert.equal(await page.innerText('#pairTitle'), title);
      if (sender === 0 && guest === 1) {
        await savePoster(page);
        await press(page, '#inviteSocial');
        await page.locator('#invitation').waitFor();
        assert.equal(await page.inputValue('#link'), links[guest]);
        await press(page, '#invitation .close');
        await press(page, '#importSocial');
        await page.locator('#import').waitFor();
        assert.equal(await page.locator('#social').isVisible(), false);
        assert.equal(await page.inputValue('#file'), '');
      }
    });
  }
  console.log(lang, width, 'quiz, posters, invites, independent replies and relay passed');
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--disable-background-networking', '--disable-webgl'],
  });
  try {
    await check(browser, 1280, 'en', 'Night market', 'Midnight Comet');
    await check(browser, 390, 'zh-CN', '热闹夜市', '深夜彗星');
    await check(browser, 320, 'zh-TW', '熱鬧夜市', '深夜彗星');
    for (const invalid of ['3', '0&note=PRIVATE']) {
      await visit(browser, 320, origin + '?lang=bad#pair=' + invalid, async (page) => {
        assert.equal(await page.locator('dialog[open]').count(), 0);
        const github = await page.locator('#github').boundingBox();
        assert.ok(github.x + github.width <= 320, 'The entire header must fit on a narrow screen');
        await press(page, '#invite');
        await invitation(page, 'en', 'play');
      });
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message.slice(0, 390), e.stack?.match(/social\.cjs:\d+/g));
  process.exitCode = 1;
});
