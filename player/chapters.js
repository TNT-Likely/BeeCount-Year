const brief = [
  L('Start', '序章'),
  L('Ticket', '票根'),
  L('Orbit', '星历', '星曆'),
  L('Clock', '昼夜', '晝夜'),
  L('Gravity', '引力'),
  L('Tides', '潮汐'),
  L('Twins', '双星', '雙星'),
  L('Gallery', '展厅', '展廳'),
  L('Wish', '心愿', '心願'),
  L('Home', '归航', '歸航'),
  L('Milestones', '里程碑'),
  L('Week', '七日'),
  L('Ridge', '山脉', '山脈'),
  L('Letters', '来信', '來信'),
];
const stages = [
  hero,
  tunnel,
  orbitJournal,
  clockSea,
  solar,
  tide,
  doubleYear,
  vault,
  flower,
  home,
  milestoneStage,
  weekStage,
  ridgeStage,
  letterStage,
];
const momentHints = [
  L('Choose a milestone', '点选笔数，回到那一天', '點選筆數，回到那一天'),
  L('Tap the seven planets', '点选七颗行星', '點選七顆行星'),
  L('Trace your monthly balance', '沿山脊查看每月结余', '沿山脊查看每月結餘'),
  L('Read your postcards', '翻阅四季明信片', '翻閱四季明信片'),
];
const miniDesc = [
  L('Revisit ', '回到你的 ') + R.year,
  L('Pick a day to keep', '留住某一天'),
  L('Find your longest streak', '寻找连续记账的日子', '尋找連續記帳的日子'),
  L('Guess your busiest time', '猜支出最频繁的时段', '猜支出最頻繁的時段'),
  L('See where your money went', '支出都去了哪里', '支出都去了哪裡'),
  L('Explore the monthly tides', '看十二个月的起伏', '看十二個月的起伏'),
  prior
    ? L('Compare the same period', '对照两年同期', '對照兩年同期')
    : L('Compare income and spending', '对照收入与支出', '對照收入與支出'),
  L('Light up three doorways', '点亮三扇记忆之门', '點亮三扇記憶之門'),
  L('Plant a wish for next year', '给明年留一颗种子', '給明年留一顆種子'),
  L('Take home a star map', '带一张星图回家', '帶一張星圖回家'),
  ...momentHints,
];
const headerNote = L(
  'Income and expenses only. Transfers and excluded entries are left out',
  '仅统计收支，已排除转账和不计统计的记录',
  '僅統計收支，已排除轉帳和不計統計的記錄',
);
function markup(n, animate = true) {
  const b = bills[ticket],
    cat = cats[category],
    p = trail.part,
    v = trail.compare,
    g = trail.exhibit,
    pos = route.indexOf(n);
  const heading = (k, title, desc = '') =>
    '<div class="eyebrow">' +
    icon('star') +
    (n ? pad(pos + 1) + ' &nbsp; / &nbsp; ' : '') +
    k +
    '</div><h1>' +
    title +
    '</h1>' +
    (desc ? '<p class="lead">' + desc + '</p>' : '');
  const action = (name, id) => '<button class="start" id="' + id + '">' + name + icon('arrow') + '</button>';
  const step = (name) =>
    L(
      '<div class="steps"><button class="ico" id="less" aria-label="Previous">',
      '<div class="steps"><button class="ico" id="less" aria-label="上一个">',
      '<div class="steps"><button class="ico" id="less" aria-label="上一個">',
    ) +
    icon('back') +
    '</button><span>' +
    name +
    L(
      '</span><button class="ico" id="more" aria-label="Next">',
      '</span><button class="ico" id="more" aria-label="下一个">',
      '</span><button class="ico" id="more" aria-label="下一個">',
    ) +
    icon('arrow') +
    '</button></div>';
  const choices = (list, pick, type = '') =>
    '<div class="pickSet ' +
    type +
    '">' +
    list
      .map(
        (str, i) =>
          '<button data-opt="' +
          i +
          '" id="opt' +
          i +
          '" aria-pressed="' +
          (pick === i) +
          '">' +
          str +
          '</button>',
      )
      .join('') +
    '</div>';
  const range = (title, val, lo, hi) =>
    '<input id="dial" type="range" aria-label="' +
    title +
    '" min="' +
    lo +
    '" max="' +
    hi +
    '" value="' +
    val +
    '">';
  const section = (name, id) => '<button id="' + id + '" class="lined">' + name + icon('arrow') + '</button>';
  root.dataset.act = n;
  root.dataset.page = [0, 1, 'orbit', 'clock', 2, 3, 'twin', 'hall', 'wish', 4][n] ?? 'moment';
  $('#n').innerHTML = '<b>' + pad(pos + 1) + '</b> / ' + pad(route.length);
  $('#prev').disabled = n === 0;
  ico(
    '#next',
    n === 9 ? 'replay' : 'arrow',
    n === 9 ? L('Replay', '重新启程', '重新啓程') : L('Next chapter', '下一幕'),
  );
  $('#current').textContent = brief[n];
  $('#progress').style.transform = 'scaleX(' + (pos + 1) / route.length + ')';
  [...$('.track').children].forEach((a, i) => {
    a.classList.toggle('active', i === pos);
    a.classList.toggle('past', i < pos);
    a.setAttribute('aria-current', i === pos ? 'step' : 'false');
  });
  const showGuess = trail.guess >= 0,
    selectedArt = (chosenMoment(), artifacts[g]);
  const series = trail.layer ? wages : spend,
    previous = series[mon - 1],
    val = series[mon],
    type = trail.layer ? L('Income', '收入') : L('Spending', '支出');
  const span = dateLabel(R.start) + ' — ' + dateLabel(R.through);
  let html = '';
  switch (n) {
    case 10:
      html = milestoneCopy(heading, choices, section);
      break;
    case 11:
      html = weekCopy(heading, choices);
      break;
    case 12:
      html = ridgeCopy(heading, range);
      break;
    case 13:
      html = letterCopy(heading, choices, section);
      break;
    case 0:
      html =
        heading(
          L(
            'A year in orbit &nbsp; / &nbsp; ',
            '一笔一光年 &nbsp; / &nbsp; ',
            '一筆一光年 &nbsp; / &nbsp; ',
          ) + R.year,
          L('You lit up<br><strong>', '这一年，<br>有 <strong>', '這一年，<br>有 <strong>') +
            active +
            L(
              active === 1 ? '</strong> day.' : '</strong> days.',
              '</strong> 天在发光。',
              '</strong> 天在發光。',
            ),
          '<b>' +
            number(R.entries) +
            L(
              (R.entries === 1 ? '</b> entry' : '</b> entries') +
                ' shaped your planet.<br><span class="period">',
              '</b> 笔收支，点亮了你的星球。<br><span class="period">',
              '</b> 筆收支，點亮了你的星球。<br><span class="period">',
            ) +
            span +
            '</span>',
        ) +
        '<div class="action">' +
        action(L('Explore ', '进入我的 ', '進入我的 ') + R.year, 'start') +
        L(
          '<button id="overview">Overview ↗</button></div><div class="direct"><button id="method">Data &amp; privacy</button></div>',
          '<button id="overview">先看总览 ↗</button></div><div class="direct"><button id="method">统计口径与隐私</button></div>',
          '<button id="overview">先看總覽 ↗</button></div><div class="direct"><button id="method">統計口徑與隱私</button></div>',
        );
      break;
    case 1:
      html =
        heading(
          L('A ticket in time', '纪念票根', '紀念票根'),
          b.headline,
          '<b>' + b.fullDate + '</b><br>' + b.story,
        ) +
        (bills.length > 1 ? step(pad(ticket + 1) + ' / ' + pad(bills.length)) : '') +
        section(L('Visit this day', '选这一天，回到星历', '選這一天，回到星曆'), 'chooseMemory');
      break;
    case 2:
      html =
        heading(
          orbitDays.length + L(' days in orbit', ' 天的星历', ' 天的星曆'),
          '<span id="dateLine"></span>',
        ) +
        '<p class="lead" id="daily"></p><p class="reveal" id="dayStory"></p>' +
        range(
          L('Find a day', '调到这一年的某一天', '調到這一年的某一天'),
          trail.day,
          0,
          orbitDays.length - 1,
        ) +
        '<div class="scaleLabel"><span>' +
        orbitDays[0].key +
        '</span><span>' +
        orbitDays.at(-1).key +
        '</span></div>' +
        section(
          L('Find your streak of ', '找到连续记账的 ', '找到連續記帳的 ') + recordRun + L(' days', ' 天'),
          'longest',
        );
      break;
    case 3:
      html =
        heading(
          L('Your spending clock', '消费时钟', '消費時鐘'),
          showGuess
            ? spanNames[p] + L(' light', '的光')
            : L('When do you spend?', '你通常几点买单？', '你通常幾點買單？'),
          showGuess
            ? '<b>' +
                spanHours[p] +
                L('</b> · <b>', '</b> 时　·　<b>', '</b> 時　·　<b>') +
                number(buckets[p]) +
                L(
                  '</b> purchases<br>Share of purchases · ',
                  '</b> 笔支出<br>占支出笔数的 ',
                  '</b> 筆支出<br>佔支出筆數的 ',
                ) +
                ((100 * buckets[p]) / R.expenseCount).toFixed(1) +
                '%'
            : L(
                'Guess when you logged the most expenses.',
                '猜猜看，哪个时段的支出笔数最多？<br>按账单记录的时间统计。',
                '猜猜看，哪個時段的支出筆數最多？<br>按帳單記錄的時間統計。',
              ),
        ) +
        choices(spanNames, showGuess ? p : -1, 'hours') +
        '<p class="reveal">' +
        (showGuess
          ? (buckets[trail.guess] === buckets[busiest] ? L('You got it! ', '猜中了！') : '') +
            modes.join(L(' & ', '、')) +
            (modes.length > 1
              ? L(' tied at ', '并列最多，共 ', '並列最多，共 ')
              : L(' leads with ', '最多，共 ')) +
            number(buckets[busiest]) +
            L(' purchases.', ' 笔。', ' 筆。')
          : '') +
        '</p>';
      break;
    case 4:
      html =
        heading(L('Where it went', '支出引力'), cat.name + ' <strong>' + cat.share + '%</strong>') +
        '<div class="metric">' +
        amount(cat.price) +
        '</div><p class="small">' +
        number(cat.count) +
        L(' purchases · share of spending ', ' 笔支出　·　占全部支出的 ', ' 筆支出　·　佔全部支出的 ') +
        cat.share +
        '%</p>' +
        (cats.length > 1
          ? step(L('Category ', '分类 ', '分類 ') + pad(category + 1) + ' / ' + pad(cats.length))
          : '');
      break;
    case 5: {
      const future = mon >= R.monthCount,
        prev = val - previous;
      const label = future
        ? L('This period has yet to begin.', '还没开始的统计月', '還沒開始的統計月')
        : val > 0 && val === max(...series)
          ? L('Highest ', '本年度') + (english ? type.toLowerCase() : type) + L(' this year', '最高的月份')
          : mon === 0
            ? L('Your first period', '年度第一段波形')
            : val === previous
              ? L('Same as last month', '与上月持平', '與上月持平')
              : L('Change from last month · ', '比上月') +
                (prev > 0 ? L('+', '多 ') : L('−', '少 ')) +
                amount(abs(prev));
      html =
        heading(
          L('Monthly tides', '月度潮汐'),
          english
            ? monthName(mon + 1) + (R.firstDay === 1 ? '' : ' cycle')
            : '<strong>' + (mon + 1) + '</strong> ' + monthWords + L('', '的轨迹', '的軌跡'),
        ) +
        '<div class="metric">' +
        (future ? '—' : amount(val)) +
        L('</div><p class="small">', '</div><p class="small">当月', '</div><p class="small">當月') +
        type +
        '　·　' +
        (future
          ? L('No entries yet', '暂无数据', '暫無資料')
          : L('Active for ', '记账 ', '記帳 ') + days[mon] + L(' days', ' 天')) +
        '</p><div class="tail">' +
        label +
        '</div>' +
        choices([L('Spending', '支出'), L('Income', '收入')], trail.layer, 'flows') +
        step(L('Month ', '月份 ') + pad(mon + 1) + ' / 12');
      break;
    }
    case 6: {
      const { old, newer, labels } = comparison(v),
        delta = newer - old,
        metric = [L('Income', '收入'), L('Spending', '支出'), L('Balance', '结余', '結餘')][v];
      const ratio =
        old > 0 && newer >= 0 && !secret && delta ? '　' + ((abs(delta) * 100) / old).toFixed(1) + '%' : '';
      const title = prior
        ? metric +
          (delta > 0
            ? L(' rose', '增加了')
            : delta < 0
              ? L(' fell', '减少了', '減少了')
              : L(' held steady', '与上年持平', '與上年持平'))
        : delta >= 0
          ? L('Your surplus', '今年的结余', '今年的結餘')
          : L('Spending exceeded income', '支出超过收入', '支出超過收入');
      html =
        heading(
          prior ? L('Year over year', '两年对望', '兩年對望') : L('Money in and out', '收支对望', '收支對望'),
          title,
        ) +
        '<div class="metric">' +
        amount(abs(delta)) +
        '</div><p class="small">' +
        (prior
          ? L('Compared with last year', '与上年同期相比', '與上年同期相比') + ratio
          : L(
              'No comparable period last year.',
              '本年度没有可比较的上年记录',
              '本年度沒有可比較的上年記錄',
            )) +
        '</p>' +
        (prior
          ? choices([L('Income', '收入'), L('Spending', '支出'), L('Balance', '结余', '結餘')], v, 'years')
          : '') +
        '<p class="reveal">' +
        labels[0] +
        '　' +
        amount(old) +
        '　 →　' +
        labels[1] +
        '　' +
        amount(newer) +
        '</p>';
      break;
    }
    case 7:
      html =
        heading(
          L('Memory gallery', '回忆展厅', '回憶展廳'),
          selectedArt.title,
          '<b>' + selectedArt.date + '</b><br>' + selectedArt.line,
        ) +
        step(L('Doors lit · ', '已点亮 ', '已點亮 ') + addStars(trail.collected) + ' / 3') +
        section(
          trail.collected === 7
            ? L('Carry all three lights', '带着三束光出发', '帶著三束光出發')
            : trail.collected & badgeStep()
              ? L('Find the next light', '寻找下一束光', '尋找下一束光')
              : L('Light this door', '点亮这扇门', '點亮這扇門'),
          'lightDoor',
        );
      break;
    case 8:
      html =
        heading(
          L('A wish for next year', '明年的种子', '明年的種子'),
          L('What will you save for?', '想把钱花在哪？', '想把錢花在哪？'),
        ) +
        choices(
          dreams.map((d) => d.name),
          trail.dream,
          'garden',
        ) +
        L(
          '<div class="wishLine"><b id="weekly"></b> a week adds up to <b id="wishAmount"></b> in 52 weeks.</div>',
          '<div class="wishLine">假如每周留出 <b id="weekly"></b>，52 周就有 <b id="wishAmount"></b>。</div>',
        ) +
        range(L('Weekly savings', '调整每周留出的钱', '調整每周留出的錢'), trail.deposits, 1, 20) +
        '<p class="reveal">' +
        dreams[trail.dream].line +
        '</p>' +
        section(L('Take this wish home', '带着心愿归航', '帶著心願歸航'), 'returnHome');
      break;
    case 9:
      html =
        heading(
          L('Year in review', '年度总览', '年度總覽'),
          L('Your stars align', '星光有了形状', '星光有了形狀'),
          '<b>' +
            active +
            L('</b> days · <b>', '</b> 天，<b>') +
            number(R.entries) +
            L('</b> entries.', '</b> 笔收支。', '</b> 筆收支。') +
            (trail.pin < 0
              ? ''
              : L(' You picked ', '你选了「', '你選了「') + bills[pinned()].name + L('.', '」。')) +
            '<br>' +
            span,
        ) +
        (totals
          ? '<div class="totals">' +
            [
              [L('Income', '总收入', '總收入'), totals[0]],
              [L('Spending', '总支出', '總支出'), totals[1]],
              [L('Balance', '结余', '結餘'), totals[0] - totals[1]],
            ]
              .map(([k, v]) => '<div>' + k + '<b>' + amount(v) + '</b></div>')
              .join('') +
            '</div>'
          : L('<p class="reveal">Missing exchange rates for ', '<p class="reveal">有 ') +
            R.missing +
            L(
              ' entries. Totals are hidden.</p>',
              ' 笔外币没有折算金额，暂不展示合计。</p>',
              ' 筆外幣沒有折算金額，暫不展示合計。</p>',
            )) +
        '<div class="action">' +
        action(L('Preview star map', '预览纪念星图', '預覽紀念星圖'), 'makeCard') +
        L(
          '<button id="reel">Replay</button></div>',
          '<button id="reel">重新启程</button></div>',
          '<button id="reel">重新啓程</button></div>',
        );
      break;
  }
  box.innerHTML = html;
  box.classList.remove('in');
  if (animate) {
    void box.offsetWidth;
    box.classList.add('in');
  }
  const bind = (id, fn) => {
    let el = $('#' + id);
    if (el) el.onclick = fn;
  };
  bind('start', continueTrip);
  bind('method', () => showPanel('method'));
  bind('overview', () => go(9));
  bind('chooseMemory', keepMemory);
  bind('longest', () => {
    trail.day = lastDay;
    reviseScene();
  });
  bind('revisitDay', () => {
    trail.day = n === 10 ? markers[trail.milestone].index : letters[trail.letter].peak;
    go(2);
  });
  bind('returnHome', () => go(9));
  bind('lightDoor', () => {
    if (trail.collected === 7) stepTo(1);
    else if (trail.collected & badgeStep())
      select(
        0,
        [0, 1, 2].find((i) => !(trail.collected & badgeStep(i))),
      );
    else pickBadge();
  });
  bind('less', () => select(-1));
  bind('more', () => select(1));
  bind('makeCard', poster);
  bind('reel', resetTrip);
  for (let ch of box.querySelectorAll('[data-opt]'))
    ch.onclick = () => {
      const k = +ch.dataset.opt;
      if (n === 5) {
        trail.layer = k;
        reviseScene();
      } else select(0, k);
    };
  if ($('#dial')) {
    $('#dial').oninput = (e) => orbitInput(+e.target.value);
    showValues();
  }
  pass.hidden = n !== 1;
  if (n === 1) passArt();
  if (n === 7) {
    const q = ticket;
    ticket = pinned();
    passArt();
    ticket = q;
  }
  const hints = [
    L('Drag to rotate · Scroll to start', '拖动旋转　滚动出发', '拖曳旋轉　滾動出發'),
    L('Tap a ticket to keep a day', '点票根切换　选一张带走', '點票根切換　選一張帶走'),
    L('Tap a star to visit a day', '点选光点　回到那一天', '點選光點　回到那一天'),
    L('Choose a time of day', '选择时段　拨动日夜', '選擇時段　撥動日夜'),
    L('Choose a planet', '点选行星　查看分类', '點選行星　查看分類'),
    L('Pick a month · Switch income and spending', '点选月份　切换收支', '點選月份　切換收支'),
    L('Drag to compare the two stars', '拖动旋转　对照双星', '拖曳旋轉　對照雙星'),
    L('Tap a door to collect its light', '点选拱门　集齐三束光', '點選拱門　集齊三束光'),
    L('Move the slider to grow your wish', '滑动调整　让心愿开花', '滑動調整　讓心願開花'),
    L('Drag to rotate the bee', '拖动蜜蜂　改变视角', '拖曳蜜蜂　改變視角'),
    ...momentHints,
  ];
  $('#hint').innerHTML = icon('mouse') + hints[n];
  const len = n === 4 ? cats.length : n === 5 ? 12 : 0;
  if (hot.childElementCount !== len) {
    hot.replaceChildren();
    for (let i = 0; i < len; i++) {
      const node = document.createElement('button');
      node.className = n === 4 ? 'label' : 'month';
      node.innerHTML = n === 4 ? cats[i].short + ' <b>' + cats[i].share + '%</b>' : pad(i + 1);
      node.setAttribute(
        'aria-label',
        n === 4 ? cats[i].label + ' ' + L('Spending', '支出') : i + 1 + L('month', '月'),
      );
      if (n === 4) node.style.setProperty('--c', cats[i].color);
      node.onclick = () => select(0, i);
      hot.append(node);
    }
  }
  targets = Array.from(hot.children);
  targets.forEach((node, i) => {
    let on = (n === 4 ? category : mon) === i;
    node.classList.toggle('pick', on);
    node.setAttribute('aria-pressed', on);
  });
}

