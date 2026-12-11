/* Extra games for the A1 English — IUSI course, added automatically (seed) like the unit games:
 *  - New Year & Christmas: 6 phone games + 3 class games for the projector
 *  - Unit 12 (Feelings): 6 class games to play together (memory, association, team, wheel, battle, speaking)
 * Original content written for the platform. */
(function (root) {
  'use strict';
  const T = '🎄 New Year: ';
  const GAMES = [
    { key: 'xmas-words', type: 'matching', title: T + 'Words EN–RU', perPlay: 10, items: [
      { q: 'New Year’s Eve', a: 'канун Нового года' }, { q: 'Christmas tree', a: 'ёлка' }, { q: 'present / gift', a: 'подарок' },
      { q: 'snow', a: 'снег' }, { q: 'snowman', a: 'снеговик' }, { q: 'Father Frost', a: 'Дед Мороз' }, { q: 'Snow Maiden', a: 'Снегурочка' },
      { q: 'fireworks', a: 'фейерверк, салют' }, { q: 'decorate', a: 'украшать' }, { q: 'decorations', a: 'украшения' },
      { q: 'celebrate', a: 'праздновать' }, { q: 'midnight', a: 'полночь' }, { q: 'wish', a: 'желание; желать' },
      { q: 'card', a: 'открытка' }, { q: 'candle', a: 'свеча' }, { q: 'star', a: 'звезда' }, { q: 'gloves', a: 'перчатки' },
      { q: 'scarf', a: 'шарф' }, { q: 'cold', a: 'холодный' }, { q: 'holiday', a: 'праздник; каникулы' },
      { q: 'festive dinner', a: 'праздничный ужин' }, { q: 'Happy New Year!', a: 'С Новым годом!' }
    ] },
    { key: 'xmas-clues', type: 'wordbuild', title: T + 'Build the word', perPlay: 8, items: [
      { q: 'snowman', a: 'A man made of snow, often with a carrot nose' },
      { q: 'present', a: 'You give it to a friend. It is in nice paper.' },
      { q: 'midnight', a: '12 o’clock at night' },
      { q: 'fireworks', a: 'Bright colours and loud bangs in the sky' },
      { q: 'candle', a: 'It gives a small light. It is made of wax.' },
      { q: 'winter', a: 'The cold season: December, January, February' },
      { q: 'gloves', a: 'You wear them on your hands when it is cold.' },
      { q: 'scarf', a: 'You wear it around your neck.' },
      { q: 'celebrate', a: 'Have a party for a special day' },
      { q: 'decorate', a: 'Make the tree or the room beautiful' },
      { q: 'calendar', a: 'It shows the days and months of the year.' },
      { q: 'holiday', a: 'A day when you don’t work or study' }
    ] },
    { key: 'xmas-gaps', type: 'grammar', title: T + 'Words in sentences', perPlay: 10, items: [
      { q: 'We put a big ____ in the living room and decorate it.', a: 'tree', options: ['tree', 'river', 'bridge', 'card'] },
      { q: 'At ____ everybody says “Happy New Year!”', a: 'midnight', options: ['midnight', 'lunchtime', 'breakfast', 'noon'] },
      { q: 'Children wait for ____ — he brings presents.', a: 'Father Frost', options: ['Father Frost', 'the boss', 'the tourist', 'the customer'] },
      { q: 'It’s very cold. Put on your hat and ____.', a: 'gloves', options: ['gloves', 'sunglasses', 'shorts', 'sandals'] },
      { q: 'We can see beautiful ____ in the sky at 12 o’clock.', a: 'fireworks', options: ['fireworks', 'rubbish', 'buildings', 'trees'] },
      { q: 'I write a New Year ____ to my teacher.', a: 'card', options: ['card', 'candle', 'carrot', 'calendar'] },
      { q: 'My family has a big festive ____ on 31 December.', a: 'dinner', options: ['dinner', 'test', 'meeting', 'shower'] },
      { q: 'Close your eyes and make a ____!', a: 'wish', options: ['wish', 'mistake', 'noise', 'plan'] },
      { q: 'The children make a ____ in the park. It has a carrot nose.', a: 'snowman', options: ['snowman', 'sandwich', 'tourist', 'island'] },
      { q: 'We ____ the classroom with stars and lights.', a: 'decorate', options: ['decorate', 'earn', 'wash', 'forget'] },
      { q: 'January, February and December are ____ months.', a: 'winter', options: ['winter', 'summer', 'spring', 'autumn'] },
      { q: 'Students have a ____ after the exams.', a: 'holiday', options: ['holiday', 'homework', 'headache', 'hairdresser'] }
    ] },
    { key: 'xmas-grammar', type: 'grammar', title: T + 'Grammar: plans and wishes', perPlay: 10, items: [
      { q: 'What ____ you going to do on New Year’s Eve?', a: 'are', options: ['are', 'is', 'do', 'does'] },
      { q: 'I’m going ____ my grandparents.', a: 'to visit', options: ['to visit', 'visit', 'visiting', 'visits'] },
      { q: 'We ____ a party at home this year.', a: 'are having', options: ['are having', 'has', 'having', 'is have'] },
      { q: 'Last New Year I ____ a big cake.', a: 'made', options: ['made', 'make', 'makes', 'making'] },
      { q: '“Did you get any presents?” “Yes, I ____.”', a: 'did', options: ['did', 'do', 'got', 'was'] },
      { q: 'I hope you ____ a happy and healthy year!', a: 'have', options: ['have', 'has', 'having', 'to have'] },
      { q: 'There ____ a lot of snow in the mountains now.', a: 'is', options: ['is', 'are', 'be', 'am'] },
      { q: 'There ____ many lights on the tree.', a: 'are', options: ['are', 'is', 'am', 'be'] },
      { q: 'My sister ____ decorating the tree right now.', a: 'is', options: ['is', 'are', 'am', 'do'] },
      { q: 'We usually ____ plov on 31 December.', a: 'cook', options: ['cook', 'cooks', 'cooking', 'cooked'] },
      { q: 'Next year I ____ to study harder. That’s my plan!', a: 'am going', options: ['am going', 'going', 'go', 'goes'] },
      { q: '____ you like winter? — No, I prefer summer.', a: 'Do', options: ['Do', 'Are', 'Does', 'Is'] }
    ] },
    { key: 'xmas-sentences', type: 'sentence', title: T + 'Make the sentence', perPlay: 8, items: [
      { q: 'Happy New Year to you and your family!', a: '' },
      { q: 'We decorate the tree on 30 December.', a: '' },
      { q: 'What are you going to do on New Year’s Eve?', a: '' },
      { q: 'I’m going to watch the fireworks with my friends.', a: '' },
      { q: 'My mum always cooks a big dinner.', a: '' },
      { q: 'We open our presents in the morning.', a: '' },
      { q: 'I wish you good health and lots of happiness!', a: '' },
      { q: 'It is very cold and there is a lot of snow.', a: '' },
      { q: 'My New Year wish is to speak English well.', a: '' },
      { q: 'Did you have a good holiday?', a: '' }
    ] },
    { key: 'xmas-spell', type: 'spelling', title: T + 'Spelling', perPlay: 8, items: [
      { q: 'snow', a: 'The children are playing in the snow.' }, { q: 'present', a: 'Thank you for the present!' },
      { q: 'tree', a: 'Our tree has red and gold balls.' }, { q: 'midnight', a: 'We say “Happy New Year!” at midnight.' },
      { q: 'winter', a: 'Winter in Tashkent is cold.' }, { q: 'celebrate', a: 'We celebrate New Year with our family.' },
      { q: 'gloves', a: 'Don’t forget your gloves!' }, { q: 'fireworks', a: 'The fireworks are beautiful.' },
      { q: 'wish', a: 'Make a wish!' }, { q: 'holiday', a: 'Have a nice holiday!' }
    ] },
    // Class games for the projector (teacher-led)
    { key: 'xmas-memory', type: 'memory', title: T + 'Memory cards (class)', items: [
      { q: 'snowman', a: '⛄' }, { q: 'Christmas tree', a: '🎄' }, { q: 'present', a: '🎁' }, { q: 'fireworks', a: '🎆' },
      { q: 'star', a: '⭐' }, { q: 'candle', a: '🕯️' }, { q: 'snow', a: '❄️' }, { q: 'Father Frost', a: '🎅' },
      { q: 'bell', a: '🔔' }, { q: 'gloves', a: '🧤' }, { q: 'scarf', a: '🧣' }, { q: 'cake', a: '🎂' }
    ] },
    { key: 'xmas-wheel', type: 'wheel', title: T + 'Question wheel (class)', items: [
      { q: 'What are you going to do on New Year’s Eve?', a: 'I’m going to have dinner with my family and watch the fireworks.' },
      { q: 'What food do you usually eat on 31 December?', a: 'We usually eat plov, salads and a cake.' },
      { q: 'What was the best present you got last year?', a: 'The best present was a new phone. My parents gave it to me.' },
      { q: 'What is your New Year wish?', a: 'My wish is to pass my exams and speak English well.' },
      { q: 'Do you like winter? Why / why not?', a: 'Yes, I do. I love snow. / No, I don’t. It’s too cold.' },
      { q: 'Who do you celebrate New Year with?', a: 'I celebrate with my parents, my brother and my grandparents.' },
      { q: 'What did you do last New Year?', a: 'I stayed at home. We watched TV and played games.' },
      { q: 'Describe your New Year tree.', a: 'It’s big and green. It has red balls, lights and a star on top.' },
      { q: 'What do you want to learn next year?', a: 'I want to learn to drive and to speak English better.' },
      { q: 'What present would you like to get?', a: 'I’d like to get a good book and some warm gloves.' },
      { q: 'What do people do in your city at midnight?', a: 'They say “Happy New Year!”, call friends and watch fireworks.' },
      { q: 'Give a New Year wish to the student next to you.', a: 'I wish you good health, happiness and lots of success!' }
    ] },
    { key: 'xmas-battle', type: 'battle', title: T + 'Quiz battle (class)', items: [
      { q: 'What do we say at midnight on 31 December?', a: 'Happy New Year!', options: ['Happy New Year!', 'Good morning!', 'Happy birthday!', 'See you!'] },
      { q: 'Which month is New Year’s Eve in?', a: 'December', options: ['December', 'January', 'March', 'June'] },
      { q: 'A snowman often has a ____ nose.', a: 'carrot', options: ['carrot', 'potato', 'banana', 'tomato'] },
      { q: 'Choose the winter clothes.', a: 'a scarf and gloves', options: ['a scarf and gloves', 'shorts and sandals', 'a T-shirt', 'sunglasses'] },
      { q: 'What do we put on top of the tree?', a: 'a star', options: ['a star', 'a shoe', 'a book', 'a cup'] },
      { q: 'Past simple of “give”:', a: 'gave', options: ['gave', 'gived', 'given', 'gives'] },
      { q: 'Past simple of “make”:', a: 'made', options: ['made', 'maked', 'make', 'making'] },
      { q: 'How many months are there in a year?', a: 'twelve', options: ['twelve', 'ten', 'eleven', 'fifty-two'] },
      { q: 'Snow is ____.', a: 'white and cold', options: ['white and cold', 'hot and red', 'green and warm', 'blue and sweet'] },
      { q: 'The first month of the year is ____.', a: 'January', options: ['January', 'February', 'December', 'May'] },
      { q: '“Thank you for the present!” — “____”', a: 'You’re welcome!', options: ['You’re welcome!', 'Goodbye!', 'I’m fine.', 'Happy birthday!'] },
      { q: 'Which word is NOT about winter?', a: 'beach', options: ['beach', 'snow', 'ice', 'gloves'] }
    ] },
    // ---------- Unit 12 — Feelings: class games (projector) ----------
    { key: 'u12-memory', unit: 12, week: 13, type: 'memory', title: 'Unit 12: Feelings memory (class)', items: [
      { q: 'happy', a: '😊' }, { q: 'sad', a: '😢' }, { q: 'angry', a: '😠' }, { q: 'surprised', a: '😲' },
      { q: 'tired', a: '😴' }, { q: 'worried', a: '😟' }, { q: 'excited', a: '🤩' }, { q: 'bored', a: '🥱' },
      { q: 'I feel sick', a: '🤢' }, { q: 'I have a headache', a: '🤕' }, { q: 'I have a cold', a: '🤧' }, { q: 'stressed', a: '😫' }
    ] },
    { key: 'u12-association', unit: 12, week: 13, type: 'association', title: 'Unit 12: What goes with it? (class)', items: [
      { q: 'headache', a: 'medicine', options: ['medicine', 'football', 'ice cream', 'party'] },
      { q: 'tired', a: 'sleep', options: ['sleep', 'run', 'dance', 'shout'] },
      { q: 'excited', a: 'can’t wait', options: ['can’t wait', 'bored', 'worried', 'sad'] },
      { q: 'lucky', a: 'found money', options: ['found money', 'lost my phone', 'broke my leg', 'failed an exam'] },
      { q: 'upset', a: 'cry', options: ['cry', 'laugh', 'dance', 'sing'] },
      { q: 'angry', a: 'shout', options: ['shout', 'smile', 'sleep', 'say thank you'] },
      { q: 'feel sick', a: 'doctor', options: ['doctor', 'waiter', 'pilot', 'singer'] },
      { q: 'hurt my knee', a: 'put ice on it', options: ['put ice on it', 'eat cake', 'run fast', 'play football'] },
      { q: 'news', a: 'headline', options: ['headline', 'recipe', 'song', 'plov'] },
      { q: 'prices', a: 'go up', options: ['go up', 'wake up', 'get up', 'give up'] },
      { q: 'apologize', a: 'I’m sorry', options: ['I’m sorry', 'Thank you', 'Hello', 'Cheers'] },
      { q: 'bored', a: 'nothing to do', options: ['nothing to do', 'a big party', 'a new game', 'a good film'] },
      { q: 'worried', a: 'a problem', options: ['a problem', 'a present', 'a holiday', 'good news'] },
      { q: 'stressed', a: 'three exams', options: ['three exams', 'a holiday', 'a long sleep', 'a nice walk'] }
    ] },
    { key: 'u12-team', unit: 12, week: 13, type: 'team', title: 'Unit 12: Team competition (class)', items: [
      { q: '“I’ve got a headache.” — “You ____ take some medicine.”', a: 'should', options: ['should', 'shouldn’t', 'should to', 'are should'] },
      { q: '“I can’t sleep.” — “You ____ drink coffee in the evening.”', a: 'shouldn’t', options: ['shouldn’t', 'should', 'don’t should', 'not should'] },
      { q: 'I didn’t sleep well, ____ I’m tired today.', a: 'so', options: ['so', 'because', 'before', 'after'] },
      { q: 'I’m happy ____ I passed my exam.', a: 'because', options: ['because', 'so', 'before', 'after'] },
      { q: 'Wash your hands ____ you eat.', a: 'before', options: ['before', 'so', 'because', 'but'] },
      { q: '____ the lesson, we went to the café.', a: 'After', options: ['After', 'Because', 'So', 'Should'] },
      { q: 'I won a prize! I’m so ____!', a: 'pleased', options: ['pleased', 'upset', 'bored', 'worried'] },
      { q: 'My friend forgot my birthday. I’m a bit ____.', a: 'upset', options: ['upset', 'excited', 'lucky', 'pleased'] },
      { q: 'It’s my holiday tomorrow. I ____ wait!', a: 'can’t', options: ['can’t', 'can', 'should', 'don’t'] },
      { q: '“What’s the ____?” — “I feel sick.”', a: 'matter', options: ['matter', 'problem with', 'wrong', 'happen'] },
      { q: 'I hurt my knee. I ____ play football today.', a: 'shouldn’t', options: ['shouldn’t', 'should', 'can', 'must to'] },
      { q: 'The film was very long. I was ____.', a: 'bored', options: ['bored', 'excited', 'lucky', 'surprised'] }
    ] },
    { key: 'u12-wheel', unit: 12, week: 13, type: 'wheel', title: 'Unit 12: Question wheel (class)', items: [
      { q: 'When do you feel stressed? Why?', a: 'I feel stressed before exams because I worry a lot.' },
      { q: 'What should a person do when they have a cold?', a: 'They should stay in bed, drink hot tea and take medicine.' },
      { q: 'What makes you excited?', a: 'Travelling makes me excited. I love new places.' },
      { q: 'Tell us about a time when you were lucky.', a: 'Last year I found my lost phone in a taxi. I was very lucky!' },
      { q: 'What do you do before you go to bed?', a: 'Before I go to bed, I brush my teeth and read a little.' },
      { q: 'What news did you hear this week?', a: 'I heard that prices went up again.' },
      { q: 'What should students do before an exam?', a: 'They should sleep well and revise their notes.' },
      { q: 'When were you really surprised?', a: 'I was surprised when my friends made a party for me.' },
      { q: 'What makes you angry?', a: 'It makes me angry when people are late.' },
      { q: 'What do you do when you feel bored?', a: 'When I’m bored, I call a friend or go for a walk.' },
      { q: 'Give advice: “I can’t sleep at night.”', a: 'You should go to bed early. You shouldn’t use your phone in bed.' },
      { q: 'Give advice: “I want to learn English faster.”', a: 'You should watch films in English and speak every day.' }
    ] },
    { key: 'u12-battle', unit: 12, week: 13, type: 'battle', title: 'Unit 12: Quiz battle (class)', items: [
      { q: 'Opposite of “happy”:', a: 'sad', options: ['sad', 'lucky', 'excited', 'pleased'] },
      { q: 'You have a cold. You should…', a: 'drink hot tea', options: ['drink hot tea', 'swim in cold water', 'eat ice cream', 'stay up late'] },
      { q: 'Which one is a feeling?', a: 'worried', options: ['worried', 'headline', 'medicine', 'knee'] },
      { q: 'Which one is a health problem?', a: 'stomach ache', options: ['stomach ache', 'headline', 'price', 'crime'] },
      { q: 'I was late, ____ I said sorry.', a: 'so', options: ['so', 'because', 'before', 'after'] },
      { q: 'She is crying ____ she is upset.', a: 'because', options: ['because', 'so', 'after', 'should'] },
      { q: 'Past simple of “feel”:', a: 'felt', options: ['felt', 'feeled', 'fell', 'feels'] },
      { q: 'Past simple of “hurt”:', a: 'hurt', options: ['hurt', 'hurted', 'hurting', 'hurts'] },
      { q: '“I’m so sorry!” means you want to ____.', a: 'apologize', options: ['apologize', 'celebrate', 'rescue', 'continue'] },
      { q: 'Prices ____ — now bread is cheaper.', a: 'fell', options: ['fell', 'rose', 'went up', 'grew'] },
      { q: 'You ____ go to work with a high temperature.', a: 'shouldn’t', options: ['shouldn’t', 'should', 'can', 'must'] },
      { q: 'A person in the news who nobody can find is ____.', a: 'missing', options: ['missing', 'lucky', 'successful', 'pleased'] }
    ] },
    { key: 'u12-speaking', unit: 12, week: 13, type: 'speaking', title: 'Unit 12: Speaking cards (class)', items: [
      { q: 'Talk for 1 minute: the last time you were ill.', a: 'Last … I had a …; I felt …; I stayed in bed; I took some medicine; after two days I felt better' },
      { q: 'Talk for 1 minute: a day when you were very happy.', a: 'I was really happy because …; I felt excited; it was the best day; I can’t forget it' },
      { q: 'Your friend is stressed before exams. Give advice.', a: 'You should …; you shouldn’t …; why don’t you …; don’t worry' },
      { q: 'Talk about good news and bad news you heard this month.', a: 'I heard that …; prices went up / fell; I was surprised because …; it was sad news' },
      { q: 'What makes you angry, bored or worried? Explain why.', a: 'I get angry when …; I feel bored because …; I’m worried about …, so I …' },
      { q: 'Your plans for the holidays: how do you feel about them?', a: 'I’m going to …; I’m so excited; I can’t wait; before that I have to …' }
    ] },
  ];
  async function seed(api, ctx, opts) {
    opts = opts || {};
    const course = opts.courseId ? ctx.store.get('courses', opts.courseId) : ctx.store.all('courses').find(c => /A1 English/.test(c.name || ''));
    if (!course) return { added: 0, updated: 0, course: null };
    let added = 0, updated = 0;
    const sig = (items) => JSON.stringify((items || []).map(i => [i.q, i.a || '', (i.options || []).join('|')]));
    for (const g of GAMES) {
      const old = ctx.store.all('games').find(x => x.courseId === course.id && x.key === g.key);
      if (old && sig(old.items) === sig(g.items) && old.perPlay === (g.perPlay || old.perPlay) && old.title === g.title) continue;
      await api.saveGame(ctx, Object.assign({ topic: 'New Year', level: 'A1' }, g, { id: old ? old.id : undefined, courseId: course.id, published: old ? old.published : true }));
      if (old) updated++; else added++;
    }
    return { added, updated, course: course.id };
  }
  const exp = { GAMES, seed };
  if (typeof module !== 'undefined' && module.exports) module.exports = exp; else root.ExtraGames = exp;
})(typeof window !== 'undefined' ? window : globalThis);
