let nodes = [],
  phase = 1;
const pad = (n) => String(n).padStart(2, '0');
const escapeHtml = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
const number = (n) => Number(n).toLocaleString('en-US');
const unit = 10 ** R.digits;
const currencyView = new Intl.NumberFormat(locale, {
  style: 'currency',
  currency: R.currency,
  minimumFractionDigits: R.digits,
  maximumFractionDigits: R.digits,
});
const amount = (n) => (secret ? '••••' : currencyView.format(n / unit));
const dateLabel = (d) => d.replaceAll('-', '.');
const starting = Date.parse(R.start + 'T00:00:00Z');
const orbitDays = R.days.map((qty, j) => {
  const d = new Date(starting + 86400000 * j),
    month = d.getUTCMonth() + 1,
    day = d.getUTCDate();
  const m = (d.getUTCFullYear() - R.year) * 12 + month - 1 - (day < R.firstDay ? 1 : 0);
  return { qty, m, day, month, key: pad(month) + '.' + pad(day), iso: d.toISOString().slice(0, 10) };
});
const peakDayCount = max(...R.days, 1),
  active = R.active,
  days = R.monthlyDays;
const startIx = R.days.findIndex((v) => v > 0),
  endIx = R.days.length - 1 - [...R.days].reverse().findIndex((v) => v > 0);
let recordRun = 0,
  lastDay = 0,
  run = 0,
  seen = 0;
for (const [i, d] of orbitDays.entries()) {
  run = d.qty ? run + 1 : 0;
  if (run > recordRun) {
    recordRun = run;
    lastDay = i;
  }
  // Distribute the rendering budget, including years with far more entries than particles.
  d.particles =
    floor(((seen + d.qty) * tracks.length) / R.entries) - floor((seen * tracks.length) / R.entries);
  seen += d.qty;
}
const streakStart = lastDay - recordRun + 1,
  monthWords = R.firstDay === 1 ? L('month', '月') : L('cycle', '月周期', '月週期');
const clockCount = R.hours,
  spanNames = [L('Late night', '深夜'), L('Morning', '上午'), L('Afternoon', '下午'), L('Evening', '夜晚')],
  spanHours = ['00 – 06', '06 – 12', '12 – 18', '18 – 24'];
const buckets = spanNames.map((_, i) => clockCount.slice(6 * i, 6 * i + 6).reduce((a, b) => a + b, 0));
const busiest = buckets.indexOf(max(...buckets)),
  modes = spanNames.filter((_, i) => buckets[i] === buckets[busiest]);
const totals = R.totals?.map(Number),
  prior = R.previous?.map(Number);
const spend = R.months?.map((v) => Number(v[1])) || [],
  wages = R.months?.map((v) => Number(v[0])) || [];
const peaks = [max(1, ...spend), max(1, ...wages)];
const available = spend.slice(0, R.monthCount);
const peakMonth = available.length ? available.indexOf(max(...available)) : 0;
mon = peakMonth;
const colors = [
  [[1, 0.61, 0.25], '#ffbe65'],
  [[0.35, 0.72, 1], '#78c6ff'],
  [[0.31, 1, 0.83], '#68ddcc'],
  [[0.97, 0.47, 0.48], '#ff927e'],
  [[0.74, 0.51, 1], '#c29aff'],
];
let edge = 0;
const cats = R.categories.map((g, i) => {
  const price = Number(g.minor),
    weight = totals[1] ? price / totals[1] : g.count / max(1, R.expenseCount);
  edge += weight * tracks.length;
  return {
    name: escapeHtml(g.name),
    label: g.name,
    short: escapeHtml(Array.from(g.name).slice(0, 4).join('') + (Array.from(g.name).length > 4 ? '…' : '')),
    price,
    weight,
    share: Number((weight * 100).toFixed(1)),
    count: g.count,
    edge,
    color: colors[i][1],
    tint: colors[i][0],
  };
});
function comparison(k) {
  if (!prior)
    return { old: totals[1], newer: totals[0], labels: [L('Spending', '支出'), L('Income', '收入')] };
  const value = (a) => (k === 2 ? a[0] - a[1] : a[k]);
  return { old: value(prior), newer: value(totals), labels: [String(R.year - 1), String(R.year)] };
}
const storyDay = [],
  bills = [];
