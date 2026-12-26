const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseCsv, csvStory, periodYear } = require('../campaign/csv.js');
const header = '\ufeffType,Category,Amount,Currency,Note,Time\r\n';
const now = new Date(2025, 3, 1);
const parse = (lines) => parseCsv(header + lines);
test('strictly validates CSV records, skips transfers, never keeps notes', () => {
  const result = parse(
    'Expense,"A, ""B""",1.005,CNY,"note_PRIVATE\nline 2",  2024-02-29 03:07:00  \r\nTransfer,,10,CNY,,2024-02-29 12:00:00',
  );
  assert.equal(result.transfers, 1);
  assert.equal(result.entries[0].label, 'A, "B"');
  assert.ok(!JSON.stringify(result).includes('PRIVATE'));
  assert.deepEqual(csvStory(result.entries, 2024, 1, 'CNY', 'en', now).totals, ['0', '101']);
  for (const row of [
    'Income,A,5,CNY,,2023-02-29 12:00:00',
    'Expense,A,2e4,USD,,2024-02-01 12:00:00',
    'Expense,A,3,USD,"hi,2024-02-01 12:00:00',
    'Income,A,5,USD,,2024-02-30 10:05:00',
    'Transfer,,0,CNY,,2024-01-01 12:00:00',
  ]) {
    assert.throws(() => parse(row));
  }
});
test('uses one currency at a time, local year boundary, leap day and prior cutoff', () => {
  const { entries } = parse(
    'Income,A,10.10,CNY,,2023-01-10 00:00:00\nExpense,A,1.05,CNY,,2024-01-10 00:00:00\nExpense,A,2,USD,,2024-02-29 07:00:00\nIncome,A,1.05,CNY,,2025-01-09 23:59:59\nIncome,A,99,CNY,,2025-01-10 00:00:00',
  );
  const r = csvStory(entries, 2024, 10, 'CNY', 'en', now);
  assert.deepEqual(r.totals, ['105', '105']);
  assert.deepEqual(r.previous, ['1010', '0']);
  assert.equal(r.days.length, 366);
  assert.equal(r.days.at(-1), 1);
  assert.equal(r.months[11][0], '105');
  assert.equal(periodYear(entries[3], 10), 2024);
  assert.equal(csvStory(entries, 2024, 10, 'USD', 'en', now).entries, 1);
  assert.equal(csvStory(entries, 2024, 10, 'USD', 'en', new Date(2024, 1, 29, 6)), null);
});
test('accepts both Chinese export formats and 10,001 records', () => {
  for (const cols of ['类型,分类,金额,币种,时间', '類型,分類,金額,幣種,時間']) {
    const { entries } = parseCsv(cols + '\n' + '支出,食,0.03,CNY,2024-02-29 05:01:00\n'.repeat(10001));
    const story = csvStory(entries, 2024, 1, 'CNY', 'zh-CN', now);
    assert.equal(story.entries, 10001);
    assert.equal(story.totals[1], '30003');
  }
});
