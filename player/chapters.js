const brief = ['序章', '票根', '星历', '昼夜', '引力', '潮汐', '双星', '展厅', '心愿', '归航'];
const stages = [hero, tunnel, orbitJournal, clockSea, solar, tide, doubleYear, vault, flower, home];
const miniDesc = [
  '回到你的 ' + R.year,
  '留住某一天',
  '寻找连续记账的日子',
  '猜支出最频繁的时段',
  '支出都去了哪里',
  '看十二个月的起伏',
  prior ? '对照两年同期' : '对照收入与支出',
  '点亮三扇记忆之门',
  '给明年留一颗种子',
  '带一张星图回家',
];
const headerNote = '仅统计收支，已排除转账和不计统计的记录';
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
  const action = (name, id) =>
    '<button class="start" id="' + id + '">' + name + icon('arrow') + '</button>';
  const step = (name) =>
    '<div class="steps"><button class="ico" id="less" aria-label="上一个">' +
    icon('back') +
    '</button><span>' +
    name +
    '</span><button class="ico" id="more" aria-label="下一个">' +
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
  const section = (name, id) =>
    '<button id="' + id + '" class="lined">' + name + icon('arrow') + '</button>';
  root.dataset.act = n;
  root.dataset.page = [0, 1, 'orbit', 'clock', 2, 3, 'twin', 'hall', 'wish', 4][n];
  $('#n').innerHTML = '<b>' + pad(pos + 1) + '</b> / ' + pad(route.length);
  $('#prev').disabled = n === 0;
  ico('#next', n === 9 ? 'replay' : 'arrow', n === 9 ? '重新启程' : '下一幕');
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
    type = trail.layer ? '收入' : '支出';
  const span = dateLabel(R.start) + ' — ' + dateLabel(R.through);
  let html = '';
  switch (n) {
    case 0:
      html =
        heading(
          '一笔一光年 &nbsp; / &nbsp; ' + R.year,
          '这一年，<br>有 <strong>' + active + '</strong> 天在发光。',
          '<b>' +
            number(R.entries) +
            '</b> 笔收支，点亮了你的星球。<br><span class="period">' +
            span +
            '</span>',
        ) +
        '<div class="action">' +
        action('进入我的 ' + R.year, 'start') +
        '<button id="overview">先看总览 ↗</button></div><div class="direct"><button id="method">统计口径与隐私</button></div>';
      break;
    case 1:
      html =
        heading('纪念票根', b.headline, '<b>' + b.fullDate + '</b><br>' + b.story) +
        (bills.length > 1 ? step(pad(ticket + 1) + ' / ' + pad(bills.length)) : '') +
        section('选这一天，回到星历', 'chooseMemory');
      break;
    case 2:
      html =
        heading(orbitDays.length + ' 天的星历', '<span id="dateLine"></span>') +
        '<p class="lead" id="daily"></p><p class="reveal" id="dayStory"></p>' +
        range('调到这一年的某一天', trail.day, 0, orbitDays.length - 1) +
        '<div class="scaleLabel"><span>' +
        orbitDays[0].key +
        '</span><span>' +
        orbitDays.at(-1).key +
        '</span></div>' +
        section('找到连续记账的 ' + recordRun + ' 天', 'longest');
      break;
    case 3:
      html =
        heading(
          '消费时钟',
          showGuess ? spanNames[p] + '的光' : '你通常几点买单？',
          showGuess
            ? '<b>' +
                spanHours[p] +
                '</b> 时　·　<b>' +
                number(buckets[p]) +
                '</b> 笔支出<br>占支出笔数的 ' +
                ((100 * buckets[p]) / R.expenseCount).toFixed(1) +
                '%'
            : '猜猜看，哪个时段的支出笔数最多？<br>按账单记录的时间统计。',
        ) +
        choices(spanNames, showGuess ? p : -1, 'hours') +
        '<p class="reveal">' +
        (showGuess
          ? (buckets[trail.guess] === buckets[busiest] ? '猜中了！' : '') +
            modes.join('、') +
            (modes.length > 1 ? '并列' : '') +
            '最多，共 ' +
            number(buckets[busiest]) +
            ' 笔。'
          : '') +
        '</p>';
      break;
    case 4:
      html =
        heading('支出引力', cat.name + ' <strong>' + cat.share + '%</strong>') +
        '<div class="metric">' +
        amount(cat.price) +
        '</div><p class="small">' +
        number(cat.count) +
        ' 笔支出　·　占全部支出的 ' +
        cat.share +
        '%</p>' +
        (cats.length > 1 ? step('分类 ' + pad(category + 1) + ' / ' + pad(cats.length)) : '');
      break;
    case 5: {
      const future = mon >= R.monthCount,
        prev = val - previous;
      const label = future
        ? '还没开始的统计月'
        : val > 0 && val === max(...series)
          ? '本年度' + type + '最高的月份'
          : mon === 0
            ? '年度第一段波形'
            : val === previous
              ? '与上月持平'
              : '比上月' + (prev > 0 ? '多 ' : '少 ') + amount(abs(prev));
      html =
        heading('月度潮汐', '<strong>' + (mon + 1) + '</strong> ' + monthWords + '的轨迹') +
        '<div class="metric">' +
        (future ? '—' : amount(val)) +
        '</div><p class="small">当月' +
        type +
        '　·　' +
        (future ? '暂无数据' : '记账 ' + days[mon] + ' 天') +
        '</p><div class="tail">' +
        label +
        '</div>' +
        choices(['支出', '收入'], trail.layer, 'flows') +
        step('月份 ' + pad(mon + 1) + ' / 12');
      break;
    }
    case 6: {
      const { old, newer, labels } = comparison(v),
        delta = newer - old,
        metric = ['收入', '支出', '结余'][v];
      const ratio =
        old > 0 && newer >= 0 && !secret && delta ? '　' + ((abs(delta) * 100) / old).toFixed(1) + '%' : '';
      const title = prior
        ? metric + (delta > 0 ? '增加了' : delta < 0 ? '减少了' : '与上年持平')
        : delta >= 0
          ? '今年的结余'
          : '支出超过收入';
      html =
        heading(prior ? '两年对望' : '收支对望', title) +
        '<div class="metric">' +
        amount(abs(delta)) +
        '</div><p class="small">' +
        (prior ? '与上年同期相比' + ratio : '本年度没有可比较的上年记录') +
        '</p>' +
        (prior ? choices(['收入', '支出', '结余'], v, 'years') : '') +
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
        heading('回忆展厅', selectedArt.title, '<b>' + selectedArt.date + '</b><br>' + selectedArt.line) +
        step('已点亮 ' + addStars(trail.collected) + ' / 3') +
        section(
          trail.collected === 7
            ? '带着三束光出发'
            : trail.collected & badgeStep()
              ? '寻找下一束光'
              : '点亮这扇门',
          'lightDoor',
        );
      break;
    case 8:
      html =
        heading('明年的种子', '想把钱花在哪？') +
        choices(
          dreams.map((d) => d.name),
          trail.dream,
          'garden',
        ) +
        '<div class="wishLine">假如每周留出 <b id="weekly"></b>，52 周就有 <b id="wishAmount"></b>。</div>' +
        range('调整每周留出的钱', trail.deposits, 1, 20) +
        '<p class="reveal">' +
        dreams[trail.dream].line +
        '</p>' +
        section('带着心愿归航', 'returnHome');
      break;
    case 9:
      html =
        heading(
          '年度总览',
          '星光有了形状',
          '<b>' +
            active +
            '</b> 天，<b>' +
            number(R.entries) +
            '</b> 笔收支。' +
            (trail.pin < 0 ? '' : '你选了「' + bills[pinned()].name + '」。') +
            '<br>' +
            span,
        ) +
        (totals
          ? '<div class="totals">' +
            [
              ['总收入', totals[0]],
              ['总支出', totals[1]],
              ['结余', totals[0] - totals[1]],
            ]
              .map(([k, v]) => '<div>' + k + '<b>' + amount(v) + '</b></div>')
              .join('') +
            '</div>'
          : '<p class="reveal">有 ' + R.missing + ' 笔外币没有折算金额，暂不展示合计。</p>') +
        '<div class="action">' +
        action('预览纪念星图', 'makeCard') +
        '<button id="reel">重新启程</button></div>';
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
  bind('returnHome', () => go(9));
  bind('lightDoor', () => {
    if (trail.collected === 7) go(8);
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
    '拖动旋转　滚动出发',
    '点票根切换　选一张带走',
    '点选光点　回到那一天',
    '选择时段　拨动日夜',
    '点选行星　查看分类',
    '点选月份　切换收支',
    '拖动旋转　对照双星',
    '点选拱门　集齐三束光',
    '滑动调整　让心愿开花',
    '拖动蜜蜂　改变视角',
  ];
  $('#hint').innerHTML = icon('mouse') + hints[n];
  const len = n === 4 ? cats.length : n === 5 ? 12 : 0;
  if (hot.childElementCount !== len) {
    hot.replaceChildren();
    for (let i = 0; i < len; i++) {
      const node = document.createElement('button');
      node.className = n === 4 ? 'label' : 'month';
      node.innerHTML = n === 4 ? cats[i].short + ' <b>' + cats[i].share + '%</b>' : pad(i + 1);
      node.setAttribute('aria-label', n === 4 ? cats[i].label + '支出' : i + 1 + '月');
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
  if (![2, 3, 4, 5, 6, 7].includes(idx)) return -1;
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
    if (d < best) {
      picked = i;
      best = d;
    }
  });
  return picked;
}
