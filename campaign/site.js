const el = (id) => document.getElementById(id);
const header = document.querySelector('header');
const languages = ['en', 'zh-CN', 'zh-TW'];
const chosen = new URLSearchParams(location.search).get('lang');
let language = languages.includes(chosen) ? chosen : 'en';
const t = (en, cn, tw = cn) => (language === 'en' ? en : language === 'zh-TW' ? tw : cn);
const from64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
const template = from64(el('storyTemplate').content.textContent)
  .replace('@WORLD@', el('atlas').src.split(',')[1])
  .replace('@SKY@', el('cloud').src.split(',')[1]);
const sample = JSON.parse(from64(el('sample').content.textContent));
let playMusic = true,
  folded = false,
  filmOpen = false;
let data = null,
  preview = null,
  current = null,
  version = 0;
const errors = {
  size: () =>
    t(
      'Choose one CSV up to 12 MiB and 100,000 rows.',
      '请选择不超过 12 MiB、10 万行的 CSV。',
      '請選擇不超過 12 MiB、10 萬列的 CSV。',
    ),
  format: () =>
    t(
      'Choose a UTF-8 BeeCount CSV with type, category, amount, currency and time.',
      '请选择带有类型、分类、金额、币种和时间的 UTF-8 蜜蜂记账 CSV。',
      '請選擇含類型、分類、金額、幣種和時間的 UTF-8 蜜蜂記帳 CSV。',
    ),
  invalid: () =>
    t(
      'A row has an invalid amount, date, currency or type. Nothing was imported.',
      '有记录的金额、日期、币种或类型无效，本次未导入。',
      '有紀錄的金額、日期、幣種或類型無效，本次未匯入。',
    ),
  empty: () =>
    t('No income or expenses in this period yet.', '本期还没有可用的收支。', '本期還沒有可用的收支。'),
};
function error(code) {
  el('error').hidden = !code;
  el('error').textContent = code ? (errors[code] || errors.format)() : '';
}
function translate() {
  document.documentElement.lang = language;
  el('lang').value = language;
  el('lang').ariaLabel = t('Language', '语言', '語言');
  document.querySelectorAll('.close').forEach((btn) => (btn.ariaLabel = t('Close', '关闭', '關閉')));
  const labels = {
    quiz: current ? t('My planet', '我的人格') : t('Planet quiz', '三题测星球', '三題測星球'),
    importLabel: current
      ? t('Clear & exit', '清除并退出', '清除並離開')
      : t('Import CSV', '导入账本', '匯入帳本'),
    shortImport: current ? 'Clear' : 'CSV',
    invite: t('Invite', '邀请', '邀請'),
    eyebrow: t('On this device only', '仅在本机处理', '僅在本機處理'),
    privacy: t(
      'Your CSV stays in this tab. No sign-in, no upload. Reload or clear the story to remove it.',
      '文件只在当前标签页处理，不用登录，不上传。刷新或清除即可退出。',
      '檔案僅在目前分頁處理，免登入、不上傳。重新整理或清除即可離開。',
    ),
    fileLabel: t('Choose or drop a BeeCount CSV', '选择或拖入蜜蜂记账 CSV', '選擇或拖入蜜蜂記帳 CSV'),
    fileHelp: t(
      'One ledger · UTF-8 · up to 12 MiB',
      '单个账本 · UTF-8 · 最大 12 MiB',
      '單一帳本 · UTF-8 · 最大 12 MiB',
    ),
    example: t('Get a sample CSV', '下载示例 CSV', '下載範例 CSV'),
    how: t('Where do I find my CSV?', '如何获取 CSV？', '如何取得 CSV？'),
    export: t(
      'Export transactions as CSV from BeeCount App or Cloud. Select one ledger and include last year for comparison. A full backup also contains transactions.csv. Unzip it first.',
      '在蜜蜂记账 App 或 Cloud 导出单个账本的交易 CSV。想看同比可以多选上一年。完整备份请先解压，选择 transactions.csv。',
      '在蜜蜂記帳 App 或 Cloud 匯出單一帳本的交易 CSV。若要比較同期，請包含上一年。完整備份請先解壓縮，選擇 transactions.csv。',
    ),
    currencyLabel: t('Currency', '币种', '幣種'),
    cycleLabel: t('Start day', '每月起始日', '每月起始日'),
    yearLabel: t('Year', '年份', '年份'),
    replace: t('Choose another file', '重选文件', '重選檔案'),
    limits: t(
      'Only this currency is counted. Transfers and future entries are skipped. Standard CSV exports omit exclusion flags and conversions, so totals can differ from the app.',
      '仅统计所选币种，排除转账和未来记录。标准 CSV 缺少“不计统计”标记和折算金额，结果可能与 App 不同。',
      '僅統計所選幣種，排除轉帳與未來紀錄。標準 CSV 缺少「不計統計」標記及換算金額，結果可能與 App 不同。',
    ),
    copyLink: t('Copy invitation link', '复制邀请链接', '複製邀請連結'),
    shareLink: t('Share invitation', '分享邀请', '分享邀請'),
  };
  for (const [key, value] of Object.entries(labels)) el(key).textContent = value;
  el('openImport').ariaLabel = labels.importLabel;
}
function play() {
  filmOpen = false;
  header.hidden = folded;
  translate();
  const story = { ...(current || sample), locale: language, playMusic, folded };
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts allow-downloads');
  frame.setAttribute('referrerpolicy', 'no-referrer');
  frame.title = t('Annual story', '年度旅程', '年度旅程');
  frame.allowFullscreen = true;
  frame.allow = 'autoplay';

  const encoded = btoa(
    Array.from(new TextEncoder().encode(JSON.stringify(story)), (x) => String.fromCharCode(x)).join(''),
  );
  frame.srcdoc = template
    .replaceAll('@YEAR@', String(story.year))
    .replaceAll('@LABEL@', current ? 'CSV' : t('Sample data', '示例账本', '範例帳本'))
    .replace('@DATA@', encoded);
  el('view').replaceChildren(frame);
}
function discard() {
  version++;
  data = preview = null;
  el('file').value = '';
  el('file').disabled = false;
  el('choose').hidden = false;
  el('options').hidden = true;
  el('counts').textContent = '';
  for (const name of ['currency', 'year']) el(name).replaceChildren();
  error();
}
function showImport(reveal) {
  if (el('import').open) return;
  discard();
  el('heading').textContent = reveal
    ? t('Meet your ledger twin', '看看账本里的我', '看看帳本裡的我')
    : t('Turn your year into stars', '把这一年变成星空', '把這一年變成星空');
  el('try').textContent = reveal
    ? t('Back to my quiz', '返回小测结果', '回到小測結果')
    : t('Explore the demo →', '先玩示例 →', '先看範例 →');
  el('create').textContent = reveal
    ? t('Reveal both planets →', '揭晓两颗星球 →', '揭曉兩顆星球 →')
    : t('Make my orbit →', '生成我的星球 →', '產生我的星球 →');
  el('create').onclick = () => {
    if (!preview || !el('import').open) return;
    current = preview;
    discard();
    el('import').close();
    play();
    reveal?.();
  };
  el('import').showModal();
}
function refresh() {
  if (!data) return;
  preview = null;
  error();
  el('counts').textContent = '';
  el('create').disabled = true;
  try {
    preview = csvStory(
      data.entries,
      Number(el('year').value),
      Number(el('cycle').value),
      el('currency').value,
      language,
    );
    if (!preview) throw Error('empty');
    const { entries, active, start, through } = preview;
    el('counts').textContent =
      t(
        `${entries} entries · ${active} days`,
        `${entries} 笔收支 · ${active} 天`,
        `${entries} 筆收支 · ${active} 天`,
      ) +
      '\n' +
      start +
      ' – ' +
      through;
    el('create').disabled = false;
  } catch (e) {
    error(e.message);
  }
}
function options() {
  const old = el('year').value,
    first = Number(el('cycle').value);
  const years = [
    ...new Set(
      data.entries.filter((row) => row.code === el('currency').value).map((row) => periodYear(row, first)),
    ),
  ].sort((a, b) => b - a);
  el('year').replaceChildren(...years.map((y) => new Option(String(y), String(y))));
  if (years.includes(Number(old))) el('year').value = old;
  refresh();
}
async function readFile(file) {
  if (!file) return;
  discard();
  const attempt = version;
  try {
    if (file.size > 12 * 1024 * 1024) throw Error('size');
    if (!/\.csv$/i.test(file.name)) throw Error('format');
    el('file').disabled = true;
    const bytes = await file.arrayBuffer();
    if (attempt !== version || !el('import').open) return;
    data = parseCsv(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    const codes = [...new Set(data.entries.map((row) => row.code))].sort();
    el('currency').replaceChildren(...codes.map((c) => new Option(c, c)));
    el('cycle').value = '1';
    el('options').hidden = false;
    el('choose').hidden = true;
    options();
    el('currency').focus();
  } catch (e) {
    if (attempt === version) {
      discard();
      error(e.message);
    }
  } finally {
    if (attempt === version) {
      el('file').value = '';
      el('file').disabled = false;
    }
  }
}
function clearStory() {
  current = null;
  discard();
  play();
}
el('openImport').onclick = () => (current ? clearStory() : showImport());

el('lang').onchange = () => {
  language = el('lang').value;
  play();
};
for (const btn of document.querySelectorAll('.close')) btn.onclick = () => btn.closest('dialog').close();
el('import').onclose = () => {
  if (el('import').open) return;
  el('create').onclick = null;
  discard();
};
el('try').onclick = () => el('import').close();
el('file').onchange = (e) => readFile(e.target.files[0]);
el('drop').ondragover = (e) => {
  e.preventDefault();
  el('drop').classList.add('active');
};
el('drop').ondragleave = () => el('drop').classList.remove('active');
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => e.preventDefault());
el('drop').ondrop = (e) => {
  e.preventDefault();
  el('drop').classList.remove('active');
  if (e.dataTransfer.files.length !== 1) {
    error('format');
    return;
  }
  readFile(e.dataTransfer.files[0]);
};
for (let i = 1; i <= 28; i++) el('cycle').add(new Option(String(i), String(i)));
el('currency').onchange = el('cycle').onchange = options;
el('year').onchange = refresh;
el('replace').onclick = discard;
el('example').onclick = () => {
  const link = document.createElement('a');
  link.download = 'BeeCount-sample.csv';
  link.href = 'data:text/csv;charset=utf-8;base64,@CSV@';
  link.click();
};
const social = initSocial();
window.addEventListener('message', (e) => {
  const player = el('view').firstElementChild?.contentWindow;
  if (!player || e.source !== player) return;
  if (e.data === 'enable-music' || e.data === 'mute-music') playMusic = e.data === 'enable-music';
  if (e.data === 'hide-top' || e.data === 'show-top') {
    folded = e.data === 'hide-top';
    header.hidden = folded || filmOpen;
  }
  if (e.data === 'enter-film' || e.data === 'exit-film') {
    filmOpen = e.data === 'enter-film';
    header.hidden = folded || filmOpen;
  }
  if (e.data === 'invite') social.invite();
  if (e.data === 'import' && !current) showImport();
});
function activateMusic(event) {
  if (!playMusic || !event.isTrusted) return;
  el('view').firstElementChild?.contentWindow?.postMessage('activate-music', '*');
}
for (const type of ['click', 'keydown']) document.addEventListener(type, activateMusic, true);
window.addEventListener('pagehide', () => {
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  discard();
  current = null;
  el('view').replaceChildren();
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted) play();
});
play();
social.openLink();
window.addEventListener('hashchange', () => {
  el('view').firstElementChild?.contentWindow?.postMessage('pause-film', '*');
  social.openLink();
});
