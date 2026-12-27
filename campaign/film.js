// Play the selected discoveries without moving the full journey's camera.
(() => {
  const discoveries = OrbitDiscoveries.select(R, locale);
  if (discoveries.length < 3) return;
  const timeline = OrbitTimeline.create(discoveries);
  const intro = {
    title: L('Prologue', '序章'),
    caption: L(
      'You lit up ' + active + (active === 1 ? ' day.' : ' days.'),
      '这一年，\n有 ' + active + ' 天在发光。',
      '這一年，\n有 ' + active + ' 天在發光。',
    ),
    line:
      number(R.entries) +
      L(
        (R.entries === 1 ? ' entry' : ' entries') + ' shaped your planet.',
        ' 笔收支，点亮了你的星球。',
        ' 筆收支，點亮了你的星球。',
      ),
  };
  const letter = {
    title: L('A letter to this year', '写给这一年', '寫給這一年'),
    caption: L('Some days sparkled.', '有些日子闪闪发光。', '有些日子閃閃發光。'),
    line: L(
      'On others, just making it through was something to be proud of.',
      '有些日子，光是度过就已经很了不起。',
      '有些日子，光是度過就已經很了不起。',
    ),
  };
  const closing = {
    title: L('Home', '归航', '歸航') + '   /   ' + R.year,
    caption: L(
      'Thank you for showing up this year.',
      '谢谢你，\n认真生活的这一年。',
      '謝謝你，\n認真生活的這一年。',
    ),
    line: L(
      'May ' + (R.year + 1) + ' bring you spending money and time for joy.',
      R.year + 1 + '，愿你有钱花，也有时间快乐。',
      R.year + 1 + '，願你有錢花，也有時間快樂。',
    ),
  };
  const messages = { intro, letter, home: closing, end: closing };
  const full = L('Explore freely', '完整探索', '完整探索');
  const play = L('60-sec film', '60 秒精华', '60 秒精華');
  const posterTitle = L('Movie poster', '年度电影海报', '年度電影海報');
  const sound = $('#sound');
  const film = document.createElement('section');
  film.id = 'film';
  film.hidden = true;
  film.setAttribute('aria-label', play);
  film.innerHTML = [
    '<div id="filmTop"><b></b><button id="exitFilm"></button></div>',
    '<div id="filmText"><div aria-live="polite" aria-atomic="true" id="filmWords">',
    '<div class="eyebrow"></div><h2></h2><p class="lead"></p></div>',
    '<div id="filmEnd" hidden><div class="action">',
    '<button class="start" id="makeMovie"></button><button id="exploreFilm"></button></div>',
    '<button id="replayFilm"></button></div></div>',
    '<div id="filmControls"><input id="filmTime" type="range" min="0" max="60" step="0.1" value="0">',
    '<div><button id="prevFilm"></button><button id="playFilm"></button>',
    '<span id="filmClock"></span><button id="nextFilm"></button><button id="skipFilm"></button></div></div>',
    '<dialog id="movie" aria-labelledby="movieTitle"><h2 id="movieTitle"></h2>',
    '<img id="movieArt"><div><a class="start" id="saveMovie" download></a><button id="closeMovie"></button></div></dialog>',
  ].join('');
  root.append(film);
  const range = $('#filmTime');
  const movie = $('#movie');
  const words = $('#filmWords');
  const previous = $('#prevFilm');
  const playback = $('#playFilm');
  const poster = $('#makeMovie');
  $('#filmTop b').textContent = L('A Year in Orbit', '一笔一光年', '一筆一光年');
  $('#exitFilm').textContent = L('Exit film ×', '退出精华 ×', '退出精華 ×');
  $('#makeMovie').textContent = L('Movie poster →', '预览电影海报 →', '預覽電影海報 →');
  $('#exploreFilm').textContent = full;
  $('#replayFilm').textContent = L('Replay film', '重播精华', '重播精華');
  $('#movieTitle').textContent = R.year + '   /   ' + posterTitle;
  $('#movieArt').alt = R.year + ' · ' + posterTitle;
  $('#saveMovie').textContent = L('Save poster', '保存电影海报', '儲存電影海報');
  $('#closeMovie').textContent = L('Back', '返回', '返回');
  $('#skipFilm').textContent = L('Finale', '片尾');
  range.setAttribute('aria-label', L('Film progress', '精华进度', '精華進度'));
  ico('#prevFilm', 'back', L('Previous scene', '上一幕'));
  ico('#nextFilm', 'arrow', L('Next scene', '下一幕'));
  let state = null;
  let before = null;
  let resumeAfterDrag = false;
  let lastPaint = 0;
  let request = 0;
  let motionChosen = false;
  let transitions = [];
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  $('#freeze').addEventListener('click', () => {
    motionChosen = true;
  });
  function clearTransitions() {
    transitions.forEach((animation) => animation.cancel());
    transitions = [];
  }
  function syncMotion() {
    if (motionChosen || motionQuery.matches === hold) return;
    hold = motionQuery.matches;
    label();
    if (hold) clearTransitions();
    if (state) render();
    else if ($('#boot').hidden) wake();
  }
  motionQuery.addEventListener?.('change', syncMotion);

  const journeyMarkup = markup;
  markup = function (...args) {
    journeyMarkup(...args);
    const start = $('#start');
    if (!start) return;
    const button = document.createElement('button');
    button.id = 'startFilm';
    button.className = 'start';
    button.innerHTML = icon('play') + play;
    button.onclick = enterFilm;
    start.before(button);
    start.classList.remove('start');
    start.innerHTML = full + icon('arrow');
    $('#method').before($('#overview'));
  };

  const journeyFit = fit;
  fit = function () {
    journeyFit();
    if (state) root.style.height = max(innerHeight, 320) + 'px';
  };
  const scenes = {
    intro: 0,
    first: 2,
    streak: 2,
    late: 3,
    weekday: 8,
    calendar: 8,
    peak: 0,
    months: 2,
    return: 2,
    span: 2,
    income: 0,
    letter: 8,
    home: 9,
    end: 9,
  };
  const journeyRender = render;
  render = function () {
    if (!state) return journeyRender();
    const id = state.card?.id ?? state.kind;
    const stage = scenes[id] ?? 0;
    [X, Y, U] = view(stage);
    if (mobile) Y = H * (state.ended ? 0.29 : 0.34);
    T = hold ? 1 : state.elapsed / 1000;
    ringPhase = before.ringPhase + T * 0.028;
    const progress = hold ? 0.5 : state.sceneProgress;
    if (stage === 2) trail.day = state.card?.focusDay ?? endIx;
    if (stage === 3) sunPose = trail.part = floor(clockCount.findLastIndex((count) => count > 0) / 6);
    if (stage === 8) bloomPose = (id === 'letter' ? 20 : 14) * (0.67 + 0.33 * progress);
    if (stage !== 9) U *= 1.05 - 0.1 * progress;
    background();
    c.save();
    try {
      if (state.kind === 'home' && !hold) drawFinale(progress);
      else stages[stage]();
    } finally {
      c.restore();
    }
  };

  function display(next) {
    const changed = next.index !== state?.index;
    const toggled = next.playing !== state?.playing;
    if (state?.ended && !next.ended) request++;
    state = next;
    const gain = 1 - ease(clamp((state.elapsed - 50000) / 10000));
    publicAudio.update(state.playing, gain);
    if (changed || (toggled && !state.playing)) clearTransitions();
    if (changed) {
      const copy = state.card || messages[state.kind];
      const activeControl = document.activeElement;
      film.dataset.scene = copy.id || state.kind;
      words.querySelector('.eyebrow').textContent = copy.title;
      words.querySelector('h2').textContent =
        !english && state.card && copy.caption.length > 9 ? copy.caption.replace('，', '，\n') : copy.caption;
      words.querySelector('.lead').textContent = copy.line;
      $('#filmEnd').hidden = !state.ended;
      $('#filmControls').hidden = state.ended;
      previous.disabled = state.index === 0;
      if (!hold && state.playing) {
        transitions = [
          words.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1 }], 460),
          screenCanvas.animate([{ opacity: 0.42 }, { opacity: 1 }], 540),
        ];
      }
      if (state.ended && $('#filmControls').contains(activeControl)) poster.focus({ preventScroll: true });
      if (previous.disabled && activeControl === previous) playback.focus({ preventScroll: true });
    }
    if (toggled) {
      playback.textContent = state.playing ? L('Pause', '暂停', '暫停') : L('Resume', '继续', '繼續');
      root.classList.toggle('filmPaused', !state.playing);
    }
    const seconds = floor(state.elapsed / 1000);
    const time = pad(seconds) + ' / 60' + L(' s', ' 秒');
    if ($('#filmClock').textContent !== time) {
      $('#filmClock').textContent = time;
      range.setAttribute('aria-valuetext', time);
    }
    range.value = state.elapsed / 1000;
    if (changed || !hold) render();
    if (state.playing) wake();
  }

  const journeyTick = tick;
  tick = function (now) {
    if (!state) return journeyTick(now);
    raf = 0;
    if (document.hidden || !state.playing) return;
    if (now - lastPaint < (hold ? 90 : 28)) return wake();
    lastPaint = now;
    display(timeline.read(now));
  };

  function enterFilm() {
    if (txn || state) return;
    syncMotion();
    before = { T, ringPhase, trail, dial, incline, sx, sy, bloomPose, sunPose };
    trail = emptyTrail();
    pointer = null;
    sx = sy = dial = incline = 0;
    root.classList.add('inFilm');
    $('#exitFilm').before(sound);
    film.hidden = false;
    parent.postMessage('enter-film', '*');
    const now = performance.now();
    timeline.seek(0, now);
    display(timeline.play(now));
    fit();
    playback.focus({ preventScroll: true });
  }
  function leaveFilm(explore) {
    if (!state) return;
    request++;
    clearTransitions();
    resumeAfterDrag = false;
    timeline.pause(performance.now());
    state = null;
    ({ T, ringPhase, trail, dial, incline, sx, sy, bloomPose, sunPose } = before);
    before = null;
    film.hidden = true;
    root.classList.remove('inFilm', 'filmPaused');
    $('#freeze').before(sound);
    parent.postMessage('exit-film', '*');
    publicAudio.update(true);
    fit();
    layout();
    if (explore) {
      root.focus({ preventScroll: true });
      continueTrip();
    } else $('#startFilm')?.focus({ preventScroll: true });
    wake();
  }
  function pause() {
    resumeAfterDrag = false;
    if (state?.playing) display(timeline.pause(performance.now()));
  }
  function togglePlayback() {
    if (state.playing) pause();
    else display(timeline.play(performance.now()));
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  window.addEventListener('pagehide', pause);
  window.addEventListener('message', (event) => {
    if (event.source === parent && event.data === 'pause-film') pause();
  });
  playback.onclick = togglePlayback;
  previous.onclick = () => display(timeline.previous(performance.now()));
  $('#nextFilm').onclick = () => display(timeline.next(performance.now()));
  $('#skipFilm').onclick = () => display(timeline.seek(state.duration, performance.now()));
  $('#exitFilm').onclick = () => leaveFilm(false);
  $('#exploreFilm').onclick = () => leaveFilm(true);
  $('#replayFilm').onclick = () => {
    display(timeline.play(performance.now()));
    playback.focus({ preventScroll: true });
  };
  range.onpointerdown = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    resumeAfterDrag = state.playing;
    range.setPointerCapture(event.pointerId);
    display(timeline.pause(performance.now()));
  };
  range.oninput = () => display(timeline.seek(Number(range.value) * 1000, performance.now()));
  range.onpointercancel = () => {
    resumeAfterDrag = false;
  };
  range.onlostpointercapture = () => {
    if (resumeAfterDrag && state && !state.ended && !document.hidden)
      display(timeline.play(performance.now()));
    resumeAfterDrag = false;
  };
  document.addEventListener(
    'keydown',
    (event) => {
      if (!state) return;
      event.stopPropagation();
      if (movie.open || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        leaveFilm(false);
        return;
      }
      if (state.ended || event.target === range || event.repeat) return;
      if (event.key === 'ArrowRight') $('#nextFilm').click();
      else if (event.key === 'ArrowLeft') previous.click();
      else if (event.key === ' ' && !event.target.closest?.('button,a')) togglePlayback();
      else return;
      event.preventDefault();
    },
    true,
  );
  root.addEventListener(
    'wheel',
    (event) => {
      if (state) event.stopImmediatePropagation();
    },
    { capture: true, passive: true },
  );

  poster.onclick = async () => {
    const token = ++request;
    try {
      await inviteMark.decode();
      if (token !== request || !state?.ended) return;
      const image = moviePoster(closing.line);
      $('#movieArt').src = image;
      $('#saveMovie').href = image;
      $('#saveMovie').download = 'BeeCount-' + R.year + '-movie.png';
      movie.showModal();
      $('#saveMovie').focus();
    } catch {
      if (token === request && state?.ended)
        note(
          L('Could not create your poster. Try again.', '海报生成失败，请重试。', '海報產生失敗，請重試。'),
        );
    }
  };
  $('#closeMovie').onclick = () => movie.close();
  movie.onclose = () => {
    if (movie.open) return;
    $('#movieArt').removeAttribute('src');
    $('#saveMovie').removeAttribute('href');
    if (state?.ended) poster.focus({ preventScroll: true });
  };
})();
