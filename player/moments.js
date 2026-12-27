// All dates are indices in the host's reporting calendar. In particular the
// final period may end in January of the following calendar year.
function summarizeMoments() {
  const week = Array.from({ length: 7 }, () => ({ count: 0, active: 0 }));
  const quarters = Array.from({ length: 4 }, (_, q) => ({ q, count: 0, active: 0, peak: -1 }));
  const goals = [10, 25, 50, 75, 100, 250, 500, 750];
  for (let scale = 1000; scale <= R.entries; scale *= 10) {
    for (const step of [1, 1.5, 2, 2.5, 5, 7.5]) goals.push(scale * step);
  }
  const reached = [];
  const firstWeekday = (new Date(starting).getUTCDay() + 6) % 7;
  let count = 0;
  for (const [i, day] of orbitDays.entries()) {
    if (!day.qty || day.iso > R.through) continue;
    const weekday = week[(firstWeekday + i) % 7];
    weekday.active++;
    weekday.count += day.qty;
    const quarter = quarters[floor(day.m / 3)];
    quarter.active++;
    quarter.count += day.qty;
    if (quarter.peak < 0 || day.qty > orbitDays[quarter.peak].qty) quarter.peak = i;
    count += day.qty;
    while (goals[reached.length] <= count) {
      const goal = goals[reached.length];
      reached.push({ goal, index: i });
      quarter.milestone = goal;
    }
  }
  const savings = totals ? wages.slice(0, R.monthCount).map((w, m) => w - spend[m]) : [];
  const high = max(...savings.filter((_, m) => days[m]));
  const highMonth = savings.findIndex((v, m) => days[m] && v === high);
  const dayPeak = max(...week.map((w) => w.count));
  return {
    markers: reached.slice(-5),
    week,
    dayPeak,
    savings,
    highMonth,
    letters: quarters.filter((quarter) => quarter.active),
  };
}

const weekdayNames = (style) => {
  const format = new Intl.DateTimeFormat(locale, { weekday: style, timeZone: 'UTC' });
  return week.map((_, i) => format.format(Date.UTC(2024, 0, i + 1))); // Monday first
};
const shortDays = weekdayNames('short');
const longDays = weekdayNames('long');
const shortMonth = (m) => (english ? monthName(m + 1).slice(0, 3) : m + 1 + ' 月');
const dayName = (d) => (english ? monthName(d.month) + ' ' + d.day : d.month + ' 月 ' + d.day + ' 日');
const entryCount = (n) => number(n) + L(n === 1 ? ' entry' : ' entries', ' 笔', ' 筆');

function milestoneCopy(heading, choices, section) {
  const { goal, index } = markers[trail.milestone];
  const day = orbitDays[index];
  return (
    heading(
      L('Milestone', '记账里程碑', '記帳里程碑'),
      dayName(day),
      L(
        'You reached <b>' + entryCount(goal) + '</b> that day.',
        '这一天，你记下了今年的第 <b>' + number(goal) + '</b> 笔。',
        '這一天，你記下了今年的第 <b>' + number(goal) + '</b> 筆。',
      ) +
        '<br>' +
        L(
          'You logged <b>' + entryCount(day.qty) + '</b> on that date.',
          '当天共记下 <b>' + entryCount(day.qty) + '</b>收支。',
          '當天共記下 <b>' + entryCount(day.qty) + '</b>收支。',
        ),
    ) +
    choices(
      markers.map((m) => String(m.goal)),
      trail.milestone,
      'milestones',
    ) +
    section(L('Revisit this day', '回到这一天', '回到這一天'), 'revisitDay')
  );
}

