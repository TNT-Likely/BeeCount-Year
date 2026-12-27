const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const { parseCsv, csvStory } = require('../campaign/csv.js');

const source = readFileSync(require.resolve('../campaign/personality.js'), 'utf8');
const { questions, profile, compare, fromStory, fromAnswers } = vm.runInNewContext(
  source + '\nOrbitPersonality',
);
const names = ['深夜彗星', '土星收藏家', '恒星守望者', '蓝色旅行家', '新生行星', '快乐黑洞'];

test('the same six IDs and three questions have complete copy in all campaign languages', () => {
  assert.deepEqual(
    names.map((_, id) => profile(id, 'zh-CN').name),
    names,
  );
  for (const lang of ['en', 'zh-CN', 'zh-TW']) {
    const quiz = questions(lang);
    assert.equal(quiz.length, 3);
    const script = lang === 'en' ? /[a-z]/i : /\p{Script=Han}/u;
    for (const { title, choices } of quiz) {
      assert.match(title, script);
      assert.equal(choices.length, 3);
      assert.equal(new Set(choices).size, 3);
      for (const choice of choices) assert.match(choice, script);
    }
    const results = names.map((_, id) => profile(id, lang));
    assert.equal(new Set(results.map((result) => result.name)).size, names.length);
    assert.equal(new Set(results.map((result) => result.motto)).size, names.length);
    for (const { name, line, motto } of results) {
      assert.match(name, script);
      assert.match(line, script);
      assert.match(motto, script);
      assert.ok(line.length <= (lang === 'en' ? 70 : 26), line);
      assert.ok(motto.length <= (lang === 'en' ? 54 : 20), motto);
    }
  }
  assert.equal(profile(2, 'zh-CN').motto, '生活可以有意外，余额必须有交代。');
  assert.equal(profile(5, 'zh-CN').motto, '钱只是换了一种方式陪在我身边。');
  assert.equal(profile(2, 'zh-TW').motto, '生活可以有意外，餘額必須有交代。');
  assert.equal(profile(5, 'zh-TW').motto, '錢只是換了一種方式陪在我身邊。');
  assert.equal(profile(3, 'zh-TW').name, '藍色旅行家');
  assert.deepEqual(profile(0, 'unknown'), profile(0, 'en'));
  assert.deepEqual(questions(), questions('en'));
});

test('quiz and ledger comparisons have a distinct short title for every ordered pair', () => {
  for (const [lang, matched, different] of [
    ['en', /^Called it/, /^I thought I was .+, but my ledger says /],
    ['zh-CN', /^猜中了/, /^我以为自己是.+，账本却说/],
    ['zh-TW', /^猜中了/, /^我以為自己是.+，帳本卻說/],
  ]) {
    const titles = new Set();
    for (const guess of names.keys()) {
      for (const actual of names.keys()) {
        const title = compare(guess, actual, lang);
        assert.match(title, guess === actual ? matched : different);
        assert.ok(title.length <= (lang === 'en' ? 80 : 30), title);
        titles.add(title);
      }
    }
    assert.equal(titles.size, names.length ** 2);
  }
  assert.equal(compare(2, 5, 'zh-CN'), '我以为自己是自律达人，账本却说一杯奶茶就能把我拐走。');
  assert.equal(compare(2, 5, 'zh-TW'), '我以為自己是自律達人，帳本卻說一杯珍奶就能把我拐走。');
  assert.equal(compare(2, 5, 'unknown'), compare(2, 5, 'en'));
});

test('all 27 paths are repeatable and each result is reachable on four or five paths', () => {
  const counts = names.map(() => 0);
  const [first, second, third] = questions('en');
  for (const a of first.choices.keys()) {
    for (const b of second.choices.keys()) {
      for (const c of third.choices.keys()) {
        const answers = Object.freeze([a, b, c]);
        const result = fromAnswers(answers);
        assert.equal(result, fromAnswers(answers));
        counts[result]++;
      }
    }
  }
  assert.equal(fromAnswers([0, 0, 0]), 0);
  assert.equal(fromAnswers([1, 1, 1]), 1);
  assert.ok(counts.every((count) => count === 4 || count === 5));
  assert.equal(
    counts.reduce((sum, n) => sum + n),
    27,
  );
});

function ledger(days, hours = [12], categories = ['Tea'], type = 'Expense') {
  const rows = [];
  for (let i = 0; i < days; i++) {
    const date = '2024-02-' + String(i + 1).padStart(2, '0');
    for (const hour of hours) {
      const time = String(hour).padStart(2, '0') + ':00';
      const label = categories[rows.length % categories.length];
      rows.push([type, label, 1, 'USD', date + ' ' + time].join(','));
    }
  }
  const { entries } = parseCsv('Type,Category,Amount,Currency,Time\n' + rows.join('\n'));
  return csvStory(entries, 2024, 10, 'USD', 'en', new Date(2024, 2, 1));
}

test('CSV stories cover all six profiles, including partial years and billing-cycle boundaries', () => {
  const stories = [
    ledger(4, [5]),
    ledger(8),
    ledger(14, [5]),
    ledger(6, [12], ['A', 'B', 'C', 'D', 'E', 'F']),
    ledger(2),
    ledger(4, [6, 12, 18]),
  ];
  const before = structuredClone(stories);
  assert.deepEqual(stories.map(fromStory), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(stories, before);
  assert.equal(fromStory(ledger(8, [5, 6])), 1);
  assert.equal(fromStory(ledger(8, [5], ['Salary'], 'Income')), 4);
});

test('amounts, labels, currencies and locale do not affect the profile', () => {
  const story = ledger(8, [12], ['A', 'B', 'C', 'D']);
  const changed = {
    ...story,
    locale: 'zh-TW',
    currency: 'JPY',
    totals: null,
    months: null,
    categories: story.categories.map(({ count }) => ({ count, name: 'PRIVATE', minor: '987654321' })),
  };
  assert.equal(fromStory(changed), fromStory(story));
});

test('incomplete inputs fall back to a new planet', () => {
  for (const invalid of [null, [], [0, 1], [0, 1, 3], [1, -1, 0], [0, 0, '1']]) {
    assert.equal(fromAnswers(invalid), 4);
  }
  for (const invalid of [
    null,
    {},
    { active: 3, expenseCount: 0 },
    { days: {}, active: 3, expenseCount: 4 },
  ]) {
    assert.equal(fromStory(invalid), 4);
  }
  assert.deepEqual(profile(99, 'en'), profile(4, 'en'));
  assert.equal(compare(99, 0, 'en'), compare(4, 0, 'en'));
  assert.equal(compare(0, { name: 'PRIVATE' }, 'en'), compare(0, 4, 'en'));
});
