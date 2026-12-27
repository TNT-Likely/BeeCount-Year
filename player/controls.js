const shade = $('#shade'),
  routePanel = $('#routePanel'),
  infoPanel = $('#infoPanel');
let returnFocus = null;
function panelOpen() {
  return !shade.hidden;
}
function closePanel() {
  if (!panelOpen()) return;
  shade.hidden = routePanel.hidden = infoPanel.hidden = true;
  returnFocus?.focus({ preventScroll: true });
}
function showPanel(which) {
  const map = which === 'map';
  returnFocus = document.activeElement;
  shade.hidden = false;
  routePanel.hidden = !map;
  infoPanel.hidden = map;
  [...$('#routeList').children].forEach((btn, i) =>
    btn.setAttribute('aria-current', idx === route[i] ? 'step' : 'false'),
  );
  (map ? routePanel : infoPanel).querySelector('.dismiss').focus({ preventScroll: true });
}
function setupJourney() {
  $('#period').textContent = R.start + ' — ' + R.through + ' · ' + R.zone + ' · ' + R.currency;
  $('#rule').textContent =
    headerNote +
    L('. Each monthly period starts on day ', '。每月 ') +
    R.firstDay +
    L('. ', ' 日为统计起点。', ' 日為統計起點。') +
    (R.missing
      ? L(
          'Amounts are hidden because some exchange rates are missing.',
          '部分外币缺少折算，已隐藏金额。',
          '部分外幣缺少折算，已隱藏金額。',
        )
      : L('All amounts use the ledger currency.', '按账本本位币汇总。', '按帳本本位幣匯總。'));
  $('#origin').textContent = {
    app: L('BeeCount App · On this device', 'BeeCount App · 本机账本', 'BeeCount App · 本機帳本'),
    web: L(
      'BeeCount Cloud · Current ledger',
      '自建 BeeCount Cloud · 当前账本',
      '自建 BeeCount Cloud · 當前帳本',
    ),
    cloud: L('BeeCount Cloud · Local snapshot', '自建 BeeCount Cloud · 本地快照'),
    demo: L('BeeCount · Sample data', '蜜蜂记账 · 示例账本', '蜜蜂記帳 · 範例帳本'),
    test: L('Fictional demo ledger', '合成测试 · 非真实账本', '合成測試 · 非真實帳本'),
  }[R.source];
  if (R.source === 'app' || R.source === 'web') {
    $('#privacy').textContent = L(
      'Only this ledger’s annual summary is used. Amounts are hidden when you leave. Check the days, entries and wish on your star map before sharing.',
      '金额默认隐藏，切到后台会重新遮挡。播放器只使用当前账本的年度汇总。分享前请检查星图中的笔数、天数和心愿。',
      '金額預設隱藏，切到後台會重新遮擋。播放器只使用當前帳本的年度匯總。分享前請檢查星圖中的筆數、天數和心願。',
    );
  }
  if (R.source === 'app') {
    $('#expand').hidden = true;
    $('#save').innerHTML = icon('save') + L(' Share PNG', ' 分享星图', ' 分享星圖');
  }
  const shape =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/><path d="M9 6h12M9 12h12M9 18h12"/></svg>';
  $('#mapBtn').insertAdjacentHTML(
    'afterbegin',
    shape + L('<span>Chapters</span>', '<span>章节</span>', '<span>章節</span>'),
  );
  $('#mapBtn').onclick = () => showPanel('map');
  $('#routeList').innerHTML = route
    .map(
      (scene, i) =>
        '<button><span>' +
        pad(i + 1) +
        '</span><b>' +
        brief[scene] +
        '<small>' +
        miniDesc[scene] +
        '</small></b></button>',
    )
    .join('');
  [...$('#routeList').children].forEach(
    (btn, i) =>
      (btn.onclick = () => {
        closePanel();
        go(route[i]);
      }),
  );
  [...$('.track').children].forEach((b, i) => {
    b.title = miniDesc[route[i]];
    b.setAttribute('aria-label', brief[route[i]]);
  });
  $('#resetJourney').onclick = () => {
    closePanel();
    resetTrip();
  };
  shade.onpointerdown = (e) => {
    if (e.target === shade) closePanel();
  };
  for (let b of document.querySelectorAll('.dismiss')) {
    b.innerHTML = icon('close');
    b.onclick = closePanel;
  }
  shade.onkeydown = (e) => {
    if (e.key !== 'Tab') return;
    let targets = Array.from(shade.querySelectorAll('button,input,a[href]')).filter(
        (b) => b.offsetWidth > 0 && !b.disabled,
      ),
      i = targets.indexOf(document.activeElement);
    if ((i === 0 && e.shiftKey) || (i === targets.length - 1 && !e.shiftKey)) {
      e.preventDefault();
      targets[e.shiftKey ? targets.length - 1 : 0].focus();
    }
  };
}
init()
  .then(() => {
    // The invitation is the cover. Manual visits still start on the cover.
    if (embedded && R.invited === true) go(1, true);
    $('#boot').hidden = true;
    if (R.source === 'app') setupAppMusic();
    if (!embedded) return;
    // Give the browser a paint between revealing the stage and removing the
    // host's opaque loading layer. Playback never blocks this handshake.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (R.source === 'web' && parent !== window) parent.postMessage('annual-story-ready', '*');
        if (R.source === 'app') {
          if (window.YearPoster) window.YearPoster.postMessage('ready');
          else window.setAnnualActive(true);
        }
      }),
    );
  })
  .catch(() => {
    $('#boot span').innerHTML = L(
      'Unable to load the scene. Please try again.',
      '未能加载画面，请刷新重试。',
      '未能載入畫面，請重新整理重試。',
    );
    $('#boot i').hidden = true;
  });
