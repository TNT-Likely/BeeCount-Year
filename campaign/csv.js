'use strict';
// Parse the exported wall-clock fields as calendar labels, independent of browser DST.
const dayMs = 86400000;
function parseCsv(text) {
  const rows = [];
  let row = [],
    field = '',
    quoted = false,
    closed = false;
  for (let i = 0; i <= text.length; i++) {
    const ch = i === text.length ? '\n' : text[i];
    if (quoted) {
      if (ch !== '"') field += ch;
      else if (text[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (ch === ',' || ch === '\r' || ch === '\n') {
      row.push(field.trim());
      field = '';
      closed = false;
      if (row.length > 80) throw Error('format');
      if (ch !== ',') {
        if (row.some(Boolean)) rows.push(row);
        if (rows.length > 100001) throw Error('size');
        row = [];
        if (ch === '\r' && text[i + 1] === '\n') i++;
      }
    } else if (ch === '"' && !field && !closed) quoted = true;
    else if (closed || ch === '"') throw Error('format');
    else field += ch;
  }
  if (quoted || rows.length < 2) throw Error('format');
  const header = rows.shift().map((s) => s.toLowerCase());
  const col = (...keys) => {
    const matches = header.flatMap((s, i) => (keys.includes(s) ? [i] : []));
    if (matches.length !== 1) throw Error('format');
    return matches[0];
  };
  const type = col('type', '类型', '類型'),
    date = col('time', '时间', '時間'),
    amount = col('amount', '金额', '金額'),
    category = col('category', '分类', '分類'),
    currency = col('currency', '币种', '幣種');
  const entries = [];
  let transfers = 0;
  for (const r of rows) {
    if (r.length !== header.length) throw Error('format');
    const kind = r[type].toLowerCase();
    if (['transfer', '转账', '轉帳'].includes(kind)) {
      transfers++;
      continue;
    }
    const k = ['expense', '支出'].includes(kind) ? 1 : ['income', '收入'].includes(kind) ? 0 : -1;
    const match = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)(?::(\d\d))?$/.exec(r[date]);
    const code = r[currency].toUpperCase(),
      value = r[amount];
    if (k === -1 || !match || !/^[A-Z]{3}$/.test(code) || !/^\d{1,14}(?:\.\d{1,6})?$/.test(value))
      throw Error('invalid');
    const [y, m, d, h, n, s = 0] = match.slice(1).map((x) => Number(x || 0));
    const time = Date.UTC(y, m - 1, d, h, n, s);
    if (
      y < 1901 ||
      y > 9997 ||
      m < 1 ||
      m > 12 ||
      d < 1 ||
      h > 23 ||
      n > 59 ||
      s > 59 ||
      new Date(time).getUTCDate() !== d
    )
      throw Error('invalid');
    entries.push({
      k,
      y,
      m,
      d,
      h,
      time,
      code,
      value,
      label: Array.from(r[category].replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, ''))
        .slice(0, 16)
        .join(''),
    });
  }
  if (!entries.length) throw Error('empty');
  return { entries, transfers };
}
function periodYear(r, first) {
  return r.y - Number(r.m === 1 && r.d < first);
}
function csvStory(entries, year, firstDay, currency, locale, now = new Date()) {
  const digits = 'BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX VND VUV XAF XOF XPF'.split(' ').includes(currency)
    ? 0
    : 'BHD IQD JOD KWD LYD OMR TND'.split(' ').includes(currency)
      ? 3
      : ['CLF', 'UYW'].includes(currency)
        ? 4
        : 2;
  const format = (d) => new Date(d).toISOString().slice(0, 10);
  const start = Date.UTC(year, 0, firstDay),
    end = Date.UTC(year + 1, 0, firstDay);
  const cutoff = Math.min(
    end,
    Date.UTC(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      now.getHours(),
      now.getMinutes(),
      now.getSeconds(),
      now.getMilliseconds(),
    ),
  );
  if (cutoff <= start) return null;
  const last = new Date(cutoff),
    py = last.getUTCFullYear() - 1,
    pm = last.getUTCMonth();
  const prevEnd =
    Date.UTC(py, pm, Math.min(last.getUTCDate(), new Date(Date.UTC(py, pm + 1, 0)).getUTCDate())) +
    (cutoff % dayMs);
  const days = Array((end - start) / dayMs).fill(0),
    hours = Array(24).fill(0),
    monthlyDays = Array(12).fill(0);
  const months = Array.from({ length: 12 }, () => [0, 0]),
    totals = [0, 0],
    prior = [0, 0],
    counts = [0, 0],
    groups = new Map();
  let hasPrior = false;
  for (const row of entries) {
    const { k, time, code, value, label, h, m, d } = row;
    if (
      code !== currency ||
      time >= cutoff ||
      time < Date.UTC(year - 1, 0, firstDay) ||
      (time < start && time >= prevEnd)
    )
      continue;
    const [a, b = ''] = value.split('.');
    const minor = Number(a + b.padEnd(digits, '0').slice(0, digits)) + Number(b[digits] >= '5');
    const pair = time < start ? prior : totals;
    pair[k] += minor;
    if (!Number.isSafeInteger(pair[k]) || pair[k] > 2 ** 52) throw Error('invalid');
    if (time < start) {
      hasPrior = true;
      continue;
    }
    const month = (m + 11 - Number(d < firstDay)) % 12,
      index = Math.floor((time - start) / dayMs);
    if (days[index]++ === 0) monthlyDays[month]++;
    months[month][k] += minor;
    counts[k]++;
    if (k) {
      hours[h]++;
      const name = label || '未分类',
        g = groups.get(name) || { name, count: 0, minor: 0 };
      g.minor += minor;
      g.count++;
      groups.set(name, g);
    }
  }
  if (!counts[0] && !counts[1]) return null;
  const cats = [...groups.values()].sort(
    (a, b) => b.minor - a.minor || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
  );
  if (cats.length > 5)
    cats.push(
      cats
        .splice(4)
        .reduce((acc, x) => ({ name: '其余分类', minor: acc.minor + x.minor, count: acc.count + x.count }), {
          count: 0,
          minor: 0,
        }),
    );
  return {
    schema: 1,
    source: 'csv',
    locale,
    year,
    currency,
    digits,
    zone: 'CSV',
    start: format(start),
    firstDay,
    through: format(cutoff - 1),
    fullYear: cutoff === end,
    missing: 0,
    days,
    hours,
    entries: counts[0] + counts[1],
    active: days.filter(Boolean).length,
    incomeCount: counts[0],
    expenseCount: counts[1],
    monthlyDays,
    monthCount: months.filter((_, i) => Date.UTC(year, i, firstDay) < cutoff).length,
    months: months.map((pair) => pair.map(String)),
    categories: cats.map((c) => ({ ...c, minor: String(c.minor) })),
    totals: totals.map(String),
    previous: hasPrior ? prior.map(String) : null,
  };
}
if (typeof module !== 'undefined') module.exports = { parseCsv, csvStory, periodYear };
