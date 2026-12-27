const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseCsv, csvStory } = require('../campaign/csv.js');

const source = readFileSync(require.resolve('../campaign/discoveries.js'), 'utf8');
const { select } = vm.runInNewContext(source + '\nOrbitDiscoveries');

function ledger(records, firstDay = 1, now = new Date(2025, 2, 1)) {
  const csv = records.map(([when, kind = 'Expense']) => `${kind},PRIVATE,9876.54,USD,${when}`);
  const { entries } = parseCsv('Type,Category,Amount,Currency,Time\n' + csv.join('\n'));
  return csvStory(entries, 2024, firstDay, 'USD', 'en', now);
}

function lines(story, lang = 'zh-CN') {
  const cards = select(story, lang);
  assert.ok(cards.length >= 3 && cards.length <= 5);
  assert.equal(new Set(cards.map((card) => card.id)).size, cards.length);
  const script = lang === 'en' ? /[a-z]/i : /\p{Script=Han}/u;
  for (const { title, caption, line } of cards) {
    assert.match(title, script);
    assert.match(caption, script);
    assert.match(line, script);
    assert.doesNotMatch(title + caption + line, /undefined|null|NaN|PRIVATE|9876|USD|\b0 (笔|筆|income)/);
  }
  return Object.fromEntries(cards.map(({ id, line }) => [id, line]));
}

function captions(story, lang = 'zh-CN') {
  return Object.fromEntries(select(story, lang).map(({ id, caption }) => [id, caption]));
}

test('the public sample yields the same five facts in all three languages', () => {
  const sample = JSON.parse(
    execFileSync(
      'python3',
      ['-B', '-c', 'import json; from demo import sample; print(json.dumps(sample()))'],
      { cwd: path.resolve(__dirname, '..'), encoding: 'utf8' },
    ),
  );
  for (const lang of ['en', 'zh-CN', 'zh-TW']) {
    const facts = lines(sample, lang);
    assert.deepEqual(Object.keys(facts), ['streak', 'late', 'weekday', 'peak', 'months']);
    assert.match(facts.streak, /53/);
    assert.match(facts.late, /22:00–22:59.*73/);
    assert.match(facts.weekday, /39/);
    assert.match(facts.peak, /3.*7/);
    assert.match(facts.months, /12.*20/);
  }
  assert.match(lines(sample).weekday, /周二和周四.*并列/);
  assert.match(lines(sample, 'zh-TW').weekday, /週二和週四.*並列/);
  assert.deepEqual(captions(sample), {
    streak: '从二月，一直写到了四月。',
    late: '晚十点的你，还记得那些夜晚吗？',
    weekday: '周二，和周四。',
    peak: '有三天，星星特别多。',
    months: '一年十二个月，每月都有你的足迹。',
  });
  assert.equal(captions(sample, 'zh-TW').streak, '從二月，一直寫到了四月。');
  assert.match(captions(sample, 'en').streak, /February to April/);
  assert.deepEqual(select(sample, 'unknown'), select(sample, 'en'));
});

test('a single income entry on leap day has a real date and no invented spending hour', () => {
  const story = ledger([['2024-02-29 22:10', 'Income']]);
  const facts = lines(story);
  assert.deepEqual(Object.keys(facts), ['first', 'calendar', 'income']);
  assert.match(facts.first, /2月29日/);
  assert.match(facts.calendar, /第 5 个周四/);
  assert.match(facts.income, /1 笔收入/);
  assert.match(lines(story, 'en').calendar, /fifth Thursday/);
  assert.match(lines(story, 'zh-TW').income, /1 筆收入/);
  assert.equal(select(null, 'en').length, 0);
  assert.equal(select({ ...story, days: [0, 0] }, 'en').length, 0);
});

test('spending hours count expenses while weekday totals count distinct active dates', () => {
  const story = ledger([
    ['2024-03-01 01:00'],
    ['2024-03-08 09:00'],
    ['2024-03-15 10:00'],
    ['2024-03-19 10:00'],
    ['2024-03-19 22:00'],
    ['2024-03-19 22:59:59'],
    ['2024-03-19 23:10', 'Income'],
  ]);
  const facts = lines(story);
  assert.match(facts.late, /22:00–22:59.*2 笔/);
  assert.doesNotMatch(captions(story).late, /那些夜晚/);
  assert.match(facts.weekday, /3 个周五/);
  assert.match(facts.peak, /3月19日.*4 笔/);
  assert.equal(facts.return, undefined);
  assert.match(lines(ledger([['2024-03-19 23:59:59']])).late, /23:00–23:59.*1 笔/);
});

