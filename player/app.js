const icons = {
  wave: 'M8 5v14M16 5v14',
  play: 'm7 4 12 8-12 8z',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink: 'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  back: 'M21 12H4m7 7-7-7 7-7',
  replay: 'M3 10a9 9 0 1 1 2.5 8.4M3 4v6h6',
  star: 'M12 1C12 8 9 12 1 12Q12 12 12 23Q12 12 23 12Q12 12 12 1Z',
  mouse: 'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0Zm7-3v4',
  eye: 'M2 12Q12-4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  off: 'M3 3l18 18M10 5q7-1 12 7l-3 4M6 6l-4 6q5 9 14 6m-6-8q-3 5 4 5',
  save: 'M12 3v11m-5-5 5 5 5-5M4 15v5h16v-5',
  close: 'M5 5 19 19M19 5 5 19',
};
const icon = (k) =>
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="' +
  (k === 'star' ? 'currentColor' : 'none') +
  '" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="' +
  icons[k] +
  '"/></svg>';
function ico(key, s, label) {
  const b = $(key);
  b.innerHTML = icon(s);
  b.title = label;
  b.setAttribute('aria-label', label);
}
const box = $('#copy'),
  hot = $('#hot'),
  pass = $('#pass'),
  music = $('#music'),
  card = $('#keepsake');
let raf = 0,
  last = 0,
  prevStamp = 0,
  txn = null,
  mx = 0,
  my = 0,
  pointer = null,
  targets = [],
  screenFit = false,
  toastTime = 0;