function weekCopy(heading, choices) {
  const { count, active } = week[trail.weekday];
  const name = longDays[trail.weekday];
  const peak = count === dayPeak;
  const tied = peak && week.filter((w) => w.count === dayPeak).length > 1;
  const share = ((count * 100) / R.entries).toFixed(1) + '%';
  const headingText = name + L(' · ', '，') + '<strong>' + entryCount(count) + '</strong>';
  const summary = peak
    ? tied
      ? L('Tied for the most entries.', '按星期统计，笔数并列第一。', '按星期統計，筆數並列第一。')
      : L(
          'Your busiest day of the week.',
          '按星期统计，' + name + '的笔数最多。',
          '按星期統計，' + name + '的筆數最多。',
        )
    : L(share + ' of your entries.', '占全部收支笔数的 ' + share + '。', '佔全部收支筆數的 ' + share + '。');
  const activity = active
    ? L(
        'You logged on <b>' + active + '</b> ' + name + (active === 1 ? '.' : 's.'),
        '你在 <b>' + active + '</b> 个' + name + '记过账。',
        '你在 <b>' + active + '</b> 個' + name + '記過帳。',
      )
    : L('No entries on this weekday.', '这一天没有收支记录。', '這一天沒有收支記錄。');
  return (
    heading(L('Weekly rhythm', '一周的节奏', '一週的節奏'), headingText, activity + '<br>' + summary) +
    choices(shortDays, trail.weekday, 'weekdays')
  );
}

function ridgeCopy(heading, range) {
  const positive = savings.filter((x) => x > 0).length;
  const last = savings.length - 1;
  const summary = L(
    'Income exceeded spending in <b>' + positive + '</b> ' + (positive === 1 ? 'month.' : 'months.'),
    '有 <b>' + positive + '</b> 个' + monthWords + '，收入超过支出。',
    '有 <b>' + positive + '</b> 個' + monthWords + '，收入超過支出。',
  );
  return (
    heading(
      L('Balance ridge', '结余山脉', '結餘山脈'),
      '<span id="ridgeValue"></span>',
      '<span id="ridgeNote"></span><br>' + summary,
    ) +
    '<div class="ridgeControl"><span>' +
    shortMonth(0) +
    '</span>' +
    range(L('Choose a month', '选择月份', '選擇月份'), trail.ridge, 0, last) +
    '<span>' +
    shortMonth(last) +
    '</span></div>'
  );
}

function updateRidge() {
  const m = trail.ridge;
  const net = savings[m];
  const value = shortMonth(m) + ' · ' + (days[m] ? amount(net) : '—');
  $('#ridgeValue').textContent = value;
  $('#dial').setAttribute('aria-valuetext', value);
  $('#ridgeNote').textContent = !days[m]
    ? L('No entries this month', '本月没有记录', '本月沒有記錄')
    : net < 0
      ? L('Spending exceeded income', '这个月支出更多', '這個月支出更多')
      : net === 0
        ? L('Income matched spending', '这个月收支相抵', '這個月收支相抵')
        : net === savings[highMonth]
          ? L('Highest monthly balance', '结余最高的月份', '結餘最高的月份')
          : L('Income exceeded spending', '这个月收入更多', '這個月收入更多');
}

function letterCopy(heading, choices, section) {
  const { q, active, count, peak, milestone } = letters[trail.letter];
  const d = orbitDays[peak];
  const titles = [
    L('A new beginning', '年初的第一封信'),
    L('Halfway home', '写在年中', '寫在年中'),
    L('A September letter', '从九月寄来', '從九月寄來'),
    L('A year-end reply', '岁末的回信', '歲末的回信'),
  ];
  const ongoing = !R.fullYear && q === floor((R.monthCount - 1) / 3);
  const messages = [
    L('The year was just beginning.', '那时，新的一年刚刚开始。', '那時，新的一年剛剛開始。'),
    L('Another page, half a year gone by.', '再翻一页，这一年已经过半。', '再翻一頁，這一年已經過半。'),
    milestone
      ? L(
          'You reached ' + entryCount(milestone) + ' this quarter.',
          '这一季，翻到了第 ' + number(milestone) + ' 笔。',
          '這一季，翻到了第 ' + number(milestone) + ' 筆。',
        )
      : L('Three quarters of the year in ink.', '这一年，写过了四分之三。', '這一年，寫過了四分之三。'),
    L('Next year is a page away.', '翻过最后一页，就到明年了。', '翻過最後一頁，就到明年了。'),
  ];
  const date = dayName(d);
  const byline = L(
    '<b>' + entryCount(count) + '</b> across <b>' + active + '</b> ' + (active === 1 ? 'day.' : 'days.'),
    '你在 <b>' + active + '</b> 天里记了 <b>' + entryCount(count) + '</b>。',
    '你在 <b>' + active + '</b> 天裡記了 <b>' + entryCount(count) + '</b>。',
  );
  return (
    heading(
      L('Four letters', '四季来信', '四季來信'),
      ongoing ? L('A letter in progress', '还在写的信', '還在寫的信') : titles[q],
      (ongoing ? L('This quarter so far', '这一季，到今天为止。', '這一季，到今天為止。') : messages[q]) +
        '<br>' +
        byline,
    ) +
    choices(
      letters.map(({ q }) => (english ? 'Q' + (q + 1) : q * 3 + 1 + '–' + (q * 3 + 3) + ' 月')),
      trail.letter,
      'quarters',
    ) +
    section(L('Revisit ' + date, '回看 ' + date + '的 ' + entryCount(d.qty)), 'revisitDay')
  );
}

