// Send fixed commands only. The report stays inside the sandbox.
const inviteMark = new Image();
inviteMark.src = 'data:image/png;base64,@QR@';
const isFile = R.source === 'csv';
function addAction(target, caption, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = caption;
  button.style.cssText =
    'font:500 13px system-ui;color:#ffdb9f;min-height:34px;margin-left:12px;letter-spacing:0';
  button.onclick = () => parent.postMessage(action, '*');
  target.append(button);
}
const originalMarkup = markup;
markup = function (...args) {
  originalMarkup(...args);
  $('#origin').textContent = isFile
    ? L('CSV · On this device', 'CSV · 本机处理', 'CSV · 本機處理')
    : L('Fictional data', '虚构数据', '虛構資料');
  $('#privacy').textContent = isFile
    ? L(
        'Your file stays in this tab. Refresh or clear to remove it.',
        '文件只在浏览器内处理，刷新或清除即可退出。',
        '檔案僅在瀏覽器處理，重新整理或清除即可離開。',
      )
    : L(
        'This year is fictional. Import a CSV to see your own story.',
        '这是虚构示例。导入 CSV 就能看自己的年度旅程。',
        '這是虛構範例。匯入 CSV 就能看自己的年度旅程。',
      );
  if (isFile)
    $('#rule').textContent =
      L(
        'One currency. Transfers and future entries are excluded. CSV may omit exclusion flags. Periods start on day ',
        '仅统计所选币种，排除转账和未来记录。CSV 可能缺少不计统计标记。每月起始日为 ',
        '僅統計所選幣種，排除轉帳及未來紀錄。CSV 可能不含排除統計標記。每月起始日為 ',
      ) + R.firstDay;
  if (!isFile && $('#method'))
    addAction($('#method').parentElement, L('Make mine →', '生成我的 →', '製作我的 →'), 'import');
  if (idx === 9 && $('#reel'))
    addAction($('#reel').parentElement, L('Invite', '邀请好友', '邀請好友'), 'invite');
};
addAction($('#keepsake>div'), L('Invite', '邀请', '邀請'), 'invite');
$('#keepsake>div').style.cssText = 'gap:8px;flex-wrap:wrap;justify-content:center';
$('#keepsake p').textContent = L(
  'Only your year, wish and orbit type appear. The QR opens a fresh invitation.',
  '仅保留年份、心愿与星球类型。二维码只打开邀请入口。',
  '僅保留年份、心願與星球類型。QR Code 只開啟邀請入口。',
);
poster = function () {
  if (txn || idx !== 9) return;
  const saved = { W, H, D, c, X, Y, U, sx, sy, dial, incline, T, speed, mobile };
  const paper = make(1440, 1920);
  try {
    c = paper.getContext('2d');
    W = 1440;
    H = 1920;
    D = 1;
    X = 720;
    Y = 880;
    U = 358;
    T = 0.55;
    speed = dial = incline = sx = sy = 0;
    mobile = false;
    background();
    home();
    const line = (s, y, size, ink = '#ffefcf') => {
      c.textAlign = 'center';
      c.font = '600 ' + size + 'px Georgia,"PingFang SC",serif';
      c.fillStyle = ink;
      c.fillText(s, 720, y, 1280);
    };
    const badge =
      recordRun >= 14
        ? L('Steady Sun', '恒星守望者', '恆星守望者')
        : R.expenseCount && busiest === 0
          ? L('Midnight Comet', '深夜彗星', '深夜彗星')
          : R.active >= 100
            ? L('Orbit Keeper', '环星旅行家', '環星旅行家')
            : L('Stardust Explorer', '星尘探索者', '星塵探索者');
    line('B E E C O U N T    /    ' + R.year, 128, 34, '#ffcb80');
    line(badge, 265, 100);
    line(L('Next year · ', '明年，想', '明年，想') + dreams[trail.dream].name, 358, 42);
    line(L('What does your year look like?', '你的这一年，是什么星球？', '你的這一年，是什麼星球？'), 1495, 54);
    c.drawImage(inviteMark, 600, 1550, 240, 240);
    line('beecount-year.pages.dev', 1856, 34, '#e4e7f0');
    $('#art').src = paper.toDataURL('image/png');
  } finally {
    ({ W, H, D, c, X, Y, U, sx, sy, dial, incline, T, speed, mobile } = saved);
  }
  card.hidden = false;
  $('#close').focus({ preventScroll: true });
};
fit = function () {
  root.style.height = Math.max(innerHeight, innerWidth < 604 ? 604 : 510) + 'px';
  root.classList.add('standalone');
  document.documentElement.style.backgroundColor = '#02050c';
  screenCanvas.style.touchAction = 'none';
};
const badgeLabel = $('.demo').textContent;
$('.logo').replaceChildren();
$('.logo').style.cssText = 'font:500 12px system-ui;color:#ffe2a8;letter-spacing:.04em';
$('.logo').textContent = R.year + ' · ' + badgeLabel;
$('.logo').removeAttribute('data-local');
$('.demo').hidden = true;
