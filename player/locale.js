// The private player receives only the versioned aggregate embedded in this file.
const R = JSON.parse(
  new TextDecoder().decode(Uint8Array.from(atob($('#story').textContent), (c) => c.charCodeAt(0))),
);
const demo = R.source === 'demo';
const embedded = R.source === 'app' || R.source === 'web';
root.classList.toggle('embedded', embedded);
const requested = demo ? new URLSearchParams(location.search).get('lang') : R.locale;
const locale = ['zh-CN', 'zh-TW'].includes(requested) ? requested : 'en';
const english = locale === 'en';
const L = (en, zh, tw = zh) => (english ? en : locale === 'zh-TW' ? tw : zh);
const monthName = (n) => new Intl.DateTimeFormat(locale, { month: 'long' }).format(new Date(2000, n - 1, 1));

function localize() {
  document.documentElement.lang = locale;
  const title = L('A Year in Orbit', '一笔一光年', '一筆一光年');
  const year = R.year + L(' in review', ' 年度账单', ' 年度帳單');
  const label = demo
    ? L('Sample data', '示例账本', '範例帳本')
    : R.source === 'test'
      ? L('Test data', '合成测试', '合成測試')
      : R.source === 'cloud'
        ? L('Local report', '本机年报', '本機年報')
        : $('.demo').textContent;
  document.title = title + ' · BeeCount ' + R.year;
  root.setAttribute('aria-label', 'BeeCount ' + year);
  $('.logo span').textContent = year;
  $('.logo b').textContent = L('', '蜜蜂记账', '蜜蜂記帳');
  $('.logo').dataset.local = $('.demo').textContent = label;
  $('#boot b').textContent = title;
  $('#boot span').textContent = L('Lighting up your year', '正在点亮这一年的星光', '正在點亮這一年的星光');
  const musicLabel = L('Play music', '开启配乐', '開啟配樂');
  $('#sound').setAttribute('aria-label', musicLabel);
  $('#sound').title = musicLabel;
  $('#mapBtn').setAttribute('aria-label', L('Open chapters', '打开章节地图', '開啟章節地圖'));
  $('.track').setAttribute('aria-label', L('Chapters', '旅程章节', '旅程章節'));
  const posterName = L('Star map', '年度星图', '年度星圖');
  $('#keepsake').setAttribute('aria-label', posterName);
  $('#art').alt = 'BeeCount ' + R.year + ' · ' + posterName;
  $('#keepsake p').textContent = L(
    'Includes days, entries and your wish. Amounts stay private.',
    '仅含笔数、天数和心愿，不含金额。',
    '僅含筆數、天數及心願，不含金額。',
  );
  $('#restart').textContent = L('Replay', '重新启程', '重新啟程');
  if (embedded) $('#mapTitle').previousElementSibling.textContent = year;
  $('#mapTitle').textContent = L('Your route', '这一年的航线', '這一年的航線');
  $('.mapFoot span').textContent = demo
    ? label
    : L('No data sent by this player', '播放器不会上传数据', '播放器不會上傳資料');
  $('#resetJourney').textContent = L('Start over', '从头出发', '從頭出發');
  $('#infoTitle').textContent = L('About this story', '这一年的统计口径', '這一年的統計口徑');
  $('#rule + p').textContent = L(
    'Each star marks an active day. Tickets use dates and entry counts, never notes. Comparisons use the same period last year. Wishes are estimates only.',
    '每颗星代表一个有记录的日子。票根按日期和笔数选取，不保留备注。比较的是上年同期，心愿只用来试算。',
    '每顆星代表一個有紀錄的日子。票根按日期與筆數選取，不保留備註。比較的是去年同期，心願僅用於試算。',
  );
  $('#privacy').textContent = demo
    ? L(
        'Every number here is fictional. This demo cannot read your ledger. You can explore it without an account.',
        '所有数字均为虚构，演示无法读取个人账本，无需登录。',
        '所有數字均為虛構，示範無法讀取個人帳本，無需登入。',
      )
    : L(
        'This offline file contains the full summary even when amounts are hidden. Share only the star map.',
        '离线文件含完整汇总，金额隐藏时也能从文件中读取。分享请用纪念星图。',
        '離線檔案包含完整彙總，金額隱藏時也能從檔案中讀取。分享請用紀念星圖。',
      );
  for (const el of document.querySelectorAll('.dismiss'))
    el.setAttribute('aria-label', L('Close', '关闭', '關閉'));
  if (demo) {
    const select = $('#language');
    select.hidden = false;
    select.value = locale;
    select.setAttribute('aria-label', L('Language', '语言', '語言'));
    select.onchange = () => {
      location.search = '?lang=' + encodeURIComponent(select.value);
    };
    select.onkeydown = (event) => event.stopPropagation();
    const labels = {
      Food: L('Food', '餐饮', '餐飲'),
      Home: L('Home', '居家'),
      Transit: L('Transit', '出行'),
      Leisure: L('Leisure', '休闲', '休閒'),
      Health: L('Health', '健康'),
      Travel: L('Travel', '旅行'),
    };
    for (const cat of R.categories) cat.name = labels[cat.name] || cat.name;
  }
  for (const cat of R.categories) {
    if (cat.name === '其余分类') cat.name = L('Other', '其余分类', '其餘分類');
    if (cat.name === '未分类') cat.name = L('Uncategorized', '未分类', '未分類');
  }
}
localize();