test('only internal blank days precede a return and a streak can cross New Year', () => {
  const story = ledger(
    [
      ['2024-12-21 12:00'],
      ['2024-12-30 12:00'],
      ['2024-12-31 12:00'],
      ['2025-01-01 12:00'],
      ['2025-01-10 12:00'],
    ],
    10,
  );
  const facts = lines(story);
  assert.match(facts.return, /空了 8 天.*2024年12月30日/);
  assert.match(facts.streak, /2024年12月30日到2025年1月1日.*3 天/);
  const cards = select(story, 'zh-CN');
  const focusDate = (id) => {
    const day = cards.find((card) => card.id === id).focusDay;
    return new Date(Date.parse(story.start) + day * 86400000).toISOString().slice(0, 10);
  };
  assert.equal(focusDate('return'), '2024-12-30');
  assert.equal(focusDate('streak'), '2025-01-01');
  assert.match(captions(story).streak, /跨了年/);
  assert.match(captions(story, 'zh-TW').streak, /寫著寫著/);
  assert.match(captions(story, 'en').streak, /new year/);
  const sparse = lines(ledger([['2024-12-31 10:00'], ['2025-01-01 10:00']], 10));
  assert.match(sparse.span, /2024年12月31日.*2025年1月1日/);
  assert.equal(sparse.return, undefined);
});

test('partial reports use only started cycles with their real start day', () => {
  const story = ledger(
    [
      ['2024-01-10 10:00'],
      ['2024-02-09 10:00'],
      ['2024-02-10 10:00'],
      ['2024-03-09 10:00'],
      ['2024-03-10 10:00'],
      ['2024-03-11 10:00'],
      ['2024-03-12 23:59'],
    ],
    10,
    new Date(2024, 2, 11, 12),
  );
  assert.match(lines(story).months, /3 个账期.*每期至少有 2 天/);
  assert.match(lines(story, 'en').months, /3 cycles.*2 days/);
  assert.match(lines(story, 'zh-TW').months, /3 個帳期/);
  assert.match(lines(story).late, /10:00–10:59.*6 笔/);
  assert.match(captions(story).months, /每期/);
  assert.equal(captions(story).streak, '三月里，星星连成了线。');
});

test('clock captions follow the last expense hour including midnight, noon and late night', () => {
  for (const [hour, label, english] of [
    ['00', '零点', '12 a.m.'],
    ['02', '凌晨两点', '2 a.m.'],
    ['06', '上午六点', '6 a.m.'],
    ['12', '中午十二点', '12 p.m.'],
    ['14', '下午两点', '2 p.m.'],
    ['23', '晚十一点', '11 p.m.'],
  ]) {
    const story = ledger([[`2024-01-01 ${hour}:59:59`]]);
    assert.ok(captions(story).late.startsWith(label));
    assert.ok(captions(story, 'en').late.includes(english));
    assert.doesNotMatch(captions(story).late, /那些夜晚/);
  }
});

test('daily income and expense histories have three to five real facts at every cutoff', () => {
  for (const kind of ['Income', 'Expense']) {
    const daily = Array.from({ length: 29 }, (_, i) => [
      `2024-01-${String(i + 1).padStart(2, '0')} 00:00`,
      kind,
    ]);
    for (let count = 1; count <= 28; count++) {
      const story = ledger(daily, 1, new Date(2024, 0, count + 1));
      assert.equal(story.entries, count);
      const facts = lines(story);
      assert.equal('late' in facts, kind === 'Expense');
      if (count >= 3) assert.ok(facts.streak.includes(`连续 ${count} 天`));
      if (kind === 'Expense') assert.equal('income' in facts, false);
      if (facts.income) assert.ok(facts.income.includes(`${count} 笔收入`));
    }
  }
});

test('covering twelve started months does not turn a partial report into a full year', () => {
  const monthly = Array.from({ length: 12 }, (_, i) => [
    `2024-${String(i + 1).padStart(2, '0')}-01 09:00`,
    'Income',
  ]);
  const partial = ledger(monthly, 1, new Date(2024, 11, 31, 23, 59, 59));
  const complete = ledger(monthly, 1, new Date(2025, 0, 1));
  assert.doesNotMatch(captions(partial).months, /一年十二个月/);
  assert.match(captions(complete).months, /一年十二个月/);
  assert.equal(lines(partial).late, undefined);
});

test('the selector leaves aggregates intact and never consults amounts, labels or prior years', () => {
  const story = ledger([['2024-01-01 00:00'], ['2024-05-01 01:00'], ['2024-10-01 02:00']]);
  const before = structuredClone(story);
  const facts = lines(story);
  assert.deepEqual(story, before);
  assert.match(facts.months, /12 个月.*3 个有记录/);
  for (const field of ['categories', 'currency', 'totals', 'months', 'previous']) {
    Object.defineProperty(story, field, {
      get() {
        assert.fail('Accessed ' + field);
      },
    });
  }
  assert.deepEqual(lines(story), facts);
});
