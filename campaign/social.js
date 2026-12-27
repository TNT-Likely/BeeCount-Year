// Only the language and an explicitly selected wish cross the invitation boundary.
function initSocial() {
  const host = '@HOST@';
  const dialog = el('social');
  const invitation = el('invitation');
  const pairLink = /^#pair=([012])$/;
  const newYear = sample.year + 1;
  let art;
  let scene = null;
  let ready = false;

  function wishes() {
    return [t('Seaside', '去看海'), t('Hot pot', '吃火锅', '吃火鍋'), t('Live show', '看演出')];
  }

  function plan(sender, guest) {
    const plans = [
      [
        t('Let’s go to the sea.', '一起去看海吧。'),
        t(
          'Bring your camera. I’ll save you the window seat.',
          '你带相机，我把靠窗的位置留给你。',
          '你帶相機，我把靠窗的位置留給你。',
        ),
      ],
      [
        t('Hot pot by the sea?', '去海边吃顿火锅吧。', '去海邊吃頓火鍋吧。'),
        t(
          'A little sea breeze, a little steam. A table for two.',
          '一半海风，一半热气，刚好凑成一桌。',
          '一半海風，一半熱氣，剛好湊成一桌。',
        ),
      ],
      [
        t('A concert by the sea.', '去海边听场演出吧。', '去海邊聽場演出吧。'),
        t(
          'Side by side, waiting for the drums to meet the waves.',
          '我们站在一起，等海浪和鼓点同时响。',
          '我們站在一起，等海浪和鼓點同時響。',
        ),
      ],
      [
        t('Hot pot it is!', '这顿火锅，约定了。', '這頓火鍋，約定了。'),
        t(
          'You pick the broth. I’ll pick a date.',
          '你挑锅底，我负责把日子定下来。',
          '你挑鍋底，我負責把日子定下來。',
        ),
      ],
      [
        t('Hot pot after the show?', '散场以后，去吃火锅吧。', '散場以後，去吃火鍋吧。'),
        t(
          'Let’s keep talking while the encore still rings in our ears.',
          '趁耳边还响着安可曲，把今晚聊到尽兴。',
          '趁耳邊還響著安可曲，把今晚聊到盡興。',
        ),
      ],
      [
        t('Let’s see a live show.', '一起去听现场吧。', '一起去聽現場吧。'),
        t(
          'Next time I hear that song, I’ll remember you beside me.',
          '下次听到这首歌，就会想起身边的你。',
          '下次聽到這首歌，就會想起身邊的你。',
        ),
      ],
    ];
    const matches = [
      [0, 1, 2],
      [1, 3, 4],
      [2, 4, 5],
    ];
    return plans[matches[sender][guest]];
  }

  function buttons(container, choices, type, select) {
    el(container).replaceChildren(
      ...choices.map((text, i) => {
        const button = document.createElement('button');
        button.dataset[type] = i;
        button.textContent = text;
        button.onclick = () => select(i);
        return button;
      }),
    );
  }

  function fragment(wish) {
    return wish == null ? 'play' : 'pair=' + wish;
  }

  function qrSource(wish) {
    return 'data:image/png;base64,' + inviteCodes[language][fragment(wish)];
  }

  function invite(wish = null) {
    function update() {
      el('notice').textContent = '';
      el('ask').textContent =
        wish == null
          ? t('Invite a friend', '给朋友发一张邀请', '給朋友發一張邀請')
          : t('Two Stars, One Plan', '双星之约', '雙星之約');
      el('shareInfo').textContent =
        wish == null
          ? t(
              'Share the quiz, or pick a wish to make a New Year postcard together.',
              '直接分享三题小测，或选一个心愿，和朋友一起生成双星明信片。',
              '直接分享三題小測，或選一個心願，和朋友一起產生雙星明信片。',
            )
          : t(
              'Your friend picks a wish to reveal the plan. The link shares only your wish and language.',
              '朋友选完，就能看到你们的新年约定。链接只带上心愿和语言。',
              '朋友選完，就能看到你們的新年約定。連結只帶上心願和語言。',
            );
      for (const button of el('wishes').children)
        button.setAttribute('aria-pressed', String(Number(button.dataset.wish) === wish));
      el('link').value = 'https://' + host + '/?lang=' + language + '#' + fragment(wish);
      el('qr').src = qrSource(wish);
    }
    buttons('wishes', wishes(), 'wish', (i) => {
      wish = wish === i ? null : i;
      update();
    });
    update();
    el('shareLink').hidden = !navigator.share;
    invitation.showModal();
  }

  el('invite').onclick = () => invite();
  el('copyLink').onclick = async () => {
    const url = el('link').value;
    try {
      await navigator.clipboard.writeText(url);
      if (url === el('link').value) el('notice').textContent = t('Link copied', '已复制链接', '已複製連結');
    } catch {
      if (url !== el('link').value) return;
      el('link').select();
      el('notice').textContent = t('Copy the selected link', '请复制选中的链接', '請複製選取的連結');
    }
  };
  el('shareLink').onclick = async () => {
    const url = el('link').value;
    const text = url.endsWith('#play')
      ? t(
          'Which planet are you? Take the three-question quiz.',
          '三道题，看看你是哪颗星球？',
          '三道題，看看你是哪顆星球？',
        )
      : t(
          'I picked a New Year wish. Pick yours to reveal our plan!',
          '我的新年心愿选好了，来揭晓咱俩的约定吧！',
          '我的新年心願選好了，來揭曉我們的約定吧！',
        );
    try {
      await navigator.share({ title: 'BeeCount Year', text, url });
    } catch (e) {
      if (e.name !== 'AbortError') el('link').select();
    }
  };

  function redraw() {
    if (!dialog.open || !scene || !ready) return;
    art ??= createOrbitArt();
    art.draw(scene);
  }
  new ResizeObserver(redraw).observe(el('universe'));
  const images = Promise.all([el('atlas').decode(), el('cloud').decode()])
    .then(() => {
      ready = true;
      redraw();
    })
    .catch(() => {
      ready = false;
    });

  function show(next, focus) {
    const reuseIntro = scene?.kind === 'intro' && next.kind === 'intro';
    scene = next;
    el('question').hidden = next.kind !== 'intro';
    el('result').hidden = next.kind === 'intro';
    el('posterError').hidden = true;
    el('saveSocial').removeAttribute('href');
    if (!dialog.open) dialog.showModal();
    el(focus).focus({ preventScroll: true });
    if (!reuseIntro) redraw();
  }

  async function makePoster(card) {
    const link = el('saveSocial');
    const qr = new Image();
    qr.src = qrSource(card.guest);
    try {
      await Promise.all([images, qr.decode()]);
      if (scene !== card || !dialog.open) return;
      if (!ready) throw Error('texture');
      const scan =
        card.kind === 'pair'
          ? t('Scan to pick a wish with me', '扫码和我定个新年计划', '掃碼和我訂個新年計畫')
          : t('Scan to find your planet', '扫码测测你的星球', '掃碼測測你的星球');
      link.download = 'BeeCount-' + card.year + '-' + card.kind + '.png';
      link.href = art.poster({ ...card, qr, host, lang: language, scan });
    } catch {
      if (scene !== card) return;
      el('posterError').textContent = t(
        'Image unavailable. You can still invite a friend.',
        '图片生成失败，仍可邀请好友。',
        '圖片產生失敗，仍可邀請好友。',
      );
      el('posterError').hidden = false;
    }
  }

  function result(card) {
    const pair = card.kind === 'pair';
    el('profileName').hidden = pair;
    el('pairTitle').hidden = !pair;
    const heading = pair ? 'pairTitle' : 'profileName';
    el(heading).textContent = card.title;
    el('line').textContent = card.line;
    el('activity').textContent =
      card.year +
      ' · ' +
      (pair
        ? t('Two Stars, One Plan', '双星之约', '雙星之約')
        : t('Spending Personality', '消费人格', '消費人格'));
    el('saveSocial').textContent = pair
      ? t('Save postcard', '保存双星明信片', '儲存雙星明信片')
      : t('Save my planet', '保存星球海报', '儲存星球海報');
    el('inviteSocial').textContent = pair
      ? t('Invite another →', '邀请下一位 →', '邀請下一位 →')
      : t('Invite a friend →', '邀请好友 →', '邀請好友 →');
    el('inviteSocial').onclick = () => invite(card.guest);
    el('retrySocial').hidden = pair || Boolean(current);
    el('retrySocial').textContent = t('Try again', '再测一次', '再測一次');
    el('importSocial').textContent = current
      ? t('Back to my year', '返回我的年报', '回到我的年報')
      : t('Explore my CSV →', '用自己的账本看年报 →', '用自己的帳本看年報 →');
    show(card, heading);
    makePoster(card);
  }

  function profile(index, ledger) {
    const { name, line } = OrbitPersonality.profile(index, language);
    const label = ledger
      ? t('My year in spending', '来自年度账本', '來自年度帳本')
      : t('My three answers', '来自三题小测', '來自三題小測');
    el('match').textContent = label;
    result({ kind: 'profile', index, title: name, line, label, year: ledger ? current.year : sample.year });
  }

  function quiz() {
    const questions = OrbitPersonality.questions(language);
    const answers = [];
    function ask() {
      const { title, choices } = questions[answers.length];
      el('activity').textContent = t('Planet quiz', '三题测星球', '三題測星球');
      el('progress').textContent = answers.length + 1 + ' / ' + questions.length;
      el('prompt').textContent = title;
      el('hint').textContent = t(
        'Pick one to discover your planet.',
        '凭直觉选一个，看看你是哪颗星。',
        '憑直覺選一個，看看你是哪顆星。',
      );
      buttons('answers', choices, 'answer', (i) => {
        answers.push(i);
        if (answers.length === questions.length) profile(OrbitPersonality.fromAnswers(answers), false);
        else ask();
      });
      show({ kind: 'intro' }, 'prompt');
    }
    ask();
  }

  function pair(sender) {
    const choices = wishes();
    el('activity').textContent = t('New Year invitation', '朋友的跨年邀请', '朋友的跨年邀請');
    el('progress').textContent = newYear;
    el('prompt').textContent = t(
      'Our first treat of the year. What should it be?',
      '新年的第一笔快乐预算，\n咱俩花在哪儿？',
      '新年的第一筆快樂預算，\n我們花在哪裡？',
    );
    el('hint').textContent = t(
      'Your friend has picked a wish. Pick yours to reveal the plan.',
      '朋友已经选好了。你选完，就能揭晓答案。',
      '朋友已經選好了。你選完，就能揭曉答案。',
    );
    buttons('answers', choices, 'wish', (guest) => {
      const [title, line] = plan(sender, guest);
      const labels = [t('Friend · ', '朋友想'), t('You · ', '你想')];
      const picks = [sender, guest].map((wish, i) => {
        const item = document.createElement('span');
        item.dataset.wishColor = wish;
        item.textContent = labels[i] + choices[wish];
        return item;
      });
      el('match').replaceChildren(picks[0], ' × ', picks[1]);
      const label = choices[sender] + '   ×   ' + choices[guest];
      result({ kind: 'pair', sender, guest, title, line, label, year: newYear });
    });
    show({ kind: 'intro' }, 'prompt');
  }

  el('quiz').onclick = () => (current ? profile(OrbitPersonality.fromStory(current), true) : quiz());
  el('retrySocial').onclick = quiz;
  el('importSocial').onclick = () => {
    dialog.close();
    if (!current) showImport();
  };
  dialog.onclose = () => {
    if (dialog.open) return;
    scene = null;
    el('saveSocial').removeAttribute('href');
    el('saveSocial').removeAttribute('download');
    el('inviteSocial').onclick = null;
    el('answers').replaceChildren();
    for (const id of ['activity', 'profileName', 'match', 'pairTitle', 'line']) el(id).textContent = '';
    el('stars').width = 0;
    if (location.hash === '#play' || pairLink.test(location.hash))
      history.replaceState(null, '', location.href.split('#')[0]);
  };

  function openLink() {
    const match = location.hash.match(pairLink);
    if (invitation.open) invitation.close();
    if (el('import').open) el('import').close();
    if (match) pair(Number(match[1]));
    else if (location.hash === '#play') quiz();
    else {
      if (dialog.open) dialog.close();
      if (location.hash === '#join' && !current) showImport();
    }
  }

  return { invite, openLink };
}
