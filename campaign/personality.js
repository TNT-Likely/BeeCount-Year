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
        'The city’s asleep. You and the corner deli are still up.',
        '全城都睡了，你和便利店的关东煮还醒着。',
        '全城都睡了，你和便利商店的關東煮還醒著。',
      ],
      motto: [
        'My calendar gets the day. I get the night.',
        '白天归日程，夜晚归我。',
        '白天歸行程，夜晚歸我。',
      ],
      guess: ['a night owl', '夜猫子', '夜貓子'],
      reveal: ['I keep the moon company', '我和月亮一起打卡', '我和月亮一起打卡'],
      match: [
        'Called it — my ledger works nights too, so who’s up for a snack?',
        '猜中了，我和账本一起上夜班，谁来搭伙吃宵夜？',
        '猜中了，我和帳本一起上夜班，誰要一起吃宵夜？',
      ],
    },
    {
      name: ['Saturn Collector', '土星收藏家', '土星收藏家'],
      line: [
        'The barista starts your usual before you say a word.',
        '你刚推开店门，老板就笑着问「还老样子？」',
        '你剛推開店門，老闆就笑著問「一樣嗎？」',
      ],
      motto: ['My favorites deserve a replay.', '喜欢的事，值得再来一次。', '喜歡的事，值得再來一次。'],
      guess: ['a regular', '老店铁粉', '老店鐵粉'],
      reveal: ['my favorites are on repeat', '我把日子过成了单曲循环', '我把日子過成了單曲循環'],
      match: [
        'Called it — my ledger knows my usual, but can you guess it?',
        '猜中了，账本都能替我点「老样子」，你猜得到吗？',
        '猜中了，帳本都能替我點「跟平常一樣」，你猜得到嗎？',
      ],
    },
    {
      name: ['Steady Sun', '恒星守望者', '恆星守望者'],
      line: [
        'Brush your teeth, log the day, lights out. You’ve got a rhythm.',
        '你有一套睡前仪式，刷牙、记账、关灯。',
        '你有一套睡前儀式，刷牙、記帳、關燈。',
      ],
      motto: [
        'Life can surprise me. My balance owes me answers.',
        '生活可以有意外，余额必须有交代。',
        '生活可以有意外，餘額必須有交代。',
      ],
      guess: ['a planner', '自律达人', '自律達人'],
      reveal: ['I’m a human alarm clock', '我比闹钟还准时', '我比鬧鐘還準時'],
      match: [
        'Called it — can your ledger say you run like clockwork too?',
        '猜中了，连账本都佩服我的生物钟，你的呢？',
        '猜中了，連帳本都佩服我的生理時鐘，你的呢？',
      ],
    },
    {
      name: ['Blue Voyager', '蓝色旅行家', '藍色旅行家'],
      line: [
        'You go out for milk and come home with a new favorite café.',
        '出门买袋盐，也能顺路逛一家没去过的小店。',
        '出門買包鹽，也能順路逛一家沒去過的小店。',
      ],
      motto: [
        'A blank spot on the map is my next stop.',
        '地图上还有空白，我就有下一站。',
        '地圖上還有空白，我就有下一站。',
      ],
      guess: ['an explorer', '探店达人', '探店達人'],
      reveal: ['even errands are adventures', '我连买菜都能走出新地图', '我連買菜都能走出新地圖'],
      match: [
        'Called it — my ledger doubles as a map, so who’s in for the next stop?',
        '猜中了，我把账本记成了地图，下一站谁同行？',
        '猜中了，我把帳本記成了地圖，下一站誰同行？',
      ],
    },
    {
      name: ['New Planet', '新生行星', '新生行星'],
      line: [
        'A cup of coffee is all you need for a grand opening.',
        '你用一杯咖啡，给新生活办了场开幕式。',
        '你用一杯咖啡，替新生活辦了場開幕式。',
      ],
      motto: [
        'One small step counts as liftoff.',
        '迈出一小步，也算发射成功。',
        '邁出一小步，也算發射成功。',
      ],
      guess: ['a rookie', '新手玩家', '新手玩家'],
      reveal: ['I’m still on page one', '我的故事才写了第一行', '我的故事才寫了第一行'],
      match: [
        'Called it — my ledger’s on page one, and there’s room for a co-star.',
        '猜中了，账本刚翻到第一页，谁想来客串开场？',
        '猜中了，帳本剛翻到第一頁，誰想來客串開場？',
      ],
    },
    {
      name: ['Joyful Black Hole', '快乐黑洞', '快樂黑洞'],
      line: [
        'You went for a walk and came home with boba and flowers.',
        '你出门只想散个步，回来一手奶茶一手花。',
        '你出門只想散個步，回來一手珍奶一手花。',
      ],
      motto: [
        'My money’s still with me. It just changed shape.',
        '钱只是换了一种方式陪在我身边。',
        '錢只是換了一種方式陪在我身邊。',
      ],
      guess: ['a joy collector', '快乐收藏家', '快樂收藏家'],
      reveal: ['boba has me on speed dial', '一杯奶茶就能把我拐走', '一杯珍奶就能把我拐走'],
      match: [
        'Called it — my ledger loves little treats too, so who’s up for boba?',
        '猜中了，账本和我都逃不过一杯奶茶，约吗？',
        '猜中了，帳本和我都逃不過一杯珍奶，約嗎？',
      ],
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

  function profileData(id) {
    return (Number.isInteger(id) && profiles[id]) || profiles[newborn];
  }

  function profile(id, lang) {
    const index = languageIndex(lang);
    const result = profileData(id);
    return { name: result.name[index], line: result.line[index], motto: result.motto[index] };
  }

  function compare(guess, actual, lang) {
    const index = languageIndex(lang);
    const quizResult = profileData(guess);
    const ledgerResult = profileData(actual);
    if (quizResult === ledgerResult) return ledgerResult.match[index];
    const thought = quizResult.guess[index];
    const discovery = ledgerResult.reveal[index];
    if (lang === 'zh-CN') return `我以为自己是${thought}，账本却说${discovery}。`;
    if (lang === 'zh-TW') return `我以為自己是${thought}，帳本卻說${discovery}。`;
    return `I thought I was ${thought}, but my ledger says ${discovery}.`;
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

  return { questions, fromAnswers, fromStory, profile, compare };
})();