function note(s) {
  clearTimeout(toastTime);
  $('#note').textContent = s;
  $('#note').hidden = false;
  toastTime = setTimeout(() => ($('#note').hidden = true), 2100);
}
function label() {
  ico(
    '#hide',
    secret ? 'off' : 'eye',
    secret ? L('Show amounts', '显示金额', '顯示金額') : L('Hide amounts', '隐藏金额', '隱藏金額'),
  );
  ico(
    '#freeze',
    hold ? 'play' : 'wave',
    hold ? L('Enable motion', '开启动效', '開啓動效') : L('Reduce motion', '减少动效', '減少動效'),
  );
  ico(
    '#expand',
    document.fullscreenElement || screenFit ? 'shrink' : 'expand',
    document.fullscreenElement || screenFit
      ? L('Exit full screen', '退出全屏', '退出全螢幕')
      : L('Full screen', '全屏', '全螢幕'),
  );
  root.classList.toggle('still', hold);
}
function layout() {
  W = root.clientWidth;
  H = root.clientHeight;
  mobile = W < 604;
  root.classList.toggle('compact', H < 676);
  D = min(2, devicePixelRatio, Math.sqrt(5000000 / (W * H)));
  screenCanvas.width = round(W * D);
  screenCanvas.height = round(H * D);
  c.setTransform(D, 0, 0, D, 0, 0);
  render();
}
function fit() {
  const solo =
    (self === top || R.source === 'web') &&
    !getComputedStyle(document.documentElement).getPropertyValue('--background').trim();
  if (solo || screenFit || document.fullscreenElement) {
    root.style.height = (screenFit && !solo ? 820 : max(innerHeight, innerWidth < 604 ? 635 : 535)) + 'px';
    root.classList.add('standalone');
    if (solo) {
      document.documentElement.style.backgroundColor = '#02050c';
      screenCanvas.style.touchAction = 'none';
    }
  } else {
    root.style.height = '';
    root.classList.remove('standalone');
  }
}
let fadeLayer;
function render() {
  let p = phase;
  slide = txn ? (p < 0.46 ? txn.from : txn.to) : idx;
  [X, Y, U] = view(slide);
  speed = phase === 1 ? 0 : sin(PI * p) ** 2;
  if (txn) U *= p < 0.46 ? 1 + speed * 0.61 : 1 - speed * 0.5;
  background();
  if (!txn) {
    c.save();
    stages[slide]();
    c.restore();
  } else {
    const opacity = 1 - ease(clamp(speed * 1.06));
    const previousContext = c;
    if (!fadeLayer || fadeLayer.width !== screenCanvas.width || fadeLayer.height !== screenCanvas.height)
      fadeLayer = make(screenCanvas.width, screenCanvas.height);
    c = fadeLayer.getContext('2d');
    c.setTransform(D, 0, 0, D, 0, 0);
    c.clearRect(0, 0, W, H);
    c.save();
    stages[slide]();
    c.restore();
    c = previousContext;
    c.save();
    c.globalAlpha = opacity;
    c.drawImage(fadeLayer, 0, 0, W, H);
    c.restore();
  }
  if (txn) {
    const src = txn.src;
    for (let i = 0; i < tracks.length; i++) {
      const t = tracks[i],
        q = clamp((p - t.v * 0.085) / 0.915),
        q1 = ease(q),
        d = sin(PI * q),
        phi = 1.48 * d * (0.39 + t.v),
        a = src[i],
        k = -2.2 + q1 * 7.2,
        b = t.a + k * 0.31;
      let xx = (a[0] - X) / U,
        yy = (a[1] - Y) / U;
      const end = project(t.x, t.y, t.z),
        right = (end[0] - X) / U,
        bottom = (end[1] - Y) / U;
      let x = lerp(xx, right, q1) * (1 - d) + cos(b) * d * (0.68 + 2 * t.v),
        y = lerp(yy, bottom, q1) * (1 - d) + sin(b) * d * (0.68 + 2 * t.v);
      point(
        x * cos(phi) - y * sin(phi),
        x * sin(phi) + y * cos(phi),
        d * (1.9 + t.d * 4.3),
        t.s * (1 + d * 0.91),
        t.color,
        0.81,
      );
    }
    flush();
    add(X, Y, U * 0.93, '#ffc47a', speed ** 5 * 0.42);
    add(X, Y, U * 2, '#3996ff', speed ** 5 * 0.17);
  }
}
function go(n, instant = false) {
  if (!route.includes(n)) return;
  let from = slide;
  closePanel();
  if (n === idx && !instant && !txn) return;
  const points = tracks.map((t) => project(t.x, t.y, t.z));
  idx = n;
  incline = 0;
  dial = 0;
  let now = performance.now();
  if (hold || instant) {
    updateSpring(0);
    txn = null;
    phase = 1;
    slide = n;
    root.classList.remove('transition');
    markup(n, false);
    render();
    wake();
    return;
  }
  txn = { from, to: n, start: now, src: points };
  root.classList.add('transition');
  box.classList.remove('in');
  phase = 0;
  wake();
}
function tick(now) {
  raf = 0;
  if (!card.hidden || document.hidden) return;
  if (!txn && !hold && now - prevStamp < 24) {
    wake();
    return;
  }
  prevStamp = now;
  let dt = min((now - last) * 0.001, 0.06);
  last = now;
  updateSpring(dt);
  if (!hold) {
    T += dt;
    ringPhase += dt * 0.028;
    sx = lerp(sx, mx, 1 - exp(-dt * 4));
    sy = lerp(sy, my, 1 - exp(-dt * 4));
    orbits = lerp(orbits, orbitTo, 1 - exp(-dt * 5.3));
  }
  if (txn) {
    phase = clamp((now - txn.start) / 1300);
    if (phase >= 1) {
      txn = null;
      slide = idx;
      root.classList.remove('transition');
      markup(idx);
    }
  }
  render();
  if (txn || !hold) wake();
}
function wake() {
  if (!raf && card.hidden && !document.hidden) raf = requestAnimationFrame(tick);
}
function toggleMotion() {
  hold = !hold;
  label();
  if (hold) {
    orbits = orbitTo;
    if (txn) go(idx, true);
    render();
  }
  note(
    hold ? L('Motion reduced', '已减少动效', '已減少動效') : L('Motion enabled', '已开启动效', '已開啓動效'),
  );
  wake();
}
async function init() {
  // Fill the viewport before texture decoding, including on a cold WebView.
  fit();
  await Promise.all([$('#atlas').decode(), sky.decode(), $('#brandImage').decode()]);
  readMap();
  setupGPU();
  $('.track').innerHTML = route.map((i) => '<button><span></span>' + brief[i] + '</button>').join('');
  [...$('.track').children].forEach((b, i) => (b.onclick = () => go(route[i])));
  ico('#prev', 'back', L('Previous chapter', '上一章'));
  ico('#close', 'close', L('Close', '关闭', '關閉'));
  $('#save').innerHTML = icon('save') + L(' Save PNG', ' 保存星图', ' 儲存星圖');
  $('#next').onclick = () => (idx === 9 ? resetTrip() : stepTo(1));
  $('#prev').onclick = () => stepTo(-1);
  $('#hide').onclick = () => {
    secret = !secret;
    label();
    if (!txn) markup(idx, false);
    render();
    note(
      secret
        ? L('Amounts hidden', '金额已隐藏', '金額已隱藏')
        : L('Amounts visible', '金额已显示', '金額已顯示'),
    );
  };
  $('#freeze').onclick = toggleMotion;
  setupJourney();
  label();
  markup(0, false);
  fit();
  layout();
  wake();
  new ResizeObserver(() => {
    if (W !== root.clientWidth || H !== root.clientHeight) layout();
  }).observe(root);
  window.addEventListener('resize', fit);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      music.pause();
      if (!secret) {
        secret = true;
        label();
        if (!txn) markup(idx, false);
        render();
      }
    } else {
      if (R.source !== 'app' && !music.muted && !$('#sound').classList.contains('muted'))
        music.play().catch(() => setMuted(true));
      wake();
    }
  });
}
// Flutter releases the first frame and grants foreground playback together.
// Keep the user's choice separate from OS pauses and rejected play() calls.
function setupAppMusic() {
  let active = false;
  let wanted = true;
  let blocked = false;
  const sync = async (manual = false) => {
    if (!active || !wanted || document.hidden) {
      music.pause();
      if (!wanted) setMuted(true);
      return;
    }
    if (!music.paused) return;
    blocked = false;
    try {
      music.volume = 0.4;
      await music.play();
      if (active && wanted && !document.hidden) setMuted(false);
    } catch (error) {
      if (!music.paused || !active || document.hidden || !wanted) return;
      blocked = error.name === 'NotAllowedError';
      setMuted(true);
      if (manual && error.name !== 'AbortError')
        note(L('Tap to try music again.', '轻点配乐按钮重试', '輕點配樂按鈕重試'));
    }
  };
  window.setAnnualActive = (value) => {
    active = value;
    sync();
  };
  $('#sound').onclick = () => {
    wanted = music.paused;
    sync(true);
  };
  const retry = (event) => {
    if (blocked && wanted && event.isTrusted && !event.target.closest?.('#sound')) sync();
  };
  document.addEventListener('pointerup', retry, true);
  document.addEventListener('keydown', retry, true);
  document.addEventListener('visibilitychange', () => sync());
  window.addEventListener('pagehide', () => window.setAnnualActive(false));
}
function setMuted(isMuted) {
  let b = $('#sound');
  b.classList.toggle('muted', isMuted);
  let l = isMuted ? L('Play music', '开启配乐', '開啓配樂') : L('Mute music', '关闭配乐', '關閉配樂');
  b.title = l;
  b.setAttribute('aria-label', l);
}
$('#sound').onclick = async () => {
  if (!music.paused) {
    music.pause();
    setMuted(true);
    return;
  }
  try {
    music.volume = 0.48;
    await music.play();
    setMuted(false);
  } catch {
    setMuted(true);
    note(
      L(
        'Audio unavailable in this browser.',
        '当前预览无法播放，请在浏览器打开独立文件',
        '當前預覽無法播放，請在瀏覽器打開獨立檔案',
      ),
    );
  }
};
$('#expand').onclick = async () => {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    if (!screenFit && root.requestFullscreen && document.fullscreenEnabled) {
      await root.requestFullscreen();
      return;
    }
  } catch {}
  screenFit = !screenFit;
  label();
  fit();
  layout();
  if (screenFit)
    note(L('Expanded view', '已展开画面，浏览器全屏请打开独立文件', '已展開畫面，瀏覽器全螢幕請打開獨立檔案'));
};
document.addEventListener('fullscreenchange', () => {
  fit();
  label();
  layout();
});
function resetTrip() {
  secret = true;
  label();
  resetData();
  dial = incline = 0;
  go(0);
}
function reposition(event) {
  let rect = root.getBoundingClientRect();
  return [event.clientX - rect.left, event.clientY - rect.top];
}
screenCanvas.addEventListener('pointerdown', (e) => {
  if (txn || e.button !== 0) return;
  const [x, y] = reposition(e);
  pointer = { id: e.pointerId, x, y, angle: dial, inc: incline, orbits };
  screenCanvas.setPointerCapture(e.pointerId);
});
screenCanvas.addEventListener('pointermove', (e) => {
  if (txn) return;
  const [x, y] = reposition(e);
  if (!pointer) {
    if (!hold && e.pointerType === 'mouse') {
      mx = clamp((2 * x) / W - 1, -1, 1);
      my = clamp((2 * y) / H - 1, -1, 1);
    }
    screenCanvas.style.cursor = hit(x, y) >= 0 ? 'pointer' : 'grab';
    return;
  }
  if (pointer.id !== e.pointerId) return;
  const dx = (x - pointer.x) / W,
    dy = (y - pointer.y) / H;
  if (abs(dx) * W + abs(dy) * H < 5) return;
  if (e.pointerType === 'touch' && abs(dy) > abs(dx) * 1.4) return;
  dial = pointer.angle + dx * 4.6;
  if (idx === 4) orbits = orbitTo = pointer.orbits + dx * 3.7;
  incline = clamp(pointer.inc + dy * 0.82, -0.169, 0.23);
  if (hold) render();
});
screenCanvas.addEventListener('pointerleave', () => {
  mx = my = 0;
});
screenCanvas.addEventListener('pointercancel', () => (pointer = null));
screenCanvas.addEventListener('pointerup', (e) => {
  if (!pointer || pointer.id !== e.pointerId) return;
  let [x, y] = reposition(e),
    dx = x - pointer.x,
    dy = y - pointer.y;
  pointer = null;
  if (abs(dx) + abs(dy) < 10) {
    let i = hit(x, y);
    if (i !== -1) {
      if (idx === 7 && i === trail.exhibit) pickBadge(i);
      else if (idx === 6) select(1);
      else select(0, i);
    } else if (idx === 1 && abs(x - X) < U * 0.75 && abs(y - Y) < U) select(1);
    else if (idx === 0 && Math.hypot(x - X, y - Y) < U * 1.55) continueTrip();
    else if (idx === 8 && Math.hypot(x - X, y - Y) < U * 1.56) select(1);
  } else if (e.pointerType === 'touch' && abs(dy) > 47 && abs(dy) > abs(dx) * 1.35) stepTo(dy > 0 ? -1 : 1);
});
let wheelSum = 0,
  wheelAt = -1,
  lastWheel = -4000;
