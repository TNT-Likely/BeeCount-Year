// The host quiz and the sandboxed player use the same stable profile IDs.
const OrbitPersonality = (() => {
  const comet = 0,
    collector = 1,
    keeper = 2,
    voyager = 3,
    newborn = 4,
    joy = 5;
  const profiles = [
    {
      name: ['Midnight Comet', '深夜彗星', '深夜彗星'],
      line: [
        'You shine when the city goes to sleep.',
        '城市睡了，才轮到你发光。',
        '城市睡了，才輪到你發光。',
      ],
    },
    {
      name: ['Saturn Collector', '土星收藏家', '土星收藏家'],
      line: [
        'Some things are worth another orbit.',
        '喜欢的事，多绕几圈也值得。',
        '喜歡的事，多繞幾圈也值得。',
      ],
    },
    {
      name: ['Steady Sun', '恒星守望者', '恆星守望者'],
      line: [
        'You turn ordinary days into constellations.',
        '你把平凡的日子连成了星座。',
        '你把平凡的日子連成了星座。',
      ],
    },
    {
      name: ['Blue Voyager', '蓝色旅行家', '藍色旅行家'],
      line: [
        'A detour might lead to a whole new sea.',
        '绕个远路，刚好遇见另一片海。',
        '繞個遠路，剛好遇見另一片海。',
      ],
    },
    {
      name: ['New Planet', '新生行星', '新生行星'],
      line: [
        'One small step starts a new orbit.',
        '小小一步，开启一条新轨道。',
        '小小一步，開啟一條新軌道。',
      ],
    },
    {
      name: ['Joyful Black Hole', '快乐黑洞', '快樂黑洞'],
      line: ['Little joys fall into your orbit.', '小快乐都爱围着你转。', '小快樂都愛圍著你轉。'],
    },
  ];
  const quiz = [
    {
      title: ['An extra day off. Where to?', '意外多了一天假，去哪儿？', '意外多了一天假，去哪裡？'],
      choices: [
        { text: ['Night market', '热闹夜市', '熱鬧夜市'], primary: joy, secondary: comet },
        { text: ['My usual spot', '熟悉老店', '熟悉老店'], primary: collector, secondary: keeper },
        { text: ['A new town', '陌生小镇', '陌生小鎮'], primary: voyager, secondary: newborn },
      ],
    },
    {
      title: ['Which ticket would you keep?', '哪张票根会夹进你的书里？', '哪張票根會夾進你的書裡？'],
      choices: [
        { text: ['Late movie', '午夜电影', '午夜電影'], primary: comet, secondary: collector },
        { text: ['Rail pass', '通勤月票', '通勤月票'], primary: keeper, secondary: voyager },
        { text: ['Opening night', '首演门票', '首演門票'], primary: newborn, secondary: joy },
      ],
    },
    {
      title: ['What will you budget for next year?', '新年预算，最想留给什么？', '新年預算，最想留給什麼？'],
      choices: [
        { text: ['Night train', '坐夜车', '搭夜車'], primary: voyager, secondary: comet },
        { text: ['Pottery class', '学陶艺', '學陶藝'], primary: newborn, secondary: collector },
        { text: ['Sunday lunch', '周末聚餐', '週末聚餐'], primary: joy, secondary: keeper },
      ],
    },
  ];

  const languageIndex = (lang) => (lang === 'zh-CN' ? 1 : lang === 'zh-TW' ? 2 : 0);
  function questions(lang) {
    const index = languageIndex(lang);
    return quiz.map(({ title, choices }) => ({
      title: title[index],
      choices: choices.map(({ text }) => text[index]),
    }));
  }

  function profile(id, lang) {
    const index = languageIndex(lang);
    const result = (Number.isInteger(id) && profiles[id]) || profiles[newborn];
    return { name: result.name[index], line: result.line[index] };
  }

  function fromAnswers(answers) {
    if (!Array.isArray(answers) || answers.length !== quiz.length) return newborn;
    const votes = profiles.map(() => 0);
    for (const [i, question] of quiz.entries()) {
      const index = answers[i];
      if (!Number.isInteger(index) || !question.choices[index]) return newborn;
      const { primary, secondary } = question.choices[index];
      votes[primary] += 2;
      votes[secondary]++;
    }
    // In a tie use the same profile order in every locale.
    return votes.indexOf(Math.max(...votes));
  }

  function fromStory(story) {
    if (!Number.isInteger(story?.active) || story.active < 3) return newborn;
    const days = Array.isArray(story.days) ? story.days : [];
    let streak = 0;
    for (const count of days) {
      streak = count > 0 ? streak + 1 : 0;
      if (streak >= 14) return keeper;
    }
    if (!Number.isInteger(story.expenseCount) || story.expenseCount < 3) return newborn;

    // Match the player's four six-hour windows. Midnight needs a clear lead.
    const periods = [0, 0, 0, 0];
    for (let hour = 0; hour < 24; hour++) {
      periods[Math.floor(hour / 6)] += story.hours?.[hour] || 0;
    }
    if (periods[0] > Math.max(...periods.slice(1))) return comet;
    if (story.expenseCount >= 3 * story.active) return joy;
    // Four distinct categories survive the rollup even when it groups the rest.
    if (!story.categories?.length) return newborn;
    return story.categories.length >= 4 ? voyager : collector;
  }

  return { questions, fromAnswers, fromStory, profile };
})();