function addDay(index, name, label, headline, story) {
  if (storyDay.includes(index) || index < 0 || storyDay.length >= 3) return;
  const pos = bills.length,
    d = orbitDays[index];
  storyDay.push(index);
  bills.push({
    name,
    label,
    id: pad(pos + 1),
    index,
    date: d.key,
    fullDate: dateLabel(d.iso),
    headline,
    qty: d.qty,
    story,
    ink: [amber, mint, pink][pos],
    tone: ['#ffbb68', '#97e3ff', '#ff917a'][pos],
  });
}
addDay(
  startIx,
  L('First day', '最初的一天'),
  L('Opening', '开篇', '開篇'),
  L('First light', '第一次落笔', '第一次落筆'),
  L('Your first entry of the year.', '这一年的记录，从这一天开始。', '這一年的記錄，從這一天開始。'),
);
addDay(
  R.days.indexOf(peakDayCount),
  L('Busiest day', '笔数最多的一天', '筆數最多的一天'),
  L('Peak', '笔数峰值', '筆數峰值'),
  L('A sky full of stars', '星光最密的一天'),
  L('You logged ', '当天共有 ', '當天共有 ') +
    number(peakDayCount) +
    L(
      ' entries, your busiest day of the year.',
      ' 笔收支，是这一年的最高笔数。',
      ' 筆收支，是這一年的最高筆數。',
    ),
);
addDay(
  endIx,
  L('Latest day', '最近的一天'),
  L('Latest', '最新记录', '最新記錄'),
  L('One last light', '最后一次落笔', '最後一次落筆'),
  L(
    'Your most recent entry in this story.',
    '这是这份年报中，最后一个有记录的日子。',
    '這是這份年報中，最後一個有記錄的日子。',
  ),
);
addDay(
  lastDay,
  L('A streak', '连续的光', '連續的光'),
  L('Streak', '连续记录', '連續記錄'),
  L('Day after day', '接连亮起的日子', '接連亮起的日子'),
  L('This day completed a streak of ', '你在这里完成了连续 ', '你在這裡完成了連續 ') +
    recordRun +
    L(' days.', ' 天的记录。', ' 天的記錄。'),
);
const mid = orbitDays.map((d, i) => (d.qty ? i : -1)).filter((i) => i >= 0);
addDay(
  mid[floor(mid.length / 2)],
  L('Halfway', '走到一半'),
  L('Midpoint', '时间中点', '時間中點'),
  L('Halfway there', '记账日的中点', '記帳日的中點'),
  L('Half your active days were behind you.', '回头看，这段旅程已经过半。', '回頭看，這段旅程已經過半。'),
);
const dreams = [
  {
    name: L('The ocean', '再去看海'),
    line: L('A train ticket to the coast.', '留给下一张去看海的车票。', '留給下一張去看海的車票。'),
    accent: '#55dcff',
    light: [0.24, 0.81, 1],
  },
  {
    name: L('Home', '常回家看看'),
    line: L(
      'A visit to someone you miss.',
      '把「有空回家」放进下一张车票。',
      '把「有空回家」放進下一張車票。',
    ),
    accent: '#ffbf6f',
    light: [1, 0.61, 0.25],
  },
  {
    name: L('A new skill', '学一件新事', '學一件新事'),
    line: L(
      'Time for that first lesson.',
      '给一直想学的那件事，留一个开始。',
      '給一直想學的那件事，留一個開始。',
    ),
    accent: '#df9aff',
    light: [0.83, 0.48, 1],
  },
];
const artifacts = [
  {
    title: L('First light', '第一次落笔', '第一次落筆'),
    date: orbitDays[startIx].key,
    line: L('Your first entry lit up this day.', '有记录的日子，从这里开始。', '有記錄的日子，從這裡開始。'),
    caption: L('First day', '第一天'),
    color: '#ffbc70',
    rgb: [1, 0.56, 0.24],
  },
  {
    title: L('Longest streak', '最长的一段', '最長的一段'),
    date: orbitDays[streakStart].key + ' – ' + orbitDays[lastDay].key,
    line:
      L('For ', '这 ', '這 ') +
      recordRun +
      L(' days, you logged something every day.', ' 天，每天都留下一点星光。', ' 天，每天都留下一點星光。'),
    caption: L('Longest streak', '最长连续', '最長連續'),
    color: '#60eeea',
    rgb: [0.26, 1, 0.93],
  },
  {
    title: L('Your pick', '自己选的日子', '自己選的日子'),
    date: '',
    line: '',
    caption: L('Your choice', '你的选择', '你的選擇'),
    color: '#ebacce',
    rgb: [1, 0.49, 0.77],
  },
];
const { markers, week, dayPeak, savings, highMonth, letters } = summarizeMoments();
const emptyTrail = () => ({
  milestone: markers.length - 1,
  weekday: week.findIndex((w) => w.count === dayPeak),
  ridge: highMonth,
  letter: 0,
  pin: -1,
  day: storyDay[0],
  guess: -1,
  part: 3,
  layer: 0,
  compare: 2,
  exhibit: 0,
  collected: 0,
  dream: 0,
  deposits: 4,
});
let trail = emptyTrail(),
  galleryPose = 0,
  sunPose = 3,
  bloomPose = 4;