root.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || !card.hidden || panelOpen()) return;
    let delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    if (abs(delta) < abs(e.deltaX)) return;
    if (((idx === 0 && delta < 0) || (idx === 9 && delta > 0)) && !txn) return;
    e.preventDefault();
    let now = performance.now();
    if (txn || now - lastWheel < 680) return;
    if (now - wheelAt > 240 || delta * wheelSum < 0) wheelSum = 0;
    wheelSum += delta;
    wheelAt = now;
    if (abs(wheelSum) > 44) {
      lastWheel = now;
      stepTo(Math.sign(wheelSum));
      wheelSum = 0;
    }
  },
  { passive: false },
);
function keyAction(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  if (panelOpen()) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closePanel();
    }
    return;
  }
  if (e.target?.matches?.('input[type=range]') && ['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  if (!card.hidden) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closePoster();
    }
    if (e.key === 'Tab') {
      const btns = [...card.querySelectorAll('button')];
      let i = btns.indexOf(document.activeElement);
      btns[(i + (e.shiftKey ? 2 : 1)) % 3].focus();
      e.preventDefault();
    }
    return;
  }
  if (e.key === 'Escape' && screenFit) {
    e.preventDefault();
    $('#expand').click();
    return;
  }
  if (txn || e.repeat) return;
  if (e.key === ' ' && e.target.closest('button')) return;
  let d = ['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key)
    ? 1
    : ['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)
      ? -1
      : 0;
  if (!d) return;
  e.preventDefault();
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && idx > 0 && idx !== 9) {
    select(d);
    return;
  }
  stepTo(d);
}
root.addEventListener('keydown', keyAction);
document.addEventListener('keydown', (e) => {
  if (root.classList.contains('standalone') && !root.contains(e.target)) keyAction(e);
});
function poster() {
  if (txn || idx !== 9) return;
  const save = { W, H, D, c, X, Y, U, sx, sy, dial, incline, T, speed, mobile };
  let paper = make(1440, 1920);
  c = paper.getContext('2d');
  W = 1440;
  H = 1920;
  D = 1;
  X = 720;
  Y = 916;
  U = 383;
  T = 0.55;
  speed = 0;
  dial = incline = sx = sy = 0;
  mobile = false;
  background();
  home();
  c.fillStyle = gradient(c.createLinearGradient(0, 0, 0, H), [
    '#020711bd',
    '#02071100',
    '#02071100',
    '#020711ad',
  ]);
  c.fillRect(0, 0, W, H);
  function textLine(t, yy, font, ink) {
    c.textAlign = 'center';
    c.font = font;
    c.fillStyle = ink;
    c.fillText(t, 720, yy, 1280);
  }
  textLine(
    'B E E C O U N T      /      ' + String(R.year).split('').join(' '),
    156,
    '500 31px Menlo,monospace',
    '#ffd18b',
  );
  textLine(
    L('A Year in Orbit', '一  笔  一  光  年', '一  筆  一  光  年'),
    345,
    '600 108px "Songti SC",serif',
    '#fff1d5',
  );
  textLine(
    L('Next year · ', '明年，想') + dreams[trail.dream].name + L('', '。'),
    444,
    '400 36px "PingFang SC",sans-serif',
    '#d6dce7',
  );
  trace(
    [
      [214, 1497],
      [1226, 1497],
    ],
    '#ffc78166',
    1.7,
  );
  textLine(
    active + L(' days    ·    ', ' 天    ·    ') + number(R.entries) + L(' entries', ' 笔收支', ' 筆收支'),
    1639,
    '500 74px "Avenir Next","PingFang SC",sans-serif',
    '#ffdb9f',
  );
  textLine(
    L('B E E C O U N T    /    ', '蜜 蜂 记 账    /    ', '蜜 蜂 記 帳    /    ') +
      String(R.year).split('').join(' ') +
      L('   S T A R   M A P', '  年 度 星 图', '  年 度 星 圖'),
    1790,
    '400 33px "PingFang SC",sans-serif',
    '#bbbfd3',
  );
  ({ W, H, D, c, X, Y, U, sx, sy, dial, incline, T, speed, mobile } = save);
  $('#art').src = paper.toDataURL('image/png');
  card.hidden = false;
  $('#close').focus({ preventScroll: true });
}
function closePoster() {
  card.hidden = true;
  render();
  wake();
  $('#makeCard')?.focus({ preventScroll: true });
}
$('#close').onclick = closePoster;
$('#restart').onclick = () => {
  closePoster();
  resetTrip();
};
$('#save').onclick = () => {
  if (R.source === 'app') {
    window.YearPoster?.postMessage($('#art').src);
    return;
  }
  const a = document.createElement('a');
  a.download = 'BeeCount-' + R.year + '-Lightyear.png';
  a.href = $('#art').src;
  document.body.append(a);
  a.click();
  a.remove();
  $('#keepsake p').textContent = L(
    'No amounts or ledger names. You can also save the image with a long press.',
    '图片中不含金额和账本名称，可长按或右键保存',
    '圖片中不含金額和帳本名稱，可長按或右鍵儲存',
  );
};
