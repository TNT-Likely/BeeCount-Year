// Loaded only by the two public websites. App playback is managed by its foreground lifecycle.
(() => {
  const hosted = !demo && self !== parent;
  const notifyHost = (action) => {
    if (hosted) parent.postMessage(action, '*');
  };
  const top = $('#top');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.id = 'toggleTop';
  toggle.setAttribute('aria-controls', 'top');
  toggle.innerHTML =
    '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 12l6-5 6 5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"/></svg>';
  root.insertBefore(toggle, top);
  function fold(hidden) {
    top.hidden = hidden;
    toggle.setAttribute('aria-expanded', String(!hidden));
    toggle.title = hidden
      ? L('Show top controls', '展开顶部工具栏', '展開頂部工具列')
      : L('Hide top controls', '收起顶部工具栏', '收起頂部工具列');
    toggle.setAttribute('aria-label', toggle.title);
  }
  fold(R.folded === true);
  toggle.onclick = () => {
    fold(!top.hidden);
    notifyHost(top.hidden ? 'hide-top' : 'show-top');
  };

  // A blocked play() is normal on a first visit. Never retry a deliberate mute.
  const sound = $('#sound');
  let wanted = R.playMusic !== false && !(demo && location.hash === '#silent');
  const start = async (manual = false) => {
    if (!wanted || document.hidden || !music.paused) return;
    try {
      music.volume = 0.4;
      await music.play();
      if (wanted && !document.hidden) setMuted(false);
    } catch (error) {
      if (!music.paused) return;
      setMuted(true);
      if (manual && error.name !== 'AbortError')
        note(L('Tap to try music again.', '轻点配乐按钮重试', '輕點配樂按鈕重試'));
    }
  };
  sound.onclick = () => {
    wanted = music.paused;
    notifyHost(wanted ? 'enable-music' : 'mute-music');
    if (wanted) start(true);
    else {
      music.pause();
      setMuted(true);
    }
  };
  function gesture(event) {
    if (
      !event.isTrusted ||
      event.target.closest?.('#sound') ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    )
      return;
    start();
  }
  for (const name of ['pointerup', 'keydown', 'click']) document.addEventListener(name, gesture, true);
  if (hosted) {
    window.addEventListener('message', (event) => {
      if (event.source === parent && event.data === 'activate-music') start();
    });
  } else if (demo) {
    const select = $('#language');
    select.onchange = () => {
      location.href = '?lang=' + encodeURIComponent(select.value) + (wanted ? '' : '#silent');
    };
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) start();
  });
  window.addEventListener('pageshow', () => start());
  start();
})();