const numberDust = new Map();
function numberCloud(value) {
  if (numberDust.has(value)) return numberDust.get(value);
  const surface = make(800, 280),
    context = surface.getContext('2d', { willReadFrequently: true });
  context.textAlign = 'center';
  context.font = 'bold 268px "Times New Roman",serif';
  context.fillStyle = '#fff';
  const str = String(value);
  const size = min(268, (268 * 750) / context.measureText(str).width);
  context.font = 'bold ' + size + 'px "Times New Roman",serif';
  const width = max(context.measureText(str).width, size * 2);
  context.textBaseline = 'middle';
  context.fillText(str, 400, 144);
  const pixels = context.getImageData(0, 0, 800, 280).data,
    pts = [];
  for (let i = 0; i < 800 * 280; i++) if (pixels[i * 4 + 3] > 100) pts.push(i);
  // Retain only the sampled particles, not every opaque pixel in the glyphs.
  const cloud = Array.from({ length: gl ? 6400 : 3200 }, (_, i) => {
    const pixel = pts[floor(pts.length * rstatic(i + 468))] ?? 115600;
    return [
      ((pixel % 800) - 400) / width,
      (floor(pixel / 800) - 144) / width,
      (rstatic(i + 2482) - 0.5) * 0.16,
    ];
  });
  numberDust.set(value, cloud);
  return cloud;
}
function milestoneStage() {
  const value = markers[trail.milestone].goal;
  const cloud = numberCloud(value);
  const spinY = sin(dial * 0.65) * 0.52 + sx * 0.08 + sin(T * 0.4) * 0.08;
  nodes = [];
  add(X, Y, U * 2.3, '#90512b', 0.14);
  add(X + 0.7 * U, Y + 0.36 * U, U * 1.46, '#244ac1', 0.33);
  const lean = -0.3 + incline * 0.3;
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let j = 0; j < 23; j++) {
    const radius = 1.67 + rstatic(j + 7) * 0.61;
    const pts = curve(
      radius,
      2.8 + j * 0.28 + T * 0.035,
      6.05 + j * 0.28 + T * 0.035,
      lean,
      0.32,
      0.15 * (rstatic(j) - 0.5),
    );
    trace(pts, j % 3 === 0 ? '#9edaff55' : '#ffba6542', j === 5 ? 1 : 0.55);
  }
  c.restore();
  const fullness = cloud.length;
  for (let i = 0; i < fullness; i++) {
    const v = cloud[i];
    const position = spin(v[0] * 3.32, v[1] * 3.32, v[2], spinY, 0.09 + incline);
    const twinkle = 0.77 + 0.23 * sin(T * 1.82 + i * 2.67);
    const tone = i % 6 === 0 ? ivory : v[1] > 0.085 && i % 4 === 0 ? mint : amber;
    if (i < tracks.length) record(i, position, tone, 0.57 + 1.52 * rstatic(i + 29), twinkle);
    else point(...position, 0.58 + 1.26 * rstatic(i + 29), tone, twinkle * 0.8);
    if (i % 458 === 9) {
      const p = project(...position);
      ray(p[0], p[1], 0.23 * U, '#ffcb83', twinkle * 0.8);
    }
  }
  for (let j = 0; j < 1500; j++) {
    const a = j * 2.399 + T * 0.06;
    const k = rstatic(j + 400) * rstatic(j + 137);
    const xyz = orbit(a, 1.89 + (rstatic(j + 987) - 0.5) * 0.7, (k - 0.18) * 0.27, lean, 0.32);
    point(...xyz, 0.44 + rstatic(j + 456) * 1.15, j % 3 === 0 ? mint : amber, 0.28 + rstatic(j + 124) * 0.59);
  }
  flush();
  for (const a of [0.53, 2.18, 4.1]) {
    const p = project(...orbit(a + T * 0.076 + sin(dial) * 0.42, 1.85, 0.01, lean, 0.32));
    ray(p[0], p[1], U * 0.36, a < 1 ? '#81cbff' : '#ffc880', 1.04);
  }
}
function weekStage() {
  const picked = trail.weekday;
  const shift = sin(dial) * 0.42 + sin(T * 0.2) * 0.094;
  const palette = ['#9cdeff', '#e08c90', '#ffd683', '#b89dff', '#67e6d5', '#ffc173', '#86a8ff'];
  nodes = [];
  add(X, Y, U * 1.96, '#334d96', 0.2);
  const angle = -0.32 + incline * 0.45,
    tilt = 0.6;
  for (const radius of [1.37, 1.62, 1.7, 1.75, 1.86, 2.1]) {
    trace(curve(radius, 0, TAU, angle, tilt), radius === 1.7 ? '#ffd68691' : '#ade1ff47', 0.66, true);
  }
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i],
      a = t.a + 0.054 * T;
    record(i, orbit(a, 1.72 + (t.r - 1.6) * 0.36, t.h * 1.4, angle, tilt), t.color, t.s * 0.65, 0.7 * t.v);
  }
  flush();
  let points = week.map((item, i) => {
    const p = project(...orbit(((i - picked) * TAU) / 7 + 2.17 + shift, 1.71, 0, angle, tilt));
    const radius = U * (0.115 + 0.074 * sqrt(item.count / dayPeak)) * (i === picked ? 1.45 : 0.94) * p[2];
    nodes[i] = [p[0], p[1], radius];
    return { i, p, radius };
  });
  const drawPlanet = ({ i, p, radius }) => {
    const [x, y] = p,
      accent = palette[i];
    add(x, y, radius * 2.6, accent, i === picked ? 0.47 : 0.25);
    c.save();
    if (i === picked) {
      c.strokeStyle = '#ffe7acaa';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x, y, radius + 5, 0, TAU);
      c.stroke();
    }
    const light = accent.match(/[\da-f]{2}/gi).map((k) => parseInt(k, 16) / 255);
    planet(
      'weekday-' + i,
      x,
      y,
      radius,
      T * 0.008 + i * 0.135,
      light,
      [0.22, 0.35, 0.64],
      0.2 * i - 0.33,
      132,
    );
    c.fillStyle = i === picked ? '#ffe1a3' : '#d2defd';
    c.font = (i === picked ? '600 ' : '') + clamp(U * 0.115, 11, 15) + 'px system-ui';
    c.textAlign = 'center';
    c.fillText(shortDays[i], x, y + (y > Y ? radius + 21 : -radius - 9));
    c.restore();
  };
  points.filter((t) => t.p[2] < 1).forEach(drawPlanet);
  add(X, Y, U * 1.1, '#ff9b38', 0.5);
  planet(
    'weekday-sun',
    X,
    Y,
    U * 0.56,
    T * 0.013 + sin(dial) * 0.1,
    [1, 0.74, 0.48],
    [0.25, 0.38, 0.64],
    -0.28,
    272,
  );
  ray(X - 0.29 * U, Y - 0.47 * U, U * 0.67, '#ffbc75', 1.34);
  points.filter((t) => t.p[2] >= 1).forEach(drawPlanet);
}
function ridgeStage() {
  const month = trail.ridge,
    yScale = max(1, ...savings.map(abs));
  const last = savings.length - 1;
  const hasDeficit = savings.some((n) => n < 0);
  const peakX = (i) => -1.72 + (i * 3.44) / last;
  const xAngle = sin(dial * 0.62) * 0.21 + sx * 0.08;
  const strip = (f, z) => {
    const k = clamp(f, 0, last),
      a = floor(k),
      b = min(a + 1, last);
    const net = lerp(savings[a], savings[b], ease(k - a)) / yScale;
    const volume = exp(-z * z * 1.68);
    const ripple = (0.046 * sin(f * 6 + z * 19 + T * 0.52) + 0.029 * cos(z * 17 - f * 13)) * sin(z * 2.4);
    // Fit signed cash flow in the same field of view, including deficit-only years.
    const height = hasDeficit ? 0.12 - net : 0.85 - net * 1.7;
    const y = lerp(0.56, height, volume) + 0.34 * z + ripple;
    return spin(peakX(f), y, z, xAngle, incline * 0.55);
  };
  add(X + 0.68 * U, Y - 0.1 * U, 1.78 * U, '#7043c8', 0.26);
  add(X - 0.52 * U, Y + 0.4 * U, 1.66 * U, '#137398', 0.36);
  let sunX = X + 0.91 * U,
    sunY = Y - 0.7 * U;
  add(sunX, sunY, U * 0.89, '#ffe1aa', 0.34);
  planet('ridge-moon', sunX, sunY, U * 0.38, 0.21 + T * 0.002, [1, 0.79, 0.59], [0.58, 0.44, 0.69], 0.1, 168);
  nodes = [];
  for (let i = 0; i <= last; i++) nodes.push(project(...strip(i, 0)));
  const rows = mobile ? 36 : 54;
  for (let row = 0; row <= rows; row++) {
    const z = -1.08 + (2.16 * row) / rows;
    const pts = Array.from({ length: 144 }, (_, j) => project(...strip((last * j) / 143, z)));
    c.beginPath();
    for (const p of pts) c.lineTo(p[0], p[1]);
    c.lineTo(pts[pts.length - 1][0], Y + U * 1.45);
    c.lineTo(pts[0][0], Y + U * 1.45);
    const bed = c.createLinearGradient(0, Y + 0.25 * U, 0, Y + U * 1.4);
    bed.addColorStop(0, 'rgba(4,10,28,.18)');
    bed.addColorStop(0.51, 'rgba(4,10,28,.06)');
    bed.addColorStop(1, 'rgba(4,10,28,0)');
    c.fillStyle = bed;
    c.fill();
    const g = c.createLinearGradient(X - U * 1.6, Y, X + U * 1.7, Y);
    g.addColorStop(0, '#52c6ff28');
    g.addColorStop(0.27, '#9ef9fead');
    g.addColorStop(0.56, '#3388ffbf');
    g.addColorStop(0.86, '#d2a6ffcc');
    g.addColorStop(1, '#eeb2fe48');
    trace(pts, g, 0.66);
  }
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i];
    const z = 1.7 * (rstatic(i + 137) - 0.5);
    record(
      i,
      strip(last * rstatic(i + 2001), z),
      i % 6 === 0 ? ivory : mint,
      0.28 + t.s * 0.52,
      0.48 + 0.36 * cos(i + T),
    );
  }
  flush();
  const crest = Array.from({ length: 176 }, (_, t) => project(...strip((last * t) / 175, 0)));
  trace(crest, '#ffb74e5c', 4);
  trace(crest, '#ffe8a8', 1.25);
  for (const [i, p] of nodes.entries()) {
    const active = i === month;
    add(p[0], p[1], active ? 27 : 7, '#ffc066', active ? 0.98 : 0.74);
    disk(p[0], p[1], active ? 3.8 : 1.7, '#fff3cf');
    if (!active) continue;
    ray(p[0], p[1], 0.33 * U, '#ffcc8d', 1);
    trace(
      [
        [p[0], p[1] - 3],
        [p[0], p[1] - 25],
      ],
      '#ffd48694',
      1,
    );
    c.textAlign = 'center';
    c.font = '600 13px system-ui';
    c.fillStyle = '#ffdf9e';
    c.fillText(shortMonth(month), p[0], p[1] - 31);
  }
}
const stampColors = [
  ['#121736', '#986484', '#ffc89a'],
  ['#082849', '#25809a', '#c4efe1'],
  ['#351f41', '#c56449', '#ffd695'],
  ['#0c1632', '#4577a6', '#ade3fa'],
];
function letterStage() {
  const q = letters[trail.letter].q,
    colors = stampColors[q];
  nodes = [];
  const u = U * 0.96;
  add(X, Y, U * 2.76, colors[1], 0.42);
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i],
      loc = orbit(t.a + 0.024 * T, 1.63 + t.v * 0.67, t.h * 3.1, -0.16, 0.5);
    record(i, loc, t.color, t.s * 0.65, 0.46 * t.v);
  }
  flush();
  c.save();
  c.translate(X + sx * 0.06 * U, Y + sin(0.7 * T) * 3);
  c.rotate(-0.092 + sin(dial) * 0.23 + sin(T * 0.41) * 0.012);
  c.scale(u, u);
  c.shadowColor = '#000a';
  c.shadowBlur = u * 0.25;
  c.shadowOffsetY = u * 0.07;
  c.fillStyle = '#d6c6aa';
  c.rotate(0.16);
  c.fillRect(-1.54, -0.97, 3.08, 1.94);
  c.rotate(-0.31);
  c.fillStyle = '#b19878';
  c.fillRect(-1.54, -0.97, 3.08, 1.94);
  c.rotate(0.15);
  c.fillStyle = '#fff1d5';
  c.fillRect(-1.58, -1.02, 3.16, 2.04);
  c.shadowColor = 'transparent';
  c.save();
  c.beginPath();
  c.rect(-1.5, -0.94, 3, 1.62);
  c.clip();
  const horizon = 0.18,
    sun = -0.46 + q * 0.29;
  c.fillStyle = gradient(c.createLinearGradient(0, -0.94, 0, 0.72), [...colors, colors[0]]);
  c.fillRect(-1.51, -0.95, 3.02, 1.67);
  for (let i = 0; i < 240; i++) {
    const x = rstatic(i + 14) * 3 - 1.5,
      y = rstatic(i + 233) * 1.1 - 0.96;
    disk(x, y, 0.0015 + rstatic(i + 62) * 0.005, '#ffffffbc');
  }
  glow(sun, -0.25, 0.97, colors[2], 0.45);
  disk(sun, -0.24, 0.32, '#fff1c6');
  for (let layer = 0; layer < 5; layer++) {
    c.fillStyle = colors[0] + ['36', '55', '85', 'b2', 'ff'][layer];
    c.beginPath();
    c.moveTo(-1.6, horizon);
    for (let j = 0; j <= 170; j++) {
      const x = (j / 170) * 3.2 - 1.6;
      const amp =
        0.32 + 0.18 * sin(x * 5.6 + q + layer * 3) + 0.06 * sin(x * 11.4 + layer) + 0.03 * rstatic(j + layer);
      c.lineTo(x, horizon - (1 - layer * 0.15) * amp * min(1, 0.13 + abs(x - sun) * 0.74));
    }
    c.lineTo(1.6, horizon);
    c.closePath();
    c.fill();
  }
  c.fillStyle = gradient(c.createLinearGradient(0, horizon, 0, 0.7), [colors[1], colors[0]]);
  c.fillRect(-1.5, horizon, 3, 0.52);
  for (let i = 0; i < 420; i++) {
    const k = rstatic(i + 932),
      width = 0.01 + 0.17 * rstatic(i),
      x = rstatic(i * 7) * 3 - 1.6 + sin(T * 0.59 + i) * 0.017;
    c.fillStyle = abs(x - sun) < 0.24 * (1 - k) + 0.1 ? '#ffecc4cb' : colors[2] + '52';
    c.fillRect(x, horizon + k * 0.5, width, 0.006);
  }
  const birdX = 0.63 + sin(T * 0.2) * 0.1;
  for (let i = 0; i < 6; i++) {
    const x = birdX + 0.31 * sin(9 * i),
      y = -0.32 + 0.15 * cos(11 * i),
      s = 0.045 + 0.012 * sin(i);
    trace(
      [
        [x - s, y - s * 0.44],
        [x, y],
        [x + s, y - s * 0.65],
      ],
      '#1b203a',
      0.009,
    );
  }
  c.restore();
  c.font = '.105px Georgia';
  c.textAlign = 'left';
  c.fillStyle = '#4b3d31';
  c.fillText('A  Y E A R   I N   O R B I T', -1.46, 0.89);
  c.font = 'italic .14px Georgia';
  c.textAlign = 'right';
  c.fillText(R.year + '    /    ' + pad(1 + 3 * q) + ' — ' + pad(3 + 3 * q), 1.46, 0.9);
  c.translate(1.13, -0.54);
  c.rotate(0.31);
  c.strokeStyle = '#ffe4abbd';
  c.lineWidth = 0.009;
  for (const a of [0.28, 0.242]) {
    c.beginPath();
    c.arc(0, 0, a, 0, TAU);
    c.stroke();
  }
  c.fillStyle = '#fff3d7';
  c.font = '.136px Georgia';
  c.textAlign = 'center';
  c.fillText('Q ' + (q + 1), 0, 0.046);
  c.restore();
}
