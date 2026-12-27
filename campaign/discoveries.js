// Work from calendar labels and entry counts only, inside the report frame.
const OrbitDiscoveries = (() => {
  const dayMs = 86400000;
  const numerals = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];

  function rhythm(active, firstWeekday) {
    const weekdays = Array(7).fill(0);
    let run = 0,
      streak = 0,
      end = 0,
      gap = 0,
      resumed = 0;
    for (const [index, day] of active.entries()) {
      weekdays[(firstWeekday + day) % 7]++;
      // Count only the empty days between two records, never the leading or trailing zeros.
      const empty = index ? day - active[index - 1] - 1 : 0;
      if (empty > gap) {
        gap = empty;
        resumed = day;
      }
      run = empty ? 1 : run + 1;
      if (run > streak) {
        streak = run;
        end = day;
      }
    }
    return { weekdays, streak, end, gap, resumed };
  }

  function streakCaption(from, to, t) {
    if (from.getUTCFullYear() !== to.getUTCFullYear()) {
      return t('You wrote right into the new year.', '写着写着，就跨了年。', '寫著寫著，就跨了年。');
    }
    const month = new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' });
    const start = numerals[from.getUTCMonth() + 1];
    const end = numerals[to.getUTCMonth() + 1];
    if (start === end) {
      return t(
        `A constellation took shape in ${month.format(from)}.`,
        `${start}月里，星星连成了线。`,
        `${start}月裡，星星連成了線。`,
      );
    }
    return t(
      `You kept writing from ${month.format(from)} to ${month.format(to)}.`,
      `从${start}月，一直写到了${end}月。`,
      `從${start}月，一直寫到了${end}月。`,
    );
  }

  function hourCaption(hour, multipleDays, t) {
    const clock = hour > 12 ? hour - 12 : hour;
    let period = '晚';
    if (hour === 0) period = '';
    else if (hour < 6) period = '凌晨';
    else if (hour < 12) period = '上午';
    else if (hour === 12) period = '中午';
    else if (hour < 18) period = '下午';
    const time = t(
      `${clock || 12} ${hour < 12 ? 'a.m.' : 'p.m.'}`,
      `${period}${clock === 2 ? '两' : numerals[clock]}点`,
      `${period}${clock === 2 ? '兩' : numerals[clock]}點`,
    );
    if (hour >= 18 && multipleDays) {
      return t(
        `Does ${time} bring back memories?`,
        `${time}的你，还记得那些夜晚吗？`,
        `${time}的你，還記得那些夜晚嗎？`,
      );
    }
    return t(`What was on your mind at ${time}?`, `${time}的你，在想些什么？`, `${time}的你，在想些什麼？`);
  }

  function select(story, lang) {
    if (!Array.isArray(story?.days)) return [];
    // UTC arithmetic preserves the original wall-clock dates even across daylight saving changes.
    const start = Date.parse(story.start + 'T00:00:00Z');
    const through = Date.parse(story.through + 'T00:00:00Z');
    if (!(through >= start)) return [];
    const days = story.days.slice(0, (through - start) / dayMs + 1);
    const active = days.flatMap((count, i) => (count > 0 ? [i] : []));
    if (!active.length) return [];

    const locale = ['zh-CN', 'zh-TW'].includes(lang) ? lang : 'en';
    const t = (en, cn, tw = cn) => (locale === 'en' ? en : locale === 'zh-TW' ? tw : cn);
    const date = (day) => new Date(start + day * dayMs);
    const first = active[0],
      last = active[active.length - 1];
    const dateFormat = new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC',
      month: 'short',
      day: 'numeric',
      year: date(last).getUTCFullYear() === date(0).getUTCFullYear() ? undefined : 'numeric',
    });
    const label = (day) => dateFormat.format(date(day));
    const weekday = new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC',
      weekday: t('long', 'short'),
    });
    const cards = [];
    const add = (id, title, caption, line, focusDay) => cards.push({ id, title, caption, line, focusDay });
    const firstWeekday = date(0).getUTCDay();
    const { weekdays, streak, end, gap, resumed } = rhythm(active, firstWeekday);
    if (gap >= 7) {
      const when = label(resumed);
      add(
        'return',
        t('Back in orbit', '又见星光', '又見星光'),
        t('It’s good to see you again.', '你又写下了一笔，真好。', '你又寫下了一筆，真好。'),
        t(
          `After ${gap} blank days, a new entry appeared on ${when}.`,
          `空了 ${gap} 天，${when}又有了新记录。`,
          `空了 ${gap} 天，${when}又有了新紀錄。`,
        ),
        resumed,
      );
    }
    if (streak >= 3) {
      const from = label(end - streak + 1),
        to = label(end);
      add(
        'streak',
        t('A string of stars', '连成一片', '連成一片'),
        streakCaption(date(end - streak + 1), date(end), t),
        t(
          `${from} to ${to} marked ${streak} straight days with entries.`,
          `${from}到${to}，连续 ${streak} 天都有记录。`,
          `${from}到${to}，連續 ${streak} 天都有紀錄。`,
        ),
        end,
      );
    }

    // More expenses in an hour than entries on any one day guarantees multiple dates.
    const peak = Math.max(...days);
    const hours = story.hours || [];
    const latest = hours.reduce((hour, count, i) => (count > 0 ? i : hour), -1);
    if (latest >= 0) {
      const hour = String(latest).padStart(2, '0');
      const range = `${hour}:00–${hour}:59`;
      const count = hours[latest];
      const title =
        latest >= 21 || latest < 6
          ? t('Night lights', '夜色未央')
          : t('On the clock', '钟面上的光', '鐘面上的光');
      add(
        'late',
        title,
        hourCaption(latest, count > peak, t),
        t(
          `Your latest hour was ${range}, with ${count} ${count === 1 ? 'expense' : 'expenses'}.`,
          `有支出的最晚时段是 ${range}，共 ${count} 笔。`,
          `有支出的最晚時段是 ${range}，共 ${count} 筆。`,
        ),
      );
    }

    const high = Math.max(...weekdays);
    const leaders = weekdays.flatMap((count, i) => (count === high ? [i] : []));
    if (high >= 2 && leaders.length <= 2) {
      const [a, b] = leaders.map((i) => weekday.format(date(i - firstWeekday)));
      const title = t('Weekly rhythm', '一周的默契', '一週的默契');
      if (b) {
        add(
          'weekday',
          title,
          t(`${a}s and ${b}s.`, `${a}，和${b}。`),
          t(
            `${a}s and ${b}s tied, with entries on ${high} of each.`,
            `${a}和${b}各有 ${high} 天留下记录，并列最多。`,
            `${a}和${b}各有 ${high} 天留下紀錄，並列最多。`,
          ),
        );
      } else {
        add(
          'weekday',
          title,
          t(`Hello again, ${a}.`, `又见面了，${a}。`, `又見面了，${a}。`),
          t(
            `You logged entries on ${high} ${a}s, more than any other day of the week.`,
            `有 ${high} 个${a}留下记录，在一周里排第一。`,
            `有 ${high} 個${a}留下紀錄，在一週裡排第一。`,
          ),
        );
      }
    }

    const busiest = active.filter((day) => days[day] === peak);
    if (busiest.length < active.length) {
      const title = t('A busy sky', '星光最密时', '星光最密時');
      if (busiest.length === 1) {
        const when = label(busiest[0]);
        add(
          'peak',
          title,
          t('One day was full of stars.', '这一天，星星特别多。', '這一天，星星特別多。'),
          t(
            `${when} had ${peak} entries, the most in a single day.`,
            `${when}记下了 ${peak} 笔，达到单日最高。`,
            `${when}記下了 ${peak} 筆，達到單日最高。`,
          ),
        );
      } else {
        const count = numerals[busiest.length] || busiest.length;
        add(
          'peak',
          title,
          t(
            `${busiest.length} days were full of stars.`,
            `有${busiest.length === 2 ? '两' : count}天，星星特别多。`,
            `有${busiest.length === 2 ? '兩' : count}天，星星特別多。`,
          ),
          t(
            `${busiest.length} days tied for the most entries, with ${peak} each.`,
            `有 ${busiest.length} 天各记了 ${peak} 笔，并列单日最多。`,
            `有 ${busiest.length} 天各記了 ${peak} 筆，並列單日最多。`,
          ),
        );
      }
    }

    const periods = (story.monthlyDays || []).slice(0, story.monthCount);
    const covered = periods.filter((count) => count > 0).length;
    if (covered >= 3) {
      const all = periods.length,
        low = Math.min(...periods);
      const calendar = story.firstDay === 1;
      const unit = calendar ? t('months', '月') : t('cycles', '账期', '帳期');
      if (covered === all) {
        const title = calendar
          ? t('Every month', '月月相见', '月月相見')
          : t('Every cycle', '每期有约', '每期有約');
        const each = calendar ? '每月' : '每期';
        const fullYear = calendar && story.fullYear && all === 12;
        add(
          'months',
          title,
          fullYear
            ? t(
                'You left a mark in all twelve months.',
                '一年十二个月，每月都有你的足迹。',
                '一年十二個月，每月都有你的足跡。',
              )
            : t('You left a mark on every page.', `${each}都有你的足迹。`, `${each}都有你的足跡。`),
          t(
            `All ${all} ${unit} had entries on at least ${low} ${low === 1 ? 'day' : 'days'} each.`,
            `这 ${all} 个${unit}里，${each}至少有 ${low} 天留下记录。`,
            `這 ${all} 個${unit}裡，${each}至少有 ${low} 天留下紀錄。`,
          ),
        );
      } else {
        add(
          'months',
          t('Across the calendar', '翻过日历', '翻過日曆'),
          t('Your stars are scattered across the pages.', '翻过几页，又遇见了你。', '翻過幾頁，又遇見了你。'),
          t(
            `Your entries spanned ${covered} of the ${all} ${unit}.`,
            `翻过 ${all} 个${unit}，其中 ${covered} 个有记录。`,
            `翻過 ${all} 個${unit}，其中 ${covered} 個有紀錄。`,
          ),
        );
      }
    }

    // A sparse report can still show where its first date falls on the calendar.
    if (cards.length < 3 && active.length === 1) {
      const when = label(first);
      add(
        'first',
        t('First light', '第一束光'),
        t('Here’s where it began.', '这一天，故事有了开头。', '這一天，故事有了開頭。'),
        t(`This story starts on ${when}.`, `这份记录从${when}开始。`, `這份紀錄從${when}開始。`),
        first,
      );
    } else if (cards.length < 3 && (streak < 3 || streak < active.length)) {
      const from = label(first),
        to = label(last);
      add(
        'span',
        t('Two ends of an orbit', '星图的两端', '星圖的兩端'),
        t('Two dates to remember.', '把这两个日子，放在一起。', '把這兩個日子，放在一起。'),
        t(
          `Your first entry was on ${from} and your latest on ${to}.`,
          `第一笔记在${from}，最近一笔在${to}。`,
          `第一筆記在${from}，最近一筆在${to}。`,
        ),
        last,
      );
    }
    if (cards.length < 3) {
      const day = weekday.format(date(first));
      const order = Math.ceil(date(first).getUTCDate() / 7);
      const ordinal = ['first', 'second', 'third', 'fourth', 'fifth'][order - 1];
      add(
        'calendar',
        t('A calendar quirk', '日历里的巧合', '日曆裡的巧合'),
        t(`It was a ${day}.`, `原来，那天是${day}。`, `原來，那天是${day}。`),
        t(
          `Your first entry fell on the ${ordinal} ${day} of the month.`,
          `第一笔恰好落在当月第 ${order} 个${day}。`,
          `第一筆恰好落在當月第 ${order} 個${day}。`,
        ),
      );
    }
    if (cards.length < 3 && story.incomeCount > 0 && story.expenseCount === 0) {
      const count = story.incomeCount;
      add(
        'income',
        t('Money in', '收入的印记', '收入的印記'),
        t('Every entry was money in.', '每一笔，都是进账。', '每一筆，都是進帳。'),
        t(
          `You recorded ${count} income ${count === 1 ? 'entry' : 'entries'}.`,
          `这段时间记下了 ${count} 笔收入。`,
          `這段時間記下了 ${count} 筆收入。`,
        ),
      );
    }
    return cards.slice(0, 5);
  }
  return { select };
})();