function pinned() {
  return trail.pin < 0 ? ticket : trail.pin;
}
function chosenMoment() {
  const picked = bills[pinned()];
  artifacts[2].date = picked.date;
  artifacts[2].line =
    L('', '「') +
    picked.name +
    L(' · ', '」那天，留下了 ') +
    number(picked.qty) +
    L(' entries.', ' 笔记录。', ' 筆記錄。');
}
function addStars(t) {
  return ((t & 1) > 0) + ((t & 2) > 0) + ((t & 4) > 0);
}
function resetData() {
  trail = emptyTrail();
  ticket = category = 0;
  mon = peakMonth;
  orbits = orbitTo = 0;
  galleryPose = 0;
  sunPose = 3;
  bloomPose = 4;
}
function continueTrip() {
  go(1);
}
function keepMemory() {
  trail.pin = ticket;
  trail.day = storyDay[ticket];
  mon = orbitDays[trail.day].m;
  go(2);
}
function badgeStep(v) {
  return 1 << (v ?? trail.exhibit);
}
function pickBadge(v) {
  let p = v ?? trail.exhibit;
  trail.exhibit = p;
  trail.collected |= badgeStep(p);
  reviseScene();
}
function updateSpring(dt) {
  const f = hold ? 1 : 1 - exp(-dt * 6);
  galleryPose = lerp(galleryPose, trail.exhibit, f);
  sunPose = lerp(sunPose, trail.part, f);
  bloomPose = lerp(bloomPose, trail.deposits, f);
}
function reviseScene() {
  updateSpring(0);
  markup(idx, false);
  render();
  wake();
}
function orbitInput(v) {
  if (idx === 2) trail.day = v;
  else if (idx === 8) trail.deposits = v;
  else if (idx === 12) trail.ridge = v;
  updateSpring(0);
  showValues();
  render();
  wake();
}
function showValues() {
  if (idx === 12) updateRidge();
  if (idx === 2) {
    const a = orbitDays[trail.day],
      em = bills.find((b) => b.index === trail.day);
    $('#dateLine').textContent = english
      ? monthName(a.month) + ' ' + a.day
      : a.month + L('/', ' 月 ') + a.day + L('', ' 日');
    $('#daily').textContent =
      a.iso > R.through
        ? L('This day is still ahead.', '还没到这一天', '還沒到這一天')
        : a.qty
          ? L('You logged ', '这一天有 ', '這一天有 ') + number(a.qty) + L(' entries', ' 笔收支', ' 筆收支')
          : L('No entries on this day.', '没有记录的一天', '沒有記錄的一天');
    $('#dayStory').textContent =
      trail.day >= streakStart && trail.day <= lastDay
        ? L('Day ', '连续记账的第 ', '連續記帳的第 ') +
          (trail.day - streakStart + 1) +
          L(' of your streak', ' 天', ' 天')
        : em
          ? em.name
          : L('', '有 ') + active + L(' days lit up this year.', ' 个日子亮着灯。', ' 個日子亮著燈。');
  } else if (idx === 8) {
    $('#weekly').textContent = amount(trail.deposits * 5 * unit);
    $('#wishAmount').textContent = amount(trail.deposits * 5 * 52 * unit);
  }
}
const interactive = [
  0,
  bills.length,
  orbitDays.length,
  4,
  cats.length,
  12,
  prior ? 3 : 1,
  3,
  3,
  0,
  markers.length,
  7,
  savings.length,
  letters.length,
];
function selectedOption() {
  return [
    0,
    ticket,
    trail.day,
    trail.part,
    category,
    mon,
    prior ? trail.compare : 0,
    trail.exhibit,
    trail.dream,
    0,
    trail.milestone,
    trail.weekday,
    trail.ridge,
    trail.letter,
  ][idx];
}
function select(step, to = null) {
  if (txn || idx === 0 || idx === 9) return;
  const oldFocus = document.activeElement?.id,
    d = interactive[idx],
    v = to ?? (selectedOption() + step + d) % d;
  if (idx === 1) ticket = v;
  if (idx === 2) trail.day = v;
  if (idx === 3) {
    trail.part = v;
    if (trail.guess < 0) trail.guess = v;
  }
  if (idx === 4) {
    let delta = v - category;
    category = v;
    if (abs(delta) > d / 2) delta += delta < 0 ? d : -d;
    orbitTo -= (delta * TAU) / d;
    if (hold) orbits = orbitTo;
  }
  if (idx === 5) mon = v;
  if (idx === 6) trail.compare = v;
  if (idx === 7) trail.exhibit = v;
  if (idx === 8) trail.dream = v;
  if (idx === 10) trail.milestone = v;
  if (idx === 11) trail.weekday = v;
  if (idx === 12) trail.ridge = v;
  if (idx === 13) trail.letter = v;
  reviseScene();
  if (oldFocus) document.getElementById(oldFocus)?.focus({ preventScroll: true });
}
const multipleHours = clockCount.filter(Boolean).length > 1;
const route =
  R.entries < 30
    ? [0, 1, 2, 8, 9]
    : [
        0,
        1,
        2,
        ...(markers.length ? [10] : []),
        ...(week.filter((w) => w.active).length >= 2 ? [11] : []),
        ...(multipleHours ? [3] : []),
        ...(cats.length && totals[1] ? [4] : []),
        ...(totals ? [5] : []),
        ...(savings.length && days.filter(Boolean).length >= 2 ? [12] : []),
        ...(totals ? [6] : []),
        ...(active >= 3 ? [7] : []),
        ...(letters.length >= 2 ? [13] : []),
        8,
        9,
      ];
const stepTo = (d) => go(route[route.indexOf(idx) + d]);
