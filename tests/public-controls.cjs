// Exercise the real audio element with both browser autoplay policies.
const { chromium } = require('playwright-core');
const path = require('node:path');
const assert = require('node:assert/strict');
const live = process.argv.includes('--live');
const urls = {
  campaign: 'https://year.beejz.com/',
  demo: 'https://tnt-likely.github.io/BeeCount-Year/',
};

async function check(browser, mode, automatic, hostFirst = false) {
  const campaign = mode === 'campaign';
  const p = await browser.newPage({
    viewport: automatic ? { width: 1280, height: 800 } : { width: 390, height: 760 },
    hasTouch: !automatic,
    isMobile: !automatic,
    reducedMotion: 'reduce',
  });
  p.setDefaultTimeout(live ? 20000 : 6500);
  const requests = [],
    errors = [];
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  p.on('pageerror', (e) => errors.push(e.name));
  if (!live) {
    const file = path.resolve(__dirname, campaign ? '../public-site/index.html' : '../site/index.html');
    await p.route('**/*', (r) =>
      r.request().url().startsWith(urls[mode])
        ? r.fulfill({ path: file, contentType: 'text/html' })
        : r.abort(),
    );
  }
  const player = campaign ? p.frameLocator('iframe') : p;
  const header = player.locator('#top');
  const fold = player.locator('#toggleTop');
  const music = player.locator('#music');
  const sound = player.locator('#sound');
  const playing = async () => {
    await player.locator('#sound:not(.muted)').waitFor({ state: 'attached' });
    const handle = await music.elementHandle();
    await (
      await handle.ownerFrame()
    ).waitForFunction(() => !music.paused && music.currentTime > 0 && music.loop && !music.muted);
  };
  const silent = async () => {
    await player.locator('#sound.muted').waitFor();
    assert.equal(await music.evaluate((m) => m.paused), true);
  };
  try {
    const page = await p.goto(urls[mode]);
    assert.equal(page.status(), 200);
    await player.locator('#start').waitFor();
    const github = p.locator('#github');
    await github.waitFor();
    const link = await github.evaluate(async (a) => {
      await a.firstElementChild.decode();
      const rect = a.getBoundingClientRect();
      return [
        a.href,
        a.target,
        a.rel,
        a.referrerPolicy,
        a.firstElementChild.src.startsWith('data:image/svg+xml;base64,'),
        rect.right <= innerWidth && rect.left >= 0,
      ];
    });
    assert.deepEqual(link, [
      'https://github.com/TNT-Likely/BeeCount-Year',
      '_blank',
      'noopener noreferrer',
      'no-referrer',
      true,
      true,
    ]);
    if (automatic) await playing();
    else await silent();
    if (hostFirst) {
      await p.tap('#invite');
      await p.tap('#invitation .close');
      await playing();
    }
    await fold.click();
    await header.waitFor({ state: 'hidden' });
    if (campaign) await p.locator('header').waitFor({ state: 'hidden' });
    await playing();
    assert.equal(await github.isVisible(), false);
    assert.equal(await fold.getAttribute('aria-expanded'), 'false');
    await player.locator('#start').click();
    await player.locator('#chooseMemory').waitFor();
    await fold.press('Enter');
    await header.waitFor();
    if (campaign) await p.locator('header').waitFor();
    await github.waitFor();
    assert.equal(await fold.getAttribute('aria-expanded'), 'true');
    await sound.click();
    await silent();
    await player.locator('#chooseMemory').click();
    await player.locator('#longest').waitFor();
    await silent();
    if (campaign) {
      await p.waitForFunction(() => !playMusic);
      await p.selectOption('#lang', 'zh-CN');
      await player.locator('#start').waitFor();
      await silent();
      await p.click('#openImport');
      await p.locator('#file').setInputFiles({
        name: 'test.csv',
        mimeType: 'text/csv',
        buffer: Buffer.from('Type,Category,Amount,Currency,Time\nExpense,Food,3.10,USD,2025-02-28 12:01:00'),
      });
      await p.click('#create');
      await player.locator('#start').waitFor();
      await silent();
    }
    await sound.click();
    await playing();
    assert.deepEqual(requests, [urls[mode]]);
    assert.deepEqual(errors, []);
    console.log(
      mode,
      automatic ? 'autoplay' : hostFirst ? 'host gesture' : 'player gesture',
      'playback, collapse, navigation, mute and resume passed',
    );
  } finally {
    await p.close();
  }
}
(async () => {
  for (const automatic of [true, false]) {
    const browser = await chromium.launch({
      executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      args: [
        '--disable-background-networking',
        '--disable-webgl',
        '--autoplay-policy=' + (automatic ? 'no-user-gesture-required' : 'document-user-activation-required'),
      ],
    });
    try {
      for (const mode of ['campaign', 'demo']) await check(browser, mode, automatic);
      if (!automatic) await check(browser, 'campaign', false, true);
    } finally {
      await browser.close();
    }
  }
})().catch((e) => {
  console.error(e.message.slice(0, 360), e.stack?.match(/public-controls\.cjs:\d+/g));
  process.exitCode = 1;
});