function view(n) {
  if (n >= 10)
    return mobile
      ? [W * 0.5, H * 0.3, min(W * 0.219, H * (n === 11 ? 0.122 : 0.139))]
      : [W * 0.726, H * 0.47, min(W * 0.121, H * 0.217)];
  if (mobile)
    return [
      W * 0.5,
      H * [0.31, 0.296, 0.302, 0.302, 0.293, 0.302, 0.296, 0.302, 0.308, 0.294][n],
      min(
        W * [0.257, 0.268, 0.233, 0.244, 0.252, 0.232, 0.23, 0.231, 0.233, 0.254][n],
        H * [0.157, 0.149, 0.139, 0.14, 0.131, 0.15, 0.138, 0.138, 0.121, 0.14][n],
      ),
    ];
  return [
    W * [0.688, 0.694, 0.709, 0.707, 0.695, 0.692, 0.71, 0.71, 0.71, 0.695][n] + sx * 8,
    H * [0.467, 0.475, 0.46, 0.475, 0.443, 0.472, 0.464, 0.48, 0.47, 0.465][n] + sy * 7,
    min(
      W * [0.167, 0.17, 0.15, 0.154, 0.155, 0.144, 0.158, 0.146, 0.153, 0.168][n],
      H * [0.263, 0.258, 0.234, 0.234, 0.216, 0.249, 0.229, 0.226, 0.217, 0.246][n],
    ),
  ];
}
function placeLabels() {
  if (slide !== idx) return;
  targets.forEach((node, i) => {
    if (!nodes[i]) return;
    const [x, y] = nodes[i];
    node.style.left = clamp(x, idx === 5 ? 16 : 39, W - (idx === 5 ? 16 : 39)) + 'px';
    node.style.top = y + 'px';
  });
}
function hit(x, y) {
  if (![2, 3, 4, 5, 6, 7, 11, 12].includes(idx)) return -1;
  let picked = -1,
    best = Infinity;
  nodes.forEach((node, i) => {
    let d = Math.hypot(x - node[0], y - node[1]);
    if (idx === 2 && d > max(17, U * 0.18)) return;
    if (idx === 3 && d > U * 0.56) return;
    if (idx === 4) {
      d = Math.hypot(x - node[0], y - node[3]);
      if (d > node[2] + 10) return;
    }
    if (idx === 5) {
      if (y < Y - U * 1.22 || y > node[1] + 14) return;
      d = abs(x - node[0]);
      if (d > max(U * 0.17, 15)) return;
    }
    if (idx === 6 && d > node[2] + 8) return;
    if (idx === 7) {
      if (abs(x - node[0]) > node[2] + 5 || abs(y - node[1]) > node[2] * 2.23) return;
      d = abs(x - node[0]);
    }
    if (idx === 11 && d > max(21, node[2] + 12)) return;
    if (idx === 12 && d > 18) return;
    if (d < best) {
      picked = i;
      best = d;
    }
  });
  return picked;
}
