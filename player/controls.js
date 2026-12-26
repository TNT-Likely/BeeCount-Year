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
    '。每月 ' +
    R.firstDay +
    ' 日为统计起点。' +
    (R.missing ? '部分外币缺少折算，已隐藏金额。' : '按账本本位币汇总。');
  $('#origin').textContent =
    {
      app: 'BeeCount App · 本机账本',
      web: '自建 BeeCount Cloud · 当前账本',
      cloud: '自建 BeeCount Cloud · 本地快照',
      test: '合成测试 · 非真实账本',
    }[R.source];
  if (R.source === 'app' || R.source === 'web') {
    $('#privacy').textContent = '金额默认隐藏，切到后台会重新遮挡。播放器只使用当前账本的年度汇总。分享前请检查星图中的笔数、天数和心愿。';
  }
  if (R.source === 'app') {
    $('#expand').hidden = true;
    $('#save').innerHTML = icon('save') + ' 分享星图';
  }
  const shape =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/><path d="M9 6h12M9 12h12M9 18h12"/></svg>';
  $('#mapBtn').insertAdjacentHTML('afterbegin', shape + '<span>章节</span>');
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
    $('#boot').hidden = true;
    if (R.source === 'app') window.YearPoster?.postMessage('ready');
  })
  .catch(() => {
    $('#boot span').innerHTML = '未能加载画面，请刷新重试。';
    $('#boot i').hidden = true;
  });
