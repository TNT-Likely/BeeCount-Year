# BeeCount Year · A Year in Orbit

[![Build and publish](https://github.com/TNT-Likely/BeeCount-Year/actions/workflows/pages.yml/badge.svg)](https://github.com/TNT-Likely/BeeCount-Year/actions/workflows/pages.yml)

**[Make your own orbit](https://year.beejz.com/)** · [Try the demo](https://tnt-likely.github.io/BeeCount-Year/) · [简体中文演示](https://tnt-likely.github.io/BeeCount-Year/?lang=zh-CN) · [繁體中文示範](https://tnt-likely.github.io/BeeCount-Year/?lang=zh-TW) · [中文文档](README.zh-CN.md) · [Downloads](https://github.com/TNT-Likely/BeeCount-Year/releases)

What would your year look like as a solar system? Pick a ticket, visit a day on the calendar, and see your spending categories turn into planets. At the end of the trip, take home a star map with your wish for next year.

[![Recording of the English demo, from a sunlit planet to a ticket, an orbit of categories, the gallery and a bee made of stars](docs/demo/orbit.webp)](https://tnt-likely.github.io/BeeCount-Year/)

The recording and phone screenshots come from the running player. All **1,053 entries across 265 active days** are fictional. The public demo needs no login and has no access to a personal ledger.

| Pick a day | Explore spending | Take a star map home |
| --- | --- | --- |
| ![Ticket](docs/demo/ticket.jpg) | ![Spending planets](docs/demo/gravity.jpg) | ![Finale](docs/demo/home.jpg) |

## Find your planet and invite a friend

[Take the three-question quiz](https://year.beejz.com/?lang=en#play) to discover one of six planets. After importing a CSV, **My planet** uses your yearly recording patterns instead. Both paths let you save a 1080 × 1440 PNG.

Choose **Invite** to share the quiz, or pick a wish for **Two Stars, One Plan**. Your friend picks a wish and sees a postcard based on both choices. The postcard’s QR uses your friend’s wish for the next invitation. Links carry the language and, for a pair, one wish number. Quiz answers, personality and ledger data stay in the tab.

## Bring your own CSV

[Open the independent site](https://year.beejz.com/) and choose **Import CSV**. Export one ledger from BeeCount App or Cloud, or extract `transactions.csv` from a full backup. Choose your currency, monthly start day and year. Include the previous year in the export to compare periods.

- The site reads UTF-8 CSV with English, Simplified Chinese or Traditional Chinese headers. It accepts up to 12 MiB and 100,000 rows. A sample CSV is available in the import dialog.
- The browser processes the file in memory. No file upload, login, local storage or analytics. Reload or choose **Clear & exit** to return to the fictional demo. The site ignores notes, accounts, tags and attachments.
- Each story covers a single currency and uses the dates in the export. Transfers and future entries are skipped. CSV exports may lack the app’s exclusion flags, conversion amounts or full precision. Use an integrated report for reconciliation.
- A public star map shows the year, a wish and an orbit type. Its QR opens the quiz in your language. The separate demo and the private CLI use a different poster that includes counts.

| Choose a BeeCount export | Check the dates and currency | Share your star map |
| --- | --- | --- |
| [![Import a CSV](docs/demo/choose-en.jpg)](https://year.beejz.com/#join) | ![Review the fictional ledger](docs/demo/review-en.jpg) | [![Star map and invitation code](docs/demo/map-en.jpg)](https://year.beejz.com/?lang=en#play) |

These screens use the downloadable sample CSV. The 2025 example starts each month on the 10th. Tap the GitHub mark in the top bar to open this repository.

## Try it

A full journey has up to fourteen chapters. Revisit the date of a milestone, explore weekdays as seven planets, trace monthly income minus spending on a ridge, and flip through quarterly postcards. Empty quarters and future months are skipped. Incomplete currency conversions hide the ridge. Ledgers with fewer than 30 entries keep the five-chapter route.

Scroll or press ↑ and ↓ to move between chapters. Drag to rotate the scene. Use ← and → to explore a chapter, or open **Chapters** to jump ahead. The arrow at the top hides or restores the controls without leaving your chapter. The public sites try to play the soundtrack on arrival. If your browser blocks autoplay, tap or click to start it. The waveform button mutes or resumes the music. On the CSV site, muting carries over when you switch languages or load a ledger. English opens first. Simplified and Traditional Chinese are also available.

Download **BeeCount-Year-demo.html** from [Releases](https://github.com/TNT-Likely/BeeCount-Year/releases) for the offline experience. To build it from source, use Python 3.10+ with an IANA time zone database.

~~~sh
python3 demo.py
# Open site/index.html in a browser.
~~~

## Use the player in a host

~~~sh
python3 bundle.py
(cd dist && shasum -a 256 -c SHA256SUMS)
~~~

| Generated file | Purpose |
| --- | --- |
| `dist/player.html` | Data-free HTML template with WebGL, Canvas fallback, textures and original music. Bundle it in [BeeCount](https://github.com/TNT-Likely/BeeCount) or [BeeCount Cloud](https://github.com/TNT-Likely/BeeCount-Cloud). |
| `dist/annual_story.py` | Server-side aggregation for a permission-checked ledger. No network dependencies. |
| `site/index.html` | Standalone fictional demo. Only this directory is published to GitHub Pages. |

The host supplies an integer `@YEAR@`, a fixed `@LABEL@`, and `@DATA@` containing Base64-encoded UTF-8 JSON. See [the schema producer](report.py) and [the synthetic example](demo.py). Use `locale` values `en`, `zh-CN` or `zh-TW`. Keep tokens, notes, account names, attachments and transaction IDs out of the document. The player blocks network requests and uses a hash-pinned script.

Embedded hosts set `source` to `app` or `web`. Both hide the player logo. Cloud starts muted. The app calls `window.setAnnualActive(true)` after the first rendered frame and on resume to play the bundled soundtrack. It calls `window.setAnnualActive(false)` on backgrounding and exit. A manual mute lasts for this viewing. Set `invited: true` only when opening from a year-end invitation to skip the cover. A ready player sends `ready` through `YearPoster` in the App or `annual-story-ready` to the parent window on the Web. Check the iframe window before handling that signal. Neither message includes report data.

The story follows the ledger’s monthly start day. It excludes transfers, excluded entries and future transactions. Fewer than 30 entries give a five-chapter trip. If a currency conversion is missing, the story keeps entry counts and hides incomplete totals.

## Private local reports

`python3 year.py --year 2026 --zone Asia/Shanghai --locale en` prompts for a self-hosted Cloud URL, a temporary read-only MCP token and a ledger. Prefer HTTPS. Blank ledger selection uses the first accessible ledger. Rebuild the saved summary offline with `python3 year.py --render`. The command prompts are currently in Chinese.

**Keep both files private.** The CLI writes an unencrypted summary and HTML to `~/Library/Application Support/BeeCount/YearLocal/`. Hiding amounts only changes what is visible on screen. The PNG contains your active-day count, entry count and selected wish. Review it before sharing.

## Verify and publish

~~~sh
python3 -m unittest discover -s tests
python3 bundle.py
python3 demo.py
python3 tests/check_public.py
python3 campaign.py
python3 tests/check_campaign.py
node --test tests/*.test.cjs
npm install --no-save --ignore-scripts playwright-core@1.63.0
node tests/browser.cjs --demo
node tests/embedded.cjs
node tests/campaign.cjs
node tests/social.cjs
node tests/public-controls.cjs
~~~

Set `CHROME` to a Chrome executable outside macOS. Run `node tests/record.cjs` with `img2webp` installed to regenerate the demo recording. Use `node tests/campaign.cjs --readme` to capture the import and sharing screens from the local fictional sample.

[GitHub Actions](.github/workflows/pages.yml) tests each pull request. Changes to `main` deploy the verified demo to Pages. A `v*` tag publishes the standalone demo, host files and checksums as a GitHub Release. The workflow has no connection to a BeeCount account.

The independent site builds as the `public-campaign` artifact. The deploy job checks the published HTML, link preview image and privacy headers. To repeat the browser tests on the published sites, run `node tests/campaign.cjs --live` and `node tests/public-controls.cjs --live`. GitHub Actions can deploy it to Cloudflare Pages on main when the repository variable `CLOUDFLARE_ACCOUNT_ID` and the environment secret `CLOUDFLARE_API_TOKEN` are configured. With local Wrangler credentials, verify the downloaded artifact with `python3 tests/check_campaign.py public-site` before running `wrangler pages deploy public-site --project-name beecount-year --branch main`.
